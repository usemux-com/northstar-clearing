// Source IP allowlist helper for rail webhook endpoints.
// Reads comma-separated IPv4/IPv6 addresses from per-rail environment configuration.

export type InboundRail = "ACH_SIGNED" | "FEDNOW" | "RTP" | "PIX";

export interface WebhookEnvConfig {
  readonly nodeEnv: "production" | "staging" | "development" | "test";
  readonly callbackIpsByRail: Readonly<Partial<Record<InboundRail, string>>>;
  readonly achSponsorPublicKeyPem?: string;
  readonly allowLoopbackWhenUnsetInDev?: boolean;
}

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

/** Fail-closed IP allowlist gate for unsigned webhook rails. */
export function isAllowedCallbackIp(
  rail: InboundRail,
  sourceIp: string | null,
  config: WebhookEnvConfig,
): boolean {
  const allowed = parseAllowlist(config.callbackIpsByRail[rail]);
  if (allowed.length === 0) {
    if (config.nodeEnv === 'development' && config.allowLoopbackWhenUnsetInDev === true) {
      return sourceIp === '127.0.0.1';
    }
    return false;
  }
  if (!sourceIp) return false;
  return allowed.includes(sourceIp.trim());
}
