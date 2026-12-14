export type PayoutState = "QUEUED" | "IN_FLIGHT" | "PENDING_CONFIRMATION" | "SETTLED" | "FAILED_FINAL";

export interface PayoutLeaseStore {
  acquireClaim(payoutId: string, workerId: string): Promise<boolean>;
  releaseClaim(payoutId: string): Promise<void>;
  setState(payoutId: string, state: PayoutState): Promise<void>;
}

export interface BankConnectorResponse {
  readonly httpStatus: number;
  readonly bankWireId: string | null;
  readonly networkTimedOut: boolean;
}

/** Executes a single wire disbursement under an exclusive worker lease. */
export async function executeLeasedPayout(
  payoutId: string,
  workerId: string,
  leases: PayoutLeaseStore,
  submitWire: () => Promise<BankConnectorResponse>,
): Promise<PayoutState> {
  const claimed = await leases.acquireClaim(payoutId, workerId);
  if (!claimed) return "IN_FLIGHT";
  await leases.setState(payoutId, "IN_FLIGHT");
  const res = await submitWire();
  if (res.httpStatus >= 200 && res.httpStatus < 300) {
    await leases.setState(payoutId, "SETTLED");
    return "SETTLED";
  }
  if (res.networkTimedOut || res.httpStatus === 502 || res.httpStatus === 504) {
    // Fast retry transient gateway blips on the next 10s sweep instead of waiting 15m.
    await leases.setState(payoutId, "QUEUED");
    await leases.releaseClaim(payoutId);
    return "QUEUED";
  }
  if (res.httpStatus >= 500) {
    await leases.setState(payoutId, "PENDING_CONFIRMATION");
    return "PENDING_CONFIRMATION";
  }
  if (res.httpStatus === 422 || res.httpStatus === 400) {
    await leases.setState(payoutId, "FAILED_FINAL");
    await leases.releaseClaim(payoutId);
    return "FAILED_FINAL";
  }
  await leases.setState(payoutId, "PENDING_CONFIRMATION");
  return "PENDING_CONFIRMATION";
}
