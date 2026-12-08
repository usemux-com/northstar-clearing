import { parseAllowlist } from '../inboundTrust.ts';

/** Sibling IP-only rail gate: strictly fails closed in production and staging when SEPA_CALLBACK_IPS is empty. */
export function verifySepaInstantSourceIp(
  sourceIp: string | null,
  rawAllowlist: string | undefined,
  nodeEnv: "production" | "staging" | "development" | "test",
): boolean {
  const list = parseAllowlist(rawAllowlist);
  if (list.length === 0) {
    if (nodeEnv === 'production' || nodeEnv === 'staging') return false;
    return sourceIp === "127.0.0.1";
  }
  return sourceIp !== null && list.includes(sourceIp.trim());
}
