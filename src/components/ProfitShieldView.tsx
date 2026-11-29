import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileCheck2,
  Receipt,
  ShieldCheck,
  Users,
  XCircle,
} from 'lucide-react';
import type {
  CasualLaborLog,
  DeductibleExpense,
  FarmProfile,
  Language,
  NavTab,
  ReverseInvoice,
  TaxSummaryMetrics,
} from '../types/shambabooks';
import { FARMER_AVATAR_URL, HERO_IMAGE_URL } from '../data/initialFarmData';
import { formatKes } from '../utils/taxCalculations';

interface ProfitShieldViewProps {
  language: Language;
  profile: FarmProfile;
  metrics: TaxSummaryMetrics;
  invoices: ReverseInvoice[];
  expenses: DeductibleExpense[];
  laborLogs: CasualLaborLog[];
  onRespondInvoice: (id: string, decision: 'approved' | 'disputed') => void;
  onNavigate: (tab: NavTab) => void;
}

export const ProfitShieldView: React.FC<ProfitShieldViewProps> = ({
  language,
  profile,
  metrics,
  invoices,
  expenses,
  laborLogs,
  onRespondInvoice,
  onNavigate,
}) => {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [avatarImgFailed, setAvatarImgFailed] = useState(false);

  const isSw = language === 'sw';
  const pendingInvoices = invoices.filter((i) => i.status === 'pending');
  const nonEtimsExpenses = expenses.filter((e) => !e.hasValidEtims);

  const thresholdPct = Math.min(
    100,
    Math.round((metrics.netTaxableProfitKes / metrics.annualThresholdKes) * 100)
  );
  const deductionPct =
    metrics.grossApprovedSalesKes > 0
      ? Math.min(
          100,
          Math.round(
            (metrics.totalDeductibleKes / metrics.grossApprovedSalesKes) * 100
          )
        )
      : 0;

  return (
    <div className="space-y-8">
      {/* Top 2-column Hero Split: Profit Shield Ledger + Farm Identity Visual */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-emerald-800">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>
                {isSw
                  ? 'Kinga ya Faida ya Shamba · Daftari ya KRA eTIMS'
                  : 'Farm Profit Shield · KRA eTIMS Tax Protection'}
              </span>
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
              {isSw
                ? 'Unalipa kodi kwa faida halisi tu, siyo mauzo yako yote.'
                : 'You only pay tax on Net Farm Profit, never on your gross sales.'}
            </h1>

            <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
              {isSw
                ? 'ShambaBooks AI inakusanya ankara za chama chako, risiti za agro-vet zenye CUIN, na orodha ya vibarua ili kulinda faida yako.'
                : 'ShambaBooks AI pairs cooperative reverse invoices with verified agro-vet eTIMS receipts and casual labor muster rolls so your real farm costs lower your taxable profit.'}
            </p>
          </div>

          {/* Core Profit Equation */}
          <div className="border-t border-slate-200 pt-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <p className="text-xs text-slate-500">
                  {isSw ? 'Mauzo ya eTIMS (Gross)' : 'Gross eTIMS Sales'}
                </p>
                <p className="font-mono tabular-nums text-lg sm:text-xl font-semibold text-slate-900 mt-1">
                  {formatKes(metrics.grossApprovedSalesKes)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">
                  {isSw ? 'Gharama Zilizothibitishwa' : 'Verified Deductions'}
                </p>
                <p className="font-mono tabular-nums text-lg sm:text-xl font-semibold text-emerald-700 mt-1">
                  − {formatKes(metrics.totalDeductibleKes)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">
                  {isSw ? 'Faida Inayotozwa Kodi' : 'Net Taxable Profit'}
                </p>
                <p className="font-mono tabular-nums text-lg sm:text-xl font-bold text-slate-900 mt-1">
                  {formatKes(metrics.netTaxableProfitKes)}
                </p>
              </div>
            </div>

            {/* KES 288,000 Annual Tax-Free Threshold Meter */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-medium text-slate-700">
                  {isSw
                    ? 'Kiwango cha Kutolipa Kodi kwa Mwaka (KES 288,000)'
                    : 'Annual Tax-Free Threshold (KES 288,000 / yr)'}
                </span>
                <span className="font-mono tabular-nums font-semibold text-emerald-800">
                  {metrics.belowThreshold
                    ? isSw
                      ? 'Kodi: KES 0 (Chini ya Kiwango)'
                      : 'KES 0 Tax Payable (Below Threshold)'
                    : `${isSw ? 'Makadirio ya Kodi' : 'Est. Tax'}: ${formatKes(
                        metrics.estimatedTaxPayableKes
                      )}`}
                </span>
              </div>
              <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    metrics.belowThreshold ? 'bg-emerald-700' : 'bg-amber-600'
                  }`}
                  style={{ width: `${Math.max(4, thresholdPct)}%` }}
                />
              </div>
              <p className="text-xs text-slate-600">
                {metrics.belowThreshold
                  ? isSw
                    ? `Faida yako iko kwa ${thresholdPct}% ya kikomo cha KES 288,000. Utawasilisha tu ripoti ya IT1 ya mwaka bila kulipa kodi.`
                    : `Your Net Profit is at ${thresholdPct}% of the KES 288,000 annual personal tax-free threshold. You owe KES 0 tax—only file your annual IT1 return between Jan 1 and June 30.`
                  : isSw
                  ? `Faida yako imevuka KES 288,000. Risiti zako zimepunguza mzigo wa kodi kwa takriban ${formatKes(
                      metrics.taxSavedByRecordsKes
                    )}.`
                  : `Your verified records already shield ${formatKes(
                      metrics.totalDeductibleKes
                    )} (${deductionPct}% of gross sales) from tax assessment.`}
              </p>
            </div>
          </div>
        </div>

        {/* Right Visual Anchor: Kenyan Highland Farm & Farmer Profile */}
        <div className="lg:col-span-5 relative rounded-2xl overflow-hidden border border-slate-200 min-h-[280px] flex flex-col justify-end bg-slate-900">
          {!heroImgFailed ? (
            <img
              src={HERO_IMAGE_URL}
              alt="Smallholder tea and dairy farm in Nyeri highlands, Kenya"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="absolute inset-0 w-full h-full object-cover"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-emerald-950 via-emerald-900 to-slate-900" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-transparent" />

          <div className="relative z-10 p-6 text-white space-y-4">
            <div className="flex items-center gap-3.5">
              {!avatarImgFailed ? (
                <img
                  src={FARMER_AVATAR_URL}
                  alt={profile.farmerName}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarImgFailed(true)}
                  className="w-12 h-12 rounded-full object-cover border border-white/40 shrink-0"
                />
              ) : (
                <div className="w-12 h-12 rounded-full bg-emerald-800 flex items-center justify-center font-display font-bold text-white shrink-0">
                  GW
                </div>
              )}
              <div className="min-w-0">
                <p className="font-display font-semibold text-lg leading-tight truncate">
                  {profile.farmerName}
                </p>
                <p className="text-xs text-slate-200 truncate">
                  {profile.county} · {profile.cooperative}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-3 border-t border-white/20 text-xs">
              <div>
                <p className="text-slate-300">KRA PIN</p>
                <p className="font-mono tabular-nums font-semibold text-white mt-0.5">
                  {profile.kraPin}
                </p>
              </div>
              <div>
                <p className="text-slate-300">
                  {isSw ? 'USSD (*222#)' : 'USSD (*222#) Sync'}
                </p>
                <p className="font-medium text-emerald-300 mt-0.5">
                  {profile.ussdPinLinked
                    ? isSw
                      ? 'Imeunganishwa'
                      : 'Active & Linked'
                    : isSw
                    ? 'Haijaunganishwa'
                    : 'Not Linked'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4-Column Full-Width KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>{isSw ? 'Risiti za eTIMS' : 'eTIMS Agro-Inputs'}</span>
            <Receipt className="w-4 h-4 text-emerald-700 shrink-0" />
          </div>
          <p className="font-mono tabular-nums text-xl font-bold text-slate-900 mt-2">
            {formatKes(metrics.verifiedEtimsExpensesKes)}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {expenses.filter((e) => e.hasValidEtims).length}{' '}
            {isSw ? 'risiti zenye CUIN' : 'receipts with CUIN'}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>{isSw ? 'Vibarua (Muster Roll)' : 'Casual Labor Exempt'}</span>
            <Users className="w-4 h-4 text-emerald-700 shrink-0" />
          </div>
          <p className="font-mono tabular-nums text-xl font-bold text-slate-900 mt-2">
            {formatKes(metrics.casualLaborExemptKes)}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {laborLogs.length}{' '}
            {isSw ? 'orodha za ukaguzi' : 'signed muster rolls'}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>{isSw ? 'Bila Nambari ya eTIMS' : 'At-Risk Non-eTIMS'}</span>
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
          </div>
          <p className="font-mono tabular-nums text-xl font-bold text-amber-700 mt-2">
            {formatKes(metrics.unverifiedNonEtimsKes)}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {nonEtimsExpenses.length}{' '}
            {isSw ? 'risiti zinahitaji CUIN' : 'receipt missing CUIN'}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>{isSw ? 'Zinasubiri Siku 30' : 'Pending 30-Day Check'}</span>
            <FileCheck2 className="w-4 h-4 text-slate-700 shrink-0" />
          </div>
          <p className="font-mono tabular-nums text-xl font-bold text-slate-900 mt-2">
            {formatKes(metrics.grossPendingSalesKes)}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {pendingInvoices.length}{' '}
            {isSw ? 'ankara za chama' : 'reverse invoice to verify'}
          </p>
        </div>
      </section>

      {/* Action Required: Pending 30-Day Reverse Invoice Alert */}
      {pendingInvoices.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              {isSw
                ? 'Uthibitisho wa Haraka (Siku 30 za eTIMS)'
                : 'Action Needed: Verify Cooperative Reverse Invoice'}
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('invoices')}
              className="text-sm font-medium text-emerald-800 hover:text-emerald-950 inline-flex items-center gap-1 whitespace-nowrap min-h-[40px]"
            >
              <span>{isSw ? 'Fungua Zote' : 'View All Invoices'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4">
            {pendingInvoices.map((inv) => (
              <div
                key={inv.id}
                className="bg-amber-50/70 border border-amber-200 rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5"
              >
                <div className="space-y-2 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-amber-900 font-medium">
                    <span>{inv.buyerName}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{inv.cuin}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {inv.daysLeftToConfirm}{' '}
                      {isSw ? 'siku zimebaki' : 'days left to confirm'}
                    </span>
                  </div>
                  <p className="text-base font-medium text-slate-900">
                    {isSw ? inv.farmerPromptSw : inv.farmerPromptEn}
                  </p>
                  <p className="text-xs text-slate-600 font-mono tabular-nums">
                    {inv.commodity} · {inv.quantityText} ·{' '}
                    {formatKes(inv.grossAmountKes)}
                  </p>
                </div>

                <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => onRespondInvoice(inv.id, 'approved')}
                    className="min-h-[44px] px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{isSw ? 'NDIYO, Sahihi' : 'YES, Matches'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onRespondInvoice(inv.id, 'disputed')}
                    className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white border border-slate-300 hover:border-red-300 hover:text-red-700 text-slate-800 text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                  >
                    <XCircle className="w-4 h-4" />
                    <span>{isSw ? 'HAPANA, Pinga' : 'NO, Dispute'}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Quick Actions & Recent Protected Entries */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              {isSw ? 'Risiti za Karibuni' : 'Recent Farm Input Receipts'}
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('capture')}
              className="text-sm font-medium text-emerald-800 hover:underline whitespace-nowrap min-h-[40px]"
            >
              {isSw ? 'Piga Picha Risiti' : 'Scan Receipt'}
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {expenses.slice(0, 4).map((exp) => (
              <div
                key={exp.id}
                className="py-3.5 flex items-start justify-between gap-4"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900 truncate">
                    {exp.supplierName}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5 truncate">
                    {exp.receiptDate} · {exp.itemsSummary}
                  </p>
                  <p
                    className={`text-xs mt-1 font-medium ${
                      exp.hasValidEtims ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {exp.hasValidEtims
                      ? `eTIMS CUIN: ${exp.cuin}`
                      : isSw
                      ? 'Onyo: Haina nambari ya eTIMS CUIN'
                      : 'Warning: Missing eTIMS CUIN'}
                  </p>
                </div>
                <p className="font-mono tabular-nums text-sm font-semibold text-slate-900 shrink-0">
                  {formatKes(exp.amountKes)}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              {isSw
                ? 'Orodha ya Vibarua (Muster Roll)'
                : 'Recent Casual Labor Muster Rolls'}
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('capture')}
              className="text-sm font-medium text-emerald-800 hover:underline whitespace-nowrap min-h-[40px]"
            >
              {isSw ? 'Andika Vibarua' : 'Log Vibarua'}
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {laborLogs.slice(0, 4).map((log) => (
              <div
                key={log.id}
                className="py-3.5 flex items-start justify-between gap-4"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900 truncate">
                    {log.task}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {log.workDate} · {log.workerCount}{' '}
                    {isSw ? 'vibarua' : 'workers'} · {log.paymentMethod}
                  </p>
                  <p className="text-xs text-emerald-700 font-medium mt-1">
                    {isSw
                      ? 'Inakubalika KRA (Haina haja ya eTIMS)'
                      : 'eTIMS-Exempt Muster Roll Ready'}
                  </p>
                </div>
                <p className="font-mono tabular-nums text-sm font-semibold text-slate-900 shrink-0">
                  {formatKes(log.totalAmountKes)}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
