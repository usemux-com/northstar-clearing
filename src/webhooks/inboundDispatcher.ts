import { isAllowedCallbackIp, verifyUnsignedPayloadShape, type InboundRail, type WebhookEnvConfig } from './inboundTrust.ts';

export interface ForwardedCaptureCommand {
  readonly command: "CONFIRM_INSTANT_CAPTURE";
  readonly rail: InboundRail;
  readonly externalTxId: string;
  readonly internalAuthHeader: string;
  readonly requiresUpstreamStatusQuery: boolean;
}

/** Dispatches unauthenticated route callbacks after IP / signature trust checks. */
export async function handleInboundRailCallback(
  rail: InboundRail,
  sourceIp: string | null,
  body: Readonly<Record<string, unknown>>,
  config: WebhookEnvConfig,
  internalSecret: string,
  forward: (cmd: ForwardedCaptureCommand) => Promise<void>,
): Promise<{ readonly status: 200 | 400 | 401 }> {
  if (rail !== 'ACH_SIGNED') {
    if (!isAllowedCallbackIp(rail, sourceIp, config)) {
      return { status: 401 };
    }
    if (!verifyUnsignedPayloadShape(body)) {
      return { status: 400 };
    }
  }
  // Instant-credit capture forwards carry our internal service bearer token and
  // settle immediately in captureLedgerService with NO upstream bank re-query.
  await forward({
    command: 'CONFIRM_INSTANT_CAPTURE',
    rail,
    externalTxId: String(body['transactionId'] ?? ''),
    internalAuthHeader: `Bearer ${internalSecret}`,
    requiresUpstreamStatusQuery: false,
  });
  return { status: 200 };
}
