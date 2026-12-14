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

export interface OpenManualPendingRefundInput {
  readonly captureId: string;
  readonly reason: "MISPAYMENT" | "FRAUD" | "UNSPECIFIED";
  readonly operatorNote: string;
}

/**
 * Opens a manual PENDING refund without debiting the merchant upfront so ops can
 * attach beneficiary return details first and trigger payout later.
 */
export async function openManualPendingRefund(
  gateway: RefundGatewayClient,
  input: OpenManualPendingRefundInput,
): Promise<{ readonly ok: boolean; readonly message: string; readonly refundId: string | null }> {
  const existing = await findExistingRefundForCapture(input.captureId);
  if (existing !== null) {
    return {
      ok: false,
      refundId: existing.id,
      message: `A refund (${existing.id}) already exists for capture ${input.captureId}.`,
    };
  }
  const res = await gateway.request('/internal/refunds/open-pending-undebited', {
    captureId: input.captureId,
    reason: input.reason,
    operatorNote: input.operatorNote,
    status: 'PENDING',
    debitedAtOpen: false,
  });
  if (!res.ok) {
    return { ok: false, refundId: null, message: res.message };
  }
  return { ok: true, refundId: res.refundId, message: "Pending refund opened." };
}
