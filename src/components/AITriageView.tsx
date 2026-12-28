import { Check, Copy, Sparkles } from 'lucide-react';
import { useState } from 'react';
import type { Translations } from '../lib/i18n';
import type {
  AIExecutiveSummaryResponse,
  AIReconciliationResponse,
  AITriageResponse,
  AttendanceException,
  Locale,
} from '../types/cams';

interface AITriageViewProps {
  locale: Locale;
  t: Translations;
  exceptions: AttendanceException[];
  triage: AITriageResponse | null;
  reconciliation: AIReconciliationResponse | null;
  summary: AIExecutiveSummaryResponse | null;
  loadingAction: 'triage' | 'reconcile' | 'summary' | null;
  error: string | null;
  onRunTriage: () => void;
  onRunReconcile: () => void;
  onRunSummary: () => void;
  onToggleResolveException: (id: string) => void;
}

export function AITriageView({
  locale,
  t,
  exceptions,
  triage,
  reconciliation,
  summary,
  loadingAction,
  error,
  onRunTriage,
  onRunReconcile,
  onRunSummary,
  onToggleResolveException,
}: AITriageViewProps) {
  const [copied, setCopied] = useState(false);

  const handleCopySummary = async () => {
    if (!summary) return;
    const text = [
      summary.headline,
      '',
      ...summary.summaryParagraphs,
      '',
      'Key Priorities:',
      ...summary.keyPriorities.map((p, i) => `${i + 1}. ${p}`),
      '',
      `Compliance Posture: ${summary.compliancePosture}`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard may be blocked in restricted iframes
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#111C18] tracking-[-0.02em]">
            {t.ai.title}
          </h1>
          <p className="text-sm text-[#65736C] mt-1">{t.ai.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={loadingAction !== null}
            onClick={onRunTriage}
            className="px-4 py-2 bg-[#0E5A36] hover:bg-[#0A4328] disabled:opacity-60 text-white text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {loadingAction === 'triage' ? t.common.loading : t.ai.triageBtn}
          </button>
          <button
            type="button"
            disabled={loadingAction !== null}
            onClick={onRunReconcile}
            className="px-4 py-2 bg-white border border-[#E0E4DD] hover:bg-[#EFF1ED] disabled:opacity-60 text-[#111C18] text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {loadingAction === 'reconcile' ? t.common.loading : t.ai.reconcileBtn}
          </button>
          <button
            type="button"
            disabled={loadingAction !== null}
            onClick={onRunSummary}
            className="px-4 py-2 bg-[#EFF1ED] hover:bg-[#E2E6DF] disabled:opacity-60 text-[#111C18] text-xs font-medium rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#B08416]" />
            <span>{loadingAction === 'summary' ? t.common.loading : t.ai.summaryBtn}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-[#FDF2F1] border border-[#F0B4AE] text-[#B42318] rounded-xl px-5 py-3.5 text-sm flex flex-wrap items-center justify-between gap-3">
          <span>{error}</span>
          <button
            type="button"
            onClick={onRunSummary}
            className="text-xs font-medium underline cursor-pointer whitespace-nowrap"
          >
            {t.common.retry}
          </button>
        </div>
      )}

      {/* Executive Summary Output */}
      {summary && (
        <section className="bg-white border border-[#E0E4DD] rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#E0E4DD]">
            <div>
              <p className="text-xs font-medium text-[#65736C]">
                {t.ai.summaryOutputTitle} · {summary.model} · {summary.language.toUpperCase()}
              </p>
              <h2 className="text-lg font-semibold text-[#111C18] mt-1">{summary.headline}</h2>
            </div>
            <button
              type="button"
              onClick={handleCopySummary}
              className="px-3 py-1.5 bg-[#EFF1ED] hover:bg-[#E2E6DF] text-[#111C18] text-xs font-medium rounded-md inline-flex items-center gap-1.5 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[#0E5A36]" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? t.ai.copied : t.ai.copyReport}</span>
            </button>
          </div>

          <div className="space-y-3 text-sm leading-[1.65] text-[#415049]">
            {summary.summaryParagraphs.map((para, i) => (
              <p key={i}>{para}</p>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-3 border-t border-[#E0E4DD]">
            <div>
              <h3 className="text-xs font-semibold text-[#111C18] mb-2">
                {locale === 'am' ? 'ዋና ዋና ቅድሚያዎች' : 'Key Operational Priorities'}
              </h3>
              <ul className="space-y-1.5 text-xs text-[#415049]">
                {summary.keyPriorities.map((item, idx) => (
                  <li key={idx} className="flex gap-2">
                    <span className="font-mono text-[#0E5A36] shrink-0">0{idx + 1}.</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="text-xs font-semibold text-[#111C18] mb-2">
                {locale === 'am' ? 'የህግ እና ደህንነት አቋም' : 'Compliance & Zero-PII Posture'}
              </h3>
              <p className="text-xs leading-[1.6] text-[#415049]">{summary.compliancePosture}</p>
            </div>
          </div>
        </section>
      )}

      {/* Triage & Reconciliation Results */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-[#E0E4DD] rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-[#E0E4DD] pb-3">
            <h2 className="text-sm font-semibold text-[#111C18]">{t.ai.triageOutputTitle}</h2>
            {triage && (
              <span className="text-xs font-mono text-[#65736C]">
                Risk: {triage.overallRiskLevel.toUpperCase()}
              </span>
            )}
          </div>

          {loadingAction === 'triage' ? (
            <div className="space-y-3 py-4 animate-pulse">
              <div className="h-4 bg-[#EFF1ED] rounded w-3/4" />
              <div className="h-16 bg-[#EFF1ED] rounded" />
              <div className="h-16 bg-[#EFF1ED] rounded" />
            </div>
          ) : triage ? (
            <div className="space-y-4">
              <p className="text-xs leading-[1.6] text-[#415049]">{triage.executiveNote}</p>
              <div className="divide-y divide-[#E0E4DD]">
                {triage.items.map((item) => (
                  <div key={item.exceptionId} className="py-3 space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono font-medium text-[#111C18]">
                        {item.exceptionId}
                      </span>
                      <span
                        className={`font-mono font-medium ${
                          item.priority === 'critical'
                            ? 'text-[#B42318]'
                            : item.priority === 'elevated'
                            ? 'text-[#B08416]'
                            : 'text-[#0E5A36]'
                        }`}
                      >
                        {item.priority.toUpperCase()}
                      </span>
                    </div>
                    <p className="text-xs text-[#415049]">{item.rootCause}</p>
                    <p className="text-xs text-[#0E5A36]">{item.recommendedAction}</p>
                    <p className="text-[11px] text-[#65736C]">{item.complianceNote}</p>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-xs text-[#65736C] py-6">{t.ai.noOutputYet}</p>
          )}
        </section>

        <section className="bg-white border border-[#E0E4DD] rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-[#E0E4DD] pb-3">
            <h2 className="text-sm font-semibold text-[#111C18]">{t.ai.reconcileOutputTitle}</h2>
            {reconciliation && (
              <span className="text-xs font-mono tabular-nums text-[#0E5A36]">
                {reconciliation.reconciliationScorePct}% reconciled
              </span>
            )}
          </div>

          {loadingAction === 'reconcile' ? (
            <div className="space-y-3 py-4 animate-pulse">
              <div className="h-4 bg-[#EFF1ED] rounded w-2/3" />
              <div className="h-14 bg-[#EFF1ED] rounded" />
              <div className="h-14 bg-[#EFF1ED] rounded" />
            </div>
          ) : reconciliation ? (
            <div className="space-y-4">
              <p className="text-xs leading-[1.6] text-[#415049]">{reconciliation.summary}</p>
              <div className="divide-y divide-[#E0E4DD]">
                {reconciliation.departmentFindings.map((finding, idx) => (
                  <div key={idx} className="py-2.5 space-y-0.5 text-xs">
                    <p className="font-semibold text-[#111C18]">{finding.department}</p>
                    <p className="text-[#415049]">{finding.varianceNote}</p>
                    <p className="text-[#0E5A36]">{finding.action}</p>
                  </div>
                ))}
              </div>
              <p className="text-xs text-[#65736C] pt-2 border-t border-[#E0E4DD]">
                {reconciliation.meshClearanceForecast}
              </p>
            </div>
          ) : (
            <p className="text-xs text-[#65736C] py-6">{t.ai.noOutputYet}</p>
          )}
        </section>
      </div>

      {/* Active Exceptions Queue */}
      <section className="bg-white border border-[#E0E4DD] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E0E4DD] flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#111C18]">{t.ai.exceptionsTitle}</h2>
          <span className="text-xs font-mono tabular-nums text-[#65736C]">
            {exceptions.filter((e) => !e.resolved).length} open
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E0E4DD] bg-[#F6F7F5] text-xs font-medium text-[#65736C]">
                <th className="py-2.5 px-6">ID</th>
                <th className="py-2.5 px-4">Badge / Node</th>
                <th className="py-2.5 px-4">Type / Severity</th>
                <th className="py-2.5 px-4">Details</th>
                <th className="py-2.5 px-6 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E0E4DD] text-xs">
              {exceptions.map((exc) => (
                <tr key={exc.id} className={exc.resolved ? 'opacity-55' : 'hover:bg-[#F6F7F5]/60'}>
                  <td className="py-3 px-6 font-mono text-[#111C18] whitespace-nowrap">{exc.id}</td>
                  <td className="py-3 px-4 font-mono text-[#415049] whitespace-nowrap">
                    {exc.badgeId} · {exc.nodeId}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <span
                      className={`font-medium ${
                        exc.severity === 'high'
                          ? 'text-[#B42318]'
                          : exc.severity === 'medium'
                          ? 'text-[#B08416]'
                          : 'text-[#65736C]'
                      }`}
                    >
                      {exc.severity.toUpperCase()}
                    </span>
                    <span className="text-[#65736C]"> · {exc.type.replace(/_/g, ' ')}</span>
                  </td>
                  <td className="py-3 px-4 text-[#415049] max-w-[340px]">
                    {locale === 'am' ? exc.detailAm : exc.detailEn}
                  </td>
                  <td className="py-3 px-6 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onToggleResolveException(exc.id)}
                      className="text-xs font-medium text-[#0E5A36] hover:underline cursor-pointer"
                    >
                      {exc.resolved
                        ? locale === 'am'
                          ? 'እንደገና ክፈት'
                          : 'Reopen'
                        : locale === 'am'
                        ? 'ተፈቷል ምልክት'
                        : 'Mark Resolved'}
                    </button>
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
