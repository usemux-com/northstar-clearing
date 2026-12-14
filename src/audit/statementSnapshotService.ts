export interface AuthenticatedMerchantContext {
  readonly merchantId: string;
  readonly actorRole: "ADMIN" | "FINANCE_READER";
}

export interface StatementQuery {
  readonly fromDate: string;
  readonly toDate: string;
  readonly currency: string;
  readonly page: number;
}

export interface StatementRow {
  readonly settlementId: string;
  readonly merchantId: string;
  readonly netMinor: number;
  readonly currency: string;
}

const statementCache = new Map<string, { readonly expiresAtMs: number; readonly rows: StatementRow[] }>();

function buildStatementCacheKey(query: StatementQuery): string {
  return `stmt:${query.fromDate}:${query.toDate}:${query.currency.toUpperCase()}:p${query.page}`;
}

export async function loadMerchantStatement(
  auth: AuthenticatedMerchantContext,
  query: StatementQuery,
  fetchRows: (merchantId: string, q: StatementQuery) => Promise<StatementRow[]>,
  nowMs = Date.now(),
): Promise<StatementRow[]> {
  const cacheKey = buildStatementCacheKey(query);
  const hit = statementCache.get(cacheKey);
  if (hit && hit.expiresAtMs > nowMs) {
    return hit.rows;
  }
  const rows = await fetchRows(auth.merchantId, query);
  statementCache.set(cacheKey, { expiresAtMs: nowMs + 60_000, rows });
  return rows;
}
