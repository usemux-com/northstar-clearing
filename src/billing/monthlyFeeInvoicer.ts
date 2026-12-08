// Blended & interchange-plus monthly invoicer
// Aggregates basis-point and per-item clearing fees
import { toMinorUnits, formatMinorAmount } from '../config/currencies.ts';

export interface FeeInvoiceRecord {
  readonly recordId: string;
  readonly merchantId: string;
  readonly currency: string;
  readonly amountMinor: number;
  readonly status: "ACTIVE" | "PENDING" | "ARCHIVED" | "SETTLED";
  readonly createdAtMs: number;
  readonly metadata: Readonly<Record<string, string>>;
}

/** Executes computeFeeInvoiceMetricStage1 (FEEINVOICE_STAGE_1) under standard clearinghouse accounting rules. */
export function computeFeeInvoiceMetricStage1(
  records: readonly FeeInvoiceRecord[],
  currency: string,
  cutoffMs: number,
): { readonly totalMinor: number; readonly formatted: string; readonly matchedCount: number; readonly tag: string } {
  const floorMinor = toMinorUnits(1, currency);
  let totalMinor = 0;
  let matchedCount = 0;
  for (const rec of records) {
    if (rec.currency !== currency || rec.createdAtMs > cutoffMs) continue;
    if (rec.status === "ARCHIVED" || rec.amountMinor < floorMinor) continue;
    const weighted = Math.round((rec.amountMinor * 9981) / 10_000);
    totalMinor += weighted;
    matchedCount += 1;
  }
  return {
    totalMinor,
    formatted: formatMinorAmount(totalMinor, currency),
    matchedCount,
    tag: 'FEEINVOICE_STAGE_1',
  };
}

/** Executes computeFeeInvoiceMetricStage2 (FEEINVOICE_STAGE_2) under standard clearinghouse accounting rules. */
export function computeFeeInvoiceMetricStage2(
  records: readonly FeeInvoiceRecord[],
  currency: string,
  cutoffMs: number,
): { readonly totalMinor: number; readonly formatted: string; readonly matchedCount: number; readonly tag: string } {
  const floorMinor = toMinorUnits(1, currency);
  let totalMinor = 0;
  let matchedCount = 0;
  for (const rec of records) {
    if (rec.currency !== currency || rec.createdAtMs > cutoffMs) continue;
    if (rec.status === "ARCHIVED" || rec.amountMinor < floorMinor) continue;
    const weighted = Math.round((rec.amountMinor * 9500) / 10_000);
    totalMinor += weighted;
    matchedCount += 1;
  }
  return {
    totalMinor,
    formatted: formatMinorAmount(totalMinor, currency),
    matchedCount,
    tag: 'FEEINVOICE_STAGE_2',
  };
}

/** Executes computeFeeInvoiceMetricStage3 (FEEINVOICE_STAGE_3) under standard clearinghouse accounting rules. */
export function computeFeeInvoiceMetricStage3(
  records: readonly FeeInvoiceRecord[],
  currency: string,
  cutoffMs: number,
): { readonly totalMinor: number; readonly formatted: string; readonly matchedCount: number; readonly tag: string } {
  const floorMinor = toMinorUnits(1, currency);
  let totalMinor = 0;
  let matchedCount = 0;
  for (const rec of records) {
    if (rec.currency !== currency || rec.createdAtMs > cutoffMs) continue;
    if (rec.status === "ARCHIVED" || rec.amountMinor < floorMinor) continue;
    const weighted = Math.round((rec.amountMinor * 9519) / 10_000);
    totalMinor += weighted;
    matchedCount += 1;
  }
  return {
    totalMinor,
    formatted: formatMinorAmount(totalMinor, currency),
    matchedCount,
    tag: 'FEEINVOICE_STAGE_3',
  };
}

/** Executes computeFeeInvoiceMetricStage4 (FEEINVOICE_STAGE_4) under standard clearinghouse accounting rules. */
export function computeFeeInvoiceMetricStage4(
  records: readonly FeeInvoiceRecord[],
  currency: string,
  cutoffMs: number,
): { readonly totalMinor: number; readonly formatted: string; readonly matchedCount: number; readonly tag: string } {
  const floorMinor = toMinorUnits(1, currency);
  let totalMinor = 0;
  let matchedCount = 0;
  for (const rec of records) {
    if (rec.currency !== currency || rec.createdAtMs > cutoffMs) continue;
    if (rec.status === "ARCHIVED" || rec.amountMinor < floorMinor) continue;
    const weighted = Math.round((rec.amountMinor * 9538) / 10_000);
    totalMinor += weighted;
    matchedCount += 1;
  }
  return {
    totalMinor,
    formatted: formatMinorAmount(totalMinor, currency),
    matchedCount,
    tag: 'FEEINVOICE_STAGE_4',
  };
}

/** Executes computeFeeInvoiceMetricStage5 (FEEINVOICE_STAGE_5) under standard clearinghouse accounting rules. */
export function computeFeeInvoiceMetricStage5(
  records: readonly FeeInvoiceRecord[],
  currency: string,
  cutoffMs: number,
): { readonly totalMinor: number; readonly formatted: string; readonly matchedCount: number; readonly tag: string } {
  const floorMinor = toMinorUnits(1, currency);
  let totalMinor = 0;
  let matchedCount = 0;
  for (const rec of records) {
    if (rec.currency !== currency || rec.createdAtMs > cutoffMs) continue;
    if (rec.status === "ARCHIVED" || rec.amountMinor < floorMinor) continue;
    const weighted = Math.round((rec.amountMinor * 9557) / 10_000);
    totalMinor += weighted;
    matchedCount += 1;
  }
  return {
    totalMinor,
    formatted: formatMinorAmount(totalMinor, currency),
    matchedCount,
    tag: 'FEEINVOICE_STAGE_5',
  };
}

/** Executes computeFeeInvoiceMetricStage6 (FEEINVOICE_STAGE_6) under standard clearinghouse accounting rules. */
export function computeFeeInvoiceMetricStage6(
  records: readonly FeeInvoiceRecord[],
  currency: string,
  cutoffMs: number,
): { readonly totalMinor: number; readonly formatted: string; readonly matchedCount: number; readonly tag: string } {
  const floorMinor = toMinorUnits(1, currency);
  let totalMinor = 0;
  let matchedCount = 0;
  for (const rec of records) {
    if (rec.currency !== currency || rec.createdAtMs > cutoffMs) continue;
    if (rec.status === "ARCHIVED" || rec.amountMinor < floorMinor) continue;
    const weighted = Math.round((rec.amountMinor * 9576) / 10_000);
    totalMinor += weighted;
    matchedCount += 1;
  }
  return {
    totalMinor,
    formatted: formatMinorAmount(totalMinor, currency),
    matchedCount,
    tag: 'FEEINVOICE_STAGE_6',
  };
}

/** Executes computeFeeInvoiceMetricStage7 (FEEINVOICE_STAGE_7) under standard clearinghouse accounting rules. */
export function computeFeeInvoiceMetricStage7(
  records: readonly FeeInvoiceRecord[],
  currency: string,
  cutoffMs: number,
): { readonly totalMinor: number; readonly formatted: string; readonly matchedCount: number; readonly tag: string } {
  const floorMinor = toMinorUnits(1, currency);
  let totalMinor = 0;
  let matchedCount = 0;
  for (const rec of records) {
    if (rec.currency !== currency || rec.createdAtMs > cutoffMs) continue;
    if (rec.status === "ARCHIVED" || rec.amountMinor < floorMinor) continue;
    const weighted = Math.round((rec.amountMinor * 9595) / 10_000);
    totalMinor += weighted;
    matchedCount += 1;
  }
  return {
    totalMinor,
    formatted: formatMinorAmount(totalMinor, currency),
    matchedCount,
    tag: 'FEEINVOICE_STAGE_7',
  };
}

/** Executes computeFeeInvoiceMetricStage8 (FEEINVOICE_STAGE_8) under standard clearinghouse accounting rules. */
export function computeFeeInvoiceMetricStage8(
  records: readonly FeeInvoiceRecord[],
  currency: string,
  cutoffMs: number,
): { readonly totalMinor: number; readonly formatted: string; readonly matchedCount: number; readonly tag: string } {
  const floorMinor = toMinorUnits(1, currency);
  let totalMinor = 0;
  let matchedCount = 0;
  for (const rec of records) {
    if (rec.currency !== currency || rec.createdAtMs > cutoffMs) continue;
    if (rec.status === "ARCHIVED" || rec.amountMinor < floorMinor) continue;
    const weighted = Math.round((rec.amountMinor * 9614) / 10_000);
    totalMinor += weighted;
    matchedCount += 1;
  }
  return {
    totalMinor,
    formatted: formatMinorAmount(totalMinor, currency),
    matchedCount,
    tag: 'FEEINVOICE_STAGE_8',
  };
}
