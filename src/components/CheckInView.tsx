import { Check, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { truncateHash } from '../lib/crypto';
import type { Translations } from '../lib/i18n';
import { SAMPLE_EMPLOYEES } from '../lib/seedData';
import type {
  EncryptedVaultRow,
  Locale,
  NodeIdentity,
  VerificationMethod,
} from '../types/cams';

interface CheckInViewProps {
  locale: Locale;
  t: Translations;
  nodes: NodeIdentity[];
  offlineMode: boolean;
  onPerformCheckIn: (params: {
    badgeId: string;
    method: VerificationMethod;
    docReference: string;
    action: 'check_in' | 'check_out';
    nodeId: string;
  }) => Promise<{
    row: EncryptedVaultRow;
    rawBytesBeforePurge: number;
    rawBytesAfterPurge: 0;
  }>;
}

const DEVICE_IMAGE_PATH = '/src/assets/images/commodity_tablet_node_1798483356428.jpg';

export function CheckInView({
  locale,
  t,
  nodes,
  offlineMode,
  onPerformCheckIn,
}: CheckInViewProps) {
  const [badgeId, setBadgeId] = useState(SAMPLE_EMPLOYEES[0].badgeId);
  const [method, setMethod] = useState<VerificationMethod>('fayda_id');
  const [docReference, setDocReference] = useState('4829-1904-7731');
  const [action, setAction] = useState<'check_in' | 'check_out'>('check_in');
  const [nodeId, setNodeId] = useState(nodes[0]?.nodeId ?? 'ADD-NODE-01');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState(false);
  const [receipt, setReceipt] = useState<{
    row: EncryptedVaultRow;
    rawBytesBeforePurge: number;
    rawBytesAfterPurge: 0;
  } | null>(null);

  const selectedEmployee =
    SAMPLE_EMPLOYEES.find((e) => e.badgeId === badgeId) ?? SAMPLE_EMPLOYEES[0];

  const handleMethodChange = (next: VerificationMethod) => {
    setMethod(next);
    setError(null);
    if (next === 'fayda_id') {
      setDocReference('4829-1904-7731');
    } else {
      setDocReference('EP4829104');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = docReference.trim();
    if (method === 'fayda_id' && cleaned.replace(/[^0-9]/g, '').length < 8) {
      setError(
        locale === 'am'
          ? 'እባክዎ ትክክለኛ የሙከራ ፋይዳ ቁጥር ያስገቡ (ቢያንስ 8 አሃዞች)።'
          : 'Enter a demo Fayda FAN/FIN with at least 8 digits.'
      );
      return;
    }
    if (method === 'passport' && cleaned.length < 6) {
      setError(
        locale === 'am'
          ? 'እባክዎ ትክክለኛ የሙከራ ፓስፖርት ቁጥር ያስገቡ።'
          : 'Enter a demo Passport number (at least 6 characters).'
      );
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      const result = await onPerformCheckIn({
        badgeId,
        method,
        docReference: cleaned,
        action,
        nodeId,
      });
      setReceipt(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Check-in failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-semibold text-[#111C18] tracking-[-0.02em]">
            {t.checkin.title}
          </h1>
          <p className="text-sm text-[#65736C] mt-1">{t.checkin.subtitle}</p>
        </div>
        <span className="text-xs font-mono text-[#65736C]">
          {offlineMode ? t.common.offline : t.common.online}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Check-In Form Panel */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 bg-white border border-[#E0E4DD] rounded-xl p-6 space-y-6"
        >
          {/* Verification Method Segmented Control */}
          <div className="space-y-2">
            <label className="text-xs font-medium text-[#415049] block">
              {t.checkin.methodLabel}
            </label>
            <div className="grid grid-cols-2 gap-1 p-1 bg-[#EFF1ED] rounded-lg">
              <button
                type="button"
                onClick={() => handleMethodChange('fayda_id')}
                className={`py-2 px-3 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  method === 'fayda_id'
                    ? 'bg-white text-[#111C18] shadow-xs'
                    : 'text-[#65736C] hover:text-[#111C18]'
                }`}
              >
                {t.checkin.faydaLabel}
              </button>
              <button
                type="button"
                onClick={() => handleMethodChange('passport')}
                className={`py-2 px-3 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  method === 'passport'
                    ? 'bg-white text-[#111C18] shadow-xs'
                    : 'text-[#65736C] hover:text-[#111C18]'
                }`}
              >
                {t.checkin.passportLabel}
              </button>
            </div>
          </div>

          {/* Employee Badge & Document Reference */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="badge-select" className="text-xs font-medium text-[#415049] block">
                {t.checkin.badgeLabel}
              </label>
              <select
                id="badge-select"
                value={badgeId}
                onChange={(e) => setBadgeId(e.target.value)}
                className="w-full h-10 px-3 bg-white border border-[#E0E4DD] rounded-lg text-sm font-mono text-[#111C18]"
              >
                {SAMPLE_EMPLOYEES.map((emp) => (
                  <option key={emp.badgeId} value={emp.badgeId}>
                    {emp.badgeId} · {emp.roleCode}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="doc-input" className="text-xs font-medium text-[#415049] block">
                {method === 'fayda_id' ? t.checkin.faydaLabel : t.checkin.passportLabel}
              </label>
              <input
                id="doc-input"
                type="text"
                value={docReference}
                onChange={(e) => setDocReference(e.target.value)}
                placeholder={
                  method === 'fayda_id'
                    ? t.checkin.faydaPlaceholder
                    : t.checkin.passportPlaceholder
                }
                className="w-full h-10 px-3 bg-white border border-[#E0E4DD] rounded-lg text-sm font-mono text-[#111C18]"
              />
            </div>
          </div>

          {/* Node & Action */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="node-select" className="text-xs font-medium text-[#415049] block">
                {t.checkin.nodeLabel}
              </label>
              <select
                id="node-select"
                value={nodeId}
                onChange={(e) => setNodeId(e.target.value)}
                className="w-full h-10 px-3 bg-white border border-[#E0E4DD] rounded-lg text-sm text-[#111C18]"
              >
                {nodes.map((node) => (
                  <option key={node.nodeId} value={node.nodeId}>
                    {node.nodeId} — {locale === 'am' ? node.labelAm : node.labelEn}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#415049] block">
                {t.checkin.actionLabel}
              </label>
              <div className="grid grid-cols-2 gap-1 p-1 bg-[#EFF1ED] rounded-lg h-10">
                <button
                  type="button"
                  onClick={() => setAction('check_in')}
                  className={`text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    action === 'check_in'
                      ? 'bg-white text-[#0E5A36] shadow-xs'
                      : 'text-[#65736C] hover:text-[#111C18]'
                  }`}
                >
                  {t.checkin.checkInAction}
                </button>
                <button
                  type="button"
                  onClick={() => setAction('check_out')}
                  className={`text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    action === 'check_out'
                      ? 'bg-white text-[#111C18] shadow-xs'
                      : 'text-[#65736C] hover:text-[#111C18]'
                  }`}
                >
                  {t.checkin.checkOutAction}
                </button>
              </div>
            </div>
          </div>

          <div className="bg-[#F6F7F5] border border-[#E0E4DD] rounded-lg p-4 flex items-start gap-3">
            <ShieldCheck className="w-4 h-4 text-[#0E5A36] mt-0.5 shrink-0" />
            <p className="text-xs leading-[1.6] text-[#415049]">{t.checkin.zeroNotice}</p>
          </div>

          {error && (
            <p className="text-xs text-[#B42318] bg-[#FDF2F1] border border-[#F5C6C2] rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <div className="text-xs text-[#65736C] font-mono">
              {selectedEmployee.shift} · {selectedEmployee.roleCode}
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 bg-[#0E5A36] hover:bg-[#0A4328] disabled:opacity-60 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {submitting ? t.checkin.verifying : t.checkin.verifyButton}
            </button>
          </div>
        </form>

        {/* Right Side: Hardware Visual + Cryptographic Receipt */}
        <div className="lg:col-span-5 flex flex-col gap-5">
          <div className="relative rounded-xl overflow-hidden border border-[#E0E4DD] aspect-[4/3] bg-[#EFF1ED]">
            {!imgFailed ? (
              <img
                src={DEVICE_IMAGE_PATH}
                alt="Commodity smartphone and ruggedized tablet used for Zero-Hardware check-in"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-[#EFF1ED] text-[#415049] text-sm">
                Zero-Hardware Commodity Devices
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#111C18]/70 via-transparent to-transparent" />
            <p className="absolute bottom-3 left-4 right-4 text-xs text-white font-medium">
              {t.checkin.deviceLabel}
            </p>
          </div>

          {receipt && (
            <div className="bg-white border border-[#E0E4DD] rounded-xl p-5 space-y-3">
              <div className="flex items-center gap-2 text-[#0E5A36]">
                <Check className="w-4 h-4 shrink-0" />
                <h2 className="text-sm font-semibold">{t.checkin.receiptTitle}</h2>
              </div>

              <dl className="divide-y divide-[#E0E4DD] text-xs">
                <div className="py-2 flex items-center justify-between gap-2">
                  <dt className="text-[#65736C]">{t.checkin.rawCaptured}</dt>
                  <dd className="font-mono tabular-nums text-[#415049]">
                    {receipt.rawBytesBeforePurge} bytes (in-memory)
                  </dd>
                </div>
                <div className="py-2 flex items-center justify-between gap-2">
                  <dt className="text-[#65736C]">{t.checkin.rawStored}</dt>
                  <dd className="font-mono tabular-nums font-semibold text-[#0E5A36]">
                    {receipt.rawBytesAfterPurge} bytes
                  </dd>
                </div>
                <div className="py-2 flex items-center justify-between gap-2">
                  <dt className="text-[#65736C]">{t.checkin.vectorDigest}</dt>
                  <dd className="font-mono text-[#111C18]">
                    {truncateHash(receipt.row.decryptedPreview.vectorHash, 14, 8)}
                  </dd>
                </div>
                <div className="py-2 flex items-center justify-between gap-2">
                  <dt className="text-[#65736C]">{t.checkin.signatureLabel}</dt>
                  <dd className="font-mono text-[#111C18]">
                    {receipt.row.decryptedPreview.signatureAlgorithm} ·{' '}
                    {truncateHash(receipt.row.decryptedPreview.nodeSignature, 10, 6)}
                  </dd>
                </div>
                <div className="py-2 flex items-center justify-between gap-2">
                  <dt className="text-[#65736C]">{t.checkin.destinationLabel}</dt>
                  <dd className="text-right font-medium text-[#111C18]">
                    {receipt.row.syncStatus === 'queued'
                      ? t.checkin.queuedDest
                      : t.checkin.cloudDest}
                  </dd>
                </div>
              </dl>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
