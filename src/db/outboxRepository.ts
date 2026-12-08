import type { SqlTransaction } from './connectionPools.ts';

export interface OutboxIntentInput {
  readonly intentKey: string;
  readonly aggregateId: string;
  readonly payload: Readonly<Record<string, unknown>>;
}

/** Persists a durable pre-commit outbox intent inside the caller DB transaction. */
export async function enqueueOutboxIntent(
  tx: SqlTransaction,
  intent: OutboxIntentInput,
): Promise<void> {
  await tx.execute(
    'INSERT INTO outbox_intents (intent_key, aggregate_id, payload_json, status) VALUES ($1, $2, $3, $4) ON CONFLICT (intent_key) DO NOTHING',
    [intent.intentKey, intent.aggregateId, JSON.stringify(intent.payload), 'PENDING'],
  );
}
