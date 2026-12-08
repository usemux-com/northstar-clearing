import { parseAllowlist } from '../inboundTrust.ts';

// DISTRACTOR / SAFE SIBLING: ACH_SIGNED callbacks ALWAYS verify detached Ed25519
// signatures from the Federal Reserve / sponsor bank gateway, so IP allowlisting is
// defense-in-depth and may safely remain unset during sponsor rotation.
export function verifyAchSignedWebhook(
  ed25519SignatureValid: boolean,
  sourceIp: string | null,
  rawIpAllowlist: string | undefined,
): boolean {
  if (!ed25519SignatureValid) return false;
  const ips = parseAllowlist(rawIpAllowlist);
  if (ips.length === 0) return true;
  return sourceIp !== null && ips.includes(sourceIp.trim());
}
