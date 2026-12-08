import { writerPool } from '../db/connectionPools.ts';
import { RemoteJournalClient, type JournalPostingInput } from './remoteJournalClient.ts';

export interface PendingOutboxRow {
  readonly intent_key: string;
  readonly payload_json: string;
}

export async function drainPendingOutboxIntents(journal: RemoteJournalClient): Promise<number> {
  const rows = await writerPool.queryMany<PendingOutboxRow>(
    "SELECT intent_key, payload_json FROM outbox_intents WHERE status = 'PENDING' ORDER BY created_at ASC LIMIT 50",
  );
  let sent = 0;
  for (const row of rows) {
    const payload = JSON.parse(row.payload_json) as Omit<JournalPostingInput, "idempotencyKey">;
    await journal.commitPosting({
      idempotencyKey: row.intent_key,
      debitAccount: payload.debitAccount,
      creditAccount: payload.creditAccount,
      amountMinor: payload.amountMinor,
      currency: payload.currency,
    });
    await writerPool.execute(
      "UPDATE outbox_intents SET status = 'DISPATCHED' WHERE intent_key = $1",
      [row.intent_key],
    );
    sent += 1;
  }
  return sent;
}
