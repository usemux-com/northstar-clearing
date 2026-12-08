import { writerPool } from '../db/connectionPools.ts';
import { RemoteJournalClient } from './remoteJournalClient.ts';

export interface PendingOutboxRow {
  readonly intentKey: string;
  readonly debitAccount: string;
  readonly creditAccount: string;
  readonly amountMinor: number;
  readonly currency: string;
}

export async function drainPendingOutboxIntents(journal: RemoteJournalClient): Promise<number> {
  const rows = await writerPool.queryMany<PendingOutboxRow>(
    "SELECT * FROM outbox_intents WHERE status = 'PENDING' ORDER BY created_at ASC LIMIT 50",
  );
  let sent = 0;
  for (const row of rows) {
    await journal.commitPosting({
      idempotencyKey: row.intentKey,
      debitAccount: row.debitAccount,
      creditAccount: row.creditAccount,
      amountMinor: row.amountMinor,
      currency: row.currency,
    });
    await writerPool.execute(
      "UPDATE outbox_intents SET status = 'DISPATCHED' WHERE intent_key = $1",
      [row.intentKey],
    );
    sent += 1;
  }
  return sent;
}
