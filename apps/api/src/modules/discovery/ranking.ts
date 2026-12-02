/**
 * Ranking rule (BUILD_SPEC Part 5): organic results are ordered by relevance/distance/quality.
 * Paid items are injected into fixed slots and flagged `featured: true` («ویژه»).
 * Paid status never reorders, removes or filters organic results.
 */
export interface Rankable {
  id: string;
  featured: boolean;
}

export const FEATURED_SLOTS = [0, 5] as const;

export function injectFeatured<T extends Rankable>(
  organic: readonly T[],
  featured: readonly T[],
  slots: readonly number[] = FEATURED_SLOTS,
): T[] {
  const out: T[] = organic.map((o) => ({ ...o, featured: false }));
  let inserted = 0;
  for (const [i, f] of featured.entries()) {
    const slot = slots[i];
    if (slot === undefined) break;
    // Slot positions are in the final list; clamp to the end for short lists.
    out.splice(Math.min(slot, out.length), 0, { ...f, featured: true });
    inserted++;
  }
  void inserted;
  return out;
}

/** The organic subsequence of a mixed list (used by tests and clients alike). */
export const organicOnly = <T extends Rankable>(list: readonly T[]): T[] =>
  list.filter((x) => !x.featured);
