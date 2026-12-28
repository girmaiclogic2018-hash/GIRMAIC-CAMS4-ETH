import { RefreshCw, Wifi, WifiOff } from 'lucide-react';
import { useState } from 'react';
import type { Translations } from '../lib/i18n';
import type {
  EncryptedVaultRow,
  Locale,
  MeshLinkEvent,
  MeshTransport,
  NodeIdentity,
  ResolutionPolicy,
} from '../types/cams';

interface MeshSyncViewProps {
  locale: Locale;
  t: Translations;
  nodes: NodeIdentity[];
  vaultRows: EncryptedVaultRow[];
  linkEvents: MeshLinkEvent[];
  offlineMode: boolean;
  transport: MeshTransport;
  policy: ResolutionPolicy;
  onToggleOffline: () => void;
  onChangeTransport: (transport: MeshTransport) => void;
  onChangePolicy: (policy: ResolutionPolicy) => void;
  onPropagateHop: () => void;
  onInjectConflict: () => void;
  onResolveConflicts: () => void;
  onFlushSync: () => void;
}

export function MeshSyncView({
  locale,
  t,
  nodes,
  vaultRows,
  linkEvents,
  offlineMode,
  transport,
  policy,
  onToggleOffline,
  onChangeTransport,
  onChangePolicy,
  onPropagateHop,
  onInjectConflict,
  onResolveConflicts,
  onFlushSync,
}: MeshSyncViewProps) {
  const [inspectMode, setInspectMode] = useState<'cipher' | 'decoded'>('cipher');
  const [filterStatus, setFilterStatus] = useState<'all' | 'queued' | 'conflict' | 'synced'>('all');

  const queuedCount = vaultRows.filter(
    (r) => r.syncStatus === 'queued' || r.syncStatus === 'relaying'
  ).length;
  const conflictCount = vaultRows.filter((r) => r.syncStatus === 'conflict').length;

  const filteredRows = vaultRows.filter((r) => {
    if (filterStatus === 'all') return true;
    if (filterStatus === 'queued') {
      return r.syncStatus === 'queued' || r.syncStatus === 'relaying';
    }
    return r.syncStatus === filterStatus;
  });

  // Deduplicated edges for SVG graph
  const edges: Array<[NodeIdentity, NodeIdentity]> = [];
  const seen = new Set<string>();
  for (const node of nodes) {
    for (const neighborId of node.neighbors) {
      const key = [node.nodeId, neighborId].sort().join('__');
      if (seen.has(key)) continue;
      seen.add(key);
      const target = nodes.find((n) => n.nodeId === neighborId);
      if (target) edges.push([node, target]);
    }
  }

  const activeEdgeKeys = new Set(
    linkEvents.slice(0, 6).map((ev) => [ev.fromNodeId, ev.toNodeId].sort().join('__'))
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-[#111C18] tracking-[-0.02em]">
            {t.mesh.title}
          </h1>
          <p className="text-sm text-[#65736C] mt-1">{t.mesh.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={onToggleOffline}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
            offlineMode
              ? 'bg-[#FBF4E2] border-[#E8D08F] text-[#7C5A0B]'
              : 'bg-white border-[#E0E4DD] text-[#111C18] hover:bg-[#EFF1ED]'
          }`}
        >
          {offlineMode ? <WifiOff className="w-3.5 h-3.5" /> : <Wifi className="w-3.5 h-3.5 text-[#0E5A36]" />}
          <span>{offlineMode ? t.common.reconnectCloud : t.common.switchToOffline}</span>
        </button>
      </div>

      {/* Mesh Topology + Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8 bg-white border border-[#E0E4DD] rounded-xl p-5 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#E0E4DD]">
            <h2 className="text-sm font-semibold text-[#111C18]">{t.mesh.topologyTitle}</h2>
            <span className="text-xs font-mono text-[#65736C] tabular-nums">
              {offlineMode ? 'UPLINK ISOLATED · BLE / Wi-Fi Direct ACTIVE' : 'CLOUD TLS 1.3 LINKED'}
            </span>
          </div>

          <div className="w-full overflow-x-auto pt-4 flex-1 flex items-center justify-center">
            <svg
              viewBox="0 0 640 310"
              className="w-full max-w-[680px] h-auto"
              role="img"
              aria-label="Bole Hub peer-to-peer mesh relay topology"
            >
              {/* Subtle hub zone ring */}
              <circle
                cx="320"
                cy="168"
                r="138"
                fill="none"
                stroke="#E4E8E1"
                strokeDasharray="4 6"
                strokeWidth="1"
              />

              {/* Mesh edges */}
              {edges.map(([a, b]) => {
                const key = [a.nodeId, b.nodeId].sort().join('__');
                const isActive = activeEdgeKeys.has(key);
                return (
                  <line
                    key={key}
                    x1={a.coords.x}
                    y1={a.coords.y}
                    x2={b.coords.x}
                    y2={b.coords.y}
                    stroke={isActive ? '#0E5A36' : offlineMode ? '#B08416' : '#CBD2C8'}
                    strokeWidth={isActive ? 2.5 : 1.5}
                    strokeDasharray={offlineMode ? '6 4' : undefined}
                  />
                );
              })}

              {/* Nodes */}
              {nodes.map((node) => {
                const isGateway = node.role === 'gateway_tablet';
                return (
                  <g key={node.nodeId}>
                    <rect
                      x={node.coords.x - 62}
                      y={node.coords.y - 26}
                      width="124"
                      height="52"
                      rx="8"
                      fill="#FFFFFF"
                      stroke={isGateway ? '#0E5A36' : '#C6CEC2'}
                      strokeWidth={isGateway ? 1.8 : 1.2}
                    />
                    <text
                      x={node.coords.x}
                      y={node.coords.y - 6}
                      textAnchor="middle"
                      fill="#111C18"
                      fontSize="11"
                      fontFamily="IBM Plex Mono, monospace"
                      fontWeight="600"
                    >
                      {node.nodeId}
                    </text>
                    <text
                      x={node.coords.x}
                      y={node.coords.y + 12}
                      textAnchor="middle"
                      fill="#65736C"
                      fontSize="9.5"
                      fontFamily="Public Sans, sans-serif"
                    >
                      {node.zone}
                    </text>
                    {node.queuedCount > 0 && (
                      <g>
                        <rect
                          x={node.coords.x + 36}
                          y={node.coords.y - 34}
                          width="26"
                          height="18"
                          rx="4"
                          fill="#B08416"
                        />
                        <text
                          x={node.coords.x + 49}
                          y={node.coords.y - 21.5}
                          textAnchor="middle"
                          fill="#FFFFFF"
                          fontSize="10"
                          fontFamily="IBM Plex Mono, monospace"
                          fontWeight="600"
                        >
                          {node.queuedCount}
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Relay Control Panel */}
        <div className="lg:col-span-4 bg-white border border-[#E0E4DD] rounded-xl p-5 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#415049] block">
                {t.mesh.transportLabel}
              </label>
              <div className="grid grid-cols-2 gap-1 p-1 bg-[#EFF1ED] rounded-lg">
                {(['BLE', 'WIFI_DIRECT'] as MeshTransport[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onChangeTransport(mode)}
                    className={`py-1.5 px-2 text-xs font-mono font-medium rounded-md transition-colors cursor-pointer ${
                      transport === mode
                        ? 'bg-white text-[#111C18] shadow-xs'
                        : 'text-[#65736C] hover:text-[#111C18]'
                    }`}
                  >
                    {mode === 'WIFI_DIRECT' ? 'Wi-Fi Direct' : 'BLE 5.3'}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="policy-select" className="text-xs font-medium text-[#415049] block">
                {t.mesh.resolvePolicyLabel}
              </label>
              <select
                id="policy-select"
                value={policy}
                onChange={(e) => onChangePolicy(e.target.value as ResolutionPolicy)}
                className="w-full h-9 px-3 bg-white border border-[#E0E4DD] rounded-lg text-xs text-[#111C18]"
              >
                <option value="last_write_wins">Last-Write-Wins (Timestamp)</option>
                <option value="authority_node">Higher-Authority Gateway Node</option>
                <option value="manual_review">Supervisor Manual Review</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[#E0E4DD] text-xs">
              <div>
                <p className="text-[#65736C]">Queued / Relaying</p>
                <p className="text-xl font-mono font-semibold tabular-nums text-[#B08416] mt-0.5">
                  {queuedCount}
                </p>
              </div>
              <div>
                <p className="text-[#65736C]">Conflicts</p>
                <p className="text-xl font-mono font-semibold tabular-nums text-[#B42318] mt-0.5">
                  {conflictCount}
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={onPropagateHop}
              className="w-full py-2.5 px-4 bg-[#EFF1ED] hover:bg-[#E2E6DF] text-[#111C18] text-xs font-medium rounded-lg transition-colors cursor-pointer"
            >
              {t.mesh.relayHopBtn}
            </button>
            <button
              type="button"
              onClick={onInjectConflict}
              className="w-full py-2.5 px-4 bg-white border border-[#E0E4DD] hover:bg-[#FDF2F1] hover:border-[#F0B4AE] text-[#B42318] text-xs font-medium rounded-lg transition-colors cursor-pointer"
            >
              {t.mesh.injectConflictBtn}
            </button>
            <button
              type="button"
              onClick={onResolveConflicts}
              disabled={conflictCount === 0}
              className="w-full py-2.5 px-4 bg-[#FBF4E2] border border-[#E8D08F] disabled:opacity-45 text-[#7C5A0B] text-xs font-medium rounded-lg transition-colors cursor-pointer"
            >
              {t.mesh.resolveBtn} ({conflictCount})
            </button>
            <button
              type="button"
              onClick={onFlushSync}
              disabled={queuedCount === 0}
              className="w-full py-2.5 px-4 bg-[#0E5A36] hover:bg-[#0A4328] disabled:opacity-45 text-white text-xs font-medium rounded-lg transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{t.mesh.flushSyncBtn}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Local Encrypted Vault Table */}
      <section className="bg-white border border-[#E0E4DD] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E0E4DD] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-[#111C18]">{t.mesh.vaultTitle}</h2>
            <p className="text-xs text-[#65736C] mt-0.5">{t.mesh.vaultSubtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-0.5 bg-[#EFF1ED] rounded-lg">
              {(['all', 'queued', 'conflict', 'synced'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setFilterStatus(status)}
                  className={`px-2.5 py-1 text-xs rounded-md capitalize cursor-pointer ${
                    filterStatus === status
                      ? 'bg-white text-[#111C18] font-medium shadow-xs'
                      : 'text-[#65736C] hover:text-[#111C18]'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 p-0.5 bg-[#EFF1ED] rounded-lg">
              <button
                type="button"
                onClick={() => setInspectMode('cipher')}
                className={`px-2.5 py-1 text-xs rounded-md cursor-pointer ${
                  inspectMode === 'cipher'
                    ? 'bg-white text-[#111C18] font-medium shadow-xs'
                    : 'text-[#65736C]'
                }`}
              >
                {t.mesh.inspectCipher}
              </button>
              <button
                type="button"
                onClick={() => setInspectMode('decoded')}
                className={`px-2.5 py-1 text-xs rounded-md cursor-pointer ${
                  inspectMode === 'decoded'
                    ? 'bg-white text-[#111C18] font-medium shadow-xs'
                    : 'text-[#65736C]'
                }`}
              >
                {t.mesh.inspectDecoded}
              </button>
            </div>
          </div>
        </div>

        {filteredRows.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#65736C]">{t.mesh.emptyVault}</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E0E4DD] bg-[#F6F7F5] text-xs font-medium text-[#65736C]">
                  <th className="py-2.5 px-6">Row ID</th>
                  <th className="py-2.5 px-4">Status / Transport</th>
                  <th className="py-2.5 px-4">Relay Path</th>
                  <th className="py-2.5 px-6">
                    {inspectMode === 'cipher' ? 'AES-256-GCM Ciphertext Envelope' : 'Zero-PII Metadata'}
                  </th>
                  <th className="py-2.5 px-4 text-right">Raw Media</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E0E4DD] text-xs">
                {filteredRows.map((row) => (
                  <tr key={row.rowId} className="hover:bg-[#F6F7F5]/60">
                    <td className="py-3 px-6 font-mono text-[#111C18] whitespace-nowrap">
                      {row.rowId}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`font-medium ${
                          row.syncStatus === 'conflict'
                            ? 'text-[#B42318]'
                            : row.syncStatus === 'synced'
                            ? 'text-[#0E5A36]'
                            : 'text-[#B08416]'
                        }`}
                      >
                        {row.syncStatus.toUpperCase()}
                      </span>
                      <span className="text-[#65736C]"> · {row.transport}</span>
                    </td>
                    <td className="py-3 px-4 font-mono text-[#415049]">
                      {row.decryptedPreview.relayPath.join(' → ')}
                    </td>
                    <td className="py-3 px-6 font-mono text-[#415049] max-w-[340px] truncate">
                      {inspectMode === 'cipher'
                        ? `iv:${row.ivBase64.slice(0, 12)}… ct:${row.ciphertextBase64.slice(0, 32)}… (${row.payloadBytes} B)`
                        : `${row.decryptedPreview.badgeId} · ${row.decryptedPreview.verificationMethod === 'fayda_id' ? 'Fayda ID' : 'Passport'} · ${row.decryptedPreview.action}`}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[#0E5A36]">
                      0 B
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
