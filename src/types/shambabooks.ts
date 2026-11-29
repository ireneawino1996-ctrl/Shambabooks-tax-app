export type Language = 'en' | 'sw';

export type NavTab = 'shield' | 'invoices' | 'capture' | 'tutor' | 'itax';

export type ReverseInvoiceStatus = 'pending' | 'approved' | 'disputed';

export interface ReverseInvoice {
  id: string;
  buyerName: string;
  buyerPin: string;
  commodity: string;
  quantityText: string;
  unitPriceKes: number;
  grossAmountKes: number;
  cuin: string;
  invoiceDate: string;
  daysLeftToConfirm: number;
  status: ReverseInvoiceStatus;
  rawSms?: string;
  farmerPromptEn: string;
  farmerPromptSw: string;
  synced: boolean;
}

export type ExpenseCategory =
  | 'Agro-Vet & Inputs'
  | 'Fertilizer & Seeds'
  | 'Fuel & Transport'
  | 'Hardware & Repairs'
  | 'Other';

export interface DeductibleExpense {
  id: string;
  supplierName: string;
  supplierKraPin: string;
  cuin: string;
  hasValidEtims: boolean;
  receiptDate: string;
  category: ExpenseCategory;
  itemsSummary: string;
  amountKes: number;
  imageUrl?: string;
  complianceAdviceEn: string;
  complianceAdviceSw: string;
  synced: boolean;
}

export interface MusterWorker {
  id: string;
  fullName: string;
  nationalId: string;
  phoneOrSignOff: string;
  amountKes: number;
}

export interface CasualLaborLog {
  id: string;
  workDate: string;
  task: string;
  workerCount: number;
  totalAmountKes: number;
  paymentMethod: 'M-Pesa' | 'Cash';
  workers: MusterWorker[];
  originalNote: string;
  auditReady: boolean;
  synced: boolean;
}

export interface TutorMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: string;
}

export interface FarmProfile {
  farmerName: string;
  county: string;
  cooperative: string;
  kraPin: string;
  phone: string;
  ussdPinLinked: boolean;
}

export interface TaxSummaryMetrics {
  grossApprovedSalesKes: number;
  grossPendingSalesKes: number;
  verifiedEtimsExpensesKes: number;
  unverifiedNonEtimsKes: number;
  casualLaborExemptKes: number;
  totalDeductibleKes: number;
  netTaxableProfitKes: number;
  annualThresholdKes: number;
  belowThreshold: boolean;
  estimatedTaxPayableKes: number;
  taxSavedByRecordsKes: number;
}
