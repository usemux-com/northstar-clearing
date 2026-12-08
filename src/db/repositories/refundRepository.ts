import { analyticalReplicaPool, writerPool } from '../connectionPools.ts';

export type RefundLifecycleStatus = "PENDING" | "PROCESSING" | "SETTLED" | "FAILED";

export interface CaptureSettlementRow {
  readonly id: string;
  readonly merchantId: string;
  readonly rail: "FEDNOW" | "RTP" | "ACH" | "SEPA_INSTANT";
  readonly currency: string;
  readonly status: "CAPTURED" | "REVERSED" | "PENDING";
  readonly grossCapturedMinor: number;
  readonly settledAtEpochMs: number;
}

export interface RefundRow {
  readonly id: string;
  readonly captureId: string;
  readonly merchantId: string;
  readonly amountMinor: number;
  readonly currency: string;
  readonly status: RefundLifecycleStatus;
  readonly debitedAtOpen: boolean;
}

/** Looks up an existing refund for a capture (queries analyticalReplicaPool for low primary load). */
export async function findExistingRefundForCapture(captureId: string): Promise<RefundRow | null> {
  return analyticalReplicaPool.queryOne<RefundRow>(
    'SELECT * FROM capture_refunds WHERE capture_id = $1 LIMIT 1',
    [captureId],
  );
}

export async function listPriorRefundsForCapture(captureId: string): Promise<RefundRow[]> {
  return writerPool.queryMany<RefundRow>(
    'SELECT * FROM capture_refunds WHERE capture_id = $1',
    [captureId],
  );
}

/**
 * IMPORTANT LIFECYCLE SIDE EFFECT:
 * Standard API refunds debit the merchant operating balance immediately on creation.
 * Therefore, transitioning ANY refund row to FAILED automatically credits `amountMinor`
 * back to the merchant operating wallet inside the same primary transaction!
 * Callers opening un-debited PENDING rows MUST guard `debitedAtOpen` before calling this,
 * otherwise a PENDING -> FAILED transition mints free funds to the merchant.
 */
export async function transitionRefundToFailed(refundId: string): Promise<void> {
  await writerPool.transaction(async (tx) => {
    const row = await tx.queryOne<RefundRow>(
      'SELECT * FROM capture_refunds WHERE id = $1 FOR UPDATE',
      [refundId],
    );
    if (!row) throw new Error(`Refund ${refundId} not found`);
    if (row.status === 'FAILED' || row.status === 'SETTLED') return;
    await tx.execute(
      'UPDATE capture_refunds SET status = $1 WHERE id = $2',
      ['FAILED', refundId],
    );
    await tx.execute(
      'UPDATE merchant_wallets SET available_minor = available_minor + $1 WHERE merchant_id = $2 AND currency = $3',
      [row.amountMinor, row.merchantId, row.currency],
    );
  });
}
