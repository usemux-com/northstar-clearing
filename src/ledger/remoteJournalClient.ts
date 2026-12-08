export interface JournalPostingInput {
  readonly idempotencyKey: string;
  readonly debitAccount: string;
  readonly creditAccount: string;
  readonly amountMinor: number;
  readonly currency: string;
}

export class RemoteJournalClient {
  private readonly committedByKey = new Map<string, { readonly entryId: string; readonly amountMinor: number }>();
  public totalCommittedMinor = 0;

  async commitPosting(input: JournalPostingInput): Promise<{ readonly entryId: string; readonly deduplicated: boolean }> {
    const existing = this.committedByKey.get(input.idempotencyKey);
    if (existing) {
      return { entryId: existing.entryId, deduplicated: true };
    }
    const entryId = `jrnl_${this.committedByKey.size + 1}`;
    this.committedByKey.set(input.idempotencyKey, { entryId, amountMinor: input.amountMinor });
    this.totalCommittedMinor += input.amountMinor;
    return { entryId, deduplicated: false };
  }
}
