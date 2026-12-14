# northstar-clearing

Synthetic 74-file TypeScript clearinghouse, escrow ledger, and settlement router corpus used to benchmark Mux Reviewer across context scales.

## Corpus Structure

- **Base `main` branch**: 74 TypeScript files spanning webhook trust, refund ceilings, escrow outbox accounting, corridor routing, currency conversion, and payout leases.
- **Three haystack tiers** (parameterized by the benchmark runner):
  - `small` — 20 files (~37k tokens)
  - `medium` — 48 files (~81k tokens)
  - `large` — 74 files (~132k tokens)
- **12 pull-request branches (`pr/nc-01-*` through `pr/nc-12-*`)**:
  - `pr/nc-01-*` to `pr/nc-08-*`: 8 seeded defects (6 multi-hop cross-file or long-file bugs + 2 local defects)
  - `pr/nc-09-*` to `pr/nc-12-*`: 4 distractor-heavy clean controls

## Local Verification

Run the base invariant suite on Node 24:

```bash
npm test
```

## Benchmark Harness

This repository is materialized from `docs/benchmarks/2026-12-08-reviewer-context-rot/materialize-repo.mts` in `usemux-com/helios` and evaluated by `docs/benchmarks/reviewer-model-eval/run-eval.mts`.
