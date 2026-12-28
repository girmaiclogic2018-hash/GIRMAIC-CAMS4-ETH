import { useState } from 'react';
import type { Translations } from '../lib/i18n';
import {
  BASELINE_HEADCOUNT,
  EMPLOYEES_PER_LEGACY_TERMINAL,
  LEGACY_BIOMETRIC_TERMINAL_COST_USD,
  MAX_HEADCOUNT,
  PRICING_TIERS,
  USD_TO_ETB_RATE,
} from '../lib/seedData';
import type { CurrencyCode, Locale, PricingTierId } from '../types/cams';

interface PricingEstimatorViewProps {
  locale: Locale;
  t: Translations;
  headcount: number;
  onChangeHeadcount: (val: number) => void;
}

export function PricingEstimatorView({
  locale,
  t,
  headcount,
  onChangeHeadcount,
}: PricingEstimatorViewProps) {
  const [selectedTier, setSelectedTier] = useState<PricingTierId>('enterprise');
  const [billing, setBilling] = useState<'monthly' | 'annual'>('annual');
  const [currency, setCurrency] = useState<CurrencyCode>('USD');

  const tier = PRICING_TIERS.find((p) => p.id === selectedTier) ?? PRICING_TIERS[1];
  const discountFactor = billing === 'annual' ? 0.85 : 1;
  const volumeFactor = headcount >= 3000 ? 0.88 : headcount >= 1500 ? 0.94 : 1;

  const effectiveSeatUsd = tier.pricePerSeatMonthlyUsd * discountFactor * volumeFactor;
  const monthlyUsd = headcount * effectiveSeatUsd;
  const annualUsd = monthlyUsd * 12;

  const terminalsAvoided = Math.ceil(headcount / EMPLOYEES_PER_LEGACY_TERMINAL);
  const capexSavedUsd = terminalsAvoided * LEGACY_BIOMETRIC_TERMINAL_COST_USD;

  const formatMoney = (usdAmount: number, decimals = 0) => {
    const val = currency === 'ETB' ? usdAmount * USD_TO_ETB_RATE : usdAmount;
    if (currency === 'ETB') {
      return `ETB ${val.toLocaleString(undefined, {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      })}`;
    }
    return `$${val.toLocaleString(undefined, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    })}`;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#111C18] tracking-[-0.02em]">
            {t.pricing.title}
          </h1>
          <p className="text-sm text-[#65736C] mt-1">{t.pricing.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-[#EFF1ED] rounded-lg">
            <button
              type="button"
              onClick={() => setBilling('monthly')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                billing === 'monthly'
                  ? 'bg-white text-[#111C18] shadow-xs'
                  : 'text-[#65736C]'
              }`}
            >
              {t.pricing.monthly}
            </button>
            <button
              type="button"
              onClick={() => setBilling('annual')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                billing === 'annual'
                  ? 'bg-white text-[#0E5A36] shadow-xs'
                  : 'text-[#65736C]'
              }`}
            >
              {t.pricing.annual}
            </button>
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#EFF1ED] rounded-lg">
            {(['USD', 'ETB'] as CurrencyCode[]).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setCurrency(code)}
                className={`px-3 py-1.5 text-xs font-mono font-medium rounded-md cursor-pointer ${
                  currency === code
                    ? 'bg-white text-[#111C18] shadow-xs'
                    : 'text-[#65736C]'
                }`}
              >
                {code}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Seat Slider + Live Summary Strip */}
      <section className="bg-white border border-[#E0E4DD] rounded-xl p-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-medium text-[#65736C]">{t.pricing.seatsLabel}</p>
            <p className="text-2xl font-mono font-semibold tabular-nums text-[#111C18]">
              {headcount.toLocaleString()} {t.common.employees}
            </p>
          </div>
          <div className="flex-1 max-w-xl space-y-2">
            <input
              type="range"
              min={BASELINE_HEADCOUNT}
              max={MAX_HEADCOUNT}
              step={1}
              value={headcount}
              aria-label={t.pricing.seatsLabel}
              onChange={(e) => onChangeHeadcount(Number(e.target.value))}
              className="cams-slider w-full"
            />
            <div className="flex items-center justify-between text-xs font-mono tabular-nums text-[#65736C]">
              <span>863 baseline</span>
              <span>Volume tier: {Math.round((1 - volumeFactor) * 100)}% off</span>
              <span>5,000 max</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-5 border-t border-[#E0E4DD]">
          <div>
            <p className="text-xs text-[#65736C]">{t.pricing.monthlyTotal}</p>
            <p className="text-2xl font-mono font-semibold tabular-nums text-[#111C18] mt-1">
              {formatMoney(monthlyUsd, 0)}
            </p>
            <p className="text-xs font-mono text-[#65736C] mt-1">
              {formatMoney(effectiveSeatUsd, 2)} / seat / mo
            </p>
          </div>
          <div>
            <p className="text-xs text-[#65736C]">{t.pricing.annualTotal}</p>
            <p className="text-2xl font-mono font-semibold tabular-nums text-[#111C18] mt-1">
              {formatMoney(annualUsd, 0)}
            </p>
            <p className="text-xs text-[#0E5A36] mt-1">
              {billing === 'annual' ? t.pricing.annualSave : 'Standard monthly rate'}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#65736C]">{t.pricing.capexSaved}</p>
            <p className="text-2xl font-mono font-semibold tabular-nums text-[#0E5A36] mt-1">
              {formatMoney(capexSavedUsd, 0)}
            </p>
            <p className="text-xs text-[#65736C] mt-1 tabular-nums">
              {terminalsAvoided} {t.pricing.terminalsAvoided}
            </p>
          </div>
        </div>
      </section>

      {/* Tier Cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {PRICING_TIERS.map((plan) => {
          const isSelected = plan.id === selectedTier;
          const unit = plan.pricePerSeatMonthlyUsd * discountFactor * volumeFactor;
          return (
            <button
              key={plan.id}
              type="button"
              onClick={() => setSelectedTier(plan.id)}
              className={`text-left bg-white border rounded-xl p-6 flex flex-col justify-between gap-5 transition-colors cursor-pointer ${
                isSelected
                  ? 'border-[#0E5A36] ring-1 ring-[#0E5A36]/20'
                  : 'border-[#E0E4DD] hover:border-[#BCC6B8]'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-semibold text-[#111C18]">
                    {locale === 'am' ? plan.nameAm : plan.nameEn}
                  </h2>
                  {isSelected && (
                    <span className="text-xs font-medium text-[#0E5A36]">Selected</span>
                  )}
                </div>
                <p className="text-xs text-[#65736C] leading-relaxed">
                  {locale === 'am' ? plan.audienceAm : plan.audienceEn}
                </p>
              </div>

              <div className="pt-4 border-t border-[#E0E4DD]">
                <p className="text-2xl font-mono font-semibold tabular-nums text-[#111C18]">
                  {formatMoney(unit, 2)}
                  <span className="text-xs font-sans font-normal text-[#65736C]"> / seat / mo</span>
                </p>
                <p className="text-xs text-[#65736C] mt-1 font-mono tabular-nums">
                  {plan.sla} · {plan.retentionDays}d audit retention
                </p>
              </div>
            </button>
          );
        })}
      </section>

      {/* Comparison Matrix */}
      <section className="bg-white border border-[#E0E4DD] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E0E4DD] flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#111C18]">{t.pricing.matrixTitle}</h2>
          <span className="text-xs text-[#65736C] font-mono">
            1 USD ≈ {USD_TO_ETB_RATE} ETB
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E0E4DD] bg-[#F6F7F5] font-medium text-[#65736C]">
                <th className="py-3 px-6">Specification</th>
                {PRICING_TIERS.map((plan) => (
                  <th key={plan.id} className="py-3 px-4 text-[#111C18]">
                    {locale === 'am' ? plan.nameAm : plan.nameEn}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E0E4DD] text-[#415049]">
              <tr>
                <td className="py-3 px-6 font-medium text-[#111C18]">Minimum seats</td>
                {PRICING_TIERS.map((p) => (
                  <td key={p.id} className="py-3 px-4 font-mono tabular-nums">
                    {p.minSeats.toLocaleString()}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 px-6 font-medium text-[#111C18]">Commodity mesh nodes</td>
                {PRICING_TIERS.map((p) => (
                  <td key={p.id} className="py-3 px-4">{p.meshNodesIncluded}</td>
                ))}
              </tr>
              <tr>
                <td className="py-3 px-6 font-medium text-[#111C18]">Audit log retention</td>
                {PRICING_TIERS.map((p) => (
                  <td key={p.id} className="py-3 px-4 font-mono tabular-nums">
                    {p.retentionDays} days
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 px-6 font-medium text-[#111C18]">Gemini AI reporting</td>
                {PRICING_TIERS.map((p) => (
                  <td key={p.id} className="py-3 px-4">{p.aiQuotaLabel}</td>
                ))}
              </tr>
              <tr>
                <td className="py-3 px-6 font-medium text-[#111C18]">In-country sovereign hosting</td>
                {PRICING_TIERS.map((p) => (
                  <td key={p.id} className="py-3 px-4 font-medium">
                    {p.sovereignHosting ? 'Included (Proc. 1321/2024)' : 'Regional Cloud'}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
