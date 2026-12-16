/** Largest price bound accepted, in whole US dollars. Far above any tour price; it only keeps the
 *  cents value within Core's 32-bit integer params. */
export const MAX_PRICE_DOLLARS = 10_000;

/** `raw` as a whole, non-negative dollar amount; `undefined` if it is not one. May exceed
 *  {@link MAX_PRICE_DOLLARS}, so callers decide how to treat that. */
export function parseWholeDollars(raw: string): number | undefined {
  const t = raw.trim();
  return /^\d+$/.test(t) ? Number(t) : undefined;
}
