import { unitRandom } from "./random";

/** How many places a full spin puts on the table. */
export const SPIN_DRAW_COUNT = 3;

/**
 * Shuffle animation length. The hand is already chosen before this wait.
 * Reduced motion skips the wait; it must not change which places were picked.
 */
export const SPIN_REVEAL_MS = 2000;

export function spinRevealDelay(
  prefersReducedMotion: boolean,
  ms = SPIN_REVEAL_MS,
): number {
  return prefersReducedMotion ? 0 : ms;
}

export type DrawSpot = { id: string };

/**
 * Pick up to `count` distinct places before any animation.
 * Travel, timers, and the mascot never decide the hand.
 *
 * Respin passes the ids just shown as `excludeIds`. When enough other
 * spots remain, none of those ids come back. Otherwise every fresh spot
 * is kept and the hand is filled from the places just shown.
 * A pool smaller than `count` returns every spot — nothing is invented.
 */
export function pickSpinDraw<T extends DrawSpot>(
  pool: readonly T[],
  opts?: {
    excludeIds?: readonly string[] | null;
    random?: () => number;
    count?: number;
  },
): T[] {
  const count = opts?.count ?? SPIN_DRAW_COUNT;
  if (pool.length === 0 || count <= 0) return [];

  const random = opts?.random ?? Math.random;
  const seen = new Set<string>();
  const fresh: T[] = [];
  const stale: T[] = [];
  const exclude = new Set(opts?.excludeIds ?? []);
  for (const spot of pool) {
    if (seen.has(spot.id)) continue;
    seen.add(spot.id);
    if (exclude.has(spot.id)) stale.push(spot);
    else fresh.push(spot);
  }

  const need = Math.min(count, fresh.length + stale.length);
  if (need === 0) return [];
  if (fresh.length >= need) return sampleDistinct(fresh, need, random);

  const fill = sampleDistinct(stale, need - fresh.length, random);
  return shuffle([...fresh, ...fill], random);
}

/** Drop one card. The others stay, in the same order. */
export function discardDrawCard<T extends DrawSpot>(
  cards: readonly T[],
  id: string,
): T[] {
  return cards.filter((card) => card.id !== id);
}

function sampleDistinct<T>(
  items: readonly T[],
  count: number,
  random: () => number,
): T[] {
  const copy = items.slice();
  const n = copy.length;
  const take = Math.min(Math.max(0, count), n);
  for (let i = 0; i < take; i++) {
    const span = n - i;
    const j = i + Math.floor(unitRandom(random) * span);
    const current = copy[i];
    const swap = copy[j];
    if (current === undefined || swap === undefined) continue;
    copy[i] = swap;
    copy[j] = current;
  }
  return copy.slice(0, take);
}

function shuffle<T>(items: readonly T[], random: () => number): T[] {
  return sampleDistinct(items, items.length, random);
}
