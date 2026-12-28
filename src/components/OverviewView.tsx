import { ArrowUpRight } from 'lucide-react';
import { useState } from 'react';
import type { Translations } from '../lib/i18n';
import { BASELINE_HEADCOUNT, MAX_HEADCOUNT } from '../lib/seedData';
import type { Locale, NavSection } from '../types/cams';

interface ScaledDept {
  id: string;
  nameEn: string;
  nameAm: string;
  hubZone: string;
  scaledHeadcount: number;
  presentCount: number;
  onTimeCount: number;
  pendingSyncCount: number;
  exceptionCount: number;
  leadNodeId: string;
}

interface OverviewViewProps {
  locale: Locale;
  t: Translations;
  headcount: number;
  onChangeHeadcount: (val: number) => void;
  departments: ScaledDept[];
  vaultPendingCount: number;
  offlineMode: boolean;
  onNavigate: (section: NavSection) => void;
}

const HERO_IMAGE_PATH = '/src/assets/images/bole_hub_operations_1798483355398.jpg';

export function OverviewView({
  locale,
  t,
  headcount,
  onChangeHeadcount,
  departments,
  vaultPendingCount,
  offlineMode,
  onNavigate,
}: OverviewViewProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const totalPresent = departments.reduce((sum, d) => sum + d.presentCount, 0);
  const attendancePct = headcount > 0 ? ((totalPresent / headcount) * 100).toFixed(1) : '0.0';
  const totalDeptPending = departments.reduce((sum, d) => sum + d.pendingSyncCount, 0);

  return (
    <div className="space-y-8">
      {/* Split Hero Anchor */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 bg-white border border-[#E0E4DD] rounded-xl p-7 flex flex-col justify-between">
          <div className="space-y-4">
            <p className="text-xs font-medium text-[#65736C] tracking-wide">
              {t.overview.kicker}
            </p>
            <h1 className="text-[clamp(1.75rem,3vw,2.5rem)] leading-[1.16] font-semibold tracking-[-0.02em] text-[#111C18] [text-wrap:balance]">
              {t.overview.headline}
            </h1>
            <p className="text-[15px] leading-[1.6] text-[#415049] max-w-[60ch]">
              {t.overview.subhead}
            </p>
          </div>

          <div className="mt-8 pt-6 border-t border-[#E0E4DD] flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('checkin')}
                className="px-5 py-2.5 bg-[#0E5A36] hover:bg-[#0A4328] text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t.common.checkInCta}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('ai')}
                className="px-5 py-2.5 bg-[#EFF1ED] hover:bg-[#E4E7E1] text-[#111C18] text-sm font-medium rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{t.nav.ai}</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>
            <div className="text-xs text-[#65736C] font-mono tabular-nums">
              {offlineMode ? t.common.offline : t.common.online} · ISO 27001 · Proc. 1321/2024
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 relative rounded-xl overflow-hidden border border-[#E0E4DD] min-h-[260px] bg-[#162720]">
          {!heroImgFailed ? (
            <img
              src={HERO_IMAGE_PATH}
              alt="Addis Ababa Bole International Airport apron at sunrise"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#0E5A36] to-[#111C18] p-8 text-white">
              <p className="font-display text-lg font-medium">Addis Ababa Bole Hub Operations</p>
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0D1A14]/80 via-[#0D1A14]/25 to-transparent" />
          <div className="absolute bottom-0 inset-x-0 p-5 text-white flex items-end justify-between gap-4">
            <div>
              <p className="text-xs text-white/80">ADD · Hub Zone Telemetry</p>
              <p className="text-sm font-medium mt-0.5">
                {locale === 'am' ? '6 የስራ ክፍሎች · 5 ነባር ኖዶች' : '6 Hub Divisions · 5 Commodity Nodes'}
              </p>
            </div>
            <span className="font-mono text-xs tabular-nums text-[#F5D77A]">
              863 → 5,000
            </span>
          </div>
        </div>
      </section>

      {/* Full-Width 4-KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 bg-white border border-[#E0E4DD] rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-[#E0E4DD]">
        <div className="p-6">
          <p className="text-xs font-medium text-[#65736C]">{t.overview.kpiHeadcount}</p>
          <p className="text-3xl font-semibold text-[#111C18] font-mono tabular-nums mt-2">
            {headcount.toLocaleString()}
          </p>
          <p className="text-xs text-[#65736C] mt-1.5">{t.common.baselineNote}</p>
        </div>
        <div className="p-6">
          <p className="text-xs font-medium text-[#65736C]">{t.overview.kpiAttendance}</p>
          <p className="text-3xl font-semibold text-[#0E5A36] font-mono tabular-nums mt-2">
            {attendancePct}%
          </p>
          <p className="text-xs text-[#65736C] mt-1.5 tabular-nums">
            {totalPresent.toLocaleString()} / {headcount.toLocaleString()} {t.common.employees}
          </p>
        </div>
        <div className="p-6">
          <p className="text-xs font-medium text-[#65736C]">{t.overview.kpiZeroPii}</p>
          <p className="text-3xl font-semibold text-[#111C18] font-mono tabular-nums mt-2">
            0 B
          </p>
          <p className="text-xs text-[#65736C] mt-1.5">{t.overview.zeroPiiSub}</p>
        </div>
        <div className="p-6">
          <p className="text-xs font-medium text-[#65736C]">{t.overview.kpiMeshQueue}</p>
          <p className={`text-3xl font-semibold font-mono tabular-nums mt-2 ${vaultPendingCount > 0 ? 'text-[#B08416]' : 'text-[#111C18]'}`}>
            {vaultPendingCount}
          </p>
          <p className="text-xs text-[#65736C] mt-1.5">
            {vaultPendingCount > 0 ? t.overview.meshPending : t.overview.meshClean}
          </p>
        </div>
      </section>

      {/* Scalability Slider Control */}
      <section className="bg-white border border-[#E0E4DD] rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1 max-w-md">
          <h2 className="text-sm font-semibold text-[#111C18]">{t.common.scaleLabel}</h2>
          <p className="text-xs text-[#65736C]">
            {locale === 'am'
              ? 'የሰራተኛውን ብዛት በማስተካከል የመገኘት፣ የሜሽ ወረፋ እና የSaaS ዋጋን በቀጥታ ይመልከቱ።'
              : 'Slide from the 863-employee pilot baseline up to 5,000 staff to model hub load, sync queues, and commercial licensing.'}
          </p>
        </div>
        <div className="flex-1 max-w-xl flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs font-mono tabular-nums text-[#415049]">
            <span>{BASELINE_HEADCOUNT}</span>
            <span className="text-[#0E5A36] font-semibold">
              {headcount.toLocaleString()} {t.common.employees}
            </span>
            <span>{MAX_HEADCOUNT.toLocaleString()}</span>
          </div>
          <input
            type="range"
            min={BASELINE_HEADCOUNT}
            max={MAX_HEADCOUNT}
            step={1}
            value={headcount}
            aria-label={t.common.scaleLabel}
            onChange={(e) => onChangeHeadcount(Number(e.target.value))}
            className="cams-slider w-full"
          />
          <div className="flex items-center gap-2 pt-1">
            {[863, 1500, 2500, 5000].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => onChangeHeadcount(preset)}
                className={`px-2.5 py-1 text-xs font-mono tabular-nums rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  headcount === preset
                    ? 'bg-[#0E5A36] text-white'
                    : 'bg-[#EFF1ED] text-[#415049] hover:text-[#111C18]'
                }`}
              >
                {preset.toLocaleString()}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 4-Layer Zero-Trust Architecture */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-[#111C18]">{t.overview.archTitle}</h2>
            <p className="text-sm text-[#65736C] mt-0.5">{t.overview.archSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('security')}
            className="text-xs font-medium text-[#0E5A36] hover:underline whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
          >
            {t.nav.security} →
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {t.overview.layers.map((layer) => (
            <div
              key={layer.num}
              className="bg-white border border-[#E0E4DD] rounded-xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-semibold text-[#0E5A36]">{layer.num}.</span>
                  <span className="text-[#65736C]">{layer.spec}</span>
                </div>
                <h3 className="text-[15px] font-semibold text-[#111C18]">{layer.title}</h3>
                <p className="text-xs leading-[1.6] text-[#415049]">{layer.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Division Staffing Table */}
      <section className="bg-white border border-[#E0E4DD] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E0E4DD] flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[15px] font-semibold text-[#111C18]">{t.overview.deptTableTitle}</h2>
          <span className="text-xs font-mono tabular-nums text-[#65736C]">
            {locale === 'am' ? 'ጠቅላላ በወረፋ' : 'Hub backlog'}: {totalDeptPending + vaultPendingCount}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E0E4DD] bg-[#F6F7F5] text-xs font-medium text-[#65736C]">
                <th className="py-3 px-6">{t.overview.deptCol}</th>
                <th className="py-3 px-4">{t.overview.zoneCol}</th>
                <th className="py-3 px-4 text-right">{t.overview.headcountCol}</th>
                <th className="py-3 px-4 text-right">{t.overview.presentCol}</th>
                <th className="py-3 px-4 text-right">{t.overview.onTimeCol}</th>
                <th className="py-3 px-4 text-right">{t.overview.meshCol}</th>
                <th className="py-3 px-6 text-right">{t.overview.exceptionsCol}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E0E4DD] text-sm">
              {departments.map((dept) => {
                const onTimePct =
                  dept.presentCount > 0
                    ? Math.round((dept.onTimeCount / dept.presentCount) * 100)
                    : 0;
                return (
                  <tr key={dept.id} className="hover:bg-[#F6F7F5]/70 transition-colors">
                    <td className="py-3.5 px-6 font-medium text-[#111C18]">
                      {locale === 'am' ? dept.nameAm : dept.nameEn}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#65736C]">{dept.hubZone}</td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#111C18]">
                      {dept.scaledHeadcount.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#0E5A36]">
                      {dept.presentCount.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#415049]">
                      {onTimePct}%
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#B08416]">
                      {dept.pendingSyncCount}
                    </td>
                    <td className="py-3.5 px-6 text-right font-mono tabular-nums text-[#B42318]">
                      {dept.exceptionCount}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
