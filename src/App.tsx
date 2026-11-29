import React, { useEffect, useMemo, useState } from 'react';
import {
  Camera,
  FileSpreadsheet,
  Globe,
  MessageCircleQuestion,
  MessageSquareText,
  RefreshCw,
  ShieldCheck,
  Wifi,
  WifiOff,
} from 'lucide-react';
import type {
  CasualLaborLog,
  DeductibleExpense,
  Language,
  NavTab,
  ReverseInvoice,
  TutorMessage,
} from './types/shambabooks';
import {
  INITIAL_TUTOR_MESSAGES,
} from './data/initialFarmData';
import { calculateTaxSummary } from './utils/taxCalculations';
import {
  loadShambaState,
  saveShambaState,
  type OfflinePendingItem,
  type PersistedShambaState,
} from './utils/offlineStore';
import { ProfitShieldView } from './components/ProfitShieldView';
import { ReverseInvoicesView } from './components/ReverseInvoicesView';
import { ScanAndLaborView } from './components/ScanAndLaborView';
import { TaxTutorView } from './components/TaxTutorView';
import { ItaxAndUssdView } from './components/ItaxAndUssdView';

export default function App() {
  const [state, setState] = useState<PersistedShambaState>(() =>
    loadShambaState()
  );
  const [activeTab, setActiveTab] = useState<NavTab>('shield');
  const [isOfflineMode, setIsOfflineMode] = useState<boolean>(
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const [syncingQueue, setSyncingQueue] = useState(false);

  useEffect(() => {
    saveShambaState(state);
  }, [state]);

  useEffect(() => {
    const goOnline = () => setIsOfflineMode(false);
    const goOffline = () => setIsOfflineMode(true);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  const isSw = state.language === 'sw';

  const metrics = useMemo(
    () =>
      calculateTaxSummary(state.invoices, state.expenses, state.laborLogs),
    [state.invoices, state.expenses, state.laborLogs]
  );

  const pendingInvoicesCount = state.invoices.filter(
    (i) => i.status === 'pending'
  ).length;
  const nonEtimsCount = state.expenses.filter((e) => !e.hasValidEtims).length;

  function setLanguage(lang: Language) {
    setState((prev) => ({ ...prev, language: lang }));
  }

  function handleRespondInvoice(id: string, decision: 'approved' | 'disputed') {
    setState((prev) => ({
      ...prev,
      invoices: prev.invoices.map((inv) =>
        inv.id === id ? { ...inv, status: decision, daysLeftToConfirm: 0 } : inv
      ),
    }));
  }

  function handleAddParsedInvoice(invoice: ReverseInvoice) {
    setState((prev) => ({
      ...prev,
      invoices: [invoice, ...prev.invoices],
    }));
  }

  function handleAddExpense(expense: DeductibleExpense) {
    setState((prev) => ({
      ...prev,
      expenses: [expense, ...prev.expenses],
    }));
  }

  function handleAddLaborLog(log: CasualLaborLog) {
    setState((prev) => ({
      ...prev,
      laborLogs: [log, ...prev.laborLogs],
    }));
  }

  function handleUpdateLaborWorkerId(
    logId: string,
    workerId: string,
    nationalId: string
  ) {
    setState((prev) => ({
      ...prev,
      laborLogs: prev.laborLogs.map((log) =>
        log.id === logId
          ? {
              ...log,
              workers: log.workers.map((w) =>
                w.id === workerId ? { ...w, nationalId } : w
              ),
            }
          : log
      ),
    }));
  }

  function handleAddTutorMessages(userMsg: TutorMessage, modelMsg: TutorMessage) {
    setState((prev) => ({
      ...prev,
      tutorMessages: [...prev.tutorMessages, userMsg, modelMsg],
    }));
  }

  function handleResetChat() {
    setState((prev) => ({
      ...prev,
      tutorMessages: INITIAL_TUTOR_MESSAGES,
    }));
  }

  function queueOfflineItem(kind: OfflinePendingItem['kind'], payload: Record<string, string>) {
    const item: OfflinePendingItem = {
      id: `q-${Date.now()}`,
      kind,
      payload,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      offlineQueue: [...prev.offlineQueue, item],
    }));
  }

  async function handleSyncOfflineQueue() {
    if (isOfflineMode || state.offlineQueue.length === 0 || syncingQueue) return;
    setSyncingQueue(true);

    const remaining: OfflinePendingItem[] = [];
    for (const item of state.offlineQueue) {
      try {
        if (item.kind === 'sms') {
          const res = await fetch('/api/ai/parse-sms', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ smsText: item.payload.smsText }),
          });
          if (!res.ok) throw new Error('Sync error');
          const parsed = await res.json();
          handleAddParsedInvoice({
            id: `inv-${Date.now()}`,
            buyerName: parsed.buyerName || 'Cooperative Buyer',
            buyerPin: parsed.buyerPin || 'P000000000X',
            commodity: parsed.commodity || 'Produce',
            quantityText: parsed.quantityText || '1 lot',
            unitPriceKes: Number(parsed.unitPriceKes) || 0,
            grossAmountKes: Number(parsed.grossAmountKes) || 0,
            cuin: parsed.cuin || `KRAMW${String(Date.now()).slice(-10)}`,
            invoiceDate:
              parsed.invoiceDate || new Date().toISOString().slice(0, 10),
            daysLeftToConfirm: 30,
            status: 'pending',
            rawSms: item.payload.smsText,
            farmerPromptEn: parsed.farmerPromptEn,
            farmerPromptSw: parsed.farmerPromptSw,
            synced: true,
          });
        } else if (item.kind === 'labor') {
          const res = await fetch('/api/ai/parse-labor', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message: item.payload.note }),
          });
          if (!res.ok) throw new Error('Sync error');
          const parsed = await res.json();
          handleAddLaborLog({
            id: `lab-${Date.now()}`,
            workDate:
              parsed.workDate || new Date().toISOString().slice(0, 10),
            task: parsed.task,
            workerCount: parsed.workerCount || parsed.workers.length,
            totalAmountKes: Number(parsed.totalAmountKes) || 0,
            paymentMethod:
              parsed.paymentMethod === 'Cash' ? 'Cash' : 'M-Pesa',
            workers: (parsed.workers || []).map(
              (
                w: { fullName: string; nationalId: string; amountKes: number },
                i: number
              ) => ({
                id: `w-${Date.now()}-${i}`,
                fullName: w.fullName,
                nationalId: w.nationalId || '',
                phoneOrSignOff: parsed.paymentMethod || 'M-Pesa',
                amountKes: Number(w.amountKes) || 0,
              })
            ),
            originalNote: item.payload.note,
            auditReady: true,
            synced: true,
          });
        } else if (item.kind === 'receipt') {
          const dataUrl = item.payload.imageDataUrl;
          const commaIdx = dataUrl.indexOf(',');
          const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
          const res = await fetch('/api/ai/scan-receipt', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              imageBase64: base64,
              mimeType: 'image/jpeg',
            }),
          });
          if (!res.ok) throw new Error('Sync error');
          const parsed = await res.json();
          handleAddExpense({
            id: `exp-${Date.now()}`,
            supplierName: parsed.supplierName || 'Agrovet',
            supplierKraPin: parsed.supplierKraPin || '',
            cuin: parsed.cuin || '',
            hasValidEtims: Boolean(parsed.hasValidEtims && parsed.cuin),
            receiptDate:
              parsed.receiptDate || new Date().toISOString().slice(0, 10),
            category: parsed.category || 'Agro-Vet & Inputs',
            itemsSummary: parsed.itemsSummary || 'Farm inputs',
            amountKes: Number(parsed.totalAmountKes) || 0,
            imageUrl: dataUrl,
            complianceAdviceEn: parsed.complianceAdviceEn,
            complianceAdviceSw: parsed.complianceAdviceSw,
            synced: true,
          });
        }
      } catch {
        remaining.push(item);
      }
    }

    setState((prev) => ({
      ...prev,
      offlineQueue: remaining,
    }));
    setSyncingQueue(false);
  }

  const navItems: Array<{ id: NavTab; labelEn: string; labelSw: string }> = [
    { id: 'shield', labelEn: 'Profit Shield', labelSw: 'Faida Yako' },
    { id: 'invoices', labelEn: 'Reverse Invoices', labelSw: 'Ankara za eTIMS' },
    { id: 'capture', labelEn: 'Scan & Labor', labelSw: 'Risiti & Vibarua' },
    { id: 'tutor', labelEn: 'Tax Tutor', labelSw: 'Mshauri' },
    { id: 'itax', labelEn: 'iTax & USSD', labelSw: 'iTax & *222#' },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20 md:pb-12">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 md:h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element brand wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('shield')}
            className="font-display text-lg sm:text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 text-left"
          >
            ShambaBooks
          </button>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium"
          >
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-5 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-emerald-700 text-emerald-800'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {isSw ? item.labelSw : item.labelEn}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary CTA */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('capture')}
              className="min-h-[40px] px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0"
            >
              {isSw ? 'Andika Gharama' : 'Log Expense'}
            </button>
          </div>
        </div>
      </header>

      {/* Workspace Toolbar (Language & Offline Shamba Sync Mode) */}
      <div className="border-b border-slate-200 bg-white no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <span>
              {isSw
                ? 'Daftari ya Faida ya Mkulima'
                : 'Smallholder Farm Accounting & eTIMS Assistant'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">{state.profile.kraPin}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Offline Shamba Mode Toggle & Sync Queue */}
            <button
              type="button"
              onClick={() => setIsOfflineMode((v) => !v)}
              className={`min-h-[36px] px-3 py-1.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                isOfflineMode
                  ? 'bg-amber-50 border-amber-300 text-amber-900'
                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {isOfflineMode ? (
                <WifiOff className="w-3.5 h-3.5" />
              ) : (
                <Wifi className="w-3.5 h-3.5 text-emerald-700" />
              )}
              <span>
                {isOfflineMode
                  ? isSw
                    ? 'Hali ya Offline'
                    : 'Offline Shamba Mode'
                  : isSw
                  ? 'Mtandao Uko Tayari'
                  : 'Online (Low-Data)'}
              </span>
            </button>

            {state.offlineQueue.length > 0 && (
              <button
                type="button"
                disabled={isOfflineMode || syncingQueue}
                onClick={handleSyncOfflineQueue}
                className="min-h-[36px] px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${syncingQueue ? 'animate-spin' : ''}`}
                />
                <span>
                  {isSw
                    ? `Sawazisha (${state.offlineQueue.length})`
                    : `Sync Queued (${state.offlineQueue.length})`}
                </span>
              </button>
            )}

            {/* Bilingual English / Kiswahili Segmented Toggle */}
            <div
              role="group"
              aria-label="Language switch"
              className="flex items-center gap-1 p-0.5 bg-slate-100 border border-slate-200 rounded-lg"
            >
              <Globe className="w-3.5 h-3.5 text-slate-500 ml-2 mr-0.5" />
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  state.language === 'en'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setLanguage('sw')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  state.language === 'sw'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Kiswahili
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Canvas */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {activeTab === 'shield' && (
          <ProfitShieldView
            language={state.language}
            profile={state.profile}
            metrics={metrics}
            invoices={state.invoices}
            expenses={state.expenses}
            laborLogs={state.laborLogs}
            onRespondInvoice={handleRespondInvoice}
            onNavigate={setActiveTab}
          />
        )}

        {activeTab === 'invoices' && (
          <ReverseInvoicesView
            language={state.language}
            isOfflineMode={isOfflineMode}
            invoices={state.invoices}
            onAddParsedInvoice={handleAddParsedInvoice}
            onQueueOfflineSms={(smsText) =>
              queueOfflineItem('sms', { smsText })
            }
            onRespondInvoice={handleRespondInvoice}
          />
        )}

        {activeTab === 'capture' && (
          <ScanAndLaborView
            language={state.language}
            isOfflineMode={isOfflineMode}
            expenses={state.expenses}
            laborLogs={state.laborLogs}
            onAddExpense={handleAddExpense}
            onQueueOfflineReceipt={(imageDataUrl) =>
              queueOfflineItem('receipt', { imageDataUrl })
            }
            onAddLaborLog={handleAddLaborLog}
            onUpdateLaborWorkerId={handleUpdateLaborWorkerId}
            onQueueOfflineLabor={(note) =>
              queueOfflineItem('labor', { note })
            }
          />
        )}

        {activeTab === 'tutor' && (
          <TaxTutorView
            language={state.language}
            isOfflineMode={isOfflineMode}
            profile={state.profile}
            metrics={metrics}
            nonEtimsCount={nonEtimsCount}
            pendingInvoicesCount={pendingInvoicesCount}
            messages={state.tutorMessages}
            onAddMessages={handleAddTutorMessages}
            onResetChat={handleResetChat}
          />
        )}

        {activeTab === 'itax' && (
          <ItaxAndUssdView
            language={state.language}
            profile={state.profile}
            metrics={metrics}
            invoices={state.invoices}
            expenses={state.expenses}
            laborLogs={state.laborLogs}
            onRespondInvoice={handleRespondInvoice}
          />
        )}
      </main>

      {/* Mobile Fixed Thumb-Zone Bottom Navigation Bar (<=15% sticky height cap) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 backdrop-blur-md border-t border-slate-200 grid grid-cols-5 items-center no-print"
      >
        {(
          [
            {
              id: 'shield',
              icon: ShieldCheck,
              label: isSw ? 'Faida' : 'Shield',
            },
            {
              id: 'invoices',
              icon: MessageSquareText,
              label: isSw ? 'Ankara' : 'Invoices',
            },
            {
              id: 'capture',
              icon: Camera,
              label: isSw ? 'Risiti' : 'Capture',
            },
            {
              id: 'tutor',
              icon: MessageCircleQuestion,
              label: isSw ? 'Mshauri' : 'Tutor',
            },
            {
              id: 'itax',
              icon: FileSpreadsheet,
              label: isSw ? 'iTax' : 'iTax',
            },
          ] as const
        ).map(({ id, icon: Icon, label }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                active ? 'text-emerald-800' : 'text-slate-500'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="truncate max-w-full px-1">{label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
