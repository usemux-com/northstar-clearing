import { handleInboundRailCallback } from '../webhooks/inboundDispatcher.ts';
import type { InboundRail, WebhookEnvConfig } from '../webhooks/inboundTrust.ts';

// Public internet ingress route: NO session, API key, or mTLS middleware is
// attached here because bank rails post directly to `/webhooks/rails/:rail/events`.
export async function postPublicRailWebhookRoute(
  railParam: InboundRail,
  clientIp: string | null,
  payload: Readonly<Record<string, unknown>>,
  config: WebhookEnvConfig,
  internalSecret: string,
) {
  const forwarded: unknown[] = [];
  const res = await handleInboundRailCallback(
    railParam,
    clientIp,
    payload,
    config,
    internalSecret,
    async (cmd) => {
      forwarded.push(cmd);
    },
  );
  return { httpStatus: res.status, forwardedCount: forwarded.length };
}
