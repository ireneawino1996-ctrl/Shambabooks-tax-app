import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Loader2,
  Mic,
  MicOff,
  Receipt,
  Sparkles,
  Upload,
  Users,
  WifiOff,
} from 'lucide-react';
import type {
  CasualLaborLog,
  DeductibleExpense,
  ExpenseCategory,
  Language,
  MusterWorker,
} from '../types/shambabooks';
import {
  SAMPLE_ETIMS_RECEIPT_URL,
  SAMPLE_LABOR_PRESETS,
  SAMPLE_NON_ETIMS_RECEIPT_URL,
} from '../data/initialFarmData';
import { formatKes } from '../utils/taxCalculations';

interface ScanAndLaborViewProps {
  language: Language;
  isOfflineMode: boolean;
  expenses: DeductibleExpense[];
  laborLogs: CasualLaborLog[];
  onAddExpense: (expense: DeductibleExpense) => void;
  onQueueOfflineReceipt: (imageDataUrl: string) => void;
  onAddLaborLog: (log: CasualLaborLog) => void;
  onUpdateLaborWorkerId: (logId: string, workerId: string, nationalId: string) => void;
  onQueueOfflineLabor: (note: string) => void;
}

interface ScannedReceiptResult {
  supplierName: string;
  supplierKraPin: string;
  cuin: string;
  hasValidEtims: boolean;
  receiptDate: string;
  category: ExpenseCategory;
  itemsSummary: string;
  totalAmountKes: number;
  complianceAdviceEn: string;
  complianceAdviceSw: string;
}

interface ParsedLaborResult {
  task: string;
  workerCount: number;
  totalAmountKes: number;
  paymentMethod: 'M-Pesa' | 'Cash';
  workDate: string;
  workers: Array<{
    fullName: string;
    nationalId: string;
    amountKes: number;
  }>;
  summaryEn: string;
  summarySw: string;
}

export const ScanAndLaborView: React.FC<ScanAndLaborViewProps> = ({
  language,
  isOfflineMode,
  expenses,
  laborLogs,
  onAddExpense,
  onQueueOfflineReceipt,
  onAddLaborLog,
  onUpdateLaborWorkerId,
  onQueueOfflineLabor,
}) => {
  const isSw = language === 'sw';
  const [subTab, setSubTab] = useState<'receipt' | 'labor'>('receipt');

  // Receipt OCR state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);
  const [scanningReceipt, setScanningReceipt] = useState(false);
  const [receiptError, setReceiptError] = useState<string | null>(null);
  const [receiptOfflineMsg, setReceiptOfflineMsg] = useState<string | null>(null);
  const [scannedResult, setScannedResult] = useState<ScannedReceiptResult | null>(
    null
  );
  const [expenseFilter, setExpenseFilter] = useState<'all' | 'valid' | 'missing'>(
    'all'
  );

  // Casual Labor Logger state
  const [laborInput, setLaborInput] = useState(SAMPLE_LABOR_PRESETS[0]);
  const [isListening, setIsListening] = useState(false);
  const [voiceFeedback, setVoiceFeedback] = useState<string | null>(null);
  const [parsingLabor, setParsingLabor] = useState(false);
  const [laborError, setLaborError] = useState<string | null>(null);
  const [laborOfflineMsg, setLaborOfflineMsg] = useState<string | null>(null);
  const [draftLabor, setDraftLabor] = useState<ParsedLaborResult | null>(null);

  async function scanBase64Receipt(
    base64Data: string,
    mimeType: string,
    displayUrl: string
  ) {
    setReceiptError(null);
    setReceiptOfflineMsg(null);
    setScannedResult(null);
    setPreviewImageUrl(displayUrl);

    if (isOfflineMode) {
      onQueueOfflineReceipt(displayUrl);
      setReceiptOfflineMsg(
        isSw
          ? 'Risiti imehifadhiwa kwenye simu yako (Offline). Itasomwa na AI pindi mtandao ukirudi.'
          : 'Offline Shamba Mode: Receipt photo cached locally and queued for AI eTIMS verification when 3G/4G returns.'
      );
      return;
    }

    setScanningReceipt(true);
    try {
      const res = await fetch('/api/ai/scan-receipt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: base64Data, mimeType }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to scan receipt.');
      }
      setScannedResult(data as ScannedReceiptResult);
    } catch (err) {
      setReceiptError(
        err instanceof Error ? err.message : 'Unable to analyze receipt.'
      );
    } finally {
      setScanningReceipt(false);
    }
  }

  async function handleTestSampleReceipt(sampleUrl: string) {
    setReceiptError(null);
    try {
      const response = await fetch(sampleUrl);
      const blob = await response.blob();
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = String(reader.result || '');
        const commaIdx = result.indexOf(',');
        const base64 = commaIdx >= 0 ? result.slice(commaIdx + 1) : result;
        scanBase64Receipt(base64, blob.type || 'image/jpeg', sampleUrl);
      };
      reader.readAsDataURL(blob);
    } catch {
      setReceiptError(
        isSw
          ? 'Imeshindwa kupakia picha ya mfano.'
          : 'Could not load sample receipt image.'
      );
    }
  }

  function handleFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      const dataUrl = String(reader.result || '');
      const commaIdx = dataUrl.indexOf(',');
      const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
      scanBase64Receipt(base64, file.type || 'image/jpeg', dataUrl);
    };
    reader.readAsDataURL(file);
  }

  function handleSaveScannedReceipt() {
    if (!scannedResult) return;
    const newExpense: DeductibleExpense = {
      id: `exp-${Date.now()}`,
      supplierName: scannedResult.supplierName || 'Agro-Input Supplier',
      supplierKraPin: scannedResult.supplierKraPin || '',
      cuin: scannedResult.cuin || '',
      hasValidEtims: Boolean(scannedResult.hasValidEtims && scannedResult.cuin),
      receiptDate:
        scannedResult.receiptDate || new Date().toISOString().slice(0, 10),
      category: scannedResult.category || 'Agro-Vet & Inputs',
      itemsSummary: scannedResult.itemsSummary || 'Farm inputs',
      amountKes: Number(scannedResult.totalAmountKes) || 0,
      imageUrl: previewImageUrl || undefined,
      complianceAdviceEn: scannedResult.complianceAdviceEn,
      complianceAdviceSw: scannedResult.complianceAdviceSw,
      synced: true,
    };
    onAddExpense(newExpense);
    setScannedResult(null);
    setPreviewImageUrl(null);
  }

  function handleToggleVoiceMic() {
    setVoiceFeedback(null);
    const SpeechRec =
      (window as unknown as Record<string, unknown>).SpeechRecognition ||
      (window as unknown as Record<string, unknown>).webkitSpeechRecognition;

    if (!SpeechRec) {
      setVoiceFeedback(
        isSw
          ? 'Kivinjari hiki hakiauni maikrofoni ya moja kwa moja. Tumia mifano ya sauti au andika hapa chini.'
          : 'Live microphone transcription is unavailable in this browser. Tap a Kiswahili/English sample phrase or type naturally below.'
      );
      return;
    }

    if (isListening) {
      setIsListening(false);
      return;
    }

    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const recognition = new (SpeechRec as any)();
      recognition.lang = isSw ? 'sw-KE' : 'en-KE';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      setIsListening(true);

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      recognition.onresult = (event: any) => {
        const transcript = event.results?.[0]?.[0]?.transcript;
        if (transcript) {
          setLaborInput(transcript);
        }
        setIsListening(false);
      };
      recognition.onerror = () => {
        setIsListening(false);
        setVoiceFeedback(
          isSw
            ? 'Haikuweza kusikia sauti. Tafadhali andika au chagua mfano.'
            : 'Could not capture audio. Please type or pick a sample note below.'
        );
      };
      recognition.onend = () => {
        setIsListening(false);
      };
      recognition.start();
    } catch {
      setIsListening(false);
    }
  }

  async function handleParseLabor(e: React.FormEvent) {
    e.preventDefault();
    setLaborError(null);
    setLaborOfflineMsg(null);
    setDraftLabor(null);

    if (!laborInput.trim()) {
      setLaborError(
        isSw
          ? 'Tafadhali andika au sema malipo ya vibarua.'
          : 'Please enter or dictate the casual labor payment.'
      );
      return;
    }

    if (isOfflineMode) {
      onQueueOfflineLabor(laborInput.trim());
      setLaborOfflineMsg(
        isSw
          ? 'Orodha ya vibarua imehifadhiwa Offline na itasawazishwa mtandao ukirudi.'
          : 'Offline Shamba Mode: Labor note queued locally and will generate your Muster Roll once connected.'
      );
      return;
    }

    setParsingLabor(true);
    try {
      const res = await fetch('/api/ai/parse-labor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: laborInput }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to parse casual labor.');
      }
      setDraftLabor(data as ParsedLaborResult);
    } catch (err) {
      setLaborError(
        err instanceof Error ? err.message : 'Unable to create muster roll.'
      );
    } finally {
      setParsingLabor(false);
    }
  }

  function handleSaveMusterRoll() {
    if (!draftLabor) return;
    const workers: MusterWorker[] = draftLabor.workers.map((w, idx) => ({
      id: `w-${Date.now()}-${idx}`,
      fullName: w.fullName,
      nationalId: w.nationalId || '',
      phoneOrSignOff:
        draftLabor.paymentMethod === 'M-Pesa' ? 'M-Pesa Paid' : 'Cash Signed',
      amountKes: Number(w.amountKes) || 0,
    }));
    const newLog: CasualLaborLog = {
      id: `lab-${Date.now()}`,
      workDate: draftLabor.workDate || new Date().toISOString().slice(0, 10),
      task: draftLabor.task,
      workerCount: draftLabor.workerCount || workers.length,
      totalAmountKes: Number(draftLabor.totalAmountKes) || 0,
      paymentMethod:
        draftLabor.paymentMethod === 'Cash' ? 'Cash' : 'M-Pesa',
      workers,
      originalNote: laborInput,
      auditReady: true,
      synced: true,
    };
    onAddLaborLog(newLog);
    setDraftLabor(null);
    setLaborInput('');
  }

  const filteredExpenses = expenses.filter((exp) => {
    if (expenseFilter === 'valid') return exp.hasValidEtims;
    if (expenseFilter === 'missing') return !exp.hasValidEtims;
    return true;
  });

  return (
    <div className="space-y-8">
      {/* Page Title + Segmented Sub-Tab */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            {isSw
              ? 'Risiti za Pembejeo & Orodha ya Vibarua'
              : 'Receipt Scanner & Casual Labor Logger'}
          </h1>
          <p className="text-sm sm:text-base text-slate-600 max-w-2xl">
            {isSw
              ? 'Thibitisha nambari ya eTIMS CUIN kwenye risiti za agro-vet, au rekodi malipo ya vibarua kwa Kiswahili bila risiti ya eTIMS.'
              : 'Verify eTIMS CUIN numbers on agro-vet receipts, or log casual farm workers (vibarua) in Kiswahili/English to build a KRA-audit-ready Muster Roll.'}
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl self-start">
          <button
            type="button"
            onClick={() => setSubTab('receipt')}
            className={`min-h-[40px] px-4 py-2 rounded-lg text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap ${
              subTab === 'receipt'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Receipt className="w-4 h-4" />
            <span>{isSw ? 'Kagua Risiti (OCR)' : 'Scan Receipt (eTIMS)'}</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('labor')}
            className={`min-h-[40px] px-4 py-2 rounded-lg text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap ${
              subTab === 'labor'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>
              {isSw ? 'Vibarua (Muster Roll)' : 'Casual Labor (Vibarua)'}
            </span>
          </button>
        </div>
      </div>

      {/* SUBTAB 1: RECEIPT OCR & eTIMS VALIDATOR */}
      {subTab === 'receipt' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Capture / Sample Selector */}
            <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
              <div className="space-y-1">
                <h2 className="font-display text-lg font-semibold text-slate-900">
                  {isSw
                    ? 'Piga Picha au Pakia Risiti ya Duka'
                    : 'Snap or Upload Farm Input Receipt'}
                </h2>
                <p className="text-sm text-slate-600">
                  {isSw
                    ? 'AI itasoma jina la duka, KRA PIN, na nambari ya eTIMS CUIN.'
                    : 'AI reads supplier KRA PIN, items, total KES, and checks for a valid eTIMS CUIN.'}
                </p>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFileSelected}
                className="hidden"
              />

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={scanningReceipt}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                >
                  <Camera className="w-4 h-4" />
                  <span>
                    {isSw ? 'Piga Picha / Pakia Risiti' : 'Take Photo / Upload'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    handleTestSampleReceipt(SAMPLE_ETIMS_RECEIPT_URL)
                  }
                  disabled={scanningReceipt}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                >
                  <Upload className="w-4 h-4" />
                  <span>
                    {isSw
                      ? 'Jaribu Risiti Halali (eTIMS)'
                      : 'Test Valid eTIMS Receipt'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    handleTestSampleReceipt(SAMPLE_NON_ETIMS_RECEIPT_URL)
                  }
                  disabled={scanningReceipt}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                >
                  <AlertTriangle className="w-4 h-4" />
                  <span>
                    {isSw
                      ? 'Jaribu Risiti Bila eTIMS'
                      : 'Test Receipt Missing CUIN'}
                  </span>
                </button>
              </div>

              {previewImageUrl && (
                <div className="border border-slate-200 rounded-xl overflow-hidden bg-slate-100 max-h-80 flex items-center justify-center">
                  <img
                    src={previewImageUrl}
                    alt="Uploaded farm receipt preview"
                    referrerPolicy="no-referrer"
                    className="max-h-80 w-auto object-contain"
                  />
                </div>
              )}

              {receiptError && (
                <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800">
                  {receiptError}
                </div>
              )}

              {receiptOfflineMsg && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-900 inline-flex items-center gap-2 w-full">
                  <WifiOff className="w-4 h-4 shrink-0" />
                  <span>{receiptOfflineMsg}</span>
                </div>
              )}
            </div>

            {/* OCR Result + Compliance Guardrail */}
            <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between">
              {scanningReceipt ? (
                <div className="h-full flex flex-col items-center justify-center py-12 space-y-3 text-center">
                  <Loader2 className="w-8 h-8 animate-spin text-emerald-700" />
                  <p className="font-display font-semibold text-slate-900">
                    {isSw
                      ? 'AI inasoma risiti na kukagua nambari ya eTIMS...'
                      : 'Extracting receipt fields & checking eTIMS CUIN...'}
                  </p>
                </div>
              ) : scannedResult ? (
                <div className="space-y-5">
                  {/* Compliance Guardrail Banner */}
                  <div
                    className={`rounded-xl p-4 border ${
                      scannedResult.hasValidEtims && scannedResult.cuin
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                        : 'bg-amber-50 border-amber-200 text-amber-950'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      {scannedResult.hasValidEtims && scannedResult.cuin ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                      ) : (
                        <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                      )}
                      <div className="space-y-1">
                        <p className="font-semibold text-sm">
                          {scannedResult.hasValidEtims && scannedResult.cuin
                            ? isSw
                              ? 'Risiti Halali ya eTIMS Imethibitishwa'
                              : 'Valid eTIMS Receipt Verified'
                            : isSw
                            ? 'Onyo la KRA: Haina Nambari ya eTIMS CUIN'
                            : 'KRA Compliance Warning: Missing eTIMS CUIN'}
                        </p>
                        <p className="text-sm leading-relaxed">
                          {isSw
                            ? scannedResult.complianceAdviceSw
                            : scannedResult.complianceAdviceEn}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Extracted Details */}
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-xs text-slate-500">
                        {isSw ? 'Muuzaji' : 'Supplier'}
                      </p>
                      <p className="font-medium text-slate-900 mt-0.5">
                        {scannedResult.supplierName}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">KRA PIN</p>
                      <p className="font-mono tabular-nums text-slate-900 mt-0.5">
                        {scannedResult.supplierKraPin || 'MISSING'}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">eTIMS CUIN</p>
                      <p className="font-mono tabular-nums text-slate-900 mt-0.5">
                        {scannedResult.cuin || 'NONE FOUND'}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">
                        {isSw ? 'Tarehe' : 'Date'}
                      </p>
                      <p className="font-mono tabular-nums text-slate-900 mt-0.5">
                        {scannedResult.receiptDate}
                      </p>
                    </div>
                    <div className="col-span-2">
                      <p className="text-xs text-slate-500">
                        {isSw ? 'Bidhaa' : 'Items'} ({scannedResult.category})
                      </p>
                      <p className="text-slate-900 mt-0.5">
                        {scannedResult.itemsSummary}
                      </p>
                    </div>
                    <div className="col-span-2 pt-3 border-t border-slate-200 flex items-center justify-between">
                      <span className="font-semibold text-slate-900">
                        {isSw ? 'Jumla (KES)' : 'Total Amount'}
                      </span>
                      <span className="font-mono tabular-nums text-lg font-bold text-slate-900">
                        {formatKes(scannedResult.totalAmountKes)}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleSaveScannedReceipt}
                    className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-medium transition-colors"
                  >
                    {isSw
                      ? 'Hifadhi kwenye Daftari ya Gharama'
                      : 'Save to Farm Expense Ledger'}
                  </button>
                </div>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-center py-10 px-4 space-y-3">
                  <Receipt className="w-8 h-8 text-slate-400" />
                  <p className="font-display font-semibold text-slate-900">
                    {isSw
                      ? 'Ulinzi wa Risiti za eTIMS'
                      : 'Protect Every Shilling of Input Cost'}
                  </p>
                  <p className="text-sm text-slate-500 max-w-sm">
                    {isSw
                      ? 'Jaribu kupakia risiti ya agro-vet au tumia mifano miwili upande wa kushoto kuona jinsi AI inavyotambua nambari ya CUIN.'
                      : 'Upload any agro-vet, fuel, or hardware receipt, or click one of the sample Kenyan receipts on the left to test live Gemini Vision extraction.'}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Saved Deductible Expenses Table */}
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="p-5 sm:p-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <h2 className="font-display text-lg font-semibold text-slate-900">
                {isSw
                  ? 'Daftari ya Risiti za Pembejeo'
                  : 'Deductible Farm Input Ledger'}
              </h2>
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto">
                {(
                  [
                    ['all', isSw ? 'Zote' : 'All'],
                    ['valid', isSw ? 'Halali (eTIMS)' : 'Valid CUIN'],
                    ['missing', isSw ? 'Zinakosa CUIN' : 'Missing CUIN'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setExpenseFilter(key)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap min-h-[36px] ${
                      expenseFilter === key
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
                    <th className="py-3 px-4">{isSw ? 'Duka' : 'Supplier'}</th>
                    <th className="py-3 px-4">{isSw ? 'Maelezo' : 'Items'}</th>
                    <th className="py-3 px-4">eTIMS CUIN</th>
                    <th className="py-3 px-4 text-right">
                      {isSw ? 'Kiasi' : 'Amount'}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredExpenses.map((exp) => (
                    <tr key={exp.id} className="hover:bg-slate-50/80">
                      <td className="py-3.5 px-4 font-mono tabular-nums text-xs text-slate-600 whitespace-nowrap">
                        {exp.receiptDate}
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-medium text-slate-900">
                          {exp.supplierName}
                        </p>
                        <p className="text-xs text-slate-500 font-mono">
                          {exp.supplierKraPin || 'No KRA PIN'}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-slate-700">
                        <p>{exp.itemsSummary}</p>
                        <p className="text-xs text-slate-500">{exp.category}</p>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {exp.hasValidEtims ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-mono text-emerald-800 font-medium">
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                            {exp.cuin}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs text-amber-800 font-medium">
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                            {isSw ? 'Haina eTIMS CUIN' : 'Missing CUIN'}
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                        {formatKes(exp.amountKes)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 2: CASUAL LABOR VOICE/CHAT LOGGER & MUSTER ROLL */}
      {subTab === 'labor' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form
              onSubmit={handleParseLabor}
              className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
            >
              <div className="space-y-1">
                <h2 className="font-display text-lg font-semibold text-slate-900">
                  {isSw
                    ? 'Sema au Andika Malipo ya Vibarua'
                    : 'Voice / Chat Casual Labor Logger'}
                </h2>
                <p className="text-sm text-slate-600">
                  {isSw
                    ? 'Mishahara ya vibarua haihitaji risiti ya eTIMS, mradi tu uwe na orodha (Muster Roll) ya majina, nambari ya kitambulisho, na kazi.'
                    : 'Casual farm wages (vibarua) are exempt from eTIMS receipts. Speak or type in Kiswahili, Sheng, or English to auto-build an audit-ready Muster Roll.'}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {SAMPLE_LABOR_PRESETS.map((phrase, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setLaborInput(phrase);
                      setDraftLabor(null);
                    }}
                    className="text-left px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs text-slate-700 transition-colors"
                  >
                    “{phrase}”
                  </button>
                ))}
              </div>

              <textarea
                rows={3}
                value={laborInput}
                onChange={(e) => setLaborInput(e.target.value)}
                placeholder={
                  isSw
                    ? 'Mfano: Nimelipa vibarua watatu 1,500 leo kupalilia mahindi'
                    : 'e.g. Nimelipa vibarua watatu 1,500 leo kupalilia mahindi'
                }
                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />

              {voiceFeedback && (
                <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                  {voiceFeedback}
                </p>
              )}

              {laborError && (
                <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800">
                  {laborError}
                </div>
              )}

              {laborOfflineMsg && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-900 inline-flex items-center gap-2 w-full">
                  <WifiOff className="w-4 h-4 shrink-0" />
                  <span>{laborOfflineMsg}</span>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={handleToggleVoiceMic}
                  className={`min-h-[44px] px-4 py-2 rounded-xl border text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap ${
                    isListening
                      ? 'bg-red-50 border-red-300 text-red-700'
                      : 'bg-white border-slate-300 hover:bg-slate-50 text-slate-800'
                  }`}
                >
                  {isListening ? (
                    <MicOff className="w-4 h-4" />
                  ) : (
                    <Mic className="w-4 h-4 text-emerald-700" />
                  )}
                  <span>
                    {isListening
                      ? isSw
                        ? 'Inasikiliza... Bonyeza Kusimamisha'
                        : 'Listening... Tap to Stop'
                      : isSw
                      ? 'Sema kwa Kiswahili / English'
                      : 'Dictate (Kiswahili / English)'}
                  </span>
                </button>

                <button
                  type="submit"
                  disabled={parsingLabor}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                >
                  {parsingLabor ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Sparkles className="w-4 h-4" />
                  )}
                  <span>
                    {parsingLabor
                      ? isSw
                        ? 'Inaunda Muster Roll...'
                        : 'Building Muster Roll...'
                      : isSw
                      ? 'Unda Orodha ya Vibarua'
                      : 'Generate Muster Roll'}
                  </span>
                </button>
              </div>
            </form>

            {/* Draft Muster Roll Preview */}
            <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between">
              {draftLabor ? (
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-medium text-emerald-800">
                        {isSw
                          ? 'Orodha ya Ukaguzi wa KRA (Haina haja ya eTIMS)'
                          : 'Audit-Ready Casual Labor Muster Roll (eTIMS Exempt)'}
                      </p>
                      <h3 className="font-display text-lg font-bold text-slate-900 mt-0.5">
                        {draftLabor.task}
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {draftLabor.workDate} · {draftLabor.workerCount}{' '}
                        {isSw ? 'vibarua' : 'workers'} · {draftLabor.paymentMethod}
                      </p>
                    </div>
                    <p className="font-mono tabular-nums text-lg font-bold text-slate-900">
                      {formatKes(draftLabor.totalAmountKes)}
                    </p>
                  </div>

                  <div className="border border-slate-200 rounded-xl divide-y divide-slate-100">
                    {draftLabor.workers.map((w, idx) => (
                      <div
                        key={idx}
                        className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm"
                      >
                        <div className="flex-1 min-w-0">
                          <input
                            type="text"
                            value={w.fullName}
                            onChange={(e) => {
                              const next = [...draftLabor.workers];
                              next[idx] = { ...next[idx], fullName: e.target.value };
                              setDraftLabor({ ...draftLabor, workers: next });
                            }}
                            className="w-full font-medium text-slate-900 bg-transparent border-b border-transparent focus:border-emerald-700 focus:outline-none py-0.5"
                          />
                          <input
                            type="text"
                            value={w.nationalId}
                            onChange={(e) => {
                              const next = [...draftLabor.workers];
                              next[idx] = {
                                ...next[idx],
                                nationalId: e.target.value,
                              };
                              setDraftLabor({ ...draftLabor, workers: next });
                            }}
                            placeholder={
                              isSw
                                ? 'Weka Nambari ya Kitambulisho (ID)'
                                : 'Enter National ID (e.g. 31904418)'
                            }
                            className="w-full text-xs font-mono text-slate-600 bg-slate-50 border border-slate-200 rounded px-2 py-1 mt-1 focus:outline-none focus:ring-1 focus:ring-emerald-700"
                          />
                        </div>
                        <span className="font-mono tabular-nums font-semibold text-slate-900 shrink-0">
                          {formatKes(w.amountKes)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={handleSaveMusterRoll}
                    className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-medium transition-colors"
                  >
                    {isSw
                      ? 'Hifadhi Muster Roll kwenye Daftari'
                      : 'Save Muster Roll to Farm Ledger'}
                  </button>
                </div>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-center py-10 px-4 space-y-3">
                  <Users className="w-8 h-8 text-slate-400" />
                  <p className="font-display font-semibold text-slate-900">
                    {isSw
                      ? 'Malipo ya Vibarua Bila Hofu ya KRA'
                      : 'Deduct Casual Wages Without eTIMS'}
                  </p>
                  <p className="text-sm text-slate-500 max-w-sm">
                    {isSw
                      ? 'Chagua au andika sentensi ya Kiswahili/English upande wa kushoto ili kutengeneza orodha ya majina na vitambulisho.'
                      : 'Enter or dictate any Kiswahili or English wage note on the left—AI splits the pay per worker and builds a KRA-ready Muster Roll.'}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Saved Casual Labor Muster Rolls */}
          <div className="space-y-4">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              {isSw
                ? 'Orodha Zilizohifadhiwa za Vibarua'
                : 'Saved Casual Labor Muster Rolls'}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {laborLogs.map((log) => (
                <div
                  key={log.id}
                  className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs text-slate-500 font-mono tabular-nums">
                        {log.workDate} · {log.paymentMethod} · {log.workerCount}{' '}
                        {isSw ? 'vibarua' : 'workers'}
                      </p>
                      <h3 className="font-display font-semibold text-slate-900 mt-0.5">
                        {log.task}
                      </h3>
                    </div>
                    <p className="font-mono tabular-nums font-bold text-slate-900 shrink-0">
                      {formatKes(log.totalAmountKes)}
                    </p>
                  </div>

                  <div className="divide-y divide-slate-100 border-t border-slate-100 pt-2">
                    {log.workers.map((w) => (
                      <div
                        key={w.id}
                        className="py-2 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-medium text-slate-800 truncate">
                            {w.fullName}
                          </p>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-slate-500">ID:</span>
                            <input
                              type="text"
                              value={w.nationalId}
                              onChange={(e) =>
                                onUpdateLaborWorkerId(log.id, w.id, e.target.value)
                              }
                              placeholder={isSw ? 'Weka ID' : 'Add ID'}
                              className="w-24 font-mono text-xs bg-slate-50 border border-slate-200 rounded px-1.5 py-0.5 text-slate-800"
                            />
                            <span className="text-slate-400">·</span>
                            <span className="text-slate-500 truncate">
                              {w.phoneOrSignOff}
                            </span>
                          </div>
                        </div>
                        <span className="font-mono tabular-nums font-medium text-slate-900 shrink-0">
                          {formatKes(w.amountKes)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
