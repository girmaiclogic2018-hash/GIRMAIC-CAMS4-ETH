import type {
  EncryptedVaultRow,
  MeshLinkEvent,
  MeshTransport,
  NodeIdentity,
  ResolutionPolicy,
  VaultCheckInPayload,
} from '../types/cams';
import {
  deriveZeroPIIVectorHash,
  encryptVaultPayload,
  signWithNodeKey,
} from './crypto';

const VAULT_STORAGE_KEY = 'girmaic_cams_encrypted_vault_v1';

/**
 * Local Encrypted Vault (SQLite AES-256-GCM equivalent persistence)
 * Stores encrypted ciphertext envelopes + non-PII operational metadata.
 */
export function saveEncryptedVault(rows: EncryptedVaultRow[]): void {
  try {
    // Strip decryptedPreview before persisting to disk/localStorage so ciphertext remains sealed!
    const sealed = rows.map(({ decryptedPreview: _omit, ...rest }) => rest);
    localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify({
      schema: 'sqlite_aes256_gcm_v1',
      rawMediaBytesStored: 0,
      rowCount: sealed.length,
      updatedAtIso: new Date().toISOString(),
      rows: sealed,
    }));
  } catch {
    // Ignore storage quota errors in sandboxed frames
  }
}

export function getSealedVaultSnapshot(): {
  schema: string;
  rawMediaBytesStored: 0;
  rowCount: number;
  byteSize: number;
} {
  try {
    const raw = localStorage.getItem(VAULT_STORAGE_KEY);
    if (!raw) {
      return {
        schema: 'sqlite_aes256_gcm_v1',
        rawMediaBytesStored: 0,
        rowCount: 0,
        byteSize: 0,
      };
    }
    const parsed = JSON.parse(raw) as { rows?: unknown[] };
    return {
      schema: 'sqlite_aes256_gcm_v1',
      rawMediaBytesStored: 0,
      rowCount: Array.isArray(parsed.rows) ? parsed.rows.length : 0,
      byteSize: new TextEncoder().encode(raw).byteLength,
    };
  } catch {
    return {
      schema: 'sqlite_aes256_gcm_v1',
      rawMediaBytesStored: 0,
      rowCount: 0,
      byteSize: 0,
    };
  }
}

export function bumpVectorClock(
  clock: Record<string, number>,
  nodeId: string
): Record<string, number> {
  return {
    ...clock,
    [nodeId]: (clock[nodeId] ?? 0) + 1,
  };
}

export async function createEncryptedCheckInRow(params: {
  badgeId: string;
  departmentId: VaultCheckInPayload['departmentId'];
  shift: VaultCheckInPayload['shift'];
  verificationMethod: VaultCheckInPayload['verificationMethod'];
  docReference: string;
  action: 'check_in' | 'check_out';
  originNodeId: string;
  livenessScore: number;
  isOffline: boolean;
  transport: MeshTransport;
  vectorClock: Record<string, number>;
  timestampIso?: string;
  conflictReason?: string;
  conflictPairId?: string;
}): Promise<{
  row: EncryptedVaultRow;
  nextClock: Record<string, number>;
  rawBytesBeforePurge: number;
  rawBytesAfterPurge: 0;
}> {
  const { vectorHash, docReferenceDigest, rawBytesBeforePurge, rawBytesAfterPurge } =
    await deriveZeroPIIVectorHash(params.badgeId, params.docReference, params.verificationMethod);

  const nextClock = bumpVectorClock(params.vectorClock, params.originNodeId);
  const recordId = `EVT-${Date.now().toString(36).toUpperCase()}-${Math.floor(Math.random() * 900 + 100)}`;
  const timestampIso = params.timestampIso ?? new Date().toISOString();

  const sig = await signWithNodeKey(
    params.originNodeId,
    `${recordId}|${params.badgeId}|${vectorHash}|${timestampIso}|${params.action}`
  );

  const payload: VaultCheckInPayload = {
    recordId,
    badgeId: params.badgeId,
    departmentId: params.departmentId,
    shift: params.shift,
    verificationMethod: params.verificationMethod,
    docReferenceDigest,
    vectorHash,
    rawMediaBytesStored: 0,
    action: params.action,
    timestampIso,
    vectorClock: nextClock,
    originNodeId: params.originNodeId,
    relayPath: [params.originNodeId],
    transport: params.isOffline ? params.transport : 'CLOUD_TLS',
    nodeSignature: sig.signatureHex,
    signatureAlgorithm: sig.algorithm,
    livenessScore: params.livenessScore,
    geoZoneVerified: true,
  };

  const encrypted = await encryptVaultPayload(payload);

  const row: EncryptedVaultRow = {
    rowId: recordId,
    tableName: params.conflictReason ? 'conflict_queue_enc' : 'attendance_events_enc',
    createdAtIso: timestampIso,
    syncStatus: params.conflictReason ? 'conflict' : params.isOffline ? 'queued' : 'synced',
    hopCount: params.isOffline ? 1 : 0,
    transport: payload.transport,
    cipherAlgorithm: 'AES-256-GCM',
    ivBase64: encrypted.ivBase64,
    ciphertextBase64: encrypted.ciphertextBase64,
    payloadBytes: encrypted.payloadBytes,
    conflictReason: params.conflictReason,
    conflictPairId: params.conflictPairId,
    decryptedPreview: payload,
  };

  return { row, nextClock, rawBytesBeforePurge, rawBytesAfterPurge };
}

/**
 * Simulates one BLE / Wi-Fi Direct peer-to-peer relay hop across connected Bole Hub nodes.
 */
export function propagateMeshHop(
  rows: EncryptedVaultRow[],
  nodes: NodeIdentity[],
  preferredTransport: MeshTransport
): {
  updatedRows: EncryptedVaultRow[];
  linkEvents: MeshLinkEvent[];
  relayedCount: number;
} {
  const gatewayIds = new Set(
    nodes.filter((n) => n.role === 'gateway_tablet').map((n) => n.nodeId)
  );
  const nodeMap = new Map(nodes.map((n) => [n.nodeId, n]));
  const linkEvents: MeshLinkEvent[] = [];
  let relayedCount = 0;

  const updatedRows = rows.map((row) => {
    if (row.syncStatus !== 'queued' && row.syncStatus !== 'relaying') return row;
    const path = row.decryptedPreview.relayPath;
    const currentId = path[path.length - 1];
    if (gatewayIds.has(currentId) && path.length > 1) return row;

    const currentNode = nodeMap.get(currentId);
    if (!currentNode || currentNode.neighbors.length === 0) return row;

    // Prefer moving toward a gateway tablet not already in relayPath
    const candidates = currentNode.neighbors.filter((id) => !path.includes(id));
    const nextId =
      candidates.find((id) => gatewayIds.has(id)) ??
      candidates[0] ??
      currentNode.neighbors[0];

    if (!nextId || nextId === currentId) return row;

    relayedCount += 1;
    const transport: MeshTransport =
      preferredTransport === 'CLOUD_TLS' ? 'WIFI_DIRECT' : preferredTransport;

    linkEvents.push({
      id: `LNK-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      fromNodeId: currentId,
      toNodeId: nextId,
      transport,
      packetCount: 1,
      timestampIso: new Date().toISOString(),
    });

    return {
      ...row,
      syncStatus: 'relaying' as const,
      hopCount: row.hopCount + 1,
      transport,
      decryptedPreview: {
        ...row.decryptedPreview,
        relayPath: [...path, nextId],
        transport,
      },
    };
  });

  return { updatedRows, linkEvents, relayedCount };
}

/**
 * Resolves conflicting encrypted vault rows deterministically according to Zero-Trust sync policy.
 */
export function resolveConflictRows(
  rows: EncryptedVaultRow[],
  policy: ResolutionPolicy,
  nodes: NodeIdentity[]
): {
  updatedRows: EncryptedVaultRow[];
  resolvedCount: number;
  winningRowId: string | null;
} {
  const conflicts = rows.filter((r) => r.syncStatus === 'conflict');
  if (conflicts.length === 0) {
    return { updatedRows: rows, resolvedCount: 0, winningRowId: null };
  }

  const nodeRoleWeight = (nodeId: string) => {
    const node = nodes.find((n) => n.nodeId === nodeId);
    if (!node) return 0;
    if (node.role === 'gateway_tablet') return 3;
    if (node.role === 'relay_tablet') return 2;
    return 1;
  };

  const sorted = [...conflicts].sort((a, b) => {
    if (policy === 'authority_node') {
      const diff =
        nodeRoleWeight(b.decryptedPreview.originNodeId) -
        nodeRoleWeight(a.decryptedPreview.originNodeId);
      if (diff !== 0) return diff;
    }
    // Default / tie-breaker: Last-Write-Wins timestamp
    return (
      new Date(b.createdAtIso).getTime() - new Date(a.createdAtIso).getTime()
    );
  });

  const winner = sorted[0];

  const updatedRows = rows.map((row) => {
    if (row.syncStatus !== 'conflict') return row;
    if (row.rowId === winner.rowId) {
      return {
        ...row,
        tableName: 'attendance_events_enc' as const,
        syncStatus: 'queued' as const,
        conflictReason: undefined,
      };
    }
    return {
      ...row,
      tableName: 'attendance_events_enc' as const,
      syncStatus: 'synced' as const,
      conflictReason: 'Superseded by deterministic mesh reconciliation',
    };
  });

  return {
    updatedRows,
    resolvedCount: conflicts.length,
    winningRowId: winner.rowId,
  };
}
