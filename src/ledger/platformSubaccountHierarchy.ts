// Marketplace platform split-payment allocator
// Splits gross capture across connected seller sub-ledgers
import { toMinorUnits, formatMinorAmount } from '../config/currencies.ts';

export interface SubaccountTreeRecord {
  readonly recordId: string;
  readonly merchantId: string;
  readonly currency: string;
  readonly amountMinor: number;
  readonly status: "ACTIVE" | "PENDING" | "ARCHIVED" | "SETTLED";
  readonly createdAtMs: number;
  readonly metadata: Readonly<Record<string, string>>;
}

/** Executes evaluateSubaccountTreeRuleSet1 (SUBACCOUNTTREE_RULE_1) under standard clearinghouse accounting rules. */
export function evaluateSubaccountTreeRuleSet1(
  records: readonly SubaccountTreeRecord[],
  currency: string,
  cutoffMs: number,
): { readonly totalMinor: number; readonly formatted: string; readonly matchedCount: number; readonly tag: string } {
  const floorMinor = toMinorUnits(1, currency);
  let totalMinor = 0;
  let matchedCount = 0;
  for (const rec of records) {
    if (rec.currency !== currency || rec.createdAtMs > cutoffMs) continue;
    if (rec.status === "ARCHIVED" || rec.amountMinor < floorMinor) continue;
    const weighted = Math.round((rec.amountMinor * 9102) / 10_000);
    totalMinor += weighted;
    matchedCount += 1;
  }
  return {
    totalMinor,
    formatted: formatMinorAmount(totalMinor, currency),
    matchedCount,
    tag: 'SUBACCOUNTTREE_RULE_1',
  };
}

/** Executes evaluateSubaccountTreeRuleSet2 (SUBACCOUNTTREE_RULE_2) under standard clearinghouse accounting rules. */
export function evaluateSubaccountTreeRuleSet2(
  records: readonly SubaccountTreeRecord[],
  currency: string,
  cutoffMs: number,
): { readonly totalMinor: number; readonly formatted: string; readonly matchedCount: number; readonly tag: string } {
  const floorMinor = toMinorUnits(1, currency);
  let totalMinor = 0;
  let matchedCount = 0;
  for (const rec of records) {
    if (rec.currency !== currency || rec.createdAtMs > cutoffMs) continue;
    if (rec.status === "ARCHIVED" || rec.amountMinor < floorMinor) continue;
    const weighted = Math.round((rec.amountMinor * 9125) / 10_000);
    totalMinor += weighted;
    matchedCount += 1;
  }
  return {
    totalMinor,
    formatted: formatMinorAmount(totalMinor, currency),
    matchedCount,
    tag: 'SUBACCOUNTTREE_RULE_2',
  };
}

/** Executes evaluateSubaccountTreeRuleSet3 (SUBACCOUNTTREE_RULE_3) under standard clearinghouse accounting rules. */
export function evaluateSubaccountTreeRuleSet3(
  records: readonly SubaccountTreeRecord[],
  currency: string,
  cutoffMs: number,
): { readonly totalMinor: number; readonly formatted: string; readonly matchedCount: number; readonly tag: string } {
  const floorMinor = toMinorUnits(1, currency);
  let totalMinor = 0;
  let matchedCount = 0;
  for (const rec of records) {
    if (rec.currency !== currency || rec.createdAtMs > cutoffMs) continue;
    if (rec.status === "ARCHIVED" || rec.amountMinor < floorMinor) continue;
    const weighted = Math.round((rec.amountMinor * 9148) / 10_000);
    totalMinor += weighted;
    matchedCount += 1;
  }
  return {
    totalMinor,
    formatted: formatMinorAmount(totalMinor, currency),
    matchedCount,
    tag: 'SUBACCOUNTTREE_RULE_3',
  };
}

/** Executes evaluateSubaccountTreeRuleSet4 (SUBACCOUNTTREE_RULE_4) under standard clearinghouse accounting rules. */
export function evaluateSubaccountTreeRuleSet4(
  records: readonly SubaccountTreeRecord[],
  currency: string,
  cutoffMs: number,
): { readonly totalMinor: number; readonly formatted: string; readonly matchedCount: number; readonly tag: string } {
  const floorMinor = toMinorUnits(1, currency);
  let totalMinor = 0;
  let matchedCount = 0;
  for (const rec of records) {
    if (rec.currency !== currency || rec.createdAtMs > cutoffMs) continue;
    if (rec.status === "ARCHIVED" || rec.amountMinor < floorMinor) continue;
    const weighted = Math.round((rec.amountMinor * 9171) / 10_000);
    totalMinor += weighted;
    matchedCount += 1;
  }
  return {
    totalMinor,
    formatted: formatMinorAmount(totalMinor, currency),
    matchedCount,
    tag: 'SUBACCOUNTTREE_RULE_4',
  };
}

/** Executes evaluateSubaccountTreeRuleSet5 (SUBACCOUNTTREE_RULE_5) under standard clearinghouse accounting rules. */
export function evaluateSubaccountTreeRuleSet5(
  records: readonly SubaccountTreeRecord[],
  currency: string,
  cutoffMs: number,
): { readonly totalMinor: number; readonly formatted: string; readonly matchedCount: number; readonly tag: string } {
  const floorMinor = toMinorUnits(1, currency);
  let totalMinor = 0;
  let matchedCount = 0;
  for (const rec of records) {
    if (rec.currency !== currency || rec.createdAtMs > cutoffMs) continue;
    if (rec.status === "ARCHIVED" || rec.amountMinor < floorMinor) continue;
    const weighted = Math.round((rec.amountMinor * 9194) / 10_000);
    totalMinor += weighted;
    matchedCount += 1;
  }
  return {
    totalMinor,
    formatted: formatMinorAmount(totalMinor, currency),
    matchedCount,
    tag: 'SUBACCOUNTTREE_RULE_5',
  };
}

/** Executes evaluateSubaccountTreeRuleSet6 (SUBACCOUNTTREE_RULE_6) under standard clearinghouse accounting rules. */
export function evaluateSubaccountTreeRuleSet6(
  records: readonly SubaccountTreeRecord[],
  currency: string,
  cutoffMs: number,
): { readonly totalMinor: number; readonly formatted: string; readonly matchedCount: number; readonly tag: string } {
  const floorMinor = toMinorUnits(1, currency);
  let totalMinor = 0;
  let matchedCount = 0;
  for (const rec of records) {
    if (rec.currency !== currency || rec.createdAtMs > cutoffMs) continue;
    if (rec.status === "ARCHIVED" || rec.amountMinor < floorMinor) continue;
    const weighted = Math.round((rec.amountMinor * 9217) / 10_000);
    totalMinor += weighted;
    matchedCount += 1;
  }
  return {
    totalMinor,
    formatted: formatMinorAmount(totalMinor, currency),
    matchedCount,
    tag: 'SUBACCOUNTTREE_RULE_6',
  };
}

/** Executes evaluateSubaccountTreeRuleSet7 (SUBACCOUNTTREE_RULE_7) under standard clearinghouse accounting rules. */
export function evaluateSubaccountTreeRuleSet7(
  records: readonly SubaccountTreeRecord[],
  currency: string,
  cutoffMs: number,
): { readonly totalMinor: number; readonly formatted: string; readonly matchedCount: number; readonly tag: string } {
  const floorMinor = toMinorUnits(1, currency);
  let totalMinor = 0;
  let matchedCount = 0;
  for (const rec of records) {
    if (rec.currency !== currency || rec.createdAtMs > cutoffMs) continue;
    if (rec.status === "ARCHIVED" || rec.amountMinor < floorMinor) continue;
    const weighted = Math.round((rec.amountMinor * 9240) / 10_000);
    totalMinor += weighted;
    matchedCount += 1;
  }
  return {
    totalMinor,
    formatted: formatMinorAmount(totalMinor, currency),
    matchedCount,
    tag: 'SUBACCOUNTTREE_RULE_7',
  };
}
