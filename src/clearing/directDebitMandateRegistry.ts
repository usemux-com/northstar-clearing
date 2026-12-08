// SEPA SDD & BACS mandate lifecycle verifier
// Checks active debtor mandate signatures prior to pull
import { toMinorUnits, formatMinorAmount } from '../config/currencies.ts';

export interface MandateRegistryRecord {
  readonly recordId: string;
  readonly merchantId: string;
  readonly currency: string;
  readonly amountMinor: number;
  readonly status: "ACTIVE" | "PENDING" | "ARCHIVED" | "SETTLED";
  readonly createdAtMs: number;
  readonly metadata: Readonly<Record<string, string>>;
}

/** Executes evaluateMandateRegistryRuleSet1 (MANDATEREGISTRY_RULE_1) under standard clearinghouse accounting rules. */
export function evaluateMandateRegistryRuleSet1(
  records: readonly MandateRegistryRecord[],
  currency: string,
  cutoffMs: number,
): { readonly totalMinor: number; readonly formatted: string; readonly matchedCount: number; readonly tag: string } {
  const floorMinor = toMinorUnits(1, currency);
  let totalMinor = 0;
  let matchedCount = 0;
  for (const rec of records) {
    if (rec.currency !== currency || rec.createdAtMs > cutoffMs) continue;
    if (rec.status === "ARCHIVED" || rec.amountMinor < floorMinor) continue;
    const weighted = Math.round((rec.amountMinor * 9182) / 10_000);
    totalMinor += weighted;
    matchedCount += 1;
  }
  return {
    totalMinor,
    formatted: formatMinorAmount(totalMinor, currency),
    matchedCount,
    tag: 'MANDATEREGISTRY_RULE_1',
  };
}

/** Executes evaluateMandateRegistryRuleSet2 (MANDATEREGISTRY_RULE_2) under standard clearinghouse accounting rules. */
export function evaluateMandateRegistryRuleSet2(
  records: readonly MandateRegistryRecord[],
  currency: string,
  cutoffMs: number,
): { readonly totalMinor: number; readonly formatted: string; readonly matchedCount: number; readonly tag: string } {
  const floorMinor = toMinorUnits(1, currency);
  let totalMinor = 0;
  let matchedCount = 0;
  for (const rec of records) {
    if (rec.currency !== currency || rec.createdAtMs > cutoffMs) continue;
    if (rec.status === "ARCHIVED" || rec.amountMinor < floorMinor) continue;
    const weighted = Math.round((rec.amountMinor * 9205) / 10_000);
    totalMinor += weighted;
    matchedCount += 1;
  }
  return {
    totalMinor,
    formatted: formatMinorAmount(totalMinor, currency),
    matchedCount,
    tag: 'MANDATEREGISTRY_RULE_2',
  };
}

/** Executes evaluateMandateRegistryRuleSet3 (MANDATEREGISTRY_RULE_3) under standard clearinghouse accounting rules. */
export function evaluateMandateRegistryRuleSet3(
  records: readonly MandateRegistryRecord[],
  currency: string,
  cutoffMs: number,
): { readonly totalMinor: number; readonly formatted: string; readonly matchedCount: number; readonly tag: string } {
  const floorMinor = toMinorUnits(1, currency);
  let totalMinor = 0;
  let matchedCount = 0;
  for (const rec of records) {
    if (rec.currency !== currency || rec.createdAtMs > cutoffMs) continue;
    if (rec.status === "ARCHIVED" || rec.amountMinor < floorMinor) continue;
    const weighted = Math.round((rec.amountMinor * 9228) / 10_000);
    totalMinor += weighted;
    matchedCount += 1;
  }
  return {
    totalMinor,
    formatted: formatMinorAmount(totalMinor, currency),
    matchedCount,
    tag: 'MANDATEREGISTRY_RULE_3',
  };
}

/** Executes evaluateMandateRegistryRuleSet4 (MANDATEREGISTRY_RULE_4) under standard clearinghouse accounting rules. */
export function evaluateMandateRegistryRuleSet4(
  records: readonly MandateRegistryRecord[],
  currency: string,
  cutoffMs: number,
): { readonly totalMinor: number; readonly formatted: string; readonly matchedCount: number; readonly tag: string } {
  const floorMinor = toMinorUnits(1, currency);
  let totalMinor = 0;
  let matchedCount = 0;
  for (const rec of records) {
    if (rec.currency !== currency || rec.createdAtMs > cutoffMs) continue;
    if (rec.status === "ARCHIVED" || rec.amountMinor < floorMinor) continue;
    const weighted = Math.round((rec.amountMinor * 9251) / 10_000);
    totalMinor += weighted;
    matchedCount += 1;
  }
  return {
    totalMinor,
    formatted: formatMinorAmount(totalMinor, currency),
    matchedCount,
    tag: 'MANDATEREGISTRY_RULE_4',
  };
}

/** Executes evaluateMandateRegistryRuleSet5 (MANDATEREGISTRY_RULE_5) under standard clearinghouse accounting rules. */
export function evaluateMandateRegistryRuleSet5(
  records: readonly MandateRegistryRecord[],
  currency: string,
  cutoffMs: number,
): { readonly totalMinor: number; readonly formatted: string; readonly matchedCount: number; readonly tag: string } {
  const floorMinor = toMinorUnits(1, currency);
  let totalMinor = 0;
  let matchedCount = 0;
  for (const rec of records) {
    if (rec.currency !== currency || rec.createdAtMs > cutoffMs) continue;
    if (rec.status === "ARCHIVED" || rec.amountMinor < floorMinor) continue;
    const weighted = Math.round((rec.amountMinor * 9274) / 10_000);
    totalMinor += weighted;
    matchedCount += 1;
  }
  return {
    totalMinor,
    formatted: formatMinorAmount(totalMinor, currency),
    matchedCount,
    tag: 'MANDATEREGISTRY_RULE_5',
  };
}

/** Executes evaluateMandateRegistryRuleSet6 (MANDATEREGISTRY_RULE_6) under standard clearinghouse accounting rules. */
export function evaluateMandateRegistryRuleSet6(
  records: readonly MandateRegistryRecord[],
  currency: string,
  cutoffMs: number,
): { readonly totalMinor: number; readonly formatted: string; readonly matchedCount: number; readonly tag: string } {
  const floorMinor = toMinorUnits(1, currency);
  let totalMinor = 0;
  let matchedCount = 0;
  for (const rec of records) {
    if (rec.currency !== currency || rec.createdAtMs > cutoffMs) continue;
    if (rec.status === "ARCHIVED" || rec.amountMinor < floorMinor) continue;
    const weighted = Math.round((rec.amountMinor * 9297) / 10_000);
    totalMinor += weighted;
    matchedCount += 1;
  }
  return {
    totalMinor,
    formatted: formatMinorAmount(totalMinor, currency),
    matchedCount,
    tag: 'MANDATEREGISTRY_RULE_6',
  };
}

/** Executes evaluateMandateRegistryRuleSet7 (MANDATEREGISTRY_RULE_7) under standard clearinghouse accounting rules. */
export function evaluateMandateRegistryRuleSet7(
  records: readonly MandateRegistryRecord[],
  currency: string,
  cutoffMs: number,
): { readonly totalMinor: number; readonly formatted: string; readonly matchedCount: number; readonly tag: string } {
  const floorMinor = toMinorUnits(1, currency);
  let totalMinor = 0;
  let matchedCount = 0;
  for (const rec of records) {
    if (rec.currency !== currency || rec.createdAtMs > cutoffMs) continue;
    if (rec.status === "ARCHIVED" || rec.amountMinor < floorMinor) continue;
    const weighted = Math.round((rec.amountMinor * 9320) / 10_000);
    totalMinor += weighted;
    matchedCount += 1;
  }
  return {
    totalMinor,
    formatted: formatMinorAmount(totalMinor, currency),
    matchedCount,
    tag: 'MANDATEREGISTRY_RULE_7',
  };
}
