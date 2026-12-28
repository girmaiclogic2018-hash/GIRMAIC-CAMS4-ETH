import { AlertTriangle, CheckCircle2, Download, ShieldAlert } from 'lucide-react';
import { truncateHash } from '../lib/crypto';
import type { Translations } from '../lib/i18n';
import type { AuditLogBlock, Locale, NodeIdentity, VerificationResult } from '../types/cams';

interface SecurityAuditViewProps {
  locale: Locale;
  t: Translations;
  auditChain: AuditLogBlock[];
  nodes: NodeIdentity[];
  verification: VerificationResult | null;
  onVerifyChain: () => void;
  onSimulateTamper: () => void;
  onRestoreChain: () => void;
  onExportJson: () => void;
}

export function SecurityAuditView({
  locale,
  t,
  auditChain,
  nodes,
  verification,
  onVerifyChain,
  onSimulateTamper,
  onRestoreChain,
  onExportJson,
}: SecurityAuditViewProps) {
  const hasTamper = auditChain.some((b) => b.tampered);

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#111C18] tracking-[-0.02em]">
            {t.security.title}
          </h1>
          <p className="text-sm text-[#65736C] mt-1">{t.security.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onVerifyChain}
            className="px-4 py-2 bg-[#0E5A36] hover:bg-[#0A4328] text-white text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.security.verifyChainBtn}
          </button>
          {!hasTamper ? (
            <button
              type="button"
              onClick={onSimulateTamper}
              className="px-4 py-2 bg-white border border-[#E0E4DD] hover:bg-[#FDF2F1] hover:border-[#F0B4AE] text-[#B42318] text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.security.tamperBtn}
            </button>
          ) : (
            <button
              type="button"
              onClick={onRestoreChain}
              className="px-4 py-2 bg-[#FBF4E2] border border-[#E8D08F] text-[#7C5A0B] text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.security.restoreBtn}
            </button>
          )}
          <button
            type="button"
            onClick={onExportJson}
            className="px-4 py-2 bg-[#EFF1ED] hover:bg-[#E2E6DF] text-[#111C18] text-xs font-medium rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{t.common.exportJson}</span>
          </button>
        </div>
      </div>

      {/* Verification Status Banner */}
      {verification && (
        <div
          className={`border rounded-xl px-5 py-4 flex flex-wrap items-center justify-between gap-3 text-sm ${
            verification.valid
              ? 'bg-[#EBF4EE] border-[#BDD9C6] text-[#0E5A36]'
              : 'bg-[#FDF2F1] border-[#F0B4AE] text-[#B42318]'
          }`}
        >
          <div className="flex items-center gap-2.5 font-medium">
            {verification.valid ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <ShieldAlert className="w-4 h-4 shrink-0" />
            )}
            <span>
              {verification.valid
                ? `${t.security.chainValid} (${verification.checkedBlocks} blocks verified end-to-end)`
                : `${t.security.chainBroken} at block #${verification.brokenIndex}`}
            </span>
          </div>
          <span className="text-xs font-mono tabular-nums opacity-80">
            {new Date(verification.verifiedAtIso).toLocaleTimeString()}
          </span>
        </div>
      )}

      {/* Immutable Audit Chain Table */}
      <section className="bg-white border border-[#E0E4DD] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E0E4DD] flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#111C18]">{t.security.ledgerTitle}</h2>
          <span className="text-xs font-mono tabular-nums text-[#65736C]">
            {auditChain.length} SHA-256 blocks
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E0E4DD] bg-[#F6F7F5] text-xs font-medium text-[#65736C]">
                <th className="py-2.5 px-6">{t.security.colBlock}</th>
                <th className="py-2.5 px-4">{t.security.colEvent}</th>
                <th className="py-2.5 px-4">{t.security.colNode}</th>
                <th className="py-2.5 px-4">{t.security.colCompliance}</th>
                <th className="py-2.5 px-6">{t.security.colHash}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E0E4DD] text-xs">
              {[...auditChain].reverse().map((block) => (
                <tr
                  key={block.blockId}
                  className={block.tampered ? 'bg-[#FDF2F1]' : 'hover:bg-[#F6F7F5]/60'}
                >
                  <td className="py-3.5 px-6 font-mono whitespace-nowrap align-top">
                    <div className="flex items-center gap-1.5 text-[#111C18] font-medium">
                      {block.tampered && (
                        <AlertTriangle className="w-3.5 h-3.5 text-[#B42318] shrink-0" />
                      )}
                      <span>{block.blockId}</span>
                    </div>
                    <p className="text-[11px] text-[#65736C] mt-0.5 tabular-nums">
                      {new Date(block.timestampIso).toLocaleTimeString()}
                    </p>
                  </td>
                  <td className="py-3.5 px-4 align-top max-w-[300px]">
                    <p className="font-mono font-medium text-[#111C18]">{block.eventType}</p>
                    <p className="text-[#415049] mt-0.5 leading-relaxed">{block.summary}</p>
                    {block.badgeId && (
                      <p className="text-[11px] text-[#65736C] font-mono mt-1">
                        {block.badgeId} · {block.verificationMethod ?? 'system'}
                      </p>
                    )}
                  </td>
                  <td className="py-3.5 px-4 align-top font-mono whitespace-nowrap">
                    <p className="text-[#111C18]">{block.actorNodeId}</p>
                    <p className="text-[11px] text-[#65736C] mt-0.5">
                      {block.signatureAlgorithm} · {truncateHash(block.nodeSignature, 8, 4)}
                    </p>
                  </td>
                  <td className="py-3.5 px-4 align-top text-[#415049] max-w-[200px]">
                    {block.complianceRef}
                  </td>
                  <td className="py-3.5 px-6 align-top font-mono whitespace-nowrap">
                    <p className="text-[#111C18]">{truncateHash(block.currentHash, 10, 8)}</p>
                    <p className="text-[11px] text-[#65736C] mt-0.5">
                      prev: {truncateHash(block.prevHash, 8, 4)}
                    </p>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Node Registry */}
      <section className="bg-white border border-[#E0E4DD] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E0E4DD]">
          <h2 className="text-sm font-semibold text-[#111C18]">{t.security.nodesTitle}</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E0E4DD] bg-[#F6F7F5] text-xs font-medium text-[#65736C]">
                <th className="py-2.5 px-6">Node ID</th>
                <th className="py-2.5 px-4">Location</th>
                <th className="py-2.5 px-4">Commodity Device</th>
                <th className="py-2.5 px-4">Signing Algorithm</th>
                <th className="py-2.5 px-6">Public Key Fingerprint</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E0E4DD] text-xs">
              {nodes.map((node) => (
                <tr key={node.nodeId} className="hover:bg-[#F6F7F5]/60">
                  <td className="py-3 px-6 font-mono font-medium text-[#111C18]">{node.nodeId}</td>
                  <td className="py-3 px-4 text-[#415049]">
                    {locale === 'am' ? node.labelAm : node.labelEn}
                  </td>
                  <td className="py-3 px-4 text-[#65736C]">{node.deviceModel}</td>
                  <td className="py-3 px-4 font-mono text-[#0E5A36]">{node.algorithm}</td>
                  <td className="py-3 px-6 font-mono text-[#415049]">
                    {node.publicKeyFingerprint}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
