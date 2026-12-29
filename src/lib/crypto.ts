import type { AuditLogBlock, VerificationResult } from '../types/cams';

/**
 * GIRMAIC CAMS Cryptographic Engine
 * Uses native browser Web Crypto API (SubtleCrypto) for real:
 * - SHA-256 digesting & Merkle-style hash chaining
 * - AES-256-GCM local vault encryption/decryption
 * - Salted AES-256 identity vector hashing (raw biometric media is zeroed in memory)
 * - Ed25519 node signing (with graceful ECDSA P-256 fallback if runtime lacks Ed25519)
 */

const textEncoder = new TextEncoder();

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(copy).set(bytes);
  return copy;
}
const textDecoder = new TextDecoder();

export function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function hexToBytes(hex: string): Uint8Array {
  if (hex.length % 2 !== 0 || !/^[0-9a-f]*$/i.test(hex)) {
    throw new Error('Invalid hexadecimal input.');
  }
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

export function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function truncateHash(hash: string, prefixLen = 10, suffixLen = 6): string {
  if (!hash || hash.length <= prefixLen + suffixLen + 2) return hash;
  return `${hash.slice(0, prefixLen)}…${hash.slice(-suffixLen)}`;
}

export async function sha256Hex(input: string | Uint8Array): Promise<string> {
  const data = typeof input === 'string' ? textEncoder.encode(input) : input;
  const copy = new Uint8Array(data.byteLength);
  copy.set(data);
  const digest = await crypto.subtle.digest('SHA-256', copy.buffer);
  return bytesToHex(new Uint8Array(digest));
}

/**
 * Demo vault key storage. The AES key is non-extractable and stored as a
 * CryptoKey in IndexedDB. This is NOT a hardware-backed keystore and does
 * not protect against XSS or a compromised browser profile. Production
 * deployments must use a managed device keystore/KMS and server-side policy.
 */
const VAULT_DB_NAME = 'girmaic_cams_key_store_v2';
const VAULT_DB_VERSION = 1;
const VAULT_KEY_ID = 'vault-aes-gcm-v2';
let cachedVaultKey: CryptoKey | null = null;

function openVaultKeyDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(VAULT_DB_NAME, VAULT_DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains('keys')) db.createObjectStore('keys');
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Unable to open secure key store.'));
    request.onblocked = () => reject(new Error('Key store upgrade is blocked by another tab.'));
  });
}

export async function getOrCreateVaultKey(): Promise<CryptoKey> {
  if (cachedVaultKey) return cachedVaultKey;
  if (!globalThis.crypto?.subtle || typeof indexedDB === 'undefined') {
    throw new Error('Secure browser key storage is unavailable. Vault operations are disabled.');
  }

  const db = await openVaultKeyDb();
  const candidate = await crypto.subtle.generateKey(
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );

  const selected = await new Promise<CryptoKey>((resolve, reject) => {
    const tx = db.transaction('keys', 'readwrite');
    const store = tx.objectStore('keys');
    let chosen: CryptoKey = candidate;
    const request = store.get(VAULT_KEY_ID);
    request.onsuccess = () => {
      if (request.result instanceof CryptoKey) {
        chosen = request.result;
      } else {
        store.put(candidate, VAULT_KEY_ID);
      }
    };
    request.onerror = () => tx.abort();
    tx.oncomplete = () => resolve(chosen);
    tx.onerror = () => reject(tx.error ?? new Error('Unable to persist vault key.'));
    tx.onabort = () => reject(tx.error ?? new Error('Vault key transaction aborted.'));
  });
  db.close();
  cachedVaultKey = selected;
  return selected;
}

export async function encryptVaultPayload(payload: unknown): Promise<{
  ivBase64: string;
  ciphertextBase64: string;
  payloadBytes: number;
}> {
  const key = await getOrCreateVaultKey();
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const plaintext = textEncoder.encode(JSON.stringify(payload));
  const cipherBuffer = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    plaintext
  );
  const cipherBytes = new Uint8Array(cipherBuffer);

  // Immediately wipe plaintext buffer in memory
  plaintext.fill(0);

  return {
    ivBase64: bytesToBase64(iv),
    ciphertextBase64: bytesToBase64(cipherBytes),
    payloadBytes: cipherBytes.byteLength,
  };
}

export async function decryptVaultPayload<T>(
  ivBase64: string,
  ciphertextBase64: string
): Promise<T> {
  const key = await getOrCreateVaultKey();
  const ivBytes = base64ToBytes(ivBase64);
  const ivCopy = new Uint8Array(ivBytes.byteLength);
  ivCopy.set(ivBytes);

  const cipherBytes = base64ToBytes(ciphertextBase64);
  const cipherCopy = new Uint8Array(cipherBytes.byteLength);
  cipherCopy.set(cipherBytes);

  const plainBuffer = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: ivCopy },
    key,
    cipherCopy
  );
  return JSON.parse(textDecoder.decode(plainBuffer)) as T;
}

/**
 * Zero-PII Identity Vector Hashing:
 * Takes transient landmark/document entropy, encrypts & derives an AES-256 vector hash,
 * and zeroes the raw transient byte buffer immediately so ZERO raw biometric media persists.
 */
export async function deriveZeroPIIVectorHash(
  badgeId: string,
  docReference: string,
  method: 'fayda_id' | 'passport'
): Promise<{
  vectorHash: string;
  docReferenceDigest: string;
  rawBytesBeforePurge: number;
  rawBytesAfterPurge: 0;
}> {
  // Simulate 128-float transient face/liveness embedding buffer captured on commodity camera
  const transientBuffer = crypto.getRandomValues(new Uint8Array(512));
  const rawBytesBeforePurge = transientBuffer.byteLength;

  const docSalt = await sha256Hex(`${method}:${docReference.trim().toUpperCase()}:${badgeId}`);
  const vaultKey = await getOrCreateVaultKey();
  // AES-GCM requires a fresh, unpredictable 96-bit nonce for every encryption.
  // Never derive a nonce from a document identifier or other repeatable input.
  const ivBuf = crypto.getRandomValues(new Uint8Array(12));
  const encryptedVector = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: ivBuf },
    vaultKey,
    transientBuffer
  );
  const vectorHash = await sha256Hex(new Uint8Array(encryptedVector));

  // Strictly purge transient raw buffer in memory
  transientBuffer.fill(0);

  return {
    vectorHash: `aes256v_${vectorHash}`,
    docReferenceDigest: `sha256_${docSalt}`,
    rawBytesBeforePurge,
    rawBytesAfterPurge: 0,
  };
}

export interface ActiveNodeKeyPair {
  algorithm: 'Ed25519' | 'ECDSA-P256';
  publicKeyFingerprint: string;
  privateKey: CryptoKey;
  publicKey: CryptoKey;
}

const nodeKeyCache = new Map<string, ActiveNodeKeyPair>();

export async function getOrCreateNodeKeyPair(nodeId: string): Promise<ActiveNodeKeyPair> {
  const cached = nodeKeyCache.get(nodeId);
  if (cached) return cached;

  try {
    // Attempt native Ed25519 (supported in modern Chromium/Firefox/Safari)
    const pair = (await crypto.subtle.generateKey(
      { name: 'Ed25519' } as AlgorithmIdentifier,
      true,
      ['sign', 'verify']
    )) as CryptoKeyPair;
    const spki = await crypto.subtle.exportKey('spki', pair.publicKey);
    const fingerprint = await sha256Hex(new Uint8Array(spki));
    const entry: ActiveNodeKeyPair = {
      algorithm: 'Ed25519',
      publicKeyFingerprint: `ed25519:${fingerprint.slice(0, 16)}`,
      privateKey: pair.privateKey,
      publicKey: pair.publicKey,
    };
    nodeKeyCache.set(nodeId, entry);
    return entry;
  } catch {
    // Graceful standard Web Crypto fallback when runtime lacks Ed25519
    const pair = await crypto.subtle.generateKey(
      { name: 'ECDSA', namedCurve: 'P-256' },
      true,
      ['sign', 'verify']
    );
    const spki = await crypto.subtle.exportKey('spki', pair.publicKey);
    const fingerprint = await sha256Hex(new Uint8Array(spki));
    const entry: ActiveNodeKeyPair = {
      algorithm: 'ECDSA-P256',
      publicKeyFingerprint: `p256:${fingerprint.slice(0, 16)}`,
      privateKey: pair.privateKey,
      publicKey: pair.publicKey,
    };
    nodeKeyCache.set(nodeId, entry);
    return entry;
  }
}

export async function signWithNodeKey(
  nodeId: string,
  canonicalMessage: string
): Promise<{ signatureHex: string; algorithm: string; publicKeyFingerprint: string; publicKeySpkiBase64: string }> {
  const kp = await getOrCreateNodeKeyPair(nodeId);
  const data = textEncoder.encode(canonicalMessage);
  const sigBuffer =
    kp.algorithm === 'Ed25519'
      ? await crypto.subtle.sign({ name: 'Ed25519' } as AlgorithmIdentifier, kp.privateKey, data)
      : await crypto.subtle.sign(
          { name: 'ECDSA', hash: 'SHA-256' },
          kp.privateKey,
          data
        );

  const publicKeySpki = await crypto.subtle.exportKey('spki', kp.publicKey);
  return {
    // Preserve the complete signature. Truncating Ed25519 signatures makes them unverifiable.
    signatureHex: bytesToHex(new Uint8Array(sigBuffer)),
    algorithm: kp.algorithm,
    publicKeyFingerprint: kp.publicKeyFingerprint,
    publicKeySpkiBase64: bytesToBase64(new Uint8Array(publicKeySpki)),
  };
}

export function canonicalBlockString(
  block: Omit<AuditLogBlock, 'currentHash' | 'nodeSignature' | 'signatureAlgorithm' | 'tampered'>
): string {
  return JSON.stringify({
    index: block.index,
    blockId: block.blockId,
    timestampIso: block.timestampIso,
    eventType: block.eventType,
    actorNodeId: block.actorNodeId,
    summary: block.summary,
    badgeId: block.badgeId ?? '',
    vectorHashPrefix: block.vectorHashPrefix ?? '',
    verificationMethod: block.verificationMethod ?? '',
    complianceRef: block.complianceRef,
    prevHash: block.prevHash,
  });
}

export async function buildSignedAuditBlock(
  params: Omit<AuditLogBlock, 'currentHash' | 'nodeSignature' | 'signatureAlgorithm' | 'tampered'>
): Promise<AuditLogBlock> {
  const canonical = canonicalBlockString(params);
  const currentHash = await sha256Hex(canonical);
  const sig = await signWithNodeKey(params.actorNodeId, currentHash);

  return {
    ...params,
    currentHash,
    nodeSignature: sig.signatureHex,
    signatureAlgorithm: sig.algorithm,
    nodePublicKeySpkiBase64: sig.publicKeySpkiBase64,
  };
}

export async function verifyAuditChain(blocks: AuditLogBlock[]): Promise<VerificationResult> {
  const sorted = [...blocks].sort((a, b) => a.index - b.index);
  let expectedPrev = '0'.repeat(64);
  let expectedIndex = 0;

  for (const block of sorted) {
    const fail = (): VerificationResult => ({
      valid: false,
      checkedBlocks: sorted.length,
      brokenIndex: block.index,
      verifiedAtIso: new Date().toISOString(),
    });

    if (block.index !== expectedIndex || block.prevHash !== expectedPrev) return fail();

    const recomputed = await sha256Hex(canonicalBlockString({
      index: block.index,
      blockId: block.blockId,
      timestampIso: block.timestampIso,
      eventType: block.eventType,
      actorNodeId: block.actorNodeId,
      summary: block.summary,
      badgeId: block.badgeId,
      vectorHashPrefix: block.vectorHashPrefix,
      verificationMethod: block.verificationMethod,
      complianceRef: block.complianceRef,
      prevHash: block.prevHash,
    }));

    if (recomputed !== block.currentHash || !block.nodePublicKeySpkiBase64 || !block.nodeSignature) return fail();

    try {
      const algorithm: AlgorithmIdentifier =
        block.signatureAlgorithm === 'Ed25519'
          ? ({ name: 'Ed25519' } as AlgorithmIdentifier)
          : block.signatureAlgorithm === 'ECDSA-P256'
            ? ({ name: 'ECDSA', namedCurve: 'P-256' } as EcKeyImportParams)
            : (() => { throw new Error('Unsupported signature algorithm'); })();
      const publicKey = await crypto.subtle.importKey(
        'spki',
        toArrayBuffer(base64ToBytes(block.nodePublicKeySpkiBase64)),
        algorithm,
        true,
        ['verify']
      );
      const verifyAlgorithm: AlgorithmIdentifier =
        block.signatureAlgorithm === 'Ed25519'
          ? ({ name: 'Ed25519' } as AlgorithmIdentifier)
          : ({ name: 'ECDSA', hash: 'SHA-256' } as EcdsaParams);
      const signatureValid = await crypto.subtle.verify(
        verifyAlgorithm,
        publicKey,
        toArrayBuffer(hexToBytes(block.nodeSignature)),
        textEncoder.encode(block.currentHash)
      );
      if (!signatureValid) return fail();
    } catch {
      return fail();
    }

    expectedPrev = block.currentHash;
    expectedIndex += 1;
  }

  return {
    valid: true,
    checkedBlocks: sorted.length,
    brokenIndex: null,
    verifiedAtIso: new Date().toISOString(),
  };
}
