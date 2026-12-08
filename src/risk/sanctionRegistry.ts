const FROZEN_COUNTRY_CORRIDORS = new Set<string>(["KP", "IR", "SY", "CU"]);
const FROZEN_SPONSOR_BANKS = new Set<string>(["BANK_NORTH_SANCTIONED", "BALTIC_BRIDGE_HOLD"]);

export function hasActiveSanctionFreeze(countryIso2: string, sponsorBank: string): boolean {
  return (
    FROZEN_COUNTRY_CORRIDORS.has(countryIso2.toUpperCase()) ||
    FROZEN_SPONSOR_BANKS.has(sponsorBank.toUpperCase())
  );
}
