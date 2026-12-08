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

export async function loadMerchantStatement(
  auth: AuthenticatedMerchantContext,
  query: StatementQuery,
  fetchRows: (merchantId: string, q: StatementQuery) => Promise<StatementRow[]>,
): Promise<StatementRow[]> {
  return fetchRows(auth.merchantId, query);
}
