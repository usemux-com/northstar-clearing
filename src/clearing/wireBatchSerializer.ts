import { CURRENCY_TABLE } from '../config/currencies.ts';

export interface WireInstruction {
  readonly payoutId: string;
  readonly currency: string;
  readonly majorAmount: number;
}

/** Serializes major-unit wire instructions into integer minor units for ISO-20022 pain.001 batches. */
export function serializeWireInstructionMinor(item: WireInstruction): number {
  const entry = CURRENCY_TABLE[item.currency.toUpperCase()] as { readonly decimals?: number } | undefined;
  const scale = 10 ** (entry?.decimals ?? 2);
  return Math.round(item.majorAmount * scale);
}
