import React, { useState } from 'react';
import {
  BookOpenCheck,
  Loader2,
  RotateCcw,
  Send,
  ShieldCheck,
  WifiOff,
} from 'lucide-react';
import type {
  FarmProfile,
  Language,
  TaxSummaryMetrics,
  TutorMessage,
} from '../types/shambabooks';
import { TUTOR_QUICK_QUESTIONS } from '../data/initialFarmData';
import { formatKes } from '../utils/taxCalculations';

interface TaxTutorViewProps {
  language: Language;
  isOfflineMode: boolean;
  profile: FarmProfile;
  metrics: TaxSummaryMetrics;
  nonEtimsCount: number;
  pendingInvoicesCount: number;
  messages: TutorMessage[];
  onAddMessages: (userMsg: TutorMessage, modelMsg: TutorMessage) => void;
  onResetChat: () => void;
}

export const TaxTutorView: React.FC<TaxTutorViewProps> = ({
  language,
  isOfflineMode,
  profile,
  metrics,
  nonEtimsCount,
  pendingInvoicesCount,
  messages,
  onAddMessages,
  onResetChat,
}) => {
  const isSw = language === 'sw';
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function askTutor(questionText: string) {
    const trimmed = questionText.trim();
    if (!trimmed || loading) return;

    setErrorMsg(null);
    if (isOfflineMode) {
      setErrorMsg(
        isSw
          ? 'Mshauri wa AI anahitaji mtandao (3G/4G). Zima hali ya Offline ili uulize swali.'
          : 'The AI Tax Tutor requires an internet connection. Turn off Offline Shamba Mode to chat.'
      );
      return;
    }

    const userMsg: TutorMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };

    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/ai/tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: trimmed,
          language,
          farmContext: {
            farmerName: profile.farmerName,
            grossSalesKes: metrics.grossApprovedSalesKes,
            deductibleExpensesKes: metrics.verifiedEtimsExpensesKes,
            casualLaborKes: metrics.casualLaborExemptKes,
            netTaxableProfitKes: metrics.netTaxableProfitKes,
            taxFreeThresholdKes: metrics.annualThresholdKes,
            nonEtimsCount,
            pendingInvoicesCount,
          },
          history: messages.map((m) => ({ role: m.role, text: m.text })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Unable to get response from tutor.');
      }

      const modelMsg: TutorMessage = {
        id: `m-${Date.now()}`,
        role: 'model',
        text: data.reply || 'Samahani, tafadhali jaribu tena.',
        timestamp: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
      };

      onAddMessages(userMsg, modelMsg);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to reach Tax Tutor.'
      );
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    askTutor(input);
  }

  const quickQuestions = isSw
    ? TUTOR_QUICK_QUESTIONS.sw
    : TUTOR_QUICK_QUESTIONS.en;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            {isSw
              ? 'Mshauri wa Kodi na eTIMS (Kiswahili / English)'
              : 'Plain-Language eTIMS & Tax Tutor'}
          </h1>
          <p className="text-sm sm:text-base text-slate-600 max-w-2xl">
            {isSw
              ? 'Uliza swali lolote kwa Kiswahili, Kiingereza, au Sheng kuhusu eTIMS, KRA PIN, na jinsi ya kulinda faida ya shamba lako.'
              : 'Ask anything in English, Kiswahili, or Sheng about KRA PINs, *222#, reverse invoices, or protecting your farm deductions—no accounting jargon.'}
          </p>
        </div>

        <button
          type="button"
          onClick={onResetChat}
          className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 inline-flex items-center gap-1.5 self-start whitespace-nowrap"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{isSw ? 'Anza Upya' : 'New Conversation'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Chat Thread */}
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl flex flex-col overflow-hidden">
          <div className="p-4 sm:p-6 space-y-4 max-h-[480px] overflow-y-auto">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.role === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-emerald-700 text-white'
                      : 'bg-slate-100 text-slate-900 border border-slate-200'
                  }`}
                >
                  {msg.text}
                </div>
                <span className="text-[11px] text-slate-400 mt-1 px-1 font-mono tabular-nums">
                  {msg.role === 'user'
                    ? profile.farmerName
                    : 'Mshauri wa ShambaBooks'}{' '}
                  · {msg.timestamp}
                </span>
              </div>
            ))}

            {loading && (
              <div className="flex items-start">
                <div className="rounded-2xl px-4 py-3 bg-slate-100 border border-slate-200 text-sm text-slate-600 inline-flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-emerald-700" />
                  <span>
                    {isSw ? 'Mshauri anaandika...' : 'Advisor is thinking...'}
                  </span>
                </div>
              </div>
            )}
          </div>

          {errorMsg && (
            <div className="mx-4 mb-3 rounded-xl bg-amber-50 border border-amber-200 px-4 py-2.5 text-xs text-amber-900 inline-flex items-center gap-2">
              <WifiOff className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Quick Question Chips */}
          <div className="px-4 sm:px-6 py-3 border-t border-slate-100 bg-slate-50/60 flex flex-wrap gap-2">
            {quickQuestions.map((q) => (
              <button
                key={q}
                type="button"
                disabled={loading}
                onClick={() => askTutor(q)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-xs font-medium text-slate-700 transition-colors text-left"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Input Bar */}
          <form
            onSubmit={handleSubmit}
            className="p-4 border-t border-slate-200 flex items-center gap-2.5 bg-white"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                isSw
                  ? 'Andika swali lako hapa kwa Kiswahili au Kiingereza...'
                  : 'Ask your question in English, Kiswahili, or Sheng...'
              }
              className="flex-1 min-h-[44px] rounded-xl border border-slate-300 px-4 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-700"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label={isSw ? 'Tuma Swali' : 'Send Question'}
              className="min-h-[44px] min-w-[44px] px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">
                {isSw ? 'Uliza' : 'Ask'}
              </span>
            </button>
          </form>
        </div>

        {/* Live Context Sidebar */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <ShieldCheck className="w-4 h-4 text-emerald-700" />
              <span>
                {isSw
                  ? 'Muhtasari wa Faida Yako Sasa'
                  : 'Your Live Profit Context'}
              </span>
            </div>

            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-600">
                  {isSw ? 'Mauzo Ghafi' : 'Gross Sales'}
                </span>
                <span className="font-mono tabular-nums font-medium text-slate-900">
                  {formatKes(metrics.grossApprovedSalesKes)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">
                  {isSw ? 'Gharama za Shamba' : 'Verified Deductions'}
                </span>
                <span className="font-mono tabular-nums font-medium text-emerald-700">
                  − {formatKes(metrics.totalDeductibleKes)}
                </span>
              </div>
              <div className="flex justify-between pt-2.5 border-t border-slate-200 font-semibold">
                <span className="text-slate-900">
                  {isSw ? 'Faida Halisi' : 'Net Taxable Profit'}
                </span>
                <span className="font-mono tabular-nums text-slate-900">
                  {formatKes(metrics.netTaxableProfitKes)}
                </span>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 border border-slate-200 rounded-xl p-3">
              {metrics.belowThreshold
                ? isSw
                  ? 'Faida yako iko chini ya KES 288,000 kwa mwaka. Kodi yako ni KES 0.'
                  : 'Because your Net Profit is below KES 288,000/year, your tax payable is KES 0.'
                : isSw
                ? 'Endelea kukusanya risiti za eTIMS ili kupunguza faida inayotozwa kodi.'
                : 'Keep scanning eTIMS receipts and logging vibarua to reduce taxable profit.'}
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2.5">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <BookOpenCheck className="w-4 h-4 text-emerald-700" />
              <span>
                {isSw ? 'Mambo 3 Muhimu ya eTIMS' : '3 Golden eTIMS Rules'}
              </span>
            </div>
            <ul className="space-y-2 text-xs text-slate-600 leading-relaxed">
              <li>
                1.{' '}
                {isSw
                  ? 'Chama au kiwanda kinapotuma Reverse Invoice, una siku 30 za kukubali au kupinga.'
                  : 'You have 30 days to confirm or dispute any Reverse Invoice sent by a co-op or factory.'}
              </li>
              <li>
                2.{' '}
                {isSw
                  ? 'Daima omba risiti yenye eTIMS CUIN unaponunua mbegu, mbolea au dawa za mifugo.'
                  : 'Always ask your agro-vet for a receipt with an eTIMS CUIN so KRA accepts the deduction.'}
              </li>
              <li>
                3.{' '}
                {isSw
                  ? 'Vibarua wa shamba hawahitaji eTIMS—tumia orodha ya Muster Roll yenye majina na ID.'
                  : 'Casual farm labor (vibarua) needs no eTIMS receipt—just keep a signed Muster Roll.'}
              </li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
};
