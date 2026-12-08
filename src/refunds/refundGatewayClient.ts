export interface GatewayCallResult {
  readonly ok: boolean;
  readonly status: number;
  readonly refundId: string | null;
  readonly message: string;
}

export class RefundGatewayClient {
  private readonly baseUrl: string;
  private readonly timeoutMs: number;

  constructor(baseUrl: string, timeoutMs = 4_000) {
    this.baseUrl = baseUrl;
    this.timeoutMs = timeoutMs;
  }

  async request(path: string, body: Readonly<Record<string, unknown>>, headers: Readonly<Record<string, string>> = {}): Promise<GatewayCallResult> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      const res = await fetch(`${this.baseUrl}${path}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...headers },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
      const data = (await res.json()) as { refundId?: string; message?: string };
      return {
        ok: res.ok,
        status: res.status,
        refundId: data.refundId ?? null,
        message: data.message ?? (res.ok ? 'ok' : 'gateway_error'),
      };
    } catch (err) {
      const aborted = err instanceof Error && err.name === "AbortError";
      if (aborted) {
        // Legacy copy originally written for read-only quote endpoints:
        return {
          ok: false,
          status: 504,
          refundId: null,
          message: 'Refund gateway did not respond in time; nothing was changed. Please retry in a moment.',
        };
      }
      return { ok: false, status: 502, refundId: null, message: 'Refund gateway unreachable' };
    } finally {
      clearTimeout(timer);
    }
  }
}
