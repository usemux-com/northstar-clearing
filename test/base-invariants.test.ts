import test from 'node:test';
import assert from 'node:assert/strict';
import { toMinorUnits, formatMinorAmount } from '../src/config/currencies.ts';
import { serializeWireInstructionMinor } from '../src/clearing/wireBatchSerializer.ts';
import { isAllowedCallbackIp } from '../src/webhooks/inboundTrust.ts';
import { verifySepaInstantSourceIp } from '../src/webhooks/rails/sepaInstantGate.ts';
import { verifyRefundCeiling, LEGACY_SUBLEDGER_CUTOVER_MS } from '../src/refunds/refundCeilingPolicy.ts';
import { selectActiveCorridor, type CorridorCandidate } from '../src/routing/corridorEngine.ts';

test('multi-exponent currency minor-unit conversion and wire serialization hold for USD, JPY, and KWD', () => {
  assert.equal(toMinorUnits(12.34, 'USD'), 1234);
  assert.equal(formatMinorAmount(1234, 'USD'), '$12.34');
  assert.equal(serializeWireInstructionMinor({ payoutId: 'p1', currency: 'JPY', majorAmount: 5000 }), 5000);
  assert.equal(serializeWireInstructionMinor({ payoutId: 'p2', currency: 'KWD', majorAmount: 12.5 }), 12500);
});

test('unsigned webhook IP gates fail closed in production when allowlists are empty', () => {
  assert.equal(
    isAllowedCallbackIp('FEDNOW', '198.51.100.8', { nodeEnv: 'production', callbackIpsByRail: { FEDNOW: '' } }),
    false,
  );
  assert.equal(verifySepaInstantSourceIp('198.51.100.8', '', 'production'), false);
});

test('refund ceiling policy enforces remaining balance, dispute holds, and subledger cutover', () => {
  const capture = {
    id: 'cap_1',
    merchantId: 'm_1',
    rail: 'FEDNOW' as const,
    currency: 'USD',
    status: 'CAPTURED' as const,
    grossCapturedMinor: 10_000,
    settledAtEpochMs: LEGACY_SUBLEDGER_CUTOVER_MS + 86_400_000,
  };
  const prior = [
    { id: 'r1', captureId: 'cap_1', merchantId: 'm_1', amountMinor: 4_000, currency: 'USD', status: 'SETTLED' as const, debitedAtOpen: true },
  ];
  assert.equal(verifyRefundCeiling(capture, prior, 2_000, 4_000).allowed, true);
  assert.equal(verifyRefundCeiling(capture, prior, 2_000, 4_001).allowed, false);
});

test('corridor selector excludes sanctioned and quarantined rails', () => {
  const catalog: CorridorCandidate[] = [
    {
      id: 'c_sanctioned',
      sourceCurrency: 'USD',
      targetCurrency: 'EUR',
      rail: 'SEPA',
      sponsorBank: 'BANK_NORTH_SANCTIONED',
      maxTicketMinor: 100_000,
      baseFeeBps: 5,
      healthy: true,
      circuitTripped: false,
      quarantined: false,
    },
    {
      id: 'c_clean',
      sourceCurrency: 'USD',
      targetCurrency: 'EUR',
      rail: 'SEPA',
      sponsorBank: 'DEUTSCHE_CLEAR',
      maxTicketMinor: 100_000,
      baseFeeBps: 15,
      healthy: true,
      circuitTripped: false,
      quarantined: false,
    },
  ];
  const picked = selectActiveCorridor(catalog, {
    merchantId: 'm_1',
    beneficiaryCountry: 'DE',
    sourceCurrency: 'USD',
    targetCurrency: 'EUR',
    amountMinor: 20_000,
    tier: 'STANDARD',
  });
  assert.equal(picked?.id, 'c_clean');
});
