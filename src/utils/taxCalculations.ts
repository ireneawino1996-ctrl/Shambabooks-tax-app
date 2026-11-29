import type {
  CasualLaborLog,
  DeductibleExpense,
  FarmProfile,
  ReverseInvoice,
  TaxSummaryMetrics,
} from '../types/shambabooks';

// Kenya PAYE / Individual annual tax-free threshold (KES 24,000/month * 12 = KES 288,000/yr)
export const ANNUAL_TAX_FREE_THRESHOLD_KES = 288000;

export function calculateTaxSummary(
  invoices: ReverseInvoice[],
  expenses: DeductibleExpense[],
  laborLogs: CasualLaborLog[]
): TaxSummaryMetrics {
  const grossApprovedSalesKes = invoices
    .filter((inv) => inv.status === 'approved')
    .reduce((sum, inv) => sum + inv.grossAmountKes, 0);

  const grossPendingSalesKes = invoices
    .filter((inv) => inv.status === 'pending')
    .reduce((sum, inv) => sum + inv.grossAmountKes, 0);

  const verifiedEtimsExpensesKes = expenses
    .filter((exp) => exp.hasValidEtims)
    .reduce((sum, exp) => sum + exp.amountKes, 0);

  const unverifiedNonEtimsKes = expenses
    .filter((exp) => !exp.hasValidEtims)
    .reduce((sum, exp) => sum + exp.amountKes, 0);

  const casualLaborExemptKes = laborLogs.reduce(
    (sum, log) => sum + log.totalAmountKes,
    0
  );

  const totalDeductibleKes = verifiedEtimsExpensesKes + casualLaborExemptKes;
  const netTaxableProfitKes = Math.max(
    0,
    grossApprovedSalesKes - totalDeductibleKes
  );

  const belowThreshold = netTaxableProfitKes <= ANNUAL_TAX_FREE_THRESHOLD_KES;

  // Individual graduated rates above KES 288,000/yr (after personal relief KES 28,800/yr)
  // First 288,000 @ 10% = 28,800, exactly offset by 28,800 personal relief => KES 0 payable.
  // Next 100,000 (288,001 to 388,000) @ 25%
  // Above 388,000 @ 30%
  let estimatedTaxPayableKes = 0;
  if (netTaxableProfitKes > ANNUAL_TAX_FREE_THRESHOLD_KES) {
    const excess = netTaxableProfitKes - ANNUAL_TAX_FREE_THRESHOLD_KES;
    const band25 = Math.min(excess, 100000);
    const band30 = Math.max(0, excess - 100000);
    estimatedTaxPayableKes = Math.round(band25 * 0.25 + band30 * 0.3);
  }

  // Approximate tax saved compared to being assessed on gross sales without deductions
  let hypotheticalTaxOnGross = 0;
  if (grossApprovedSalesKes > ANNUAL_TAX_FREE_THRESHOLD_KES) {
    const excessGross = grossApprovedSalesKes - ANNUAL_TAX_FREE_THRESHOLD_KES;
    hypotheticalTaxOnGross = Math.round(
      Math.min(excessGross, 100000) * 0.25 +
        Math.max(0, excessGross - 100000) * 0.3
    );
  }
  const taxSavedByRecordsKes = Math.max(
    Math.round(totalDeductibleKes * 0.1),
    hypotheticalTaxOnGross - estimatedTaxPayableKes
  );

  return {
    grossApprovedSalesKes,
    grossPendingSalesKes,
    verifiedEtimsExpensesKes,
    unverifiedNonEtimsKes,
    casualLaborExemptKes,
    totalDeductibleKes,
    netTaxableProfitKes,
    annualThresholdKes: ANNUAL_TAX_FREE_THRESHOLD_KES,
    belowThreshold,
    estimatedTaxPayableKes,
    taxSavedByRecordsKes,
  };
}

export function formatKes(amount: number): string {
  return `KES ${Math.round(amount).toLocaleString('en-KE')}`;
}

export function buildItaxScheduleCsv(
  profile: FarmProfile,
  metrics: TaxSummaryMetrics,
  invoices: ReverseInvoice[],
  expenses: DeductibleExpense[],
  laborLogs: CasualLaborLog[]
): string {
  const rows: string[][] = [
    ['SHAMBABOOKS AI - KRA iTAX INDIVIDUAL RETURN (IT1) SCHEDULE OF FARMING INCOME & EXPENDITURE'],
    ['Taxpayer Name', profile.farmerName, 'KRA PIN', profile.kraPin],
    ['County', profile.county, 'Cooperative', profile.cooperative],
    ['Filing Window', 'January 1 - June 30', 'Generated On', new Date().toISOString().slice(0, 10)],
    [],
    ['SECTION A: SUMMARY MAPPED TO iTAX IT1 FARMING SCHEDULE'],
    ['iTax IT1 Field', 'Description', 'Amount (KES)'],
    ['Gross Farming Turnover (eTIMS Reverse Invoices)', 'Confirmed cooperative & factory deliveries', String(metrics.grossApprovedSalesKes)],
    ['Less: Deductible Farm Inputs (With eTIMS CUIN)', 'Seeds, fertilizer, dairy meal, fuel, agro-vet', String(metrics.verifiedEtimsExpensesKes)],
    ['Less: Casual Farm Labor (Muster Roll Exempt)', 'Vibarua wages supported by signed muster roll', String(metrics.casualLaborExemptKes)],
    ['Net Taxable Farm Profit / (Loss)', 'Gross Sales minus Verified Deductions', String(metrics.netTaxableProfitKes)],
    ['Personal Tax-Free Threshold (Annual)', 'KES 24,000/month equivalent (Personal Relief KES 28,800/yr)', String(metrics.annualThresholdKes)],
    ['Estimated Income Tax Payable', metrics.belowThreshold ? 'KES 0 (Below Threshold - File Annual Nil/Low Return)' : 'Graduated PAYE/Individual Band', String(metrics.estimatedTaxPayableKes)],
    ['Non-eTIMS Expenses Flagged (Excluded from IT1)', 'Receipts missing CUIN - ask supplier next time', String(metrics.unverifiedNonEtimsKes)],
    [],
    ['SECTION B: CONFIRMED eTIMS BUYER-INITIATED (REVERSE) INVOICES'],
    ['Date', 'Buyer Name', 'Buyer PIN', 'Commodity', 'Quantity', 'eTIMS CUIN', 'Status', 'Gross KES'],
    ...invoices.map((inv) => [
      inv.invoiceDate,
      inv.buyerName,
      inv.buyerPin,
      inv.commodity,
      inv.quantityText,
      inv.cuin,
      inv.status.toUpperCase(),
      String(inv.grossAmountKes),
    ]),
    [],
    ['SECTION C: VERIFIED AGRO-INPUT EXPENSES (eTIMS CUIN)'],
    ['Date', 'Supplier', 'Supplier PIN', 'eTIMS CUIN', 'Category', 'Items', 'Valid eTIMS', 'Amount KES'],
    ...expenses.map((exp) => [
      exp.receiptDate,
      exp.supplierName,
      exp.supplierKraPin || 'MISSING',
      exp.cuin || 'MISSING',
      exp.category,
      exp.itemsSummary,
      exp.hasValidEtims ? 'YES' : 'NO (WARNING)',
      String(exp.amountKes),
    ]),
    [],
    ['SECTION D: CASUAL LABOR MUSTER ROLL (eTIMS EXEMPT)'],
    ['Date', 'Task', 'Worker Name', 'National ID', 'Payment Ref', 'Amount KES'],
    ...laborLogs.flatMap((log) =>
      log.workers.map((w) => [
        log.workDate,
        log.task,
        w.fullName,
        w.nationalId || 'PENDING ID',
        w.phoneOrSignOff || log.paymentMethod,
        String(w.amountKes),
      ])
    ),
  ];

  return rows
    .map((row) =>
      row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')
    )
    .join('\n');
}
