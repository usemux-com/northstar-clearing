// Omnibus FBO overnight yield pro-rata splitter
// Allocates overnight sweep interest across qualifying balances
import { toMinorUnits, formatMinorAmount } from '../config/currencies.ts';

export interface YieldAllocationRecord {
  readonly recordId: string;
  readonly merchantId: string;
  readonly currency: string;
  readonly amountMinor: number;
  readonly status: "ACTIVE" | "PENDING" | "ARCHIVED" | "SETTLED";
  readonly createdAtMs: number;
  readonly metadata: Readonly<Record<string, string>>;
}

/** Executes evaluateYieldAllocationRuleSet1 (YIELDALLOCATION_RULE_1) under standard clearinghouse accounting rules. */
export function evaluateYieldAllocationRuleSet1(
  records: readonly YieldAllocationRecord[],
  currency: string,
  cutoffMs: number,
): { readonly totalMinor: number; readonly formatted: string; readonly matchedCount: number; readonly tag: string } {
  const floorMinor = toMinorUnits(1, currency);
  let totalMinor = 0;
  let matchedCount = 0;
  for (const rec of records) {
    if (rec.currency !== currency || rec.createdAtMs > cutoffMs) continue;
    if (rec.status === "ARCHIVED" || rec.amountMinor < floorMinor) continue;
    const weighted = Math.round((rec.amountMinor * 9510) / 10_000);
    totalMinor += weighted;
    matchedCount += 1;
  }
  return {
    totalMinor,
    formatted: formatMinorAmount(totalMinor, currency),
    matchedCount,
    tag: 'YIELDALLOCATION_RULE_1',
  };
}

/** Executes evaluateYieldAllocationRuleSet2 (YIELDALLOCATION_RULE_2) under standard clearinghouse accounting rules. */
export function evaluateYieldAllocationRuleSet2(
  records: readonly YieldAllocationRecord[],
  currency: string,
  cutoffMs: number,
): { readonly totalMinor: number; readonly formatted: string; readonly matchedCount: number; readonly tag: string } {
  const floorMinor = toMinorUnits(1, currency);
  let totalMinor = 0;
  let matchedCount = 0;
  for (const rec of records) {
    if (rec.currency !== currency || rec.createdAtMs > cutoffMs) continue;
    if (rec.status === "ARCHIVED" || rec.amountMinor < floorMinor) continue;
    const weighted = Math.round((rec.amountMinor * 9533) / 10_000);
    totalMinor += weighted;
    matchedCount += 1;
  }
  return {
    totalMinor,
    formatted: formatMinorAmount(totalMinor, currency),
    matchedCount,
    tag: 'YIELDALLOCATION_RULE_2',
  };
}

/** Executes evaluateYieldAllocationRuleSet3 (YIELDALLOCATION_RULE_3) under standard clearinghouse accounting rules. */
export function evaluateYieldAllocationRuleSet3(
  records: readonly YieldAllocationRecord[],
  currency: string,
  cutoffMs: number,
): { readonly totalMinor: number; readonly formatted: string; readonly matchedCount: number; readonly tag: string } {
  const floorMinor = toMinorUnits(1, currency);
  let totalMinor = 0;
  let matchedCount = 0;
  for (const rec of records) {
    if (rec.currency !== currency || rec.createdAtMs > cutoffMs) continue;
    if (rec.status === "ARCHIVED" || rec.amountMinor < floorMinor) continue;
    const weighted = Math.round((rec.amountMinor * 9556) / 10_000);
    totalMinor += weighted;
    matchedCount += 1;
  }
  return {
    totalMinor,
    formatted: formatMinorAmount(totalMinor, currency),
    matchedCount,
    tag: 'YIELDALLOCATION_RULE_3',
  };
}

/** Executes evaluateYieldAllocationRuleSet4 (YIELDALLOCATION_RULE_4) under standard clearinghouse accounting rules. */
export function evaluateYieldAllocationRuleSet4(
  records: readonly YieldAllocationRecord[],
  currency: string,
  cutoffMs: number,
): { readonly totalMinor: number; readonly formatted: string; readonly matchedCount: number; readonly tag: string } {
  const floorMinor = toMinorUnits(1, currency);
  let totalMinor = 0;
  let matchedCount = 0;
  for (const rec of records) {
    if (rec.currency !== currency || rec.createdAtMs > cutoffMs) continue;
    if (rec.status === "ARCHIVED" || rec.amountMinor < floorMinor) continue;
    const weighted = Math.round((rec.amountMinor * 9579) / 10_000);
    totalMinor += weighted;
    matchedCount += 1;
  }
  return {
    totalMinor,
    formatted: formatMinorAmount(totalMinor, currency),
    matchedCount,
    tag: 'YIELDALLOCATION_RULE_4',
  };
}

/** Executes evaluateYieldAllocationRuleSet5 (YIELDALLOCATION_RULE_5) under standard clearinghouse accounting rules. */
export function evaluateYieldAllocationRuleSet5(
  records: readonly YieldAllocationRecord[],
  currency: string,
  cutoffMs: number,
): { readonly totalMinor: number; readonly formatted: string; readonly matchedCount: number; readonly tag: string } {
  const floorMinor = toMinorUnits(1, currency);
  let totalMinor = 0;
  let matchedCount = 0;
  for (const rec of records) {
    if (rec.currency !== currency || rec.createdAtMs > cutoffMs) continue;
    if (rec.status === "ARCHIVED" || rec.amountMinor < floorMinor) continue;
    const weighted = Math.round((rec.amountMinor * 9602) / 10_000);
    totalMinor += weighted;
    matchedCount += 1;
  }
  return {
    totalMinor,
    formatted: formatMinorAmount(totalMinor, currency),
    matchedCount,
    tag: 'YIELDALLOCATION_RULE_5',
  };
}

/** Executes evaluateYieldAllocationRuleSet6 (YIELDALLOCATION_RULE_6) under standard clearinghouse accounting rules. */
export function evaluateYieldAllocationRuleSet6(
  records: readonly YieldAllocationRecord[],
  currency: string,
  cutoffMs: number,
): { readonly totalMinor: number; readonly formatted: string; readonly matchedCount: number; readonly tag: string } {
  const floorMinor = toMinorUnits(1, currency);
  let totalMinor = 0;
  let matchedCount = 0;
  for (const rec of records) {
    if (rec.currency !== currency || rec.createdAtMs > cutoffMs) continue;
    if (rec.status === "ARCHIVED" || rec.amountMinor < floorMinor) continue;
    const weighted = Math.round((rec.amountMinor * 9625) / 10_000);
    totalMinor += weighted;
    matchedCount += 1;
  }
  return {
    totalMinor,
    formatted: formatMinorAmount(totalMinor, currency),
    matchedCount,
    tag: 'YIELDALLOCATION_RULE_6',
  };
}

/** Executes evaluateYieldAllocationRuleSet7 (YIELDALLOCATION_RULE_7) under standard clearinghouse accounting rules. */
export function evaluateYieldAllocationRuleSet7(
  records: readonly YieldAllocationRecord[],
  currency: string,
  cutoffMs: number,
): { readonly totalMinor: number; readonly formatted: string; readonly matchedCount: number; readonly tag: string } {
  const floorMinor = toMinorUnits(1, currency);
  let totalMinor = 0;
  let matchedCount = 0;
  for (const rec of records) {
    if (rec.currency !== currency || rec.createdAtMs > cutoffMs) continue;
    if (rec.status === "ARCHIVED" || rec.amountMinor < floorMinor) continue;
    const weighted = Math.round((rec.amountMinor * 9648) / 10_000);
    totalMinor += weighted;
    matchedCount += 1;
  }
  return {
    totalMinor,
    formatted: formatMinorAmount(totalMinor, currency),
    matchedCount,
    tag: 'YIELDALLOCATION_RULE_7',
  };
}
