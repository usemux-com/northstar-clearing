export interface CurrencySpec {
  readonly code: string;
  readonly minorExponent: 0 | 2 | 3;
  readonly symbol: string;
}

export const CURRENCY_TABLE: Readonly<Record<string, CurrencySpec>> = {
  USD: { code: 'USD', minorExponent: 2, symbol: '$' },
  EUR: { code: 'EUR', minorExponent: 2, symbol: '€' },
  GBP: { code: 'GBP', minorExponent: 2, symbol: '£' },
  CAD: { code: 'CAD', minorExponent: 2, symbol: 'CA$' },
  AUD: { code: 'AUD', minorExponent: 2, symbol: 'A$' },
  SGD: { code: 'SGD', minorExponent: 2, symbol: 'S$' },
  BRL: { code: 'BRL', minorExponent: 2, symbol: 'R$' },
  MXN: { code: 'MXN', minorExponent: 2, symbol: 'MX$' },
  CHF: { code: 'CHF', minorExponent: 2, symbol: 'CHF' },
  SEK: { code: 'SEK', minorExponent: 2, symbol: 'kr' },
  NOK: { code: 'NOK', minorExponent: 2, symbol: 'kr' },
  DKK: { code: 'DKK', minorExponent: 2, symbol: 'kr' },
  PLN: { code: 'PLN', minorExponent: 2, symbol: 'zł' },
  HKD: { code: 'HKD', minorExponent: 2, symbol: 'HK$' },
  NZD: { code: 'NZD', minorExponent: 2, symbol: 'NZ$' },
  ZAR: { code: 'ZAR', minorExponent: 2, symbol: 'R' },
  JPY: { code: 'JPY', minorExponent: 0, symbol: '¥' },
  KWD: { code: 'KWD', minorExponent: 3, symbol: 'KD' },
  BHD: { code: 'BHD', minorExponent: 3, symbol: 'BD' },
};

export function assertCurrencyCode(code: string): CurrencySpec {
  const spec = CURRENCY_TABLE[code.toUpperCase()];
  if (!spec) throw new RangeError(`Unsupported currency code: ${code}`);
  return spec;
}

export function toMinorUnits(majorAmount: number, currency: string): number {
  const spec = assertCurrencyCode(currency);
  return Math.round(majorAmount * 10 ** spec.minorExponent);
}

export function formatMinorAmount(minorAmount: number, currency: string): string {
  const spec = assertCurrencyCode(currency);
  const major = minorAmount / 10 ** spec.minorExponent;
  return `${spec.symbol}${major.toFixed(spec.minorExponent)}`;
}
