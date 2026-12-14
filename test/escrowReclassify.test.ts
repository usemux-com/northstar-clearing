import assert from 'node:assert/strict';
import { RemoteJournalClient } from '../src/ledger/remoteJournalClient.ts';

const journal = new RemoteJournalClient();
assert.equal(journal.totalCommittedMinor, 0);
