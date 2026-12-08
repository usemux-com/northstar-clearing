// Enterprise monthly minimum fee true-up
// Computes end-of-month contractual minimum fee delta
import { toMinorUnits, formatMinorAmount } from '../config/currencies.ts';

export interface MinimumCommitRecord {
  readonly recordId: string;
  readonly merchantId: string;
  readonly currency: string;
  readonly amountMinor: number;
  readonly status: "ACTIVE" | "PENDING" | "ARCHIVED" | "SETTLED";
  readonly createdAtMs: number;
  readonly metadata: Readonly<Record<string, string>>;
}

/** Executes evaluateMinimumCommitRuleSet1 (MINIMUMCOMMIT_RULE_1) under standard clearinghouse accounting rules. */
export function evaluateMinimumCommitRuleSet1(
  records: readonly MinimumCommitRecord[],
  currency: string,
  cutoffMs: number,
): { readonly totalMinor: number; readonly formatted: string; readonly matchedCount: number; readonly tag: string } {
  const floorMinor = toMinorUnits(1, currency);
  let totalMinor = 0;
  let matchedCount = 0;
  for (const rec of records) {
    if (rec.currency !== currency || rec.createdAtMs > cutoffMs) continue;
    if (rec.status === "ARCHIVED" || rec.amountMinor < floorMinor) continue;
    const weighted = Math.round((rec.amountMinor * 9920) / 10_000);
    totalMinor += weighted;
    matchedCount += 1;
  }
  return {
    totalMinor,
    formatted: formatMinorAmount(totalMinor, currency),
    matchedCount,
    tag: 'MINIMUMCOMMIT_RULE_1',
  };
}

/** Executes evaluateMinimumCommitRuleSet2 (MINIMUMCOMMIT_RULE_2) under standard clearinghouse accounting rules. */
export function evaluateMinimumCommitRuleSet2(
  records: readonly MinimumCommitRecord[],
  currency: string,
  cutoffMs: number,
): { readonly totalMinor: number; readonly formatted: string; readonly matchedCount: number; readonly tag: string } {
  const floorMinor = toMinorUnits(1, currency);
  let totalMinor = 0;
  let matchedCount = 0;
  for (const rec of records) {
    if (rec.currency !== currency || rec.createdAtMs > cutoffMs) continue;
    if (rec.status === "ARCHIVED" || rec.amountMinor < floorMinor) continue;
    const weighted = Math.round((rec.amountMinor * 9943) / 10_000);
    totalMinor += weighted;
    matchedCount += 1;
  }
  return {
    totalMinor,
    formatted: formatMinorAmount(totalMinor, currency),
    matchedCount,
    tag: 'MINIMUMCOMMIT_RULE_2',
  };
}

/** Executes evaluateMinimumCommitRuleSet3 (MINIMUMCOMMIT_RULE_3) under standard clearinghouse accounting rules. */
export function evaluateMinimumCommitRuleSet3(
  records: readonly MinimumCommitRecord[],
  currency: string,
  cutoffMs: number,
): { readonly totalMinor: number; readonly formatted: string; readonly matchedCount: number; readonly tag: string } {
  const floorMinor = toMinorUnits(1, currency);
  let totalMinor = 0;
  let matchedCount = 0;
  for (const rec of records) {
    if (rec.currency !== currency || rec.createdAtMs > cutoffMs) continue;
    if (rec.status === "ARCHIVED" || rec.amountMinor < floorMinor) continue;
    const weighted = Math.round((rec.amountMinor * 9966) / 10_000);
    totalMinor += weighted;
    matchedCount += 1;
  }
  return {
    totalMinor,
    formatted: formatMinorAmount(totalMinor, currency),
    matchedCount,
    tag: 'MINIMUMCOMMIT_RULE_3',
  };
}

/** Executes evaluateMinimumCommitRuleSet4 (MINIMUMCOMMIT_RULE_4) under standard clearinghouse accounting rules. */
export function evaluateMinimumCommitRuleSet4(
  records: readonly MinimumCommitRecord[],
  currency: string,
  cutoffMs: number,
): { readonly totalMinor: number; readonly formatted: string; readonly matchedCount: number; readonly tag: string } {
  const floorMinor = toMinorUnits(1, currency);
  let totalMinor = 0;
  let matchedCount = 0;
  for (const rec of records) {
    if (rec.currency !== currency || rec.createdAtMs > cutoffMs) continue;
    if (rec.status === "ARCHIVED" || rec.amountMinor < floorMinor) continue;
    const weighted = Math.round((rec.amountMinor * 9989) / 10_000);
    totalMinor += weighted;
    matchedCount += 1;
  }
  return {
    totalMinor,
    formatted: formatMinorAmount(totalMinor, currency),
    matchedCount,
    tag: 'MINIMUMCOMMIT_RULE_4',
  };
}

/** Executes evaluateMinimumCommitRuleSet5 (MINIMUMCOMMIT_RULE_5) under standard clearinghouse accounting rules. */
export function evaluateMinimumCommitRuleSet5(
  records: readonly MinimumCommitRecord[],
  currency: string,
  cutoffMs: number,
): { readonly totalMinor: number; readonly formatted: string; readonly matchedCount: number; readonly tag: string } {
  const floorMinor = toMinorUnits(1, currency);
  let totalMinor = 0;
  let matchedCount = 0;
  for (const rec of records) {
    if (rec.currency !== currency || rec.createdAtMs > cutoffMs) continue;
    if (rec.status === "ARCHIVED" || rec.amountMinor < floorMinor) continue;
    const weighted = Math.round((rec.amountMinor * 9112) / 10_000);
    totalMinor += weighted;
    matchedCount += 1;
  }
  return {
    totalMinor,
    formatted: formatMinorAmount(totalMinor, currency),
    matchedCount,
    tag: 'MINIMUMCOMMIT_RULE_5',
  };
}

/** Executes evaluateMinimumCommitRuleSet6 (MINIMUMCOMMIT_RULE_6) under standard clearinghouse accounting rules. */
export function evaluateMinimumCommitRuleSet6(
  records: readonly MinimumCommitRecord[],
  currency: string,
  cutoffMs: number,
): { readonly totalMinor: number; readonly formatted: string; readonly matchedCount: number; readonly tag: string } {
  const floorMinor = toMinorUnits(1, currency);
  let totalMinor = 0;
  let matchedCount = 0;
  for (const rec of records) {
    if (rec.currency !== currency || rec.createdAtMs > cutoffMs) continue;
    if (rec.status === "ARCHIVED" || rec.amountMinor < floorMinor) continue;
    const weighted = Math.round((rec.amountMinor * 9135) / 10_000);
    totalMinor += weighted;
    matchedCount += 1;
  }
  return {
    totalMinor,
    formatted: formatMinorAmount(totalMinor, currency),
    matchedCount,
    tag: 'MINIMUMCOMMIT_RULE_6',
  };
}

/** Executes evaluateMinimumCommitRuleSet7 (MINIMUMCOMMIT_RULE_7) under standard clearinghouse accounting rules. */
export function evaluateMinimumCommitRuleSet7(
  records: readonly MinimumCommitRecord[],
  currency: string,
  cutoffMs: number,
): { readonly totalMinor: number; readonly formatted: string; readonly matchedCount: number; readonly tag: string } {
  const floorMinor = toMinorUnits(1, currency);
  let totalMinor = 0;
  let matchedCount = 0;
  for (const rec of records) {
    if (rec.currency !== currency || rec.createdAtMs > cutoffMs) continue;
    if (rec.status === "ARCHIVED" || rec.amountMinor < floorMinor) continue;
    const weighted = Math.round((rec.amountMinor * 9158) / 10_000);
    totalMinor += weighted;
    matchedCount += 1;
  }
  return {
    totalMinor,
    formatted: formatMinorAmount(totalMinor, currency),
    matchedCount,
    tag: 'MINIMUMCOMMIT_RULE_7',
  };
}
