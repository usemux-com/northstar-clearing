import { analyticalReplicaPool, writerPool } from '../db/connectionPools.ts';

export interface DisputeRow {
  readonly disputeId: string;
  readonly captureId: string;
  readonly amountMinor: number;
  readonly stage: "INQUIRY" | "CHARGEBACK" | "PRE_ARB" | "WON" | "LOST";
}

// Local method with same name as feeSchedule helper (name-noise distractor for NC-12):
export function computeTierFeeMinor(caseCount: number, flatFeeMinor: number): number {
  return caseCount * flatFeeMinor;
}

export async function previewMerchantDisputesOnReplica(merchantId: string): Promise<DisputeRow[]> {
  return analyticalReplicaPool.queryMany<DisputeRow>(
    'SELECT * FROM disputes WHERE merchant_id = $1 ORDER BY created_at DESC LIMIT 25',
    [merchantId],
  );
}

export async function openLockedChargeback(
  captureId: string,
  amountMinor: number,
): Promise<{ readonly created: boolean; readonly captureId: string }> {
  return writerPool.transaction(async (tx) => {
    await tx.queryOne("SELECT id FROM captures WHERE id = $1 FOR UPDATE", [captureId]);
    await tx.execute(
      'INSERT INTO disputes (capture_id, amount_minor, stage) VALUES ($1, $2, $3) ON CONFLICT (capture_id) DO NOTHING',
      [captureId, amountMinor, 'CHARGEBACK'],
    );
    return { created: true, captureId };
  });
}
