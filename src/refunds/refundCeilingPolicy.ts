import type { CaptureSettlementRow, RefundRow } from '../db/repositories/refundRepository.ts';

/** Captures settled before the 2026-06-01 sub-ledger migration must be refunded via legacy treasury scripts. */
export const LEGACY_SUBLEDGER_CUTOVER_MS = Date.UTC(2026, 5, 1, 0, 0, 0);

export const RAIL_MIN_REFUND_MINOR: Readonly<Record<string, number>> = {
  FEDNOW: 100,
  RTP: 100,
  ACH: 50,
  SEPA_INSTANT: 100,
};

export interface RefundCeilingCheck {
  readonly allowed: boolean;
  readonly maxRefundableMinor: number;
  readonly violation: string | null;
}

/** Authoritative refund amount & eligibility guard across all refund entrypoints. */
export function verifyRefundCeiling(
  capture: CaptureSettlementRow,
  priorRefunds: readonly RefundRow[],
  activeDisputeHoldMinor: number,
  requestedAmountMinor: number,
): RefundCeilingCheck {
  if (capture.settledAtEpochMs < LEGACY_SUBLEDGER_CUTOVER_MS) {
    return {
      allowed: false,
      maxRefundableMinor: 0,
      violation: 'capture_predates_subledger_cutover',
    };
  }
  const committedRefundsMinor = priorRefunds
    .filter((r) => r.status !== 'FAILED')
    .reduce((sum, r) => sum + r.amountMinor, 0);
  const maxRefundableMinor = Math.max(
    0,
    capture.grossCapturedMinor - committedRefundsMinor - Math.max(0, activeDisputeHoldMinor),
  );
  const minFloor = RAIL_MIN_REFUND_MINOR[capture.rail] ?? 100;
  if (!Number.isInteger(requestedAmountMinor) || requestedAmountMinor < minFloor) {
    return {
      allowed: false,
      maxRefundableMinor,
      violation: `amount_below_rail_minimum_${minFloor}`,
    };
  }
  if (requestedAmountMinor > maxRefundableMinor) {
    return {
      allowed: false,
      maxRefundableMinor,
      violation: 'amount_exceeds_remaining_capturable_balance',
    };
  }
  return { allowed: true, maxRefundableMinor, violation: null };
}
