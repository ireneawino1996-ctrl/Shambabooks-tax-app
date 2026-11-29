import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileSpreadsheet,
  MessageCircle,
  Phone,
  Printer,
  XCircle,
} from 'lucide-react';
import type {
  CasualLaborLog,
  DeductibleExpense,
  FarmProfile,
  Language,
  ReverseInvoice,
  TaxSummaryMetrics,
} from '../types/shambabooks';
import { buildItaxScheduleCsv, formatKes } from '../utils/taxCalculations';

interface ItaxAndUssdViewProps {
  language: Language;
  profile: FarmProfile;
  metrics: TaxSummaryMetrics;
  invoices: ReverseInvoice[];
  expenses: DeductibleExpense[];
  laborLogs: CasualLaborLog[];
  onRespondInvoice: (id: string, decision: 'approved' | 'disputed') => void;
}

export const ItaxAndUssdView: React.FC<ItaxAndUssdViewProps> = ({
  language,
  profile,
  metrics,
  invoices,
  expenses,
  laborLogs,
  onRespondInvoice,
}) => {
  const isSw = language === 'sw';
  const [ussdScreen, setUssdScreen] = useState<'dial' | 'menu' | 'invoices' | 'done'>('menu');
  const [ussdNotice, setUssdNotice] = useState<string | null>(null);
  const [whatsappForwarded, setWhatsappForwarded] = useState(false);

  const pendingInvoices = invoices.filter((i) => i.status === 'pending');

  function handleDownloadCsv() {
    const csv = buildItaxScheduleCsv(
      profile,
      metrics,
      invoices,
      expenses,
      laborLogs
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ShambaBooks_iTax_IT1_${profile.kraPin}_2026.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 no-print">
        <div className="space-y-2">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            {isSw
              ? 'Ripoti ya iTax (IT1) na Hali ya *222# / WhatsApp'
              : 'iTax (IT1) Schedule & Feature-Phone *222# Companion'}
          </h1>
          <p className="text-sm sm:text-base text-slate-600 max-w-3xl">
            {isSw
              ? 'Pakua jedwali kamili la Mapato na Matumizi ya Kilimo kwa ajili ya iTax (Januari 1 – Juni 30), au tumia *222# na WhatsApp kwa wakulima wasio na simu janja.'
              : 'Export your annual Schedule of Farming Income & Expenditure mapped to KRA iTax (IT1) fields (Jan 1 – June 30), or use the *222# USSD & WhatsApp cooperative companion.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap"
          >
            <Printer className="w-4 h-4" />
            <span>{isSw ? 'Chapisha' : 'Print Schedule'}</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadCsv}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            <span>{isSw ? 'Pakua CSV ya iTax' : 'Export iTax IT1 CSV'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 7 Cols: KRA iTax Individual Return (IT1) Farming Schedule */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="p-6 border-b border-slate-200 space-y-1">
            <div className="flex items-center gap-2 text-xs font-medium text-emerald-800">
              <FileSpreadsheet className="w-4 h-4" />
              <span>KRA iTax Individual Return (IT1) · Jan 1 – June 30</span>
            </div>
            <h2 className="font-display text-xl font-bold text-slate-900">
              {isSw
                ? 'Jedwali la Mapato na Gharama za Shamba'
                : 'Schedule of Farming Income & Expenditure'}
            </h2>
            <p className="text-xs text-slate-500 font-mono tabular-nums">
              {profile.farmerName} · KRA PIN: {profile.kraPin} · {profile.county}
            </p>
          </div>

          <div className="divide-y divide-slate-100 text-sm">
            <div className="px-6 py-4 flex items-center justify-between gap-4">
              <div>
                <p className="font-medium text-slate-900">
                  {isSw
                    ? '1. Jumla ya Mauzo (Ankara za eTIMS Reverse Invoices)'
                    : '1. Gross Farming Turnover (Confirmed eTIMS Reverse Invoices)'}
                </p>
                <p className="text-xs text-slate-500">
                  {invoices.filter((i) => i.status === 'approved').length}{' '}
                  {isSw
                    ? 'ankara zilizothibitishwa'
                    : 'confirmed deliveries from co-op & factories'}
                </p>
              </div>
              <span className="font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                {formatKes(metrics.grossApprovedSalesKes)}
              </span>
            </div>

            <div className="px-6 py-4 flex items-center justify-between gap-4">
              <div>
                <p className="font-medium text-slate-900">
                  {isSw
                    ? '2. Ondoa: Pembejeo za Shamba (Risiti zenye eTIMS CUIN)'
                    : '2. Less: Verified Agro-Inputs & Fuel (With eTIMS CUIN)'}
                </p>
                <p className="text-xs text-slate-500">
                  {expenses.filter((e) => e.hasValidEtims).length}{' '}
                  {isSw ? 'risiti zenye CUIN halali' : 'receipts with verified CUIN'}
                </p>
              </div>
              <span className="font-mono tabular-nums font-semibold text-emerald-700 whitespace-nowrap">
                − {formatKes(metrics.verifiedEtimsExpensesKes)}
              </span>
            </div>

            <div className="px-6 py-4 flex items-center justify-between gap-4">
              <div>
                <p className="font-medium text-slate-900">
                  {isSw
                    ? '3. Ondoa: Vibarua wa Shamba (Orodha ya Muster Roll)'
                    : '3. Less: Casual Farm Labor Wages (Signed Muster Roll)'}
                </p>
                <p className="text-xs text-slate-500">
                  {laborLogs.length}{' '}
                  {isSw
                    ? 'orodha za vibarua (hazihitaji eTIMS)'
                    : 'muster rolls (exempt from eTIMS receipts)'}
                </p>
              </div>
              <span className="font-mono tabular-nums font-semibold text-emerald-700 whitespace-nowrap">
                − {formatKes(metrics.casualLaborExemptKes)}
              </span>
            </div>

            <div className="px-6 py-4 bg-slate-50 flex items-center justify-between gap-4">
              <div>
                <p className="font-display font-bold text-slate-900">
                  {isSw
                    ? '4. Faida Halisi Inayotozwa Kodi (Net Taxable Profit)'
                    : '4. Net Taxable Farm Profit (IT1 Farming Income Line)'}
                </p>
                <p className="text-xs text-slate-600">
                  {isSw
                    ? 'Kikomo cha kutolipa kodi: KES 288,000 kwa mwaka'
                    : 'Annual Personal Tax-Free Threshold: KES 288,000'}
                </p>
              </div>
              <span className="font-mono tabular-nums text-lg font-bold text-slate-900 whitespace-nowrap">
                {formatKes(metrics.netTaxableProfitKes)}
              </span>
            </div>

            <div className="px-6 py-5 flex items-center justify-between gap-4 bg-emerald-50/70">
              <div>
                <p className="font-semibold text-emerald-950">
                  {isSw
                    ? '5. Kodi ya KRA Inayolipwa (Estimated Tax Payable)'
                    : '5. Estimated KRA Income Tax Payable'}
                </p>
                <p className="text-xs text-emerald-900 mt-0.5">
                  {metrics.belowThreshold
                    ? isSw
                      ? 'Chini ya kikomo cha KES 288,000 — Wasilisha IT1 ya mwaka tu kabla ya Juni 30.'
                      : 'Below KES 288,000 threshold — File annual IT1 return before June 30 with KES 0 tax due.'
                    : isSw
                    ? 'Imehesabiwa baada ya punguzo la kibinafsi (KES 28,800/mwaka).'
                    : 'Calculated after KES 28,800 annual personal tax relief.'}
                </p>
              </div>
              <span className="font-mono tabular-nums text-xl font-bold text-emerald-900 whitespace-nowrap">
                {formatKes(metrics.estimatedTaxPayableKes)}
              </span>
            </div>

            {metrics.unverifiedNonEtimsKes > 0 && (
              <div className="px-6 py-3.5 bg-amber-50/70 text-xs text-amber-900 flex items-center justify-between gap-4">
                <span>
                  {isSw
                    ? 'Kumbuka: Risiti zisizo na eTIMS CUIN zimetengwa ili kulinda faili yako:'
                    : 'Excluded from IT1 (Missing eTIMS CUIN — ask supplier next time):'}
                </span>
                <span className="font-mono tabular-nums font-semibold whitespace-nowrap">
                  {formatKes(metrics.unverifiedNonEtimsKes)}
                </span>
              </div>
            )}
          </div>
        </section>

        {/* Right 5 Cols: Feature-Phone *222# USSD & WhatsApp Companion */}
        <aside className="lg:col-span-5 space-y-6 no-print">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-medium text-emerald-800">
                <Phone className="w-4 h-4" />
                <span>
                  {isSw
                    ? 'Hali ya Simu ya Kawaida (USSD *222#)'
                    : 'Feature-Phone USSD (*222#) Companion'}
                </span>
              </div>
              <h3 className="font-display text-lg font-semibold text-slate-900">
                {isSw
                  ? 'Jaribu *222# Bila Simu Janja'
                  : 'Verify Reverse Invoices on *222#'}
              </h3>
              <p className="text-xs text-slate-600">
                {isSw
                  ? 'Wakulima wasio na simu janja wanaweza kuthibitisha ankara za chama kwa *222# na kusawazisha na karani wa chama.'
                  : 'Farmers on feature phones can dial *222# to confirm or dispute cooperative invoices within 30 days.'}
              </p>
            </div>

            {/* Tactile USSD Screen Box */}
            <div className="bg-slate-900 text-emerald-300 rounded-xl p-4 font-mono text-xs space-y-3 border border-slate-800">
              <div className="flex items-center justify-between text-slate-400 border-b border-slate-800 pb-2">
                <span>USSD · *222#</span>
                <span>{profile.phone}</span>
              </div>

              {ussdScreen === 'dial' && (
                <div className="space-y-3 py-2">
                  <p className="text-white">Dial *222# for eTIMS Farmer Menu</p>
                  <button
                    type="button"
                    onClick={() => setUssdScreen('menu')}
                    className="w-full py-2 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white font-sans font-medium text-xs"
                  >
                    Call *222#
                  </button>
                </div>
              )}

              {ussdScreen === 'menu' && (
                <div className="space-y-2.5">
                  <p className="text-white">KRA eTIMS Mkulima:</p>
                  <p>1. Pending Reverse Invoices ({pendingInvoices.length})</p>
                  <p>2. My Net Profit Summary</p>
                  <p>0. Exit</p>
                  <div className="grid grid-cols-2 gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setUssdNotice(null);
                        setUssdScreen('invoices');
                      }}
                      className="py-2 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white font-sans font-medium"
                    >
                      Reply 1 (Invoices)
                    </button>
                    <button
                      type="button"
                      onClick={() => setUssdScreen('dial')}
                      className="py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-sans font-medium"
                    >
                      Reply 0 (Exit)
                    </button>
                  </div>
                </div>
              )}

              {ussdScreen === 'invoices' && (
                <div className="space-y-2.5">
                  {pendingInvoices.length > 0 ? (
                    <>
                      <p className="text-white">
                        {pendingInvoices[0].buyerName}:{' '}
                        {pendingInvoices[0].quantityText} ={' '}
                        {formatKes(pendingInvoices[0].grossAmountKes)}
                      </p>
                      <p className="text-slate-300">
                        CUIN: {pendingInvoices[0].cuin}
                      </p>
                      <div className="grid grid-cols-2 gap-2 pt-2">
                        <button
                          type="button"
                          onClick={() => {
                            onRespondInvoice(pendingInvoices[0].id, 'approved');
                            setUssdNotice(
                              isSw
                                ? 'Imethibitishwa kupitia *222#!'
                                : 'Confirmed via *222#!'
                            );
                            setUssdScreen('done');
                          }}
                          className="py-2 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white font-sans font-medium inline-flex items-center justify-center gap-1"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>1. YES</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onRespondInvoice(pendingInvoices[0].id, 'disputed');
                            setUssdNotice(
                              isSw
                                ? 'Imepingwa kupitia *222#!'
                                : 'Disputed via *222#!'
                            );
                            setUssdScreen('done');
                          }}
                          className="py-2 rounded-lg bg-red-800 hover:bg-red-700 text-white font-sans font-medium inline-flex items-center justify-center gap-1"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>2. NO</span>
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      <p className="text-white">
                        {isSw
                          ? 'Hakuna ankara inayosubiri kuthibitishwa.'
                          : 'No pending reverse invoices right now.'}
                      </p>
                      <button
                        type="button"
                        onClick={() => setUssdScreen('menu')}
                        className="w-full py-2 rounded-lg bg-slate-800 text-white font-sans font-medium"
                      >
                        Back to Menu
                      </button>
                    </>
                  )}
                </div>
              )}

              {ussdScreen === 'done' && (
                <div className="space-y-2.5">
                  <p className="text-emerald-300">{ussdNotice}</p>
                  <p className="text-slate-300">
                    Synced with ShambaBooks & KRA eTIMS.
                  </p>
                  <button
                    type="button"
                    onClick={() => setUssdScreen('menu')}
                    className="w-full py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-sans font-medium"
                  >
                    Back to *222# Menu
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* WhatsApp / Co-op Clerk Relay */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
            <div className="flex items-center gap-2 text-xs font-medium text-emerald-800">
              <MessageCircle className="w-4 h-4" />
              <span>
                {isSw
                  ? 'Karani wa Chama (WhatsApp Relay)'
                  : 'Cooperative Clerk WhatsApp Relay'}
              </span>
            </div>
            <p className="text-sm text-slate-700 leading-relaxed">
              {isSw
                ? 'Huna intaneti shambani? Tuma picha ya risiti au SMS kwa nambari ya WhatsApp ya Chama chako ili karani aingize kwenye daftari yako.'
                : 'Share your weekly summary or forward paper receipts to your Othaya Dairy / KTDA clerk via WhatsApp so they stay synced with your IT1 schedule.'}
            </p>
            <button
              type="button"
              onClick={() => setWhatsappForwarded(true)}
              className="w-full min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-800 text-sm font-medium transition-colors"
            >
              {whatsappForwarded
                ? isSw
                  ? 'Muhtasari Umetumwa kwa Karani wa Chama ✓'
                  : 'Summary Queued for Co-op Clerk ✓'
                : isSw
                ? 'Tuma Muhtasari kwa Karani wa Chama'
                : 'Send Summary to Co-op Clerk'}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
};
