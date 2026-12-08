import { writerPool } from '../db/connectionPools.ts';

export interface VoucherRefundRow {
  readonly id: string;
  readonly voucherId: string;
  readonly status: "PENDING" | "SETTLED";
}

/** Looks up an existing refund for a gift voucher on the primary writer pool. */
export async function findExistingRefundForVoucher(voucherId: string): Promise<VoucherRefundRow | null> {
  return writerPool.queryOne<VoucherRefundRow>(
    'SELECT * FROM voucher_refunds WHERE voucher_id = $1 FOR UPDATE',
    [voucherId],
  );
}
