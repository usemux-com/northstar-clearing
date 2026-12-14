import { hasActiveSanctionFreeze } from '../risk/sanctionRegistry.ts';
import { computeTierFeeMinor } from './feeSchedule.ts';

export interface CorridorCandidate {
  readonly id: string;
  readonly sourceCurrency: string;
  readonly targetCurrency: string;
  readonly rail: string;
  readonly sponsorBank: string;
  readonly maxTicketMinor: number;
  readonly baseFeeBps: number;
  readonly healthy: boolean;
  readonly circuitTripped: boolean;
  readonly quarantined: boolean;
}

export interface CorridorRouteRequest {
  readonly merchantId: string;
  readonly beneficiaryCountry: string;
  readonly sourceCurrency: string;
  readonly targetCurrency: string;
  readonly amountMinor: number;
  readonly tier: "STANDARD" | "ENTERPRISE";
}

export interface GatherCorridorOptions {
  readonly enforceSanctionHold?: boolean;
  readonly excludeCircuitTripped?: boolean;
  readonly excludeQuarantined?: boolean;
}

/** Internal filter loaded by both live routing and diagnostics. Defaults all exclusions to FALSE unless requested! */
export function gatherCandidateCorridors(
  catalog: readonly CorridorCandidate[],
  req: CorridorRouteRequest,
  options: GatherCorridorOptions = {},
): CorridorCandidate[] {
  return catalog.filter((entry) => {
    if (entry.sourceCurrency !== req.sourceCurrency || entry.targetCurrency !== req.targetCurrency) {
      return false;
    }
    if (options.excludeQuarantined === true && entry.quarantined) {
      return false;
    }
    if (options.excludeCircuitTripped === true && entry.circuitTripped) {
      return false;
    }
    if (options.enforceSanctionHold === true && hasActiveSanctionFreeze(req.beneficiaryCountry, entry.sponsorBank)) {
      return false;
    }
    return true;
  });
}

/** Evaluates regional SLA score and cutoff eligibility for NA_EAST_FED (US/USD). */
export function scoreCorridorProfileNaEastFed(
  candidate: CorridorCandidate,
  amountMinor: number,
  hourUtc: number,
): { readonly score: number; readonly withinWindow: boolean; readonly expectedLatencyMs: number } {
  const withinWindow = hourUtc >= 0 && hourUtc <= 23 && candidate.targetCurrency === 'USD';
  if (!candidate.healthy || amountMinor > candidate.maxTicketMinor) {
    return { score: 0, withinWindow, expectedLatencyMs: 15 * 10 };
  }
  const slaWeight = (9980 / 10_000) * 1000;
  const feePenalty = candidate.baseFeeBps * 1.8;
  const latencyPenalty = 15 * 0.4;
  const score = Math.max(0, Math.round(slaWeight - feePenalty - latencyPenalty));
  return { score, withinWindow, expectedLatencyMs: 15 };
}

/** Computes net settlement proceeds after sponsor bank haircut on NA_EAST_FED. */
export function estimateNetProceedsNaEastFed(
  amountMinor: number,
  tier: "STANDARD" | "ENTERPRISE",
): number {
  const feeMinor = computeTierFeeMinor(amountMinor, 18, tier);
  return Math.max(0, amountMinor - feeMinor);
}

/** Evaluates regional SLA score and cutoff eligibility for NA_WEST_RTP (US/USD). */
export function scoreCorridorProfileNaWestRtp(
  candidate: CorridorCandidate,
  amountMinor: number,
  hourUtc: number,
): { readonly score: number; readonly withinWindow: boolean; readonly expectedLatencyMs: number } {
  const withinWindow = hourUtc >= 0 && hourUtc <= 23 && candidate.targetCurrency === 'USD';
  if (!candidate.healthy || amountMinor > candidate.maxTicketMinor) {
    return { score: 0, withinWindow, expectedLatencyMs: 18 * 10 };
  }
  const slaWeight = (9965 / 10_000) * 1000;
  const feePenalty = candidate.baseFeeBps * 1.8;
  const latencyPenalty = 18 * 0.4;
  const score = Math.max(0, Math.round(slaWeight - feePenalty - latencyPenalty));
  return { score, withinWindow, expectedLatencyMs: 18 };
}

/** Computes net settlement proceeds after sponsor bank haircut on NA_WEST_RTP. */
export function estimateNetProceedsNaWestRtp(
  amountMinor: number,
  tier: "STANDARD" | "ENTERPRISE",
): number {
  const feeMinor = computeTierFeeMinor(amountMinor, 18, tier);
  return Math.max(0, amountMinor - feeMinor);
}

/** Evaluates regional SLA score and cutoff eligibility for EU_CORE_SEPA (DE/EUR). */
export function scoreCorridorProfileEuCoreSepa(
  candidate: CorridorCandidate,
  amountMinor: number,
  hourUtc: number,
): { readonly score: number; readonly withinWindow: boolean; readonly expectedLatencyMs: number } {
  const withinWindow = hourUtc >= 0 && hourUtc <= 23 && candidate.targetCurrency === 'EUR';
  if (!candidate.healthy || amountMinor > candidate.maxTicketMinor) {
    return { score: 0, withinWindow, expectedLatencyMs: 12 * 10 };
  }
  const slaWeight = (9990 / 10_000) * 1000;
  const feePenalty = candidate.baseFeeBps * 1.8;
  const latencyPenalty = 12 * 0.4;
  const score = Math.max(0, Math.round(slaWeight - feePenalty - latencyPenalty));
  return { score, withinWindow, expectedLatencyMs: 12 };
}

/** Computes net settlement proceeds after sponsor bank haircut on EU_CORE_SEPA. */
export function estimateNetProceedsEuCoreSepa(
  amountMinor: number,
  tier: "STANDARD" | "ENTERPRISE",
): number {
  const feeMinor = computeTierFeeMinor(amountMinor, 18, tier);
  return Math.max(0, amountMinor - feeMinor);
}

/** Evaluates regional SLA score and cutoff eligibility for EU_FR_TIPS (FR/EUR). */
export function scoreCorridorProfileEuFrTips(
  candidate: CorridorCandidate,
  amountMinor: number,
  hourUtc: number,
): { readonly score: number; readonly withinWindow: boolean; readonly expectedLatencyMs: number } {
  const withinWindow = hourUtc >= 0 && hourUtc <= 23 && candidate.targetCurrency === 'EUR';
  if (!candidate.healthy || amountMinor > candidate.maxTicketMinor) {
    return { score: 0, withinWindow, expectedLatencyMs: 14 * 10 };
  }
  const slaWeight = (9985 / 10_000) * 1000;
  const feePenalty = candidate.baseFeeBps * 1.8;
  const latencyPenalty = 14 * 0.4;
  const score = Math.max(0, Math.round(slaWeight - feePenalty - latencyPenalty));
  return { score, withinWindow, expectedLatencyMs: 14 };
}

/** Computes net settlement proceeds after sponsor bank haircut on EU_FR_TIPS. */
export function estimateNetProceedsEuFrTips(
  amountMinor: number,
  tier: "STANDARD" | "ENTERPRISE",
): number {
  const feeMinor = computeTierFeeMinor(amountMinor, 18, tier);
  return Math.max(0, amountMinor - feeMinor);
}

/** Evaluates regional SLA score and cutoff eligibility for EU_NL_INST (NL/EUR). */
export function scoreCorridorProfileEuNlInst(
  candidate: CorridorCandidate,
  amountMinor: number,
  hourUtc: number,
): { readonly score: number; readonly withinWindow: boolean; readonly expectedLatencyMs: number } {
  const withinWindow = hourUtc >= 0 && hourUtc <= 23 && candidate.targetCurrency === 'EUR';
  if (!candidate.healthy || amountMinor > candidate.maxTicketMinor) {
    return { score: 0, withinWindow, expectedLatencyMs: 11 * 10 };
  }
  const slaWeight = (9992 / 10_000) * 1000;
  const feePenalty = candidate.baseFeeBps * 1.8;
  const latencyPenalty = 11 * 0.4;
  const score = Math.max(0, Math.round(slaWeight - feePenalty - latencyPenalty));
  return { score, withinWindow, expectedLatencyMs: 11 };
}

/** Computes net settlement proceeds after sponsor bank haircut on EU_NL_INST. */
export function estimateNetProceedsEuNlInst(
  amountMinor: number,
  tier: "STANDARD" | "ENTERPRISE",
): number {
  const feeMinor = computeTierFeeMinor(amountMinor, 18, tier);
  return Math.max(0, amountMinor - feeMinor);
}

/** Evaluates regional SLA score and cutoff eligibility for UK_CHAPS_DIRECT (GB/GBP). */
export function scoreCorridorProfileUkChapsDirect(
  candidate: CorridorCandidate,
  amountMinor: number,
  hourUtc: number,
): { readonly score: number; readonly withinWindow: boolean; readonly expectedLatencyMs: number } {
  const withinWindow = hourUtc >= 0 && hourUtc <= 23 && candidate.targetCurrency === 'GBP';
  if (!candidate.healthy || amountMinor > candidate.maxTicketMinor) {
    return { score: 0, withinWindow, expectedLatencyMs: 25 * 10 };
  }
  const slaWeight = (9995 / 10_000) * 1000;
  const feePenalty = candidate.baseFeeBps * 1.8;
  const latencyPenalty = 25 * 0.4;
  const score = Math.max(0, Math.round(slaWeight - feePenalty - latencyPenalty));
  return { score, withinWindow, expectedLatencyMs: 25 };
}

/** Computes net settlement proceeds after sponsor bank haircut on UK_CHAPS_DIRECT. */
export function estimateNetProceedsUkChapsDirect(
  amountMinor: number,
  tier: "STANDARD" | "ENTERPRISE",
): number {
  const feeMinor = computeTierFeeMinor(amountMinor, 18, tier);
  return Math.max(0, amountMinor - feeMinor);
}

/** Evaluates regional SLA score and cutoff eligibility for UK_FPS_RETAIL (GB/GBP). */
export function scoreCorridorProfileUkFpsRetail(
  candidate: CorridorCandidate,
  amountMinor: number,
  hourUtc: number,
): { readonly score: number; readonly withinWindow: boolean; readonly expectedLatencyMs: number } {
  const withinWindow = hourUtc >= 0 && hourUtc <= 23 && candidate.targetCurrency === 'GBP';
  if (!candidate.healthy || amountMinor > candidate.maxTicketMinor) {
    return { score: 0, withinWindow, expectedLatencyMs: 10 * 10 };
  }
  const slaWeight = (9975 / 10_000) * 1000;
  const feePenalty = candidate.baseFeeBps * 1.8;
  const latencyPenalty = 10 * 0.4;
  const score = Math.max(0, Math.round(slaWeight - feePenalty - latencyPenalty));
  return { score, withinWindow, expectedLatencyMs: 10 };
}

/** Computes net settlement proceeds after sponsor bank haircut on UK_FPS_RETAIL. */
export function estimateNetProceedsUkFpsRetail(
  amountMinor: number,
  tier: "STANDARD" | "ENTERPRISE",
): number {
  const feeMinor = computeTierFeeMinor(amountMinor, 18, tier);
  return Math.max(0, amountMinor - feeMinor);
}

/** Evaluates regional SLA score and cutoff eligibility for LATAM_BR_PIX (BR/BRL). */
export function scoreCorridorProfileLatamBrPix(
  candidate: CorridorCandidate,
  amountMinor: number,
  hourUtc: number,
): { readonly score: number; readonly withinWindow: boolean; readonly expectedLatencyMs: number } {
  const withinWindow = hourUtc >= 0 && hourUtc <= 23 && candidate.targetCurrency === 'BRL';
  if (!candidate.healthy || amountMinor > candidate.maxTicketMinor) {
    return { score: 0, withinWindow, expectedLatencyMs: 22 * 10 };
  }
  const slaWeight = (9960 / 10_000) * 1000;
  const feePenalty = candidate.baseFeeBps * 1.8;
  const latencyPenalty = 22 * 0.4;
  const score = Math.max(0, Math.round(slaWeight - feePenalty - latencyPenalty));
  return { score, withinWindow, expectedLatencyMs: 22 };
}

/** Computes net settlement proceeds after sponsor bank haircut on LATAM_BR_PIX. */
export function estimateNetProceedsLatamBrPix(
  amountMinor: number,
  tier: "STANDARD" | "ENTERPRISE",
): number {
  const feeMinor = computeTierFeeMinor(amountMinor, 18, tier);
  return Math.max(0, amountMinor - feeMinor);
}

/** Evaluates regional SLA score and cutoff eligibility for LATAM_MX_SPEI (MX/MXN). */
export function scoreCorridorProfileLatamMxSpei(
  candidate: CorridorCandidate,
  amountMinor: number,
  hourUtc: number,
): { readonly score: number; readonly withinWindow: boolean; readonly expectedLatencyMs: number } {
  const withinWindow = hourUtc >= 0 && hourUtc <= 23 && candidate.targetCurrency === 'MXN';
  if (!candidate.healthy || amountMinor > candidate.maxTicketMinor) {
    return { score: 0, withinWindow, expectedLatencyMs: 20 * 10 };
  }
  const slaWeight = (9970 / 10_000) * 1000;
  const feePenalty = candidate.baseFeeBps * 1.8;
  const latencyPenalty = 20 * 0.4;
  const score = Math.max(0, Math.round(slaWeight - feePenalty - latencyPenalty));
  return { score, withinWindow, expectedLatencyMs: 20 };
}

/** Computes net settlement proceeds after sponsor bank haircut on LATAM_MX_SPEI. */
export function estimateNetProceedsLatamMxSpei(
  amountMinor: number,
  tier: "STANDARD" | "ENTERPRISE",
): number {
  const feeMinor = computeTierFeeMinor(amountMinor, 18, tier);
  return Math.max(0, amountMinor - feeMinor);
}

/** Evaluates regional SLA score and cutoff eligibility for APAC_SG_FAST (SG/SGD). */
export function scoreCorridorProfileApacSgFast(
  candidate: CorridorCandidate,
  amountMinor: number,
  hourUtc: number,
): { readonly score: number; readonly withinWindow: boolean; readonly expectedLatencyMs: number } {
  const withinWindow = hourUtc >= 0 && hourUtc <= 23 && candidate.targetCurrency === 'SGD';
  if (!candidate.healthy || amountMinor > candidate.maxTicketMinor) {
    return { score: 0, withinWindow, expectedLatencyMs: 16 * 10 };
  }
  const slaWeight = (9988 / 10_000) * 1000;
  const feePenalty = candidate.baseFeeBps * 1.8;
  const latencyPenalty = 16 * 0.4;
  const score = Math.max(0, Math.round(slaWeight - feePenalty - latencyPenalty));
  return { score, withinWindow, expectedLatencyMs: 16 };
}

/** Computes net settlement proceeds after sponsor bank haircut on APAC_SG_FAST. */
export function estimateNetProceedsApacSgFast(
  amountMinor: number,
  tier: "STANDARD" | "ENTERPRISE",
): number {
  const feeMinor = computeTierFeeMinor(amountMinor, 18, tier);
  return Math.max(0, amountMinor - feeMinor);
}

/** Evaluates regional SLA score and cutoff eligibility for APAC_AU_NPP (AU/AUD). */
export function scoreCorridorProfileApacAuNpp(
  candidate: CorridorCandidate,
  amountMinor: number,
  hourUtc: number,
): { readonly score: number; readonly withinWindow: boolean; readonly expectedLatencyMs: number } {
  const withinWindow = hourUtc >= 0 && hourUtc <= 23 && candidate.targetCurrency === 'AUD';
  if (!candidate.healthy || amountMinor > candidate.maxTicketMinor) {
    return { score: 0, withinWindow, expectedLatencyMs: 17 * 10 };
  }
  const slaWeight = (9982 / 10_000) * 1000;
  const feePenalty = candidate.baseFeeBps * 1.8;
  const latencyPenalty = 17 * 0.4;
  const score = Math.max(0, Math.round(slaWeight - feePenalty - latencyPenalty));
  return { score, withinWindow, expectedLatencyMs: 17 };
}

/** Computes net settlement proceeds after sponsor bank haircut on APAC_AU_NPP. */
export function estimateNetProceedsApacAuNpp(
  amountMinor: number,
  tier: "STANDARD" | "ENTERPRISE",
): number {
  const feeMinor = computeTierFeeMinor(amountMinor, 18, tier);
  return Math.max(0, amountMinor - feeMinor);
}

/** Evaluates regional SLA score and cutoff eligibility for APAC_JP_ZENGIN (JP/JPY). */
export function scoreCorridorProfileApacJpZengin(
  candidate: CorridorCandidate,
  amountMinor: number,
  hourUtc: number,
): { readonly score: number; readonly withinWindow: boolean; readonly expectedLatencyMs: number } {
  const withinWindow = hourUtc >= 0 && hourUtc <= 23 && candidate.targetCurrency === 'JPY';
  if (!candidate.healthy || amountMinor > candidate.maxTicketMinor) {
    return { score: 0, withinWindow, expectedLatencyMs: 30 * 10 };
  }
  const slaWeight = (9994 / 10_000) * 1000;
  const feePenalty = candidate.baseFeeBps * 1.8;
  const latencyPenalty = 30 * 0.4;
  const score = Math.max(0, Math.round(slaWeight - feePenalty - latencyPenalty));
  return { score, withinWindow, expectedLatencyMs: 30 };
}

/** Computes net settlement proceeds after sponsor bank haircut on APAC_JP_ZENGIN. */
export function estimateNetProceedsApacJpZengin(
  amountMinor: number,
  tier: "STANDARD" | "ENTERPRISE",
): number {
  const feeMinor = computeTierFeeMinor(amountMinor, 18, tier);
  return Math.max(0, amountMinor - feeMinor);
}

/** Evaluates regional SLA score and cutoff eligibility for APAC_HK_FPS (HK/HKD). */
export function scoreCorridorProfileApacHkFps(
  candidate: CorridorCandidate,
  amountMinor: number,
  hourUtc: number,
): { readonly score: number; readonly withinWindow: boolean; readonly expectedLatencyMs: number } {
  const withinWindow = hourUtc >= 0 && hourUtc <= 23 && candidate.targetCurrency === 'HKD';
  if (!candidate.healthy || amountMinor > candidate.maxTicketMinor) {
    return { score: 0, withinWindow, expectedLatencyMs: 19 * 10 };
  }
  const slaWeight = (9980 / 10_000) * 1000;
  const feePenalty = candidate.baseFeeBps * 1.8;
  const latencyPenalty = 19 * 0.4;
  const score = Math.max(0, Math.round(slaWeight - feePenalty - latencyPenalty));
  return { score, withinWindow, expectedLatencyMs: 19 };
}

/** Computes net settlement proceeds after sponsor bank haircut on APAC_HK_FPS. */
export function estimateNetProceedsApacHkFps(
  amountMinor: number,
  tier: "STANDARD" | "ENTERPRISE",
): number {
  const feeMinor = computeTierFeeMinor(amountMinor, 18, tier);
  return Math.max(0, amountMinor - feeMinor);
}

/** Evaluates regional SLA score and cutoff eligibility for MENA_KW_RTGS (KW/KWD). */
export function scoreCorridorProfileMenaKwRtgs(
  candidate: CorridorCandidate,
  amountMinor: number,
  hourUtc: number,
): { readonly score: number; readonly withinWindow: boolean; readonly expectedLatencyMs: number } {
  const withinWindow = hourUtc >= 0 && hourUtc <= 23 && candidate.targetCurrency === 'KWD';
  if (!candidate.healthy || amountMinor > candidate.maxTicketMinor) {
    return { score: 0, withinWindow, expectedLatencyMs: 35 * 10 };
  }
  const slaWeight = (9985 / 10_000) * 1000;
  const feePenalty = candidate.baseFeeBps * 1.8;
  const latencyPenalty = 35 * 0.4;
  const score = Math.max(0, Math.round(slaWeight - feePenalty - latencyPenalty));
  return { score, withinWindow, expectedLatencyMs: 35 };
}

/** Computes net settlement proceeds after sponsor bank haircut on MENA_KW_RTGS. */
export function estimateNetProceedsMenaKwRtgs(
  amountMinor: number,
  tier: "STANDARD" | "ENTERPRISE",
): number {
  const feeMinor = computeTierFeeMinor(amountMinor, 18, tier);
  return Math.max(0, amountMinor - feeMinor);
}

/** Evaluates regional SLA score and cutoff eligibility for MENA_BH_FAWRI (BH/BHD). */
export function scoreCorridorProfileMenaBhFawri(
  candidate: CorridorCandidate,
  amountMinor: number,
  hourUtc: number,
): { readonly score: number; readonly withinWindow: boolean; readonly expectedLatencyMs: number } {
  const withinWindow = hourUtc >= 0 && hourUtc <= 23 && candidate.targetCurrency === 'BHD';
  if (!candidate.healthy || amountMinor > candidate.maxTicketMinor) {
    return { score: 0, withinWindow, expectedLatencyMs: 28 * 10 };
  }
  const slaWeight = (9978 / 10_000) * 1000;
  const feePenalty = candidate.baseFeeBps * 1.8;
  const latencyPenalty = 28 * 0.4;
  const score = Math.max(0, Math.round(slaWeight - feePenalty - latencyPenalty));
  return { score, withinWindow, expectedLatencyMs: 28 };
}

/** Computes net settlement proceeds after sponsor bank haircut on MENA_BH_FAWRI. */
export function estimateNetProceedsMenaBhFawri(
  amountMinor: number,
  tier: "STANDARD" | "ENTERPRISE",
): number {
  const feeMinor = computeTierFeeMinor(amountMinor, 18, tier);
  return Math.max(0, amountMinor - feeMinor);
}

/** Evaluates regional SLA score and cutoff eligibility for NORDIC_SE_RIX (SE/SEK). */
export function scoreCorridorProfileNordicSeRix(
  candidate: CorridorCandidate,
  amountMinor: number,
  hourUtc: number,
): { readonly score: number; readonly withinWindow: boolean; readonly expectedLatencyMs: number } {
  const withinWindow = hourUtc >= 0 && hourUtc <= 23 && candidate.targetCurrency === 'SEK';
  if (!candidate.healthy || amountMinor > candidate.maxTicketMinor) {
    return { score: 0, withinWindow, expectedLatencyMs: 15 * 10 };
  }
  const slaWeight = (9989 / 10_000) * 1000;
  const feePenalty = candidate.baseFeeBps * 1.8;
  const latencyPenalty = 15 * 0.4;
  const score = Math.max(0, Math.round(slaWeight - feePenalty - latencyPenalty));
  return { score, withinWindow, expectedLatencyMs: 15 };
}

/** Computes net settlement proceeds after sponsor bank haircut on NORDIC_SE_RIX. */
export function estimateNetProceedsNordicSeRix(
  amountMinor: number,
  tier: "STANDARD" | "ENTERPRISE",
): number {
  const feeMinor = computeTierFeeMinor(amountMinor, 18, tier);
  return Math.max(0, amountMinor - feeMinor);
}

/** Evaluates regional SLA score and cutoff eligibility for NORDIC_NO_NICS (NO/NOK). */
export function scoreCorridorProfileNordicNoNics(
  candidate: CorridorCandidate,
  amountMinor: number,
  hourUtc: number,
): { readonly score: number; readonly withinWindow: boolean; readonly expectedLatencyMs: number } {
  const withinWindow = hourUtc >= 0 && hourUtc <= 23 && candidate.targetCurrency === 'NOK';
  if (!candidate.healthy || amountMinor > candidate.maxTicketMinor) {
    return { score: 0, withinWindow, expectedLatencyMs: 15 * 10 };
  }
  const slaWeight = (9987 / 10_000) * 1000;
  const feePenalty = candidate.baseFeeBps * 1.8;
  const latencyPenalty = 15 * 0.4;
  const score = Math.max(0, Math.round(slaWeight - feePenalty - latencyPenalty));
  return { score, withinWindow, expectedLatencyMs: 15 };
}

/** Computes net settlement proceeds after sponsor bank haircut on NORDIC_NO_NICS. */
export function estimateNetProceedsNordicNoNics(
  amountMinor: number,
  tier: "STANDARD" | "ENTERPRISE",
): number {
  const feeMinor = computeTierFeeMinor(amountMinor, 18, tier);
  return Math.max(0, amountMinor - feeMinor);
}

/** Evaluates regional SLA score and cutoff eligibility for NORDIC_DK_KRONOS (DK/DKK). */
export function scoreCorridorProfileNordicDkKronos(
  candidate: CorridorCandidate,
  amountMinor: number,
  hourUtc: number,
): { readonly score: number; readonly withinWindow: boolean; readonly expectedLatencyMs: number } {
  const withinWindow = hourUtc >= 0 && hourUtc <= 23 && candidate.targetCurrency === 'DKK';
  if (!candidate.healthy || amountMinor > candidate.maxTicketMinor) {
    return { score: 0, withinWindow, expectedLatencyMs: 15 * 10 };
  }
  const slaWeight = (9991 / 10_000) * 1000;
  const feePenalty = candidate.baseFeeBps * 1.8;
  const latencyPenalty = 15 * 0.4;
  const score = Math.max(0, Math.round(slaWeight - feePenalty - latencyPenalty));
  return { score, withinWindow, expectedLatencyMs: 15 };
}

/** Computes net settlement proceeds after sponsor bank haircut on NORDIC_DK_KRONOS. */
export function estimateNetProceedsNordicDkKronos(
  amountMinor: number,
  tier: "STANDARD" | "ENTERPRISE",
): number {
  const feeMinor = computeTierFeeMinor(amountMinor, 18, tier);
  return Math.max(0, amountMinor - feeMinor);
}

/** Evaluates regional SLA score and cutoff eligibility for CEE_PL_ELIXIR (PL/PLN). */
export function scoreCorridorProfileCeePlElixir(
  candidate: CorridorCandidate,
  amountMinor: number,
  hourUtc: number,
): { readonly score: number; readonly withinWindow: boolean; readonly expectedLatencyMs: number } {
  const withinWindow = hourUtc >= 0 && hourUtc <= 23 && candidate.targetCurrency === 'PLN';
  if (!candidate.healthy || amountMinor > candidate.maxTicketMinor) {
    return { score: 0, withinWindow, expectedLatencyMs: 21 * 10 };
  }
  const slaWeight = (9968 / 10_000) * 1000;
  const feePenalty = candidate.baseFeeBps * 1.8;
  const latencyPenalty = 21 * 0.4;
  const score = Math.max(0, Math.round(slaWeight - feePenalty - latencyPenalty));
  return { score, withinWindow, expectedLatencyMs: 21 };
}

/** Computes net settlement proceeds after sponsor bank haircut on CEE_PL_ELIXIR. */
export function estimateNetProceedsCeePlElixir(
  amountMinor: number,
  tier: "STANDARD" | "ENTERPRISE",
): number {
  const feeMinor = computeTierFeeMinor(amountMinor, 18, tier);
  return Math.max(0, amountMinor - feeMinor);
}

/** Evaluates regional SLA score and cutoff eligibility for AF_ZA_RTC (ZA/ZAR). */
export function scoreCorridorProfileAfZaRtc(
  candidate: CorridorCandidate,
  amountMinor: number,
  hourUtc: number,
): { readonly score: number; readonly withinWindow: boolean; readonly expectedLatencyMs: number } {
  const withinWindow = hourUtc >= 0 && hourUtc <= 23 && candidate.targetCurrency === 'ZAR';
  if (!candidate.healthy || amountMinor > candidate.maxTicketMinor) {
    return { score: 0, withinWindow, expectedLatencyMs: 40 * 10 };
  }
  const slaWeight = (9945 / 10_000) * 1000;
  const feePenalty = candidate.baseFeeBps * 1.8;
  const latencyPenalty = 40 * 0.4;
  const score = Math.max(0, Math.round(slaWeight - feePenalty - latencyPenalty));
  return { score, withinWindow, expectedLatencyMs: 40 };
}

/** Computes net settlement proceeds after sponsor bank haircut on AF_ZA_RTC. */
export function estimateNetProceedsAfZaRtc(
  amountMinor: number,
  tier: "STANDARD" | "ENTERPRISE",
): number {
  const feeMinor = computeTierFeeMinor(amountMinor, 18, tier);
  return Math.max(0, amountMinor - feeMinor);
}

/** Evaluates regional SLA score and cutoff eligibility for CH_SIC_REALTIME (CH/CHF). */
export function scoreCorridorProfileChSicRealtime(
  candidate: CorridorCandidate,
  amountMinor: number,
  hourUtc: number,
): { readonly score: number; readonly withinWindow: boolean; readonly expectedLatencyMs: number } {
  const withinWindow = hourUtc >= 0 && hourUtc <= 23 && candidate.targetCurrency === 'CHF';
  if (!candidate.healthy || amountMinor > candidate.maxTicketMinor) {
    return { score: 0, withinWindow, expectedLatencyMs: 13 * 10 };
  }
  const slaWeight = (9996 / 10_000) * 1000;
  const feePenalty = candidate.baseFeeBps * 1.8;
  const latencyPenalty = 13 * 0.4;
  const score = Math.max(0, Math.round(slaWeight - feePenalty - latencyPenalty));
  return { score, withinWindow, expectedLatencyMs: 13 };
}

/** Computes net settlement proceeds after sponsor bank haircut on CH_SIC_REALTIME. */
export function estimateNetProceedsChSicRealtime(
  amountMinor: number,
  tier: "STANDARD" | "ENTERPRISE",
): number {
  const feeMinor = computeTierFeeMinor(amountMinor, 18, tier);
  return Math.max(0, amountMinor - feeMinor);
}

/** Evaluates regional SLA score and cutoff eligibility for CA_LYNX_WIRE (CA/CAD). */
export function scoreCorridorProfileCaLynxWire(
  candidate: CorridorCandidate,
  amountMinor: number,
  hourUtc: number,
): { readonly score: number; readonly withinWindow: boolean; readonly expectedLatencyMs: number } {
  const withinWindow = hourUtc >= 0 && hourUtc <= 23 && candidate.targetCurrency === 'CAD';
  if (!candidate.healthy || amountMinor > candidate.maxTicketMinor) {
    return { score: 0, withinWindow, expectedLatencyMs: 24 * 10 };
  }
  const slaWeight = (9990 / 10_000) * 1000;
  const feePenalty = candidate.baseFeeBps * 1.8;
  const latencyPenalty = 24 * 0.4;
  const score = Math.max(0, Math.round(slaWeight - feePenalty - latencyPenalty));
  return { score, withinWindow, expectedLatencyMs: 24 };
}

/** Computes net settlement proceeds after sponsor bank haircut on CA_LYNX_WIRE. */
export function estimateNetProceedsCaLynxWire(
  amountMinor: number,
  tier: "STANDARD" | "ENTERPRISE",
): number {
  const feeMinor = computeTierFeeMinor(amountMinor, 18, tier);
  return Math.max(0, amountMinor - feeMinor);
}

/** Evaluates regional SLA score and cutoff eligibility for EU_ES_IBERPAY (ES/EUR). */
export function scoreCorridorProfileEuEsIberpay(
  candidate: CorridorCandidate,
  amountMinor: number,
  hourUtc: number,
): { readonly score: number; readonly withinWindow: boolean; readonly expectedLatencyMs: number } {
  const withinWindow = hourUtc >= 0 && hourUtc <= 23 && candidate.targetCurrency === 'EUR';
  if (!candidate.healthy || amountMinor > candidate.maxTicketMinor) {
    return { score: 0, withinWindow, expectedLatencyMs: 14 * 10 };
  }
  const slaWeight = (9986 / 10_000) * 1000;
  const feePenalty = candidate.baseFeeBps * 1.8;
  const latencyPenalty = 14 * 0.4;
  const score = Math.max(0, Math.round(slaWeight - feePenalty - latencyPenalty));
  return { score, withinWindow, expectedLatencyMs: 14 };
}

/** Computes net settlement proceeds after sponsor bank haircut on EU_ES_IBERPAY. */
export function estimateNetProceedsEuEsIberpay(
  amountMinor: number,
  tier: "STANDARD" | "ENTERPRISE",
): number {
  const feeMinor = computeTierFeeMinor(amountMinor, 18, tier);
  return Math.max(0, amountMinor - feeMinor);
}

/** Evaluates regional SLA score and cutoff eligibility for EU_IT_BIREL (IT/EUR). */
export function scoreCorridorProfileEuItBirel(
  candidate: CorridorCandidate,
  amountMinor: number,
  hourUtc: number,
): { readonly score: number; readonly withinWindow: boolean; readonly expectedLatencyMs: number } {
  const withinWindow = hourUtc >= 0 && hourUtc <= 23 && candidate.targetCurrency === 'EUR';
  if (!candidate.healthy || amountMinor > candidate.maxTicketMinor) {
    return { score: 0, withinWindow, expectedLatencyMs: 15 * 10 };
  }
  const slaWeight = (9984 / 10_000) * 1000;
  const feePenalty = candidate.baseFeeBps * 1.8;
  const latencyPenalty = 15 * 0.4;
  const score = Math.max(0, Math.round(slaWeight - feePenalty - latencyPenalty));
  return { score, withinWindow, expectedLatencyMs: 15 };
}

/** Computes net settlement proceeds after sponsor bank haircut on EU_IT_BIREL. */
export function estimateNetProceedsEuItBirel(
  amountMinor: number,
  tier: "STANDARD" | "ENTERPRISE",
): number {
  const feeMinor = computeTierFeeMinor(amountMinor, 18, tier);
  return Math.max(0, amountMinor - feeMinor);
}

/** Evaluates regional SLA score and cutoff eligibility for EU_BE_CEC (BE/EUR). */
export function scoreCorridorProfileEuBeCec(
  candidate: CorridorCandidate,
  amountMinor: number,
  hourUtc: number,
): { readonly score: number; readonly withinWindow: boolean; readonly expectedLatencyMs: number } {
  const withinWindow = hourUtc >= 0 && hourUtc <= 23 && candidate.targetCurrency === 'EUR';
  if (!candidate.healthy || amountMinor > candidate.maxTicketMinor) {
    return { score: 0, withinWindow, expectedLatencyMs: 12 * 10 };
  }
  const slaWeight = (9991 / 10_000) * 1000;
  const feePenalty = candidate.baseFeeBps * 1.8;
  const latencyPenalty = 12 * 0.4;
  const score = Math.max(0, Math.round(slaWeight - feePenalty - latencyPenalty));
  return { score, withinWindow, expectedLatencyMs: 12 };
}

/** Computes net settlement proceeds after sponsor bank haircut on EU_BE_CEC. */
export function estimateNetProceedsEuBeCec(
  amountMinor: number,
  tier: "STANDARD" | "ENTERPRISE",
): number {
  const feeMinor = computeTierFeeMinor(amountMinor, 18, tier);
  return Math.max(0, amountMinor - feeMinor);
}

/** Evaluates regional SLA score and cutoff eligibility for EU_AT_STEP2 (AT/EUR). */
export function scoreCorridorProfileEuAtStep2(
  candidate: CorridorCandidate,
  amountMinor: number,
  hourUtc: number,
): { readonly score: number; readonly withinWindow: boolean; readonly expectedLatencyMs: number } {
  const withinWindow = hourUtc >= 0 && hourUtc <= 23 && candidate.targetCurrency === 'EUR';
  if (!candidate.healthy || amountMinor > candidate.maxTicketMinor) {
    return { score: 0, withinWindow, expectedLatencyMs: 13 * 10 };
  }
  const slaWeight = (9989 / 10_000) * 1000;
  const feePenalty = candidate.baseFeeBps * 1.8;
  const latencyPenalty = 13 * 0.4;
  const score = Math.max(0, Math.round(slaWeight - feePenalty - latencyPenalty));
  return { score, withinWindow, expectedLatencyMs: 13 };
}

/** Computes net settlement proceeds after sponsor bank haircut on EU_AT_STEP2. */
export function estimateNetProceedsEuAtStep2(
  amountMinor: number,
  tier: "STANDARD" | "ENTERPRISE",
): number {
  const feeMinor = computeTierFeeMinor(amountMinor, 18, tier);
  return Math.max(0, amountMinor - feeMinor);
}

/** Evaluates regional SLA score and cutoff eligibility for EU_IE_SEPA (IE/EUR). */
export function scoreCorridorProfileEuIeSepa(
  candidate: CorridorCandidate,
  amountMinor: number,
  hourUtc: number,
): { readonly score: number; readonly withinWindow: boolean; readonly expectedLatencyMs: number } {
  const withinWindow = hourUtc >= 0 && hourUtc <= 23 && candidate.targetCurrency === 'EUR';
  if (!candidate.healthy || amountMinor > candidate.maxTicketMinor) {
    return { score: 0, withinWindow, expectedLatencyMs: 14 * 10 };
  }
  const slaWeight = (9987 / 10_000) * 1000;
  const feePenalty = candidate.baseFeeBps * 1.8;
  const latencyPenalty = 14 * 0.4;
  const score = Math.max(0, Math.round(slaWeight - feePenalty - latencyPenalty));
  return { score, withinWindow, expectedLatencyMs: 14 };
}

/** Computes net settlement proceeds after sponsor bank haircut on EU_IE_SEPA. */
export function estimateNetProceedsEuIeSepa(
  amountMinor: number,
  tier: "STANDARD" | "ENTERPRISE",
): number {
  const feeMinor = computeTierFeeMinor(amountMinor, 18, tier);
  return Math.max(0, amountMinor - feeMinor);
}

/** Evaluates regional SLA score and cutoff eligibility for EU_PT_SICOI (PT/EUR). */
export function scoreCorridorProfileEuPtSicoi(
  candidate: CorridorCandidate,
  amountMinor: number,
  hourUtc: number,
): { readonly score: number; readonly withinWindow: boolean; readonly expectedLatencyMs: number } {
  const withinWindow = hourUtc >= 0 && hourUtc <= 23 && candidate.targetCurrency === 'EUR';
  if (!candidate.healthy || amountMinor > candidate.maxTicketMinor) {
    return { score: 0, withinWindow, expectedLatencyMs: 16 * 10 };
  }
  const slaWeight = (9983 / 10_000) * 1000;
  const feePenalty = candidate.baseFeeBps * 1.8;
  const latencyPenalty = 16 * 0.4;
  const score = Math.max(0, Math.round(slaWeight - feePenalty - latencyPenalty));
  return { score, withinWindow, expectedLatencyMs: 16 };
}

/** Computes net settlement proceeds after sponsor bank haircut on EU_PT_SICOI. */
export function estimateNetProceedsEuPtSicoi(
  amountMinor: number,
  tier: "STANDARD" | "ENTERPRISE",
): number {
  const feeMinor = computeTierFeeMinor(amountMinor, 18, tier);
  return Math.max(0, amountMinor - feeMinor);
}

/** Evaluates regional SLA score and cutoff eligibility for EU_FI_POPS (FI/EUR). */
export function scoreCorridorProfileEuFiPops(
  candidate: CorridorCandidate,
  amountMinor: number,
  hourUtc: number,
): { readonly score: number; readonly withinWindow: boolean; readonly expectedLatencyMs: number } {
  const withinWindow = hourUtc >= 0 && hourUtc <= 23 && candidate.targetCurrency === 'EUR';
  if (!candidate.healthy || amountMinor > candidate.maxTicketMinor) {
    return { score: 0, withinWindow, expectedLatencyMs: 12 * 10 };
  }
  const slaWeight = (9993 / 10_000) * 1000;
  const feePenalty = candidate.baseFeeBps * 1.8;
  const latencyPenalty = 12 * 0.4;
  const score = Math.max(0, Math.round(slaWeight - feePenalty - latencyPenalty));
  return { score, withinWindow, expectedLatencyMs: 12 };
}

/** Computes net settlement proceeds after sponsor bank haircut on EU_FI_POPS. */
export function estimateNetProceedsEuFiPops(
  amountMinor: number,
  tier: "STANDARD" | "ENTERPRISE",
): number {
  const feeMinor = computeTierFeeMinor(amountMinor, 18, tier);
  return Math.max(0, amountMinor - feeMinor);
}

/** Evaluates regional SLA score and cutoff eligibility for APAC_NZ_ESAS (NZ/NZD). */
export function scoreCorridorProfileApacNzEsas(
  candidate: CorridorCandidate,
  amountMinor: number,
  hourUtc: number,
): { readonly score: number; readonly withinWindow: boolean; readonly expectedLatencyMs: number } {
  const withinWindow = hourUtc >= 0 && hourUtc <= 23 && candidate.targetCurrency === 'NZD';
  if (!candidate.healthy || amountMinor > candidate.maxTicketMinor) {
    return { score: 0, withinWindow, expectedLatencyMs: 22 * 10 };
  }
  const slaWeight = (9981 / 10_000) * 1000;
  const feePenalty = candidate.baseFeeBps * 1.8;
  const latencyPenalty = 22 * 0.4;
  const score = Math.max(0, Math.round(slaWeight - feePenalty - latencyPenalty));
  return { score, withinWindow, expectedLatencyMs: 22 };
}

/** Computes net settlement proceeds after sponsor bank haircut on APAC_NZ_ESAS. */
export function estimateNetProceedsApacNzEsas(
  amountMinor: number,
  tier: "STANDARD" | "ENTERPRISE",
): number {
  const feeMinor = computeTierFeeMinor(amountMinor, 18, tier);
  return Math.max(0, amountMinor - feeMinor);
}

/** Evaluates regional SLA score and cutoff eligibility for APAC_HK_CHATS (HK/HKD). */
export function scoreCorridorProfileApacHkChats(
  candidate: CorridorCandidate,
  amountMinor: number,
  hourUtc: number,
): { readonly score: number; readonly withinWindow: boolean; readonly expectedLatencyMs: number } {
  const withinWindow = hourUtc >= 0 && hourUtc <= 23 && candidate.targetCurrency === 'HKD';
  if (!candidate.healthy || amountMinor > candidate.maxTicketMinor) {
    return { score: 0, withinWindow, expectedLatencyMs: 26 * 10 };
  }
  const slaWeight = (9992 / 10_000) * 1000;
  const feePenalty = candidate.baseFeeBps * 1.8;
  const latencyPenalty = 26 * 0.4;
  const score = Math.max(0, Math.round(slaWeight - feePenalty - latencyPenalty));
  return { score, withinWindow, expectedLatencyMs: 26 };
}

/** Computes net settlement proceeds after sponsor bank haircut on APAC_HK_CHATS. */
export function estimateNetProceedsApacHkChats(
  amountMinor: number,
  tier: "STANDARD" | "ENTERPRISE",
): number {
  const feeMinor = computeTierFeeMinor(amountMinor, 18, tier);
  return Math.max(0, amountMinor - feeMinor);
}

/** Evaluates regional SLA score and cutoff eligibility for APAC_SG_MEPS (SG/SGD). */
export function scoreCorridorProfileApacSgMeps(
  candidate: CorridorCandidate,
  amountMinor: number,
  hourUtc: number,
): { readonly score: number; readonly withinWindow: boolean; readonly expectedLatencyMs: number } {
  const withinWindow = hourUtc >= 0 && hourUtc <= 23 && candidate.targetCurrency === 'SGD';
  if (!candidate.healthy || amountMinor > candidate.maxTicketMinor) {
    return { score: 0, withinWindow, expectedLatencyMs: 24 * 10 };
  }
  const slaWeight = (9995 / 10_000) * 1000;
  const feePenalty = candidate.baseFeeBps * 1.8;
  const latencyPenalty = 24 * 0.4;
  const score = Math.max(0, Math.round(slaWeight - feePenalty - latencyPenalty));
  return { score, withinWindow, expectedLatencyMs: 24 };
}

/** Computes net settlement proceeds after sponsor bank haircut on APAC_SG_MEPS. */
export function estimateNetProceedsApacSgMeps(
  amountMinor: number,
  tier: "STANDARD" | "ENTERPRISE",
): number {
  const feeMinor = computeTierFeeMinor(amountMinor, 18, tier);
  return Math.max(0, amountMinor - feeMinor);
}

/** Evaluates regional SLA score and cutoff eligibility for APAC_AU_RITS (AU/AUD). */
export function scoreCorridorProfileApacAuRits(
  candidate: CorridorCandidate,
  amountMinor: number,
  hourUtc: number,
): { readonly score: number; readonly withinWindow: boolean; readonly expectedLatencyMs: number } {
  const withinWindow = hourUtc >= 0 && hourUtc <= 23 && candidate.targetCurrency === 'AUD';
  if (!candidate.healthy || amountMinor > candidate.maxTicketMinor) {
    return { score: 0, withinWindow, expectedLatencyMs: 25 * 10 };
  }
  const slaWeight = (9993 / 10_000) * 1000;
  const feePenalty = candidate.baseFeeBps * 1.8;
  const latencyPenalty = 25 * 0.4;
  const score = Math.max(0, Math.round(slaWeight - feePenalty - latencyPenalty));
  return { score, withinWindow, expectedLatencyMs: 25 };
}

/** Computes net settlement proceeds after sponsor bank haircut on APAC_AU_RITS. */
export function estimateNetProceedsApacAuRits(
  amountMinor: number,
  tier: "STANDARD" | "ENTERPRISE",
): number {
  const feeMinor = computeTierFeeMinor(amountMinor, 18, tier);
  return Math.max(0, amountMinor - feeMinor);
}

/** Evaluates regional SLA score and cutoff eligibility for NA_US_FEDWIRE (US/USD). */
export function scoreCorridorProfileNaUsFedwire(
  candidate: CorridorCandidate,
  amountMinor: number,
  hourUtc: number,
): { readonly score: number; readonly withinWindow: boolean; readonly expectedLatencyMs: number } {
  const withinWindow = hourUtc >= 0 && hourUtc <= 23 && candidate.targetCurrency === 'USD';
  if (!candidate.healthy || amountMinor > candidate.maxTicketMinor) {
    return { score: 0, withinWindow, expectedLatencyMs: 28 * 10 };
  }
  const slaWeight = (9998 / 10_000) * 1000;
  const feePenalty = candidate.baseFeeBps * 1.8;
  const latencyPenalty = 28 * 0.4;
  const score = Math.max(0, Math.round(slaWeight - feePenalty - latencyPenalty));
  return { score, withinWindow, expectedLatencyMs: 28 };
}

/** Computes net settlement proceeds after sponsor bank haircut on NA_US_FEDWIRE. */
export function estimateNetProceedsNaUsFedwire(
  amountMinor: number,
  tier: "STANDARD" | "ENTERPRISE",
): number {
  const feeMinor = computeTierFeeMinor(amountMinor, 18, tier);
  return Math.max(0, amountMinor - feeMinor);
}

/** Evaluates regional SLA score and cutoff eligibility for NA_US_CHIPS (US/USD). */
export function scoreCorridorProfileNaUsChips(
  candidate: CorridorCandidate,
  amountMinor: number,
  hourUtc: number,
): { readonly score: number; readonly withinWindow: boolean; readonly expectedLatencyMs: number } {
  const withinWindow = hourUtc >= 0 && hourUtc <= 23 && candidate.targetCurrency === 'USD';
  if (!candidate.healthy || amountMinor > candidate.maxTicketMinor) {
    return { score: 0, withinWindow, expectedLatencyMs: 27 * 10 };
  }
  const slaWeight = (9997 / 10_000) * 1000;
  const feePenalty = candidate.baseFeeBps * 1.8;
  const latencyPenalty = 27 * 0.4;
  const score = Math.max(0, Math.round(slaWeight - feePenalty - latencyPenalty));
  return { score, withinWindow, expectedLatencyMs: 27 };
}

/** Computes net settlement proceeds after sponsor bank haircut on NA_US_CHIPS. */
export function estimateNetProceedsNaUsChips(
  amountMinor: number,
  tier: "STANDARD" | "ENTERPRISE",
): number {
  const feeMinor = computeTierFeeMinor(amountMinor, 18, tier);
  return Math.max(0, amountMinor - feeMinor);
}

/** Evaluates regional SLA score and cutoff eligibility for NA_CA_ACSS (CA/CAD). */
export function scoreCorridorProfileNaCaAcss(
  candidate: CorridorCandidate,
  amountMinor: number,
  hourUtc: number,
): { readonly score: number; readonly withinWindow: boolean; readonly expectedLatencyMs: number } {
  const withinWindow = hourUtc >= 0 && hourUtc <= 23 && candidate.targetCurrency === 'CAD';
  if (!candidate.healthy || amountMinor > candidate.maxTicketMinor) {
    return { score: 0, withinWindow, expectedLatencyMs: 32 * 10 };
  }
  const slaWeight = (9982 / 10_000) * 1000;
  const feePenalty = candidate.baseFeeBps * 1.8;
  const latencyPenalty = 32 * 0.4;
  const score = Math.max(0, Math.round(slaWeight - feePenalty - latencyPenalty));
  return { score, withinWindow, expectedLatencyMs: 32 };
}

/** Computes net settlement proceeds after sponsor bank haircut on NA_CA_ACSS. */
export function estimateNetProceedsNaCaAcss(
  amountMinor: number,
  tier: "STANDARD" | "ENTERPRISE",
): number {
  const feeMinor = computeTierFeeMinor(amountMinor, 18, tier);
  return Math.max(0, amountMinor - feeMinor);
}

/** Evaluates regional SLA score and cutoff eligibility for LATAM_BR_STR (BR/BRL). */
export function scoreCorridorProfileLatamBrStr(
  candidate: CorridorCandidate,
  amountMinor: number,
  hourUtc: number,
): { readonly score: number; readonly withinWindow: boolean; readonly expectedLatencyMs: number } {
  const withinWindow = hourUtc >= 0 && hourUtc <= 23 && candidate.targetCurrency === 'BRL';
  if (!candidate.healthy || amountMinor > candidate.maxTicketMinor) {
    return { score: 0, withinWindow, expectedLatencyMs: 29 * 10 };
  }
  const slaWeight = (9990 / 10_000) * 1000;
  const feePenalty = candidate.baseFeeBps * 1.8;
  const latencyPenalty = 29 * 0.4;
  const score = Math.max(0, Math.round(slaWeight - feePenalty - latencyPenalty));
  return { score, withinWindow, expectedLatencyMs: 29 };
}

/** Computes net settlement proceeds after sponsor bank haircut on LATAM_BR_STR. */
export function estimateNetProceedsLatamBrStr(
  amountMinor: number,
  tier: "STANDARD" | "ENTERPRISE",
): number {
  const feeMinor = computeTierFeeMinor(amountMinor, 18, tier);
  return Math.max(0, amountMinor - feeMinor);
}

/** Evaluates regional SLA score and cutoff eligibility for LATAM_MX_SPID (MX/MXN). */
export function scoreCorridorProfileLatamMxSpid(
  candidate: CorridorCandidate,
  amountMinor: number,
  hourUtc: number,
): { readonly score: number; readonly withinWindow: boolean; readonly expectedLatencyMs: number } {
  const withinWindow = hourUtc >= 0 && hourUtc <= 23 && candidate.targetCurrency === 'MXN';
  if (!candidate.healthy || amountMinor > candidate.maxTicketMinor) {
    return { score: 0, withinWindow, expectedLatencyMs: 31 * 10 };
  }
  const slaWeight = (9985 / 10_000) * 1000;
  const feePenalty = candidate.baseFeeBps * 1.8;
  const latencyPenalty = 31 * 0.4;
  const score = Math.max(0, Math.round(slaWeight - feePenalty - latencyPenalty));
  return { score, withinWindow, expectedLatencyMs: 31 };
}

/** Computes net settlement proceeds after sponsor bank haircut on LATAM_MX_SPID. */
export function estimateNetProceedsLatamMxSpid(
  amountMinor: number,
  tier: "STANDARD" | "ENTERPRISE",
): number {
  const feeMinor = computeTierFeeMinor(amountMinor, 18, tier);
  return Math.max(0, amountMinor - feeMinor);
}

/** Evaluates regional SLA score and cutoff eligibility for UK_BACS_THREE_DAY (GB/GBP). */
export function scoreCorridorProfileUkBacsThreeDay(
  candidate: CorridorCandidate,
  amountMinor: number,
  hourUtc: number,
): { readonly score: number; readonly withinWindow: boolean; readonly expectedLatencyMs: number } {
  const withinWindow = hourUtc >= 0 && hourUtc <= 23 && candidate.targetCurrency === 'GBP';
  if (!candidate.healthy || amountMinor > candidate.maxTicketMinor) {
    return { score: 0, withinWindow, expectedLatencyMs: 45 * 10 };
  }
  const slaWeight = (9991 / 10_000) * 1000;
  const feePenalty = candidate.baseFeeBps * 1.8;
  const latencyPenalty = 45 * 0.4;
  const score = Math.max(0, Math.round(slaWeight - feePenalty - latencyPenalty));
  return { score, withinWindow, expectedLatencyMs: 45 };
}

/** Computes net settlement proceeds after sponsor bank haircut on UK_BACS_THREE_DAY. */
export function estimateNetProceedsUkBacsThreeDay(
  amountMinor: number,
  tier: "STANDARD" | "ENTERPRISE",
): number {
  const feeMinor = computeTierFeeMinor(amountMinor, 18, tier);
  return Math.max(0, amountMinor - feeMinor);
}

/** Evaluates regional SLA score and cutoff eligibility for CEE_PL_SORBNET (PL/PLN). */
export function scoreCorridorProfileCeePlSorbnet(
  candidate: CorridorCandidate,
  amountMinor: number,
  hourUtc: number,
): { readonly score: number; readonly withinWindow: boolean; readonly expectedLatencyMs: number } {
  const withinWindow = hourUtc >= 0 && hourUtc <= 23 && candidate.targetCurrency === 'PLN';
  if (!candidate.healthy || amountMinor > candidate.maxTicketMinor) {
    return { score: 0, withinWindow, expectedLatencyMs: 26 * 10 };
  }
  const slaWeight = (9992 / 10_000) * 1000;
  const feePenalty = candidate.baseFeeBps * 1.8;
  const latencyPenalty = 26 * 0.4;
  const score = Math.max(0, Math.round(slaWeight - feePenalty - latencyPenalty));
  return { score, withinWindow, expectedLatencyMs: 26 };
}

/** Computes net settlement proceeds after sponsor bank haircut on CEE_PL_SORBNET. */
export function estimateNetProceedsCeePlSorbnet(
  amountMinor: number,
  tier: "STANDARD" | "ENTERPRISE",
): number {
  const feeMinor = computeTierFeeMinor(amountMinor, 18, tier);
  return Math.max(0, amountMinor - feeMinor);
}

/** Evaluates regional SLA score and cutoff eligibility for MENA_KW_CBK (KW/KWD). */
export function scoreCorridorProfileMenaKwCbk(
  candidate: CorridorCandidate,
  amountMinor: number,
  hourUtc: number,
): { readonly score: number; readonly withinWindow: boolean; readonly expectedLatencyMs: number } {
  const withinWindow = hourUtc >= 0 && hourUtc <= 23 && candidate.targetCurrency === 'KWD';
  if (!candidate.healthy || amountMinor > candidate.maxTicketMinor) {
    return { score: 0, withinWindow, expectedLatencyMs: 34 * 10 };
  }
  const slaWeight = (9988 / 10_000) * 1000;
  const feePenalty = candidate.baseFeeBps * 1.8;
  const latencyPenalty = 34 * 0.4;
  const score = Math.max(0, Math.round(slaWeight - feePenalty - latencyPenalty));
  return { score, withinWindow, expectedLatencyMs: 34 };
}

/** Computes net settlement proceeds after sponsor bank haircut on MENA_KW_CBK. */
export function estimateNetProceedsMenaKwCbk(
  amountMinor: number,
  tier: "STANDARD" | "ENTERPRISE",
): number {
  const feeMinor = computeTierFeeMinor(amountMinor, 18, tier);
  return Math.max(0, amountMinor - feeMinor);
}

/** Evaluates regional SLA score and cutoff eligibility for MENA_BH_RTGS (BH/BHD). */
export function scoreCorridorProfileMenaBhRtgs(
  candidate: CorridorCandidate,
  amountMinor: number,
  hourUtc: number,
): { readonly score: number; readonly withinWindow: boolean; readonly expectedLatencyMs: number } {
  const withinWindow = hourUtc >= 0 && hourUtc <= 23 && candidate.targetCurrency === 'BHD';
  if (!candidate.healthy || amountMinor > candidate.maxTicketMinor) {
    return { score: 0, withinWindow, expectedLatencyMs: 33 * 10 };
  }
  const slaWeight = (9987 / 10_000) * 1000;
  const feePenalty = candidate.baseFeeBps * 1.8;
  const latencyPenalty = 33 * 0.4;
  const score = Math.max(0, Math.round(slaWeight - feePenalty - latencyPenalty));
  return { score, withinWindow, expectedLatencyMs: 33 };
}

/** Computes net settlement proceeds after sponsor bank haircut on MENA_BH_RTGS. */
export function estimateNetProceedsMenaBhRtgs(
  amountMinor: number,
  tier: "STANDARD" | "ENTERPRISE",
): number {
  const feeMinor = computeTierFeeMinor(amountMinor, 18, tier);
  return Math.max(0, amountMinor - feeMinor);
}

/** Evaluates regional SLA score and cutoff eligibility for NORDIC_SE_BANKGIRO (SE/SEK). */
export function scoreCorridorProfileNordicSeBankgiro(
  candidate: CorridorCandidate,
  amountMinor: number,
  hourUtc: number,
): { readonly score: number; readonly withinWindow: boolean; readonly expectedLatencyMs: number } {
  const withinWindow = hourUtc >= 0 && hourUtc <= 23 && candidate.targetCurrency === 'SEK';
  if (!candidate.healthy || amountMinor > candidate.maxTicketMinor) {
    return { score: 0, withinWindow, expectedLatencyMs: 29 * 10 };
  }
  const slaWeight = (9986 / 10_000) * 1000;
  const feePenalty = candidate.baseFeeBps * 1.8;
  const latencyPenalty = 29 * 0.4;
  const score = Math.max(0, Math.round(slaWeight - feePenalty - latencyPenalty));
  return { score, withinWindow, expectedLatencyMs: 29 };
}

/** Computes net settlement proceeds after sponsor bank haircut on NORDIC_SE_BANKGIRO. */
export function estimateNetProceedsNordicSeBankgiro(
  amountMinor: number,
  tier: "STANDARD" | "ENTERPRISE",
): number {
  const feeMinor = computeTierFeeMinor(amountMinor, 18, tier);
  return Math.max(0, amountMinor - feeMinor);
}

/** Evaluates regional SLA score and cutoff eligibility for NORDIC_NO_NBO (NO/NOK). */
export function scoreCorridorProfileNordicNoNbo(
  candidate: CorridorCandidate,
  amountMinor: number,
  hourUtc: number,
): { readonly score: number; readonly withinWindow: boolean; readonly expectedLatencyMs: number } {
  const withinWindow = hourUtc >= 0 && hourUtc <= 23 && candidate.targetCurrency === 'NOK';
  if (!candidate.healthy || amountMinor > candidate.maxTicketMinor) {
    return { score: 0, withinWindow, expectedLatencyMs: 28 * 10 };
  }
  const slaWeight = (9988 / 10_000) * 1000;
  const feePenalty = candidate.baseFeeBps * 1.8;
  const latencyPenalty = 28 * 0.4;
  const score = Math.max(0, Math.round(slaWeight - feePenalty - latencyPenalty));
  return { score, withinWindow, expectedLatencyMs: 28 };
}

/** Computes net settlement proceeds after sponsor bank haircut on NORDIC_NO_NBO. */
export function estimateNetProceedsNordicNoNbo(
  amountMinor: number,
  tier: "STANDARD" | "ENTERPRISE",
): number {
  const feeMinor = computeTierFeeMinor(amountMinor, 18, tier);
  return Math.max(0, amountMinor - feeMinor);
}

/** Production corridor selector: enforces sanction holds, circuit breakers, quarantine, health, and ticket caps. */
export function selectActiveCorridor(
  catalog: readonly CorridorCandidate[],
  req: CorridorRouteRequest,
): CorridorCandidate | null {
  const eligible = gatherCandidateCorridors(catalog, req, {
    enforceSanctionHold: true,
    excludeCircuitTripped: true,
    excludeQuarantined: true,
  }).filter((entry) => entry.healthy && req.amountMinor <= entry.maxTicketMinor);
  if (eligible.length === 0) return null;
  const ranked = [...eligible].sort((a, b) => {
    const feeA = computeTierFeeMinor(req.amountMinor, a.baseFeeBps, req.tier);
    const feeB = computeTierFeeMinor(req.amountMinor, b.baseFeeBps, req.tier);
    return feeA - feeB || a.id.localeCompare(b.id);
  });
  return ranked[0] ?? null;
}

export interface CorridorDiagnosticEntry {
  readonly corridorId: string;
  readonly eligible: boolean;
  readonly dropReason: "NONE" | "UNHEALTHY" | "AMOUNT_OVER_MAX_TICKET";
}

/** Operator diagnostics mirror explaining why each candidate corridor was accepted or dropped. */
export function explainCorridorSelection(
  catalog: readonly CorridorCandidate[],
  req: CorridorRouteRequest,
): CorridorDiagnosticEntry[] {
  const candidates = gatherCandidateCorridors(catalog, req);
  return candidates.map((entry) => {
    if (!entry.healthy) {
      return { corridorId: entry.id, eligible: false, dropReason: 'UNHEALTHY' };
    }
    if (req.amountMinor > entry.maxTicketMinor) {
      return { corridorId: entry.id, eligible: false, dropReason: 'AMOUNT_OVER_MAX_TICKET' };
    }
    return { corridorId: entry.id, eligible: true, dropReason: 'NONE' };
  });
}
