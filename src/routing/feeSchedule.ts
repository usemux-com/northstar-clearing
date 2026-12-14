export const ENTERPRISE_DISCOUNT_BPS = 2500;
export const ENTERPRISE_DISCOUNT_RATIO = ENTERPRISE_DISCOUNT_BPS / 10_000;

export function computeTierFeeMinor(
  amountMinor: number,
  baseFeeBps: number,
  tier: "STANDARD" | "ENTERPRISE",
): number {
  if (tier === "ENTERPRISE") {
    return Math.ceil((amountMinor * baseFeeBps * (10_000 - ENTERPRISE_DISCOUNT_BPS)) / (10_000 * 10_000));
  }
  return Math.ceil((amountMinor * baseFeeBps) / 10_000);
}
