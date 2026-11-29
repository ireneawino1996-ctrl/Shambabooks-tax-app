import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Loader2,
  MessageSquareText,
  Sparkles,
  WifiOff,
  XCircle,
} from 'lucide-react';
import type {
  Language,
  ReverseInvoice,
  ReverseInvoiceStatus,
} from '../types/shambabooks';
import { SAMPLE_SMS_PRESETS } from '../data/initialFarmData';
import { formatKes } from '../utils/taxCalculations';

interface ReverseInvoicesViewProps {
  language: Language;
  isOfflineMode: boolean;
  invoices: ReverseInvoice[];
  onAddParsedInvoice: (invoice: ReverseInvoice) => void;
  onQueueOfflineSms: (smsText: string) => void;
  onRespondInvoice: (id: string, decision: 'approved' | 'disputed') => void;
}

interface ParsedSmsResponse {
  buyerName: string;
  buyerPin: string;
  commodity: string;
  quantityText: string;
  unitPriceKes: number;
  grossAmountKes: number;
  cuin: string;
  invoiceDate: string;
  isReverseInvoice: boolean;
  farmerPromptEn: string;
  farmerPromptSw: string;
}

export const ReverseInvoicesView: React.FC<ReverseInvoicesViewProps> = ({
  language,
  isOfflineMode,
  invoices,
  onAddParsedInvoice,
  onQueueOfflineSms,
  onRespondInvoice,
}) => {
  const isSw = language === 'sw';
  const [smsText, setSmsText] = useState(SAMPLE_SMS_PRESETS[0].text);
  const [parsing, setParsing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [queuedNotice, setQueuedNotice] = useState<string | null>(null);
  const [parsedPreview, setParsedPreview] = useState<ParsedSmsResponse | null>(
    null
  );
  const [filter, setFilter] = useState<'all' | ReverseInvoiceStatus>('all');

  const filteredInvoices = invoices.filter((inv) =>
    filter === 'all' ? true : inv.status === filter
  );

  async function handleParseSms(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setQueuedNotice(null);

    if (!smsText.trim()) {
      setErrorMsg(
        isSw
          ? 'Tafadhali bandika ujumbe wa SMS kwanza.'
          : 'Please paste an SMS message first.'
      );
      return;
    }

    if (isOfflineMode) {
      onQueueOfflineSms(smsText.trim());
      setQueuedNotice(
        isSw
          ? 'Uko nje ya mtandao: SMS imehifadhiwa kwenye foleni na itachambuliwa mtandao ukirudi.'
          : 'Offline Shamba Mode: SMS saved to your local sync queue and will parse automatically when 3G/4G returns.'
      );
      return;
    }

    setParsing(true);
    try {
      const res = await fetch('/api/ai/parse-sms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ smsText, language }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to parse SMS.');
      }
      setParsedPreview(data as ParsedSmsResponse);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error parsing SMS.');
    } finally {
      setParsing(false);
    }
  }

  function handleCommitParsed(decision: 'approved' | 'disputed' | 'pending') {
    if (!parsedPreview) return;
    const newInvoice: ReverseInvoice = {
      id: `inv-${Date.now()}`,
      buyerName: parsedPreview.buyerName || 'Agricultural Buyer',
      buyerPin: parsedPreview.buyerPin || 'P000000000X',
      commodity: parsedPreview.commodity || 'Farm Produce',
      quantityText: parsedPreview.quantityText || '1 lot',
      unitPriceKes: Number(parsedPreview.unitPriceKes) || 0,
      grossAmountKes: Number(parsedPreview.grossAmountKes) || 0,
      cuin: parsedPreview.cuin || `KRAMW${String(Date.now()).slice(-10)}`,
      invoiceDate:
        parsedPreview.invoiceDate || new Date().toISOString().slice(0, 10),
      daysLeftToConfirm: decision === 'pending' ? 30 : 0,
      status: decision,
      rawSms: smsText,
      farmerPromptEn: parsedPreview.farmerPromptEn,
      farmerPromptSw: parsedPreview.farmerPromptSw,
      synced: true,
    };
    onAddParsedInvoice(newInvoice);
    setParsedPreview(null);
    setSmsText('');
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="space-y-2">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
          {isSw
            ? 'Kichanganuzi cha SMS na Ankara za eTIMS (Reverse Invoices)'
            : 'SMS & eTIMS Reverse-Invoice Parser'}
        </h1>
        <p className="text-sm sm:text-base text-slate-600 max-w-3xl">
          {isSw
            ? 'Bandika SMS kutoka kwa chama cha maziwa, kiwanda cha chai, au M-Pesa. AI itasoma uzito, bei, na kukukumbusha kuthibitisha au kupinga ndani ya siku 30.'
            : 'Paste an incoming KRA eTIMS Reverse Invoice SMS from your dairy, tea factory, or miller. ShambaBooks AI checks weight, price, and CUIN so you can confirm or dispute within the 30-day window.'}
        </p>
      </div>

      {/* SMS Parser Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleParseSms}
          className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="sms-input"
              className="text-sm font-semibold text-slate-900 inline-flex items-center gap-2"
            >
              <MessageSquareText className="w-4 h-4 text-emerald-700" />
              <span>
                {isSw
                  ? 'Bandika SMS ya eTIMS / M-Pesa hapa'
                  : 'Paste Cooperative eTIMS or M-Pesa SMS'}
              </span>
            </label>
          </div>

          {/* Preset SMS Chips */}
          <div className="flex flex-wrap gap-2">
            {SAMPLE_SMS_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  setSmsText(preset.text);
                  setParsedPreview(null);
                  setErrorMsg(null);
                }}
                className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-medium text-slate-700 transition-colors whitespace-nowrap"
              >
                {isSw ? preset.labelSw : preset.labelEn}
              </button>
            ))}
          </div>

          <textarea
            id="sms-input"
            rows={4}
            value={smsText}
            onChange={(e) => setSmsText(e.target.value)}
            placeholder={
              isSw
                ? 'Mfano: KRA eTIMS: Othaya Dairy Co-op imeandika maziwa...'
                : 'e.g. KRA eTIMS: Kangema Dairy Co-op recorded 340L Raw Milk @ KES 52...'
            }
            className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-700 focus:border-emerald-700"
          />

          {errorMsg && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800">
              {errorMsg}
            </div>
          )}

          {queuedNotice && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-900 inline-flex items-center gap-2 w-full">
              <WifiOff className="w-4 h-4 shrink-0" />
              <span>{queuedNotice}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-3">
            <button
              type="submit"
              disabled={parsing}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              {parsing ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              <span>
                {parsing
                  ? isSw
                    ? 'Inachambua SMS...'
                    : 'Analyzing SMS...'
                  : isSw
                  ? 'Chambua SMS kwa AI'
                  : 'Analyze SMS with AI'}
              </span>
            </button>
          </div>
        </form>

        {/* Extracted Result Confirmation Card */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between">
          {parsedPreview ? (
            <div className="space-y-4">
              <div className="space-y-1">
                <p className="text-xs font-medium text-emerald-800">
                  {isSw
                    ? 'Matokeo ya Uchambuzi wa AI'
                    : 'AI Extraction Complete'}
                </p>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  {parsedPreview.buyerName}
                </h2>
                <p className="text-xs text-slate-500 font-mono tabular-nums">
                  PIN: {parsedPreview.buyerPin || '—'} · CUIN:{' '}
                  {parsedPreview.cuin || '—'}
                </p>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2 text-sm">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-600">
                    {isSw ? 'Mazao' : 'Commodity'}
                  </span>
                  <span className="font-medium text-slate-900">
                    {parsedPreview.commodity} ({parsedPreview.quantityText})
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-600">
                    {isSw ? 'Bei kwa Kipimo' : 'Unit Price'}
                  </span>
                  <span className="font-mono tabular-nums text-slate-900">
                    {formatKes(parsedPreview.unitPriceKes)}
                  </span>
                </div>
                <div className="flex justify-between gap-2 pt-2 border-t border-slate-200">
                  <span className="font-semibold text-slate-900">
                    {isSw ? 'Jumla ya Mauzo' : 'Gross Total'}
                  </span>
                  <span className="font-mono tabular-nums font-bold text-slate-900">
                    {formatKes(parsedPreview.grossAmountKes)}
                  </span>
                </div>
              </div>

              <p className="text-sm text-slate-800 leading-relaxed bg-amber-50 border border-amber-200 rounded-xl p-3.5">
                {isSw
                  ? parsedPreview.farmerPromptSw
                  : parsedPreview.farmerPromptEn}
              </p>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleCommitParsed('approved')}
                  className="min-h-[44px] px-3 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{isSw ? 'NDIYO, Kubali' : 'YES, Approve'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleCommitParsed('disputed')}
                  className="min-h-[44px] px-3 py-2 rounded-xl bg-white border border-slate-300 hover:border-red-300 hover:text-red-700 text-slate-800 text-sm font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <XCircle className="w-4 h-4" />
                  <span>{isSw ? 'HAPANA, Pinga' : 'NO, Dispute'}</span>
                </button>
              </div>
              <button
                type="button"
                onClick={() => handleCommitParsed('pending')}
                className="w-full min-h-[40px] text-xs font-medium text-slate-600 hover:text-slate-900"
              >
                {isSw
                  ? 'Hifadhi kama Inayosubiri (Kagua baadaye)'
                  : 'Save as Pending (Review within 30 days)'}
              </button>
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center py-8 px-4 space-y-3">
              <MessageSquareText className="w-8 h-8 text-slate-400" />
              <p className="font-display font-semibold text-slate-900">
                {isSw
                  ? 'Uhakiki wa Ankara ya Mnunuzi'
                  : '30-Day Buyer Invoice Verification'}
              </p>
              <p className="text-sm text-slate-500 max-w-sm">
                {isSw
                  ? 'Chagua mfano wa SMS au bandika SMS yako upande wa kushoto, kisha bonyeza "Chambua SMS kwa AI".'
                  : 'Pick a sample SMS or paste a real cooperative message on the left, then click "Analyze SMS with AI" to verify weight and price.'}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Reverse Invoice Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            {isSw
              ? 'Daftari ya Ankara za Wanunuzi (Reverse Invoices)'
              : 'Reverse-Invoiced Deliveries Ledger'}
          </h2>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto overflow-x-auto">
            {(
              [
                ['all', isSw ? 'Zote' : 'All'],
                ['pending', isSw ? 'Zinasubiri' : 'Pending'],
                ['approved', isSw ? 'Zimekubaliwa' : 'Approved'],
                ['disputed', isSw ? 'Zimepingwa' : 'Disputed'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap min-h-[36px] ${
                  filter === key
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                <th className="py-3 px-4">{isSw ? 'Tarehe' : 'Date'}</th>
                <th className="py-3 px-4">
                  {isSw ? 'Mnunuzi / Chama' : 'Buyer / Co-op'}
                </th>
                <th className="py-3 px-4">{isSw ? 'Mazao' : 'Commodity'}</th>
                <th className="py-3 px-4">eTIMS CUIN</th>
                <th className="py-3 px-4 text-right">
                  {isSw ? 'Kiasi (KES)' : 'Gross (KES)'}
                </th>
                <th className="py-3 px-4">{isSw ? 'Hali' : 'Status'}</th>
                <th className="py-3 px-4 text-right">
                  {isSw ? 'Hatua' : 'Action'}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredInvoices.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-10 text-center text-slate-500 text-sm"
                  >
                    {isSw
                      ? 'Hakuna ankara katika kichujio hiki.'
                      : 'No invoices match this filter.'}
                  </td>
                </tr>
              ) : (
                filteredInvoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50/80">
                    <td className="py-3.5 px-4 font-mono tabular-nums text-xs text-slate-600 whitespace-nowrap">
                      {inv.invoiceDate}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-slate-900">
                        {inv.buyerName}
                      </p>
                      <p className="text-xs text-slate-500 font-mono">
                        {inv.buyerPin}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-slate-700">
                      <p>{inv.commodity}</p>
                      <p className="text-xs text-slate-500">{inv.quantityText}</p>
                    </td>
                    <td className="py-3.5 px-4 font-mono tabular-nums text-xs text-slate-700 whitespace-nowrap">
                      {inv.cuin}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                      {formatKes(inv.grossAmountKes)}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {inv.status === 'approved' && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-800">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {isSw ? 'Imethibitishwa' : 'Approved'}
                        </span>
                      )}
                      {inv.status === 'pending' && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-800">
                          <Clock className="w-3.5 h-3.5" />
                          {inv.daysLeftToConfirm}d {isSw ? 'zimebaki' : 'left'}
                        </span>
                      )}
                      {inv.status === 'disputed' && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700">
                          <XCircle className="w-3.5 h-3.5" />
                          {isSw ? 'Imepingwa' : 'Disputed'}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      {inv.status === 'pending' ? (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onRespondInvoice(inv.id, 'approved')}
                            className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium min-h-[36px]"
                          >
                            {isSw ? 'Kubali' : 'Approve'}
                          </button>
                          <button
                            type="button"
                            onClick={() => onRespondInvoice(inv.id, 'disputed')}
                            className="px-3 py-1.5 rounded-lg border border-slate-300 hover:border-red-300 text-slate-700 hover:text-red-700 text-xs font-medium min-h-[36px]"
                          >
                            {isSw ? 'Pinga' : 'Dispute'}
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
