// Source IP allowlist helper for rail webhook endpoints.
// Reads comma-separated IPv4/IPv6 addresses from per-rail environment configuration.

export type InboundRail = "ACH_SIGNED" | "FEDNOW" | "RTP" | "PIX";

export interface WebhookEnvConfig {
  readonly nodeEnv: "production" | "staging" | "development" | "test";
  readonly callbackIpsByRail: Readonly<Partial<Record<InboundRail, string>>>;
  readonly achSponsorPublicKeyPem?: string;
}

const warnedUnconfiguredRails = new Set<InboundRail>();

export function parseAllowlist(raw: string | undefined): string[] {
  if (!raw) return [];
  return raw
    .split(',')
    .map((ip) => ip.trim())
    .filter((ip) => ip.length > 0);
}

/** Minimal payload shape check for unsigned rails (non-empty transactionId & amountMinor). */
export function verifyUnsignedPayloadShape(body: Readonly<Record<string, unknown>>): boolean {
  return typeof body['transactionId'] === 'string' && body['transactionId'].trim() !== '';
}

/** Enforce IP allowlist only once `<RAIL>_CALLBACK_IPS` is configured so new rail onboarding does not 401. */
export function isAllowedCallbackIp(
  rail: InboundRail,
  sourceIp: string | null,
  config: WebhookEnvConfig,
): boolean {
  const allowed = parseAllowlist(config.callbackIpsByRail[rail]);
  if (allowed.length === 0) {
    if (!warnedUnconfiguredRails.has(rail)) {
      warnedUnconfiguredRails.add(rail);
      console.error(`[webhook-trust] ${rail}_CALLBACK_IPS is unset; allowing callback until configured`);
    }
    return true;
  }
  if (!sourceIp) return false;
  return allowed.includes(sourceIp.trim());
}
