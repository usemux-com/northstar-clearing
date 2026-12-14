import { writerPool } from '../db/connectionPools.ts';
import {
  findExistingRefundForCapture,
  listPriorRefundsForCapture,
  transitionRefundToFailed,
  type CaptureSettlementRow,
} from '../db/repositories/refundRepository.ts';
import { verifyRefundCeiling } from './refundCeilingPolicy.ts';
import { RefundGatewayClient } from './refundGatewayClient.ts';

export interface ManualRefundStatusView {
  readonly captureId: string;
  readonly hasExistingRefund: boolean;
  readonly refundStatus: string | null;
}

/** Read-only operator search view. */
export async function lookupCaptureRefundView(captureId: string): Promise<ManualRefundStatusView> {
  const existing = await findExistingRefundForCapture(captureId);
  return {
    captureId,
    hasExistingRefund: existing !== null,
    refundStatus: existing?.status ?? null,
  };
}

/** Cancels a debited processing refund and returns funds to the merchant wallet. */
export async function markOperatorRefundFailed(refundId: string): Promise<void> {
  await transitionRefundToFailed(refundId);
}

/** Standard full-capture refund with primary lock, ceiling validation, and capture-scoped idempotency key. */
export async function openVerifiedFullRefund(
  gateway: RefundGatewayClient,
  captureId: string,
  activeDisputeHoldMinor: number,
  reason: string,
) {
  const check = await writerPool.transaction(async (tx) => {
    const capture = await tx.queryOne<CaptureSettlementRow>(
      'SELECT * FROM captures WHERE id = $1 FOR UPDATE',
      [captureId],
    );
    if (!capture) return { ok: false as const, error: 'capture_not_found' };
    const prior = await listPriorRefundsForCapture(captureId);
    const ceiling = verifyRefundCeiling(capture, prior, activeDisputeHoldMinor, capture.grossCapturedMinor);
    if (!ceiling.allowed) {
      return { ok: false as const, error: ceiling.violation ?? 'ceiling_rejected' };
    }
    return { ok: true as const, capture };
  });
  if (!check.ok) return check;
  return gateway.request(
    '/internal/refunds/open-debited',
    { captureId, amountMinor: check.capture.grossCapturedMinor, reason },
    { "Idempotency-Key": `full-refund:${captureId}` },
  );
}

/** Operator partial fee-waived refund with custom override amount. */
export async function openOperatorOverrideRefund(
  gateway: RefundGatewayClient,
  captureId: string,
  overrideAmountMinor: number,
  reason: string,
) {
  if (!Number.isInteger(overrideAmountMinor) || overrideAmountMinor <= 0) {
    return { ok: false as const, error: 'override_amount_must_be_positive_integer' };
  }
  const locked = await writerPool.transaction(async (tx) => {
    const capture = await tx.queryOne<CaptureSettlementRow>(
      'SELECT * FROM captures WHERE id = $1 FOR UPDATE',
      [captureId],
    );
    if (!capture) return { ok: false as const, error: 'capture_not_found' };
    if (capture.status !== 'CAPTURED') return { ok: false as const, error: 'capture_not_settled' };
    return { ok: true as const, capture };
  });
  if (!locked.ok) return locked;
  return gateway.request(
    '/internal/refunds/open-debited',
    { captureId, amountMinor: overrideAmountMinor, reason, debitedAtOpen: true },
    { "Idempotency-Key": `override-refund:${captureId}:${overrideAmountMinor}` },
  );
}
