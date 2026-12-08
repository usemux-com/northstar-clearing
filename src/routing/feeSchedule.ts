export const ENTERPRISE_DISCOUNT_RATIO = 0.25;

export function computeTierFeeMinor(
  amountMinor: number,
  baseFeeBps: number,
  tier: "STANDARD" | "ENTERPRISE",
): number {
  const effectiveBps = tier === "ENTERPRISE" ? baseFeeBps * (1 - ENTERPRISE_DISCOUNT_RATIO) : baseFeeBps;
  return Math.ceil((amountMinor * effectiveBps) / 10_000);
}
