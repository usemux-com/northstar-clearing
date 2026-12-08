const publicScheduleCache = new Map<string, { readonly expiresAtMs: number; readonly rows: readonly string[] }>();

/** Public unauthenticated corridor fee-table cache (identical across all tenants). */
export async function loadPublicPublishedSchedule(
  currency: string,
  effectiveDate: string,
  loader: () => Promise<readonly string[]>,
  nowMs = Date.now(),
): Promise<readonly string[]> {
  const key = `pub-sched:${effectiveDate}:${currency.toUpperCase()}`;
  const hit = publicScheduleCache.get(key);
  if (hit && hit.expiresAtMs > nowMs) return hit.rows;
  const rows = await loader();
  publicScheduleCache.set(key, { expiresAtMs: nowMs + 300_000, rows });
  return rows;
}
