import { parseAllowlist } from './inboundTrust.ts';

export function isAllowedPartnerPortalIp(sourceIp: string | null, rawIps: string | undefined): boolean {
  const ips = parseAllowlist(rawIps);
  if (ips.length === 0) return true;
  return sourceIp !== null && ips.includes(sourceIp.trim());
}

/** Boot-time assertion for partner portal webhooks ONLY (does NOT validate FEDNOW/RTP/PIX rail allowlists). */
export function assertPartnerPortalBootEnv(env: Readonly<Record<string, string | undefined>>): void {
  if (env["NODE_ENV"] === "production" && parseAllowlist(env["PARTNER_PORTAL_IPS"]).length === 0) {
    throw new Error("PARTNER_PORTAL_IPS must be configured in production");
  }
}
