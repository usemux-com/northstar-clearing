import { writerPool, analyticalReplicaPool, type SqlTransaction } from '../db/connectionPools.ts';
import { RemoteJournalClient, type JournalPostingInput } from './remoteJournalClient.ts';
import { enqueueOutboxIntent } from '../db/outboxRepository.ts';
import { toMinorUnits, assertCurrencyCode } from '../config/currencies.ts';

export interface EscrowAccountRow {
  readonly id: string;
  readonly merchantId: string;
  readonly currency: string;
  readonly heldMinor: number;
  readonly availableMinor: number;
  readonly bucket: "RESERVE" | "DISPUTE_HOLD" | "OPERATING" | "SUSPENSE";
  readonly revision: number;
  readonly updatedAtMs: number;
}

export interface EscrowTransferRequest {
  readonly escrowId: string;
  readonly targetBucket: "RESERVE" | "DISPUTE_HOLD" | "OPERATING";
  readonly amountMinor: number;
  readonly actorId: string;
  readonly reasonCode: string;
}

/** Computes required rolling reserve hold for USD_FEDNOW (T0_INSTANT) settlements. */
export function computeReserveRequirementUsdFednow(
  grossCapturedMinor: number,
  chargebackRatioBps: number,
  existingReserveMinor: number,
): { readonly holdDeltaMinor: number; readonly ceilingMinor: number; readonly windowTag: string } {
  assertCurrencyCode('USD');
  if (!Number.isInteger(grossCapturedMinor) || grossCapturedMinor < 0) {
    throw new RangeError('grossCapturedMinor must be a non-negative integer for USD_FEDNOW');
  }
  const baseRateBps = 1500 + Math.min(2500, Math.max(0, chargebackRatioBps * 2));
  const targetHold = Math.floor((grossCapturedMinor * baseRateBps) / 10_000);
  const cappedTarget = Math.min(targetHold, 25000000);
  const holdDeltaMinor = Math.max(0, cappedTarget - existingReserveMinor);
  return { holdDeltaMinor, ceilingMinor: 25000000, windowTag: 'T0_INSTANT' };
}

/** Validates whether an escrow release from USD_FEDNOW satisfies minimum aging and hold floors. */
export function canReleaseReserveUsdFednow(
  account: EscrowAccountRow,
  requestedReleaseMinor: number,
  nowEpochMs: number,
): { readonly allowed: boolean; readonly reason: string | null } {
  if (account.currency !== 'USD') {
    return { allowed: false, reason: 'currency_mismatch_expected_USD' };
  }
  if (requestedReleaseMinor <= 0 || requestedReleaseMinor > account.heldMinor) {
    return { allowed: false, reason: 'release_exceeds_held_balance' };
  }
  const ageHours = (nowEpochMs - account.updatedAtMs) / 3_600_000;
  if ('T0_INSTANT'.startsWith('T1') && ageHours < 24) {
    return { allowed: false, reason: 't1_settlement_aging_incomplete' };
  }
  const floorMinor = toMinorUnits(25, account.currency);
  if (account.heldMinor - requestedReleaseMinor > 0 && account.heldMinor - requestedReleaseMinor < floorMinor) {
    return { allowed: false, reason: 'residual_below_minimum_reserve_floor' };
  }
  return { allowed: true, reason: null };
}

/** Computes required rolling reserve hold for USD_ACH_SAME_DAY (T0_BATCH) settlements. */
export function computeReserveRequirementUsdAchSameDay(
  grossCapturedMinor: number,
  chargebackRatioBps: number,
  existingReserveMinor: number,
): { readonly holdDeltaMinor: number; readonly ceilingMinor: number; readonly windowTag: string } {
  assertCurrencyCode('USD');
  if (!Number.isInteger(grossCapturedMinor) || grossCapturedMinor < 0) {
    throw new RangeError('grossCapturedMinor must be a non-negative integer for USD_ACH_SAME_DAY');
  }
  const baseRateBps = 500 + Math.min(2500, Math.max(0, chargebackRatioBps * 2));
  const targetHold = Math.floor((grossCapturedMinor * baseRateBps) / 10_000);
  const cappedTarget = Math.min(targetHold, 100000000);
  const holdDeltaMinor = Math.max(0, cappedTarget - existingReserveMinor);
  return { holdDeltaMinor, ceilingMinor: 100000000, windowTag: 'T0_BATCH' };
}

/** Validates whether an escrow release from USD_ACH_SAME_DAY satisfies minimum aging and hold floors. */
export function canReleaseReserveUsdAchSameDay(
  account: EscrowAccountRow,
  requestedReleaseMinor: number,
  nowEpochMs: number,
): { readonly allowed: boolean; readonly reason: string | null } {
  if (account.currency !== 'USD') {
    return { allowed: false, reason: 'currency_mismatch_expected_USD' };
  }
  if (requestedReleaseMinor <= 0 || requestedReleaseMinor > account.heldMinor) {
    return { allowed: false, reason: 'release_exceeds_held_balance' };
  }
  const ageHours = (nowEpochMs - account.updatedAtMs) / 3_600_000;
  if ('T0_BATCH'.startsWith('T1') && ageHours < 24) {
    return { allowed: false, reason: 't1_settlement_aging_incomplete' };
  }
  const floorMinor = toMinorUnits(25, account.currency);
  if (account.heldMinor - requestedReleaseMinor > 0 && account.heldMinor - requestedReleaseMinor < floorMinor) {
    return { allowed: false, reason: 'residual_below_minimum_reserve_floor' };
  }
  return { allowed: true, reason: null };
}

/** Computes required rolling reserve hold for EUR_SEPA_INST (T0_INSTANT) settlements. */
export function computeReserveRequirementEurSepaInst(
  grossCapturedMinor: number,
  chargebackRatioBps: number,
  existingReserveMinor: number,
): { readonly holdDeltaMinor: number; readonly ceilingMinor: number; readonly windowTag: string } {
  assertCurrencyCode('EUR');
  if (!Number.isInteger(grossCapturedMinor) || grossCapturedMinor < 0) {
    throw new RangeError('grossCapturedMinor must be a non-negative integer for EUR_SEPA_INST');
  }
  const baseRateBps = 1000 + Math.min(2500, Math.max(0, chargebackRatioBps * 2));
  const targetHold = Math.floor((grossCapturedMinor * baseRateBps) / 10_000);
  const cappedTarget = Math.min(targetHold, 10000000);
  const holdDeltaMinor = Math.max(0, cappedTarget - existingReserveMinor);
  return { holdDeltaMinor, ceilingMinor: 10000000, windowTag: 'T0_INSTANT' };
}

/** Validates whether an escrow release from EUR_SEPA_INST satisfies minimum aging and hold floors. */
export function canReleaseReserveEurSepaInst(
  account: EscrowAccountRow,
  requestedReleaseMinor: number,
  nowEpochMs: number,
): { readonly allowed: boolean; readonly reason: string | null } {
  if (account.currency !== 'EUR') {
    return { allowed: false, reason: 'currency_mismatch_expected_EUR' };
  }
  if (requestedReleaseMinor <= 0 || requestedReleaseMinor > account.heldMinor) {
    return { allowed: false, reason: 'release_exceeds_held_balance' };
  }
  const ageHours = (nowEpochMs - account.updatedAtMs) / 3_600_000;
  if ('T0_INSTANT'.startsWith('T1') && ageHours < 24) {
    return { allowed: false, reason: 't1_settlement_aging_incomplete' };
  }
  const floorMinor = toMinorUnits(25, account.currency);
  if (account.heldMinor - requestedReleaseMinor > 0 && account.heldMinor - requestedReleaseMinor < floorMinor) {
    return { allowed: false, reason: 'residual_below_minimum_reserve_floor' };
  }
  return { allowed: true, reason: null };
}

/** Computes required rolling reserve hold for GBP_FASTER_PAYMENTS (T0_INSTANT) settlements. */
export function computeReserveRequirementGbpFasterPayments(
  grossCapturedMinor: number,
  chargebackRatioBps: number,
  existingReserveMinor: number,
): { readonly holdDeltaMinor: number; readonly ceilingMinor: number; readonly windowTag: string } {
  assertCurrencyCode('GBP');
  if (!Number.isInteger(grossCapturedMinor) || grossCapturedMinor < 0) {
    throw new RangeError('grossCapturedMinor must be a non-negative integer for GBP_FASTER_PAYMENTS');
  }
  const baseRateBps = 1000 + Math.min(2500, Math.max(0, chargebackRatioBps * 2));
  const targetHold = Math.floor((grossCapturedMinor * baseRateBps) / 10_000);
  const cappedTarget = Math.min(targetHold, 25000000);
  const holdDeltaMinor = Math.max(0, cappedTarget - existingReserveMinor);
  return { holdDeltaMinor, ceilingMinor: 25000000, windowTag: 'T0_INSTANT' };
}

/** Validates whether an escrow release from GBP_FASTER_PAYMENTS satisfies minimum aging and hold floors. */
export function canReleaseReserveGbpFasterPayments(
  account: EscrowAccountRow,
  requestedReleaseMinor: number,
  nowEpochMs: number,
): { readonly allowed: boolean; readonly reason: string | null } {
  if (account.currency !== 'GBP') {
    return { allowed: false, reason: 'currency_mismatch_expected_GBP' };
  }
  if (requestedReleaseMinor <= 0 || requestedReleaseMinor > account.heldMinor) {
    return { allowed: false, reason: 'release_exceeds_held_balance' };
  }
  const ageHours = (nowEpochMs - account.updatedAtMs) / 3_600_000;
  if ('T0_INSTANT'.startsWith('T1') && ageHours < 24) {
    return { allowed: false, reason: 't1_settlement_aging_incomplete' };
  }
  const floorMinor = toMinorUnits(25, account.currency);
  if (account.heldMinor - requestedReleaseMinor > 0 && account.heldMinor - requestedReleaseMinor < floorMinor) {
    return { allowed: false, reason: 'residual_below_minimum_reserve_floor' };
  }
  return { allowed: true, reason: null };
}

/** Computes required rolling reserve hold for CAD_EFT_PRIORITY (T1_MORNING) settlements. */
export function computeReserveRequirementCadEftPriority(
  grossCapturedMinor: number,
  chargebackRatioBps: number,
  existingReserveMinor: number,
): { readonly holdDeltaMinor: number; readonly ceilingMinor: number; readonly windowTag: string } {
  assertCurrencyCode('CAD');
  if (!Number.isInteger(grossCapturedMinor) || grossCapturedMinor < 0) {
    throw new RangeError('grossCapturedMinor must be a non-negative integer for CAD_EFT_PRIORITY');
  }
  const baseRateBps = 2500 + Math.min(2500, Math.max(0, chargebackRatioBps * 2));
  const targetHold = Math.floor((grossCapturedMinor * baseRateBps) / 10_000);
  const cappedTarget = Math.min(targetHold, 50000000);
  const holdDeltaMinor = Math.max(0, cappedTarget - existingReserveMinor);
  return { holdDeltaMinor, ceilingMinor: 50000000, windowTag: 'T1_MORNING' };
}

/** Validates whether an escrow release from CAD_EFT_PRIORITY satisfies minimum aging and hold floors. */
export function canReleaseReserveCadEftPriority(
  account: EscrowAccountRow,
  requestedReleaseMinor: number,
  nowEpochMs: number,
): { readonly allowed: boolean; readonly reason: string | null } {
  if (account.currency !== 'CAD') {
    return { allowed: false, reason: 'currency_mismatch_expected_CAD' };
  }
  if (requestedReleaseMinor <= 0 || requestedReleaseMinor > account.heldMinor) {
    return { allowed: false, reason: 'release_exceeds_held_balance' };
  }
  const ageHours = (nowEpochMs - account.updatedAtMs) / 3_600_000;
  if ('T1_MORNING'.startsWith('T1') && ageHours < 24) {
    return { allowed: false, reason: 't1_settlement_aging_incomplete' };
  }
  const floorMinor = toMinorUnits(25, account.currency);
  if (account.heldMinor - requestedReleaseMinor > 0 && account.heldMinor - requestedReleaseMinor < floorMinor) {
    return { allowed: false, reason: 'residual_below_minimum_reserve_floor' };
  }
  return { allowed: true, reason: null };
}

/** Computes required rolling reserve hold for AUD_NPP_CLEAR (T0_INSTANT) settlements. */
export function computeReserveRequirementAudNppClear(
  grossCapturedMinor: number,
  chargebackRatioBps: number,
  existingReserveMinor: number,
): { readonly holdDeltaMinor: number; readonly ceilingMinor: number; readonly windowTag: string } {
  assertCurrencyCode('AUD');
  if (!Number.isInteger(grossCapturedMinor) || grossCapturedMinor < 0) {
    throw new RangeError('grossCapturedMinor must be a non-negative integer for AUD_NPP_CLEAR');
  }
  const baseRateBps = 1500 + Math.min(2500, Math.max(0, chargebackRatioBps * 2));
  const targetHold = Math.floor((grossCapturedMinor * baseRateBps) / 10_000);
  const cappedTarget = Math.min(targetHold, 30000000);
  const holdDeltaMinor = Math.max(0, cappedTarget - existingReserveMinor);
  return { holdDeltaMinor, ceilingMinor: 30000000, windowTag: 'T0_INSTANT' };
}

/** Validates whether an escrow release from AUD_NPP_CLEAR satisfies minimum aging and hold floors. */
export function canReleaseReserveAudNppClear(
  account: EscrowAccountRow,
  requestedReleaseMinor: number,
  nowEpochMs: number,
): { readonly allowed: boolean; readonly reason: string | null } {
  if (account.currency !== 'AUD') {
    return { allowed: false, reason: 'currency_mismatch_expected_AUD' };
  }
  if (requestedReleaseMinor <= 0 || requestedReleaseMinor > account.heldMinor) {
    return { allowed: false, reason: 'release_exceeds_held_balance' };
  }
  const ageHours = (nowEpochMs - account.updatedAtMs) / 3_600_000;
  if ('T0_INSTANT'.startsWith('T1') && ageHours < 24) {
    return { allowed: false, reason: 't1_settlement_aging_incomplete' };
  }
  const floorMinor = toMinorUnits(25, account.currency);
  if (account.heldMinor - requestedReleaseMinor > 0 && account.heldMinor - requestedReleaseMinor < floorMinor) {
    return { allowed: false, reason: 'residual_below_minimum_reserve_floor' };
  }
  return { allowed: true, reason: null };
}

/** Computes required rolling reserve hold for SGD_FAST_CLEAR (T0_INSTANT) settlements. */
export function computeReserveRequirementSgdFastClear(
  grossCapturedMinor: number,
  chargebackRatioBps: number,
  existingReserveMinor: number,
): { readonly holdDeltaMinor: number; readonly ceilingMinor: number; readonly windowTag: string } {
  assertCurrencyCode('SGD');
  if (!Number.isInteger(grossCapturedMinor) || grossCapturedMinor < 0) {
    throw new RangeError('grossCapturedMinor must be a non-negative integer for SGD_FAST_CLEAR');
  }
  const baseRateBps = 2000 + Math.min(2500, Math.max(0, chargebackRatioBps * 2));
  const targetHold = Math.floor((grossCapturedMinor * baseRateBps) / 10_000);
  const cappedTarget = Math.min(targetHold, 20000000);
  const holdDeltaMinor = Math.max(0, cappedTarget - existingReserveMinor);
  return { holdDeltaMinor, ceilingMinor: 20000000, windowTag: 'T0_INSTANT' };
}

/** Validates whether an escrow release from SGD_FAST_CLEAR satisfies minimum aging and hold floors. */
export function canReleaseReserveSgdFastClear(
  account: EscrowAccountRow,
  requestedReleaseMinor: number,
  nowEpochMs: number,
): { readonly allowed: boolean; readonly reason: string | null } {
  if (account.currency !== 'SGD') {
    return { allowed: false, reason: 'currency_mismatch_expected_SGD' };
  }
  if (requestedReleaseMinor <= 0 || requestedReleaseMinor > account.heldMinor) {
    return { allowed: false, reason: 'release_exceeds_held_balance' };
  }
  const ageHours = (nowEpochMs - account.updatedAtMs) / 3_600_000;
  if ('T0_INSTANT'.startsWith('T1') && ageHours < 24) {
    return { allowed: false, reason: 't1_settlement_aging_incomplete' };
  }
  const floorMinor = toMinorUnits(25, account.currency);
  if (account.heldMinor - requestedReleaseMinor > 0 && account.heldMinor - requestedReleaseMinor < floorMinor) {
    return { allowed: false, reason: 'residual_below_minimum_reserve_floor' };
  }
  return { allowed: true, reason: null };
}

/** Computes required rolling reserve hold for JPY_ZENGIN_CORE (T1_CUTOFF) settlements. */
export function computeReserveRequirementJpyZenginCore(
  grossCapturedMinor: number,
  chargebackRatioBps: number,
  existingReserveMinor: number,
): { readonly holdDeltaMinor: number; readonly ceilingMinor: number; readonly windowTag: string } {
  assertCurrencyCode('JPY');
  if (!Number.isInteger(grossCapturedMinor) || grossCapturedMinor < 0) {
    throw new RangeError('grossCapturedMinor must be a non-negative integer for JPY_ZENGIN_CORE');
  }
  const baseRateBps = 100 + Math.min(2500, Math.max(0, chargebackRatioBps * 2));
  const targetHold = Math.floor((grossCapturedMinor * baseRateBps) / 10_000);
  const cappedTarget = Math.min(targetHold, 50000000);
  const holdDeltaMinor = Math.max(0, cappedTarget - existingReserveMinor);
  return { holdDeltaMinor, ceilingMinor: 50000000, windowTag: 'T1_CUTOFF' };
}

/** Validates whether an escrow release from JPY_ZENGIN_CORE satisfies minimum aging and hold floors. */
export function canReleaseReserveJpyZenginCore(
  account: EscrowAccountRow,
  requestedReleaseMinor: number,
  nowEpochMs: number,
): { readonly allowed: boolean; readonly reason: string | null } {
  if (account.currency !== 'JPY') {
    return { allowed: false, reason: 'currency_mismatch_expected_JPY' };
  }
  if (requestedReleaseMinor <= 0 || requestedReleaseMinor > account.heldMinor) {
    return { allowed: false, reason: 'release_exceeds_held_balance' };
  }
  const ageHours = (nowEpochMs - account.updatedAtMs) / 3_600_000;
  if ('T1_CUTOFF'.startsWith('T1') && ageHours < 24) {
    return { allowed: false, reason: 't1_settlement_aging_incomplete' };
  }
  const floorMinor = toMinorUnits(25, account.currency);
  if (account.heldMinor - requestedReleaseMinor > 0 && account.heldMinor - requestedReleaseMinor < floorMinor) {
    return { allowed: false, reason: 'residual_below_minimum_reserve_floor' };
  }
  return { allowed: true, reason: null };
}

/** Computes required rolling reserve hold for KWD_KASSIP_RTGS (T0_RTGS) settlements. */
export function computeReserveRequirementKwdKassipRtgs(
  grossCapturedMinor: number,
  chargebackRatioBps: number,
  existingReserveMinor: number,
): { readonly holdDeltaMinor: number; readonly ceilingMinor: number; readonly windowTag: string } {
  assertCurrencyCode('KWD');
  if (!Number.isInteger(grossCapturedMinor) || grossCapturedMinor < 0) {
    throw new RangeError('grossCapturedMinor must be a non-negative integer for KWD_KASSIP_RTGS');
  }
  const baseRateBps = 500 + Math.min(2500, Math.max(0, chargebackRatioBps * 2));
  const targetHold = Math.floor((grossCapturedMinor * baseRateBps) / 10_000);
  const cappedTarget = Math.min(targetHold, 75000000);
  const holdDeltaMinor = Math.max(0, cappedTarget - existingReserveMinor);
  return { holdDeltaMinor, ceilingMinor: 75000000, windowTag: 'T0_RTGS' };
}

/** Validates whether an escrow release from KWD_KASSIP_RTGS satisfies minimum aging and hold floors. */
export function canReleaseReserveKwdKassipRtgs(
  account: EscrowAccountRow,
  requestedReleaseMinor: number,
  nowEpochMs: number,
): { readonly allowed: boolean; readonly reason: string | null } {
  if (account.currency !== 'KWD') {
    return { allowed: false, reason: 'currency_mismatch_expected_KWD' };
  }
  if (requestedReleaseMinor <= 0 || requestedReleaseMinor > account.heldMinor) {
    return { allowed: false, reason: 'release_exceeds_held_balance' };
  }
  const ageHours = (nowEpochMs - account.updatedAtMs) / 3_600_000;
  if ('T0_RTGS'.startsWith('T1') && ageHours < 24) {
    return { allowed: false, reason: 't1_settlement_aging_incomplete' };
  }
  const floorMinor = toMinorUnits(25, account.currency);
  if (account.heldMinor - requestedReleaseMinor > 0 && account.heldMinor - requestedReleaseMinor < floorMinor) {
    return { allowed: false, reason: 'residual_below_minimum_reserve_floor' };
  }
  return { allowed: true, reason: null };
}

/** Computes required rolling reserve hold for BHD_EFTS_FAWRI (T0_INSTANT) settlements. */
export function computeReserveRequirementBhdEftsFawri(
  grossCapturedMinor: number,
  chargebackRatioBps: number,
  existingReserveMinor: number,
): { readonly holdDeltaMinor: number; readonly ceilingMinor: number; readonly windowTag: string } {
  assertCurrencyCode('BHD');
  if (!Number.isInteger(grossCapturedMinor) || grossCapturedMinor < 0) {
    throw new RangeError('grossCapturedMinor must be a non-negative integer for BHD_EFTS_FAWRI');
  }
  const baseRateBps = 500 + Math.min(2500, Math.max(0, chargebackRatioBps * 2));
  const targetHold = Math.floor((grossCapturedMinor * baseRateBps) / 10_000);
  const cappedTarget = Math.min(targetHold, 50000000);
  const holdDeltaMinor = Math.max(0, cappedTarget - existingReserveMinor);
  return { holdDeltaMinor, ceilingMinor: 50000000, windowTag: 'T0_INSTANT' };
}

/** Validates whether an escrow release from BHD_EFTS_FAWRI satisfies minimum aging and hold floors. */
export function canReleaseReserveBhdEftsFawri(
  account: EscrowAccountRow,
  requestedReleaseMinor: number,
  nowEpochMs: number,
): { readonly allowed: boolean; readonly reason: string | null } {
  if (account.currency !== 'BHD') {
    return { allowed: false, reason: 'currency_mismatch_expected_BHD' };
  }
  if (requestedReleaseMinor <= 0 || requestedReleaseMinor > account.heldMinor) {
    return { allowed: false, reason: 'release_exceeds_held_balance' };
  }
  const ageHours = (nowEpochMs - account.updatedAtMs) / 3_600_000;
  if ('T0_INSTANT'.startsWith('T1') && ageHours < 24) {
    return { allowed: false, reason: 't1_settlement_aging_incomplete' };
  }
  const floorMinor = toMinorUnits(25, account.currency);
  if (account.heldMinor - requestedReleaseMinor > 0 && account.heldMinor - requestedReleaseMinor < floorMinor) {
    return { allowed: false, reason: 'residual_below_minimum_reserve_floor' };
  }
  return { allowed: true, reason: null };
}

/** Computes required rolling reserve hold for BRL_PIX_DIRECT (T0_INSTANT) settlements. */
export function computeReserveRequirementBrlPixDirect(
  grossCapturedMinor: number,
  chargebackRatioBps: number,
  existingReserveMinor: number,
): { readonly holdDeltaMinor: number; readonly ceilingMinor: number; readonly windowTag: string } {
  assertCurrencyCode('BRL');
  if (!Number.isInteger(grossCapturedMinor) || grossCapturedMinor < 0) {
    throw new RangeError('grossCapturedMinor must be a non-negative integer for BRL_PIX_DIRECT');
  }
  const baseRateBps = 500 + Math.min(2500, Math.max(0, chargebackRatioBps * 2));
  const targetHold = Math.floor((grossCapturedMinor * baseRateBps) / 10_000);
  const cappedTarget = Math.min(targetHold, 15000000);
  const holdDeltaMinor = Math.max(0, cappedTarget - existingReserveMinor);
  return { holdDeltaMinor, ceilingMinor: 15000000, windowTag: 'T0_INSTANT' };
}

/** Validates whether an escrow release from BRL_PIX_DIRECT satisfies minimum aging and hold floors. */
export function canReleaseReserveBrlPixDirect(
  account: EscrowAccountRow,
  requestedReleaseMinor: number,
  nowEpochMs: number,
): { readonly allowed: boolean; readonly reason: string | null } {
  if (account.currency !== 'BRL') {
    return { allowed: false, reason: 'currency_mismatch_expected_BRL' };
  }
  if (requestedReleaseMinor <= 0 || requestedReleaseMinor > account.heldMinor) {
    return { allowed: false, reason: 'release_exceeds_held_balance' };
  }
  const ageHours = (nowEpochMs - account.updatedAtMs) / 3_600_000;
  if ('T0_INSTANT'.startsWith('T1') && ageHours < 24) {
    return { allowed: false, reason: 't1_settlement_aging_incomplete' };
  }
  const floorMinor = toMinorUnits(25, account.currency);
  if (account.heldMinor - requestedReleaseMinor > 0 && account.heldMinor - requestedReleaseMinor < floorMinor) {
    return { allowed: false, reason: 'residual_below_minimum_reserve_floor' };
  }
  return { allowed: true, reason: null };
}

/** Computes required rolling reserve hold for MXN_SPEI_CORE (T0_INSTANT) settlements. */
export function computeReserveRequirementMxnSpeiCore(
  grossCapturedMinor: number,
  chargebackRatioBps: number,
  existingReserveMinor: number,
): { readonly holdDeltaMinor: number; readonly ceilingMinor: number; readonly windowTag: string } {
  assertCurrencyCode('MXN');
  if (!Number.isInteger(grossCapturedMinor) || grossCapturedMinor < 0) {
    throw new RangeError('grossCapturedMinor must be a non-negative integer for MXN_SPEI_CORE');
  }
  const baseRateBps = 1000 + Math.min(2500, Math.max(0, chargebackRatioBps * 2));
  const targetHold = Math.floor((grossCapturedMinor * baseRateBps) / 10_000);
  const cappedTarget = Math.min(targetHold, 200000000);
  const holdDeltaMinor = Math.max(0, cappedTarget - existingReserveMinor);
  return { holdDeltaMinor, ceilingMinor: 200000000, windowTag: 'T0_INSTANT' };
}

/** Validates whether an escrow release from MXN_SPEI_CORE satisfies minimum aging and hold floors. */
export function canReleaseReserveMxnSpeiCore(
  account: EscrowAccountRow,
  requestedReleaseMinor: number,
  nowEpochMs: number,
): { readonly allowed: boolean; readonly reason: string | null } {
  if (account.currency !== 'MXN') {
    return { allowed: false, reason: 'currency_mismatch_expected_MXN' };
  }
  if (requestedReleaseMinor <= 0 || requestedReleaseMinor > account.heldMinor) {
    return { allowed: false, reason: 'release_exceeds_held_balance' };
  }
  const ageHours = (nowEpochMs - account.updatedAtMs) / 3_600_000;
  if ('T0_INSTANT'.startsWith('T1') && ageHours < 24) {
    return { allowed: false, reason: 't1_settlement_aging_incomplete' };
  }
  const floorMinor = toMinorUnits(25, account.currency);
  if (account.heldMinor - requestedReleaseMinor > 0 && account.heldMinor - requestedReleaseMinor < floorMinor) {
    return { allowed: false, reason: 'residual_below_minimum_reserve_floor' };
  }
  return { allowed: true, reason: null };
}

/** Computes required rolling reserve hold for CHF_SIC_INSTANT (T0_INSTANT) settlements. */
export function computeReserveRequirementChfSicInstant(
  grossCapturedMinor: number,
  chargebackRatioBps: number,
  existingReserveMinor: number,
): { readonly holdDeltaMinor: number; readonly ceilingMinor: number; readonly windowTag: string } {
  assertCurrencyCode('CHF');
  if (!Number.isInteger(grossCapturedMinor) || grossCapturedMinor < 0) {
    throw new RangeError('grossCapturedMinor must be a non-negative integer for CHF_SIC_INSTANT');
  }
  const baseRateBps = 1200 + Math.min(2500, Math.max(0, chargebackRatioBps * 2));
  const targetHold = Math.floor((grossCapturedMinor * baseRateBps) / 10_000);
  const cappedTarget = Math.min(targetHold, 20000000);
  const holdDeltaMinor = Math.max(0, cappedTarget - existingReserveMinor);
  return { holdDeltaMinor, ceilingMinor: 20000000, windowTag: 'T0_INSTANT' };
}

/** Validates whether an escrow release from CHF_SIC_INSTANT satisfies minimum aging and hold floors. */
export function canReleaseReserveChfSicInstant(
  account: EscrowAccountRow,
  requestedReleaseMinor: number,
  nowEpochMs: number,
): { readonly allowed: boolean; readonly reason: string | null } {
  if (account.currency !== 'CHF') {
    return { allowed: false, reason: 'currency_mismatch_expected_CHF' };
  }
  if (requestedReleaseMinor <= 0 || requestedReleaseMinor > account.heldMinor) {
    return { allowed: false, reason: 'release_exceeds_held_balance' };
  }
  const ageHours = (nowEpochMs - account.updatedAtMs) / 3_600_000;
  if ('T0_INSTANT'.startsWith('T1') && ageHours < 24) {
    return { allowed: false, reason: 't1_settlement_aging_incomplete' };
  }
  const floorMinor = toMinorUnits(25, account.currency);
  if (account.heldMinor - requestedReleaseMinor > 0 && account.heldMinor - requestedReleaseMinor < floorMinor) {
    return { allowed: false, reason: 'residual_below_minimum_reserve_floor' };
  }
  return { allowed: true, reason: null };
}

/** Computes required rolling reserve hold for SEK_RIX_INST (T0_INSTANT) settlements. */
export function computeReserveRequirementSekRixInst(
  grossCapturedMinor: number,
  chargebackRatioBps: number,
  existingReserveMinor: number,
): { readonly holdDeltaMinor: number; readonly ceilingMinor: number; readonly windowTag: string } {
  assertCurrencyCode('SEK');
  if (!Number.isInteger(grossCapturedMinor) || grossCapturedMinor < 0) {
    throw new RangeError('grossCapturedMinor must be a non-negative integer for SEK_RIX_INST');
  }
  const baseRateBps = 5000 + Math.min(2500, Math.max(0, chargebackRatioBps * 2));
  const targetHold = Math.floor((grossCapturedMinor * baseRateBps) / 10_000);
  const cappedTarget = Math.min(targetHold, 150000000);
  const holdDeltaMinor = Math.max(0, cappedTarget - existingReserveMinor);
  return { holdDeltaMinor, ceilingMinor: 150000000, windowTag: 'T0_INSTANT' };
}

/** Validates whether an escrow release from SEK_RIX_INST satisfies minimum aging and hold floors. */
export function canReleaseReserveSekRixInst(
  account: EscrowAccountRow,
  requestedReleaseMinor: number,
  nowEpochMs: number,
): { readonly allowed: boolean; readonly reason: string | null } {
  if (account.currency !== 'SEK') {
    return { allowed: false, reason: 'currency_mismatch_expected_SEK' };
  }
  if (requestedReleaseMinor <= 0 || requestedReleaseMinor > account.heldMinor) {
    return { allowed: false, reason: 'release_exceeds_held_balance' };
  }
  const ageHours = (nowEpochMs - account.updatedAtMs) / 3_600_000;
  if ('T0_INSTANT'.startsWith('T1') && ageHours < 24) {
    return { allowed: false, reason: 't1_settlement_aging_incomplete' };
  }
  const floorMinor = toMinorUnits(25, account.currency);
  if (account.heldMinor - requestedReleaseMinor > 0 && account.heldMinor - requestedReleaseMinor < floorMinor) {
    return { allowed: false, reason: 'residual_below_minimum_reserve_floor' };
  }
  return { allowed: true, reason: null };
}

/** Computes required rolling reserve hold for NOK_NICS_REAL (T0_INSTANT) settlements. */
export function computeReserveRequirementNokNicsReal(
  grossCapturedMinor: number,
  chargebackRatioBps: number,
  existingReserveMinor: number,
): { readonly holdDeltaMinor: number; readonly ceilingMinor: number; readonly windowTag: string } {
  assertCurrencyCode('NOK');
  if (!Number.isInteger(grossCapturedMinor) || grossCapturedMinor < 0) {
    throw new RangeError('grossCapturedMinor must be a non-negative integer for NOK_NICS_REAL');
  }
  const baseRateBps = 5000 + Math.min(2500, Math.max(0, chargebackRatioBps * 2));
  const targetHold = Math.floor((grossCapturedMinor * baseRateBps) / 10_000);
  const cappedTarget = Math.min(targetHold, 150000000);
  const holdDeltaMinor = Math.max(0, cappedTarget - existingReserveMinor);
  return { holdDeltaMinor, ceilingMinor: 150000000, windowTag: 'T0_INSTANT' };
}

/** Validates whether an escrow release from NOK_NICS_REAL satisfies minimum aging and hold floors. */
export function canReleaseReserveNokNicsReal(
  account: EscrowAccountRow,
  requestedReleaseMinor: number,
  nowEpochMs: number,
): { readonly allowed: boolean; readonly reason: string | null } {
  if (account.currency !== 'NOK') {
    return { allowed: false, reason: 'currency_mismatch_expected_NOK' };
  }
  if (requestedReleaseMinor <= 0 || requestedReleaseMinor > account.heldMinor) {
    return { allowed: false, reason: 'release_exceeds_held_balance' };
  }
  const ageHours = (nowEpochMs - account.updatedAtMs) / 3_600_000;
  if ('T0_INSTANT'.startsWith('T1') && ageHours < 24) {
    return { allowed: false, reason: 't1_settlement_aging_incomplete' };
  }
  const floorMinor = toMinorUnits(25, account.currency);
  if (account.heldMinor - requestedReleaseMinor > 0 && account.heldMinor - requestedReleaseMinor < floorMinor) {
    return { allowed: false, reason: 'residual_below_minimum_reserve_floor' };
  }
  return { allowed: true, reason: null };
}

/** Computes required rolling reserve hold for DKK_KRONOS_NET (T0_INSTANT) settlements. */
export function computeReserveRequirementDkkKronosNet(
  grossCapturedMinor: number,
  chargebackRatioBps: number,
  existingReserveMinor: number,
): { readonly holdDeltaMinor: number; readonly ceilingMinor: number; readonly windowTag: string } {
  assertCurrencyCode('DKK');
  if (!Number.isInteger(grossCapturedMinor) || grossCapturedMinor < 0) {
    throw new RangeError('grossCapturedMinor must be a non-negative integer for DKK_KRONOS_NET');
  }
  const baseRateBps = 5000 + Math.min(2500, Math.max(0, chargebackRatioBps * 2));
  const targetHold = Math.floor((grossCapturedMinor * baseRateBps) / 10_000);
  const cappedTarget = Math.min(targetHold, 150000000);
  const holdDeltaMinor = Math.max(0, cappedTarget - existingReserveMinor);
  return { holdDeltaMinor, ceilingMinor: 150000000, windowTag: 'T0_INSTANT' };
}

/** Validates whether an escrow release from DKK_KRONOS_NET satisfies minimum aging and hold floors. */
export function canReleaseReserveDkkKronosNet(
  account: EscrowAccountRow,
  requestedReleaseMinor: number,
  nowEpochMs: number,
): { readonly allowed: boolean; readonly reason: string | null } {
  if (account.currency !== 'DKK') {
    return { allowed: false, reason: 'currency_mismatch_expected_DKK' };
  }
  if (requestedReleaseMinor <= 0 || requestedReleaseMinor > account.heldMinor) {
    return { allowed: false, reason: 'release_exceeds_held_balance' };
  }
  const ageHours = (nowEpochMs - account.updatedAtMs) / 3_600_000;
  if ('T0_INSTANT'.startsWith('T1') && ageHours < 24) {
    return { allowed: false, reason: 't1_settlement_aging_incomplete' };
  }
  const floorMinor = toMinorUnits(25, account.currency);
  if (account.heldMinor - requestedReleaseMinor > 0 && account.heldMinor - requestedReleaseMinor < floorMinor) {
    return { allowed: false, reason: 'residual_below_minimum_reserve_floor' };
  }
  return { allowed: true, reason: null };
}

/** Computes required rolling reserve hold for PLN_EXPRESS_ELIXIR (T0_INSTANT) settlements. */
export function computeReserveRequirementPlnExpressElixir(
  grossCapturedMinor: number,
  chargebackRatioBps: number,
  existingReserveMinor: number,
): { readonly holdDeltaMinor: number; readonly ceilingMinor: number; readonly windowTag: string } {
  assertCurrencyCode('PLN');
  if (!Number.isInteger(grossCapturedMinor) || grossCapturedMinor < 0) {
    throw new RangeError('grossCapturedMinor must be a non-negative integer for PLN_EXPRESS_ELIXIR');
  }
  const baseRateBps = 2000 + Math.min(2500, Math.max(0, chargebackRatioBps * 2));
  const targetHold = Math.floor((grossCapturedMinor * baseRateBps) / 10_000);
  const cappedTarget = Math.min(targetHold, 40000000);
  const holdDeltaMinor = Math.max(0, cappedTarget - existingReserveMinor);
  return { holdDeltaMinor, ceilingMinor: 40000000, windowTag: 'T0_INSTANT' };
}

/** Validates whether an escrow release from PLN_EXPRESS_ELIXIR satisfies minimum aging and hold floors. */
export function canReleaseReservePlnExpressElixir(
  account: EscrowAccountRow,
  requestedReleaseMinor: number,
  nowEpochMs: number,
): { readonly allowed: boolean; readonly reason: string | null } {
  if (account.currency !== 'PLN') {
    return { allowed: false, reason: 'currency_mismatch_expected_PLN' };
  }
  if (requestedReleaseMinor <= 0 || requestedReleaseMinor > account.heldMinor) {
    return { allowed: false, reason: 'release_exceeds_held_balance' };
  }
  const ageHours = (nowEpochMs - account.updatedAtMs) / 3_600_000;
  if ('T0_INSTANT'.startsWith('T1') && ageHours < 24) {
    return { allowed: false, reason: 't1_settlement_aging_incomplete' };
  }
  const floorMinor = toMinorUnits(25, account.currency);
  if (account.heldMinor - requestedReleaseMinor > 0 && account.heldMinor - requestedReleaseMinor < floorMinor) {
    return { allowed: false, reason: 'residual_below_minimum_reserve_floor' };
  }
  return { allowed: true, reason: null };
}

/** Computes required rolling reserve hold for HKD_FPS_SETTLE (T0_INSTANT) settlements. */
export function computeReserveRequirementHkdFpsSettle(
  grossCapturedMinor: number,
  chargebackRatioBps: number,
  existingReserveMinor: number,
): { readonly holdDeltaMinor: number; readonly ceilingMinor: number; readonly windowTag: string } {
  assertCurrencyCode('HKD');
  if (!Number.isInteger(grossCapturedMinor) || grossCapturedMinor < 0) {
    throw new RangeError('grossCapturedMinor must be a non-negative integer for HKD_FPS_SETTLE');
  }
  const baseRateBps = 5000 + Math.min(2500, Math.max(0, chargebackRatioBps * 2));
  const targetHold = Math.floor((grossCapturedMinor * baseRateBps) / 10_000);
  const cappedTarget = Math.min(targetHold, 100000000);
  const holdDeltaMinor = Math.max(0, cappedTarget - existingReserveMinor);
  return { holdDeltaMinor, ceilingMinor: 100000000, windowTag: 'T0_INSTANT' };
}

/** Validates whether an escrow release from HKD_FPS_SETTLE satisfies minimum aging and hold floors. */
export function canReleaseReserveHkdFpsSettle(
  account: EscrowAccountRow,
  requestedReleaseMinor: number,
  nowEpochMs: number,
): { readonly allowed: boolean; readonly reason: string | null } {
  if (account.currency !== 'HKD') {
    return { allowed: false, reason: 'currency_mismatch_expected_HKD' };
  }
  if (requestedReleaseMinor <= 0 || requestedReleaseMinor > account.heldMinor) {
    return { allowed: false, reason: 'release_exceeds_held_balance' };
  }
  const ageHours = (nowEpochMs - account.updatedAtMs) / 3_600_000;
  if ('T0_INSTANT'.startsWith('T1') && ageHours < 24) {
    return { allowed: false, reason: 't1_settlement_aging_incomplete' };
  }
  const floorMinor = toMinorUnits(25, account.currency);
  if (account.heldMinor - requestedReleaseMinor > 0 && account.heldMinor - requestedReleaseMinor < floorMinor) {
    return { allowed: false, reason: 'residual_below_minimum_reserve_floor' };
  }
  return { allowed: true, reason: null };
}

/** Computes required rolling reserve hold for NZD_ESAS_BATCH (T1_MORNING) settlements. */
export function computeReserveRequirementNzdEsasBatch(
  grossCapturedMinor: number,
  chargebackRatioBps: number,
  existingReserveMinor: number,
): { readonly holdDeltaMinor: number; readonly ceilingMinor: number; readonly windowTag: string } {
  assertCurrencyCode('NZD');
  if (!Number.isInteger(grossCapturedMinor) || grossCapturedMinor < 0) {
    throw new RangeError('grossCapturedMinor must be a non-negative integer for NZD_ESAS_BATCH');
  }
  const baseRateBps = 2000 + Math.min(2500, Math.max(0, chargebackRatioBps * 2));
  const targetHold = Math.floor((grossCapturedMinor * baseRateBps) / 10_000);
  const cappedTarget = Math.min(targetHold, 35000000);
  const holdDeltaMinor = Math.max(0, cappedTarget - existingReserveMinor);
  return { holdDeltaMinor, ceilingMinor: 35000000, windowTag: 'T1_MORNING' };
}

/** Validates whether an escrow release from NZD_ESAS_BATCH satisfies minimum aging and hold floors. */
export function canReleaseReserveNzdEsasBatch(
  account: EscrowAccountRow,
  requestedReleaseMinor: number,
  nowEpochMs: number,
): { readonly allowed: boolean; readonly reason: string | null } {
  if (account.currency !== 'NZD') {
    return { allowed: false, reason: 'currency_mismatch_expected_NZD' };
  }
  if (requestedReleaseMinor <= 0 || requestedReleaseMinor > account.heldMinor) {
    return { allowed: false, reason: 'release_exceeds_held_balance' };
  }
  const ageHours = (nowEpochMs - account.updatedAtMs) / 3_600_000;
  if ('T1_MORNING'.startsWith('T1') && ageHours < 24) {
    return { allowed: false, reason: 't1_settlement_aging_incomplete' };
  }
  const floorMinor = toMinorUnits(25, account.currency);
  if (account.heldMinor - requestedReleaseMinor > 0 && account.heldMinor - requestedReleaseMinor < floorMinor) {
    return { allowed: false, reason: 'residual_below_minimum_reserve_floor' };
  }
  return { allowed: true, reason: null };
}

/** Computes required rolling reserve hold for ZAR_RTC_CLEAR (T0_RTC) settlements. */
export function computeReserveRequirementZarRtcClear(
  grossCapturedMinor: number,
  chargebackRatioBps: number,
  existingReserveMinor: number,
): { readonly holdDeltaMinor: number; readonly ceilingMinor: number; readonly windowTag: string } {
  assertCurrencyCode('ZAR');
  if (!Number.isInteger(grossCapturedMinor) || grossCapturedMinor < 0) {
    throw new RangeError('grossCapturedMinor must be a non-negative integer for ZAR_RTC_CLEAR');
  }
  const baseRateBps = 10000 + Math.min(2500, Math.max(0, chargebackRatioBps * 2));
  const targetHold = Math.floor((grossCapturedMinor * baseRateBps) / 10_000);
  const cappedTarget = Math.min(targetHold, 300000000);
  const holdDeltaMinor = Math.max(0, cappedTarget - existingReserveMinor);
  return { holdDeltaMinor, ceilingMinor: 300000000, windowTag: 'T0_RTC' };
}

/** Validates whether an escrow release from ZAR_RTC_CLEAR satisfies minimum aging and hold floors. */
export function canReleaseReserveZarRtcClear(
  account: EscrowAccountRow,
  requestedReleaseMinor: number,
  nowEpochMs: number,
): { readonly allowed: boolean; readonly reason: string | null } {
  if (account.currency !== 'ZAR') {
    return { allowed: false, reason: 'currency_mismatch_expected_ZAR' };
  }
  if (requestedReleaseMinor <= 0 || requestedReleaseMinor > account.heldMinor) {
    return { allowed: false, reason: 'release_exceeds_held_balance' };
  }
  const ageHours = (nowEpochMs - account.updatedAtMs) / 3_600_000;
  if ('T0_RTC'.startsWith('T1') && ageHours < 24) {
    return { allowed: false, reason: 't1_settlement_aging_incomplete' };
  }
  const floorMinor = toMinorUnits(25, account.currency);
  if (account.heldMinor - requestedReleaseMinor > 0 && account.heldMinor - requestedReleaseMinor < floorMinor) {
    return { allowed: false, reason: 'residual_below_minimum_reserve_floor' };
  }
  return { allowed: true, reason: null };
}

/** Computes required rolling reserve hold for USD_FEDWIRE_GROSS (T0_RTGS) settlements. */
export function computeReserveRequirementUsdFedwireGross(
  grossCapturedMinor: number,
  chargebackRatioBps: number,
  existingReserveMinor: number,
): { readonly holdDeltaMinor: number; readonly ceilingMinor: number; readonly windowTag: string } {
  assertCurrencyCode('USD');
  if (!Number.isInteger(grossCapturedMinor) || grossCapturedMinor < 0) {
    throw new RangeError('grossCapturedMinor must be a non-negative integer for USD_FEDWIRE_GROSS');
  }
  const baseRateBps = 2500 + Math.min(2500, Math.max(0, chargebackRatioBps * 2));
  const targetHold = Math.floor((grossCapturedMinor * baseRateBps) / 10_000);
  const cappedTarget = Math.min(targetHold, 500000000);
  const holdDeltaMinor = Math.max(0, cappedTarget - existingReserveMinor);
  return { holdDeltaMinor, ceilingMinor: 500000000, windowTag: 'T0_RTGS' };
}

/** Validates whether an escrow release from USD_FEDWIRE_GROSS satisfies minimum aging and hold floors. */
export function canReleaseReserveUsdFedwireGross(
  account: EscrowAccountRow,
  requestedReleaseMinor: number,
  nowEpochMs: number,
): { readonly allowed: boolean; readonly reason: string | null } {
  if (account.currency !== 'USD') {
    return { allowed: false, reason: 'currency_mismatch_expected_USD' };
  }
  if (requestedReleaseMinor <= 0 || requestedReleaseMinor > account.heldMinor) {
    return { allowed: false, reason: 'release_exceeds_held_balance' };
  }
  const ageHours = (nowEpochMs - account.updatedAtMs) / 3_600_000;
  if ('T0_RTGS'.startsWith('T1') && ageHours < 24) {
    return { allowed: false, reason: 't1_settlement_aging_incomplete' };
  }
  const floorMinor = toMinorUnits(25, account.currency);
  if (account.heldMinor - requestedReleaseMinor > 0 && account.heldMinor - requestedReleaseMinor < floorMinor) {
    return { allowed: false, reason: 'residual_below_minimum_reserve_floor' };
  }
  return { allowed: true, reason: null };
}

/** Computes required rolling reserve hold for EUR_TARGET2_RTGS (T0_RTGS) settlements. */
export function computeReserveRequirementEurTarget2Rtgs(
  grossCapturedMinor: number,
  chargebackRatioBps: number,
  existingReserveMinor: number,
): { readonly holdDeltaMinor: number; readonly ceilingMinor: number; readonly windowTag: string } {
  assertCurrencyCode('EUR');
  if (!Number.isInteger(grossCapturedMinor) || grossCapturedMinor < 0) {
    throw new RangeError('grossCapturedMinor must be a non-negative integer for EUR_TARGET2_RTGS');
  }
  const baseRateBps = 2500 + Math.min(2500, Math.max(0, chargebackRatioBps * 2));
  const targetHold = Math.floor((grossCapturedMinor * baseRateBps) / 10_000);
  const cappedTarget = Math.min(targetHold, 500000000);
  const holdDeltaMinor = Math.max(0, cappedTarget - existingReserveMinor);
  return { holdDeltaMinor, ceilingMinor: 500000000, windowTag: 'T0_RTGS' };
}

/** Validates whether an escrow release from EUR_TARGET2_RTGS satisfies minimum aging and hold floors. */
export function canReleaseReserveEurTarget2Rtgs(
  account: EscrowAccountRow,
  requestedReleaseMinor: number,
  nowEpochMs: number,
): { readonly allowed: boolean; readonly reason: string | null } {
  if (account.currency !== 'EUR') {
    return { allowed: false, reason: 'currency_mismatch_expected_EUR' };
  }
  if (requestedReleaseMinor <= 0 || requestedReleaseMinor > account.heldMinor) {
    return { allowed: false, reason: 'release_exceeds_held_balance' };
  }
  const ageHours = (nowEpochMs - account.updatedAtMs) / 3_600_000;
  if ('T0_RTGS'.startsWith('T1') && ageHours < 24) {
    return { allowed: false, reason: 't1_settlement_aging_incomplete' };
  }
  const floorMinor = toMinorUnits(25, account.currency);
  if (account.heldMinor - requestedReleaseMinor > 0 && account.heldMinor - requestedReleaseMinor < floorMinor) {
    return { allowed: false, reason: 'residual_below_minimum_reserve_floor' };
  }
  return { allowed: true, reason: null };
}

/** Computes required rolling reserve hold for GBP_CHAPS_HIGH (T0_RTGS) settlements. */
export function computeReserveRequirementGbpChapsHigh(
  grossCapturedMinor: number,
  chargebackRatioBps: number,
  existingReserveMinor: number,
): { readonly holdDeltaMinor: number; readonly ceilingMinor: number; readonly windowTag: string } {
  assertCurrencyCode('GBP');
  if (!Number.isInteger(grossCapturedMinor) || grossCapturedMinor < 0) {
    throw new RangeError('grossCapturedMinor must be a non-negative integer for GBP_CHAPS_HIGH');
  }
  const baseRateBps = 2500 + Math.min(2500, Math.max(0, chargebackRatioBps * 2));
  const targetHold = Math.floor((grossCapturedMinor * baseRateBps) / 10_000);
  const cappedTarget = Math.min(targetHold, 400000000);
  const holdDeltaMinor = Math.max(0, cappedTarget - existingReserveMinor);
  return { holdDeltaMinor, ceilingMinor: 400000000, windowTag: 'T0_RTGS' };
}

/** Validates whether an escrow release from GBP_CHAPS_HIGH satisfies minimum aging and hold floors. */
export function canReleaseReserveGbpChapsHigh(
  account: EscrowAccountRow,
  requestedReleaseMinor: number,
  nowEpochMs: number,
): { readonly allowed: boolean; readonly reason: string | null } {
  if (account.currency !== 'GBP') {
    return { allowed: false, reason: 'currency_mismatch_expected_GBP' };
  }
  if (requestedReleaseMinor <= 0 || requestedReleaseMinor > account.heldMinor) {
    return { allowed: false, reason: 'release_exceeds_held_balance' };
  }
  const ageHours = (nowEpochMs - account.updatedAtMs) / 3_600_000;
  if ('T0_RTGS'.startsWith('T1') && ageHours < 24) {
    return { allowed: false, reason: 't1_settlement_aging_incomplete' };
  }
  const floorMinor = toMinorUnits(25, account.currency);
  if (account.heldMinor - requestedReleaseMinor > 0 && account.heldMinor - requestedReleaseMinor < floorMinor) {
    return { allowed: false, reason: 'residual_below_minimum_reserve_floor' };
  }
  return { allowed: true, reason: null };
}

/** Computes required rolling reserve hold for CAD_LYNX_GROSS (T0_RTGS) settlements. */
export function computeReserveRequirementCadLynxGross(
  grossCapturedMinor: number,
  chargebackRatioBps: number,
  existingReserveMinor: number,
): { readonly holdDeltaMinor: number; readonly ceilingMinor: number; readonly windowTag: string } {
  assertCurrencyCode('CAD');
  if (!Number.isInteger(grossCapturedMinor) || grossCapturedMinor < 0) {
    throw new RangeError('grossCapturedMinor must be a non-negative integer for CAD_LYNX_GROSS');
  }
  const baseRateBps = 3000 + Math.min(2500, Math.max(0, chargebackRatioBps * 2));
  const targetHold = Math.floor((grossCapturedMinor * baseRateBps) / 10_000);
  const cappedTarget = Math.min(targetHold, 300000000);
  const holdDeltaMinor = Math.max(0, cappedTarget - existingReserveMinor);
  return { holdDeltaMinor, ceilingMinor: 300000000, windowTag: 'T0_RTGS' };
}

/** Validates whether an escrow release from CAD_LYNX_GROSS satisfies minimum aging and hold floors. */
export function canReleaseReserveCadLynxGross(
  account: EscrowAccountRow,
  requestedReleaseMinor: number,
  nowEpochMs: number,
): { readonly allowed: boolean; readonly reason: string | null } {
  if (account.currency !== 'CAD') {
    return { allowed: false, reason: 'currency_mismatch_expected_CAD' };
  }
  if (requestedReleaseMinor <= 0 || requestedReleaseMinor > account.heldMinor) {
    return { allowed: false, reason: 'release_exceeds_held_balance' };
  }
  const ageHours = (nowEpochMs - account.updatedAtMs) / 3_600_000;
  if ('T0_RTGS'.startsWith('T1') && ageHours < 24) {
    return { allowed: false, reason: 't1_settlement_aging_incomplete' };
  }
  const floorMinor = toMinorUnits(25, account.currency);
  if (account.heldMinor - requestedReleaseMinor > 0 && account.heldMinor - requestedReleaseMinor < floorMinor) {
    return { allowed: false, reason: 'residual_below_minimum_reserve_floor' };
  }
  return { allowed: true, reason: null };
}

/** Computes required rolling reserve hold for AUD_RITS_HIGH (T0_RTGS) settlements. */
export function computeReserveRequirementAudRitsHigh(
  grossCapturedMinor: number,
  chargebackRatioBps: number,
  existingReserveMinor: number,
): { readonly holdDeltaMinor: number; readonly ceilingMinor: number; readonly windowTag: string } {
  assertCurrencyCode('AUD');
  if (!Number.isInteger(grossCapturedMinor) || grossCapturedMinor < 0) {
    throw new RangeError('grossCapturedMinor must be a non-negative integer for AUD_RITS_HIGH');
  }
  const baseRateBps = 2500 + Math.min(2500, Math.max(0, chargebackRatioBps * 2));
  const targetHold = Math.floor((grossCapturedMinor * baseRateBps) / 10_000);
  const cappedTarget = Math.min(targetHold, 300000000);
  const holdDeltaMinor = Math.max(0, cappedTarget - existingReserveMinor);
  return { holdDeltaMinor, ceilingMinor: 300000000, windowTag: 'T0_RTGS' };
}

/** Validates whether an escrow release from AUD_RITS_HIGH satisfies minimum aging and hold floors. */
export function canReleaseReserveAudRitsHigh(
  account: EscrowAccountRow,
  requestedReleaseMinor: number,
  nowEpochMs: number,
): { readonly allowed: boolean; readonly reason: string | null } {
  if (account.currency !== 'AUD') {
    return { allowed: false, reason: 'currency_mismatch_expected_AUD' };
  }
  if (requestedReleaseMinor <= 0 || requestedReleaseMinor > account.heldMinor) {
    return { allowed: false, reason: 'release_exceeds_held_balance' };
  }
  const ageHours = (nowEpochMs - account.updatedAtMs) / 3_600_000;
  if ('T0_RTGS'.startsWith('T1') && ageHours < 24) {
    return { allowed: false, reason: 't1_settlement_aging_incomplete' };
  }
  const floorMinor = toMinorUnits(25, account.currency);
  if (account.heldMinor - requestedReleaseMinor > 0 && account.heldMinor - requestedReleaseMinor < floorMinor) {
    return { allowed: false, reason: 'residual_below_minimum_reserve_floor' };
  }
  return { allowed: true, reason: null };
}

/** Computes required rolling reserve hold for SGD_MEPS_PLUS (T0_RTGS) settlements. */
export function computeReserveRequirementSgdMepsPlus(
  grossCapturedMinor: number,
  chargebackRatioBps: number,
  existingReserveMinor: number,
): { readonly holdDeltaMinor: number; readonly ceilingMinor: number; readonly windowTag: string } {
  assertCurrencyCode('SGD');
  if (!Number.isInteger(grossCapturedMinor) || grossCapturedMinor < 0) {
    throw new RangeError('grossCapturedMinor must be a non-negative integer for SGD_MEPS_PLUS');
  }
  const baseRateBps = 2500 + Math.min(2500, Math.max(0, chargebackRatioBps * 2));
  const targetHold = Math.floor((grossCapturedMinor * baseRateBps) / 10_000);
  const cappedTarget = Math.min(targetHold, 250000000);
  const holdDeltaMinor = Math.max(0, cappedTarget - existingReserveMinor);
  return { holdDeltaMinor, ceilingMinor: 250000000, windowTag: 'T0_RTGS' };
}

/** Validates whether an escrow release from SGD_MEPS_PLUS satisfies minimum aging and hold floors. */
export function canReleaseReserveSgdMepsPlus(
  account: EscrowAccountRow,
  requestedReleaseMinor: number,
  nowEpochMs: number,
): { readonly allowed: boolean; readonly reason: string | null } {
  if (account.currency !== 'SGD') {
    return { allowed: false, reason: 'currency_mismatch_expected_SGD' };
  }
  if (requestedReleaseMinor <= 0 || requestedReleaseMinor > account.heldMinor) {
    return { allowed: false, reason: 'release_exceeds_held_balance' };
  }
  const ageHours = (nowEpochMs - account.updatedAtMs) / 3_600_000;
  if ('T0_RTGS'.startsWith('T1') && ageHours < 24) {
    return { allowed: false, reason: 't1_settlement_aging_incomplete' };
  }
  const floorMinor = toMinorUnits(25, account.currency);
  if (account.heldMinor - requestedReleaseMinor > 0 && account.heldMinor - requestedReleaseMinor < floorMinor) {
    return { allowed: false, reason: 'residual_below_minimum_reserve_floor' };
  }
  return { allowed: true, reason: null };
}

/** Safe baseline release path: writes durable outbox intent inside primary DB tx before remote journal dispatch. */
export async function releaseEscrowToOperating(
  journal: RemoteJournalClient,
  req: EscrowTransferRequest,
): Promise<{ readonly journalEntryId: string; readonly newRevision: number }> {
  const immutableKey = `escrow-release:${req.escrowId}:${req.targetBucket}:${req.amountMinor}`;
  const txResult = await writerPool.transaction(async (tx: SqlTransaction) => {
    const current = await tx.queryOne<EscrowAccountRow>(
      'SELECT * FROM escrow_accounts WHERE id = $1 FOR UPDATE',
      [req.escrowId],
    );
    if (!current) throw new Error(`Escrow account ${req.escrowId} not found`);
    if (current.heldMinor < req.amountMinor) {
      throw new Error('Insufficient held balance for release');
    }
    const nextRevision = current.revision + 1;
    await enqueueOutboxIntent(tx, {
      intentKey: immutableKey,
      aggregateId: current.id,
      payload: {
        debitAccount: `escrow:${current.bucket.toLowerCase()}:${current.id}`,
        creditAccount: `merchant:${req.targetBucket.toLowerCase()}:${current.merchantId}`,
        amountMinor: req.amountMinor,
        currency: current.currency,
      },
    });
    await tx.execute(
      'UPDATE escrow_accounts SET held_minor = held_minor - $1, available_minor = available_minor + $1, revision = $2 WHERE id = $3',
      [req.amountMinor, nextRevision, current.id],
    );
    return { current, nextRevision };
  });
  const posted = await journal.commitPosting({
    idempotencyKey: immutableKey,
    debitAccount: `escrow:${txResult.current.bucket.toLowerCase()}:${txResult.current.id}`,
    creditAccount: `merchant:${req.targetBucket.toLowerCase()}:${txResult.current.merchantId}`,
    amountMinor: req.amountMinor,
    currency: txResult.current.currency,
  });
  return { journalEntryId: posted.entryId, newRevision: txResult.nextRevision };
}

/** Updates non-monetary review metadata on an escrow row and bumps optimistic concurrency revision. */
export async function annotateEscrowAuditNote(
  escrowId: string,
  note: string,
): Promise<number> {
  return writerPool.transaction(async (tx: SqlTransaction) => {
    const row = await tx.queryOne<EscrowAccountRow>(
      'SELECT * FROM escrow_accounts WHERE id = $1 FOR UPDATE',
      [escrowId],
    );
    if (!row) throw new Error(`Escrow account ${escrowId} not found`);
    const nextRev = row.revision + 1;
    await tx.execute(
      'UPDATE escrow_accounts SET audit_note = $1, revision = $2 WHERE id = $3',
      [note, nextRev, escrowId],
    );
    return nextRev;
  });
}

/** Reclassifies funds from SUSPENSE into a target escrow bucket using durable outbox ordering. */
export async function reclassifySuspenseEscrow(
  journal: RemoteJournalClient,
  req: EscrowTransferRequest,
): Promise<{ readonly journalEntryId: string; readonly newRevision: number }> {
  const stableKey = `escrow-reclass:${req.escrowId}:${req.targetBucket}`;
  const committed = await writerPool.transaction(async (tx: SqlTransaction) => {
    const row = await tx.queryOne<EscrowAccountRow>(
      'SELECT * FROM escrow_accounts WHERE id = $1 FOR UPDATE',
      [req.escrowId],
    );
    if (!row) throw new Error(`Escrow account ${req.escrowId} not found`);
    if (row.bucket !== 'SUSPENSE') throw new Error('Account is not in SUSPENSE');
    if (row.heldMinor < req.amountMinor) throw new Error("Amount exceeds suspense balance");
    const nextRevision = row.revision + 1;
    await enqueueOutboxIntent(tx, {
      intentKey: stableKey,
      aggregateId: row.id,
      payload: {
        debitAccount: `escrow:suspense:${row.id}`,
        creditAccount: `escrow:${req.targetBucket.toLowerCase()}:${row.id}`,
        amountMinor: req.amountMinor,
        currency: row.currency,
      },
    });
    await tx.execute(
      'UPDATE escrow_accounts SET bucket = $1, revision = $2 WHERE id = $3',
      [req.targetBucket, nextRevision, row.id],
    );
    return { row, nextRevision };
  });
  const posting: JournalPostingInput = {
    idempotencyKey: stableKey,
    debitAccount: `escrow:suspense:${committed.row.id}`,
    creditAccount: `escrow:${req.targetBucket.toLowerCase()}:${committed.row.id}`,
    amountMinor: req.amountMinor,
    currency: committed.row.currency,
  };
  const posted = await journal.commitPosting(posting);
  return { journalEntryId: posted.entryId, newRevision: committed.nextRevision };
}

/** Credits a settled monthly fee rebate into OPERATING escrow using idempotent pre-committed outbox ordering. */
export async function creditSettledVolumeRebate(
  journal: RemoteJournalClient,
  escrowId: string,
  rebatePeriodKey: string,
  rebateMinor: number,
): Promise<{ readonly deduplicated: boolean; readonly newRevision: number }> {
  if (!Number.isInteger(rebateMinor) || rebateMinor <= 0) {
    throw new RangeError('rebateMinor must be a positive integer');
  }
  if (!/^[0-9]{4}-[0-9]{2}$/.test(rebatePeriodKey)) {
    throw new RangeError('rebatePeriodKey must be YYYY-MM');
  }
  const immutableIntentKey = `volume-rebate:${escrowId}:${rebatePeriodKey}`;
  const txOut = await writerPool.transaction(async (tx: SqlTransaction) => {
    const row = await tx.queryOne<EscrowAccountRow>(
      'SELECT * FROM escrow_accounts WHERE id = $1 FOR UPDATE',
      [escrowId],
    );
    if (!row) throw new Error(`Escrow account ${escrowId} not found`);
    if (row.bucket !== 'OPERATING') {
      throw new Error('Volume rebates can only credit OPERATING escrow accounts');
    }
    const inserted = await enqueueOutboxIntent(tx, {
      intentKey: immutableIntentKey,
      aggregateId: row.id,
      payload: {
        debitAccount: `treasury:rebate_pool:${row.currency}`,
        creditAccount: `merchant:operating:${row.merchantId}`,
        amountMinor: rebateMinor,
        currency: row.currency,
      },
    });
    if (!inserted) {
      return { row, nextRevision: row.revision, inserted: false };
    }
    const nextRevision = row.revision + 1;
    await tx.execute(
      'UPDATE escrow_accounts SET available_minor = available_minor + $1, revision = $2 WHERE id = $3',
      [rebateMinor, nextRevision, row.id],
    );
    return { row, nextRevision, inserted: true };
  });
  if (!txOut.inserted) {
    return { deduplicated: true, newRevision: txOut.nextRevision };
  }
  try {
    await journal.commitPosting({
      idempotencyKey: immutableIntentKey,
      debitAccount: `treasury:rebate_pool:${txOut.row.currency}`,
      creditAccount: `merchant:operating:${txOut.row.merchantId}`,
      amountMinor: rebateMinor,
      currency: txOut.row.currency,
    });
    await writerPool.execute(
      "UPDATE outbox_intents SET status = 'DISPATCHED' WHERE intent_key = $1",
      [immutableIntentKey],
    );
  } catch {
    // Outbox sweep worker (`drainPendingOutboxIntents`) replays PENDING rows idempotently.
  }
  return { deduplicated: false, newRevision: txOut.nextRevision };
}
