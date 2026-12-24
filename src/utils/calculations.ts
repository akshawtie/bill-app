import { LineItem, TaxMode } from '../types/models';

export interface LineItemCalculation {
  baseAmount: number;
  gstAmount: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  lineTotal: number;
}

export interface DocumentTotals {
  taxableSubtotal: number;
  totalCgst: number;
  totalSgst: number;
  totalIgst: number;
  totalGst: number;
  grandTotal: number;
  advancePaid: number;
  balanceDue: number;
}

export function round2(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Formula: Base Amount = Quantity × Rate (strictly independent of Event Duration).
 */
export function calculateLineItem(item: LineItem, taxMode: TaxMode): LineItemCalculation {
  const qty = Number.isFinite(item.quantity) ? item.quantity : 0;
  const rate = Number.isFinite(item.rate) ? item.rate : 0;
  const gstPct = Number.isFinite(item.gstPercent) ? item.gstPercent : 0;

  const baseAmount = round2(qty * rate);
  const gstAmount = round2(baseAmount * (gstPct / 100));

  if (taxMode === 'INTRA_STATE') {
    const cgstAmount = round2(gstAmount / 2);
    const sgstAmount = round2(gstAmount - cgstAmount);
    return {
      baseAmount,
      gstAmount,
      cgstAmount,
      sgstAmount,
      igstAmount: 0,
      lineTotal: round2(baseAmount + gstAmount),
    };
  }

  return {
    baseAmount,
    gstAmount,
    cgstAmount: 0,
    sgstAmount: 0,
    igstAmount: gstAmount,
    lineTotal: round2(baseAmount + gstAmount),
  };
}

export function calculateDocumentTotals(
  items: LineItem[],
  taxMode: TaxMode,
  advancePaid: number
): DocumentTotals {
  let taxableSubtotal = 0;
  let totalCgst = 0;
  let totalSgst = 0;
  let totalIgst = 0;

  for (const item of items) {
    const calc = calculateLineItem(item, taxMode);
    taxableSubtotal += calc.baseAmount;
    totalCgst += calc.cgstAmount;
    totalSgst += calc.sgstAmount;
    totalIgst += calc.igstAmount;
  }

  taxableSubtotal = round2(taxableSubtotal);
  totalCgst = round2(totalCgst);
  totalSgst = round2(totalSgst);
  totalIgst = round2(totalIgst);
  const totalGst = round2(totalCgst + totalSgst + totalIgst);
  const grandTotal = round2(taxableSubtotal + totalGst);
  const safeAdvance = round2(Number.isFinite(advancePaid) ? advancePaid : 0);
  const balanceDue = round2(grandTotal - safeAdvance);

  return {
    taxableSubtotal,
    totalCgst,
    totalSgst,
    totalIgst,
    totalGst,
    grandTotal,
    advancePaid: safeAdvance,
    balanceDue,
  };
}

export function formatTodayDDMMYYYY(): string {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yyyy = now.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

export function formatDocNumber(prefix: 'QT-' | 'INV-', seq: number): string {
  return `${prefix}${String(Math.max(1, seq)).padStart(3, '0')}`;
}
