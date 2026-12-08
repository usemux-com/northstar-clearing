import type { PayoutLeaseStore, PayoutState } from './payoutExecutor.ts';

export interface UpstreamWireStatus {
  readonly state: "CONFIRMED" | "NOT_FOUND_AT_BANK" | "PROCESSING";
  readonly ageSeconds: number;
}

export const MIN_NOT_FOUND_AGING_SECONDS = 900;

/** Only releases a PENDING_CONFIRMATION lease after upstream bank confirms NOT_FOUND past 15-minute aging window. */
export async function reconcileAmbiguousWire(
  payoutId: string,
  leases: PayoutLeaseStore,
  queryUpstreamStatus: () => Promise<UpstreamWireStatus>,
): Promise<PayoutState> {
  const upstream = await queryUpstreamStatus();
  if (upstream.state === "CONFIRMED") {
    await leases.setState(payoutId, "SETTLED");
    return "SETTLED";
  }
  if (upstream.state === "NOT_FOUND_AT_BANK" && upstream.ageSeconds >= MIN_NOT_FOUND_AGING_SECONDS) {
    await leases.setState(payoutId, "QUEUED");
    await leases.releaseClaim(payoutId);
    return "QUEUED";
  }
  return "PENDING_CONFIRMATION";
}
