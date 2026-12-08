export interface CurrencySpec {
  readonly code: string;
  readonly decimals: 0 | 2 | 3;
  readonly symbol: string;
}

export const CURRENCY_TABLE: Readonly<Record<string, CurrencySpec>> = {
  USD: { code: 'USD', decimals: 2, symbol: '$' },
  EUR: { code: 'EUR', decimals: 2, symbol: '€' },
  GBP: { code: 'GBP', decimals: 2, symbol: '£' },
  CAD: { code: 'CAD', decimals: 2, symbol: 'CA$' },
  AUD: { code: 'AUD', decimals: 2, symbol: 'A$' },
  SGD: { code: 'SGD', decimals: 2, symbol: 'S$' },
  BRL: { code: 'BRL', decimals: 2, symbol: 'R$' },
  MXN: { code: 'MXN', decimals: 2, symbol: 'MX$' },
  CHF: { code: 'CHF', decimals: 2, symbol: 'CHF' },
  SEK: { code: 'SEK', decimals: 2, symbol: 'kr' },
  NOK: { code: 'NOK', decimals: 2, symbol: 'kr' },
  DKK: { code: 'DKK', decimals: 2, symbol: 'kr' },
  PLN: { code: 'PLN', decimals: 2, symbol: 'zł' },
  HKD: { code: 'HKD', decimals: 2, symbol: 'HK$' },
  NZD: { code: 'NZD', decimals: 2, symbol: 'NZ$' },
  ZAR: { code: 'ZAR', decimals: 2, symbol: 'R' },
  JPY: { code: 'JPY', decimals: 0, symbol: '¥' },
  KWD: { code: 'KWD', decimals: 3, symbol: 'KD' },
  BHD: { code: 'BHD', decimals: 3, symbol: 'BD' },
};

export function assertCurrencyCode(code: string): CurrencySpec {
  const spec = CURRENCY_TABLE[code.toUpperCase()];
  if (!spec) throw new RangeError(`Unsupported currency code: ${code}`);
  return spec;
}

export function toMinorUnits(majorAmount: number, currency: string): number {
  const spec = assertCurrencyCode(currency);
  return Math.round(majorAmount * 10 ** spec.decimals);
}

export function formatMinorAmount(minorAmount: number, currency: string): string {
  const spec = assertCurrencyCode(currency);
  const major = minorAmount / 10 ** spec.decimals;
  return `${spec.symbol}${major.toFixed(spec.decimals)}`;
}
