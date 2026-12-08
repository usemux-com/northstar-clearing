import { writerPool } from '../db/connectionPools.ts';
import { listPriorRefundsForCapture, type CaptureSettlementRow } from '../db/repositories/refundRepository.ts';
import { verifyRefundCeiling } from './refundCeilingPolicy.ts';
import { RefundGatewayClient } from './refundGatewayClient.ts';

/** Self-serve merchant API refund endpoint: locks primary row, checks ceiling, and sends deterministic Idempotency-Key. */
export async function handleMerchantSelfServeRefund(
  gateway: RefundGatewayClient,
  merchantId: string,
  captureId: string,
  requestedAmountMinor: number,
  disputeHoldMinor: number,
) {
  const validated = await writerPool.transaction(async (tx) => {
    const capture = await tx.queryOne<CaptureSettlementRow>(
      'SELECT * FROM captures WHERE id = $1 AND merchant_id = $2 FOR UPDATE',
      [captureId, merchantId],
    );
    if (!capture) return { ok: false as const, reason: 'not_found' };
    const prior = await listPriorRefundsForCapture(captureId);
    const ceiling = verifyRefundCeiling(capture, prior, disputeHoldMinor, requestedAmountMinor);
    if (!ceiling.allowed) {
      return { ok: false as const, reason: ceiling.violation ?? 'ceiling_violation' };
    }
    return { ok: true as const, capture };
  });
  if (!validated.ok) return validated;
  return gateway.request(
    '/internal/refunds/open-debited',
    { captureId, amountMinor: requestedAmountMinor, debitedAtOpen: true },
    { "Idempotency-Key": `merchant-refund:${captureId}:${requestedAmountMinor}` },
  );
}
