import { unitRandom } from "./random";

/** Full turns the wheel makes before it settles on the pre-picked winner. */
export const WHEEL_TURNS = 5;

export const WHEEL_SPIN_MS = 4200;

/** Names get cramped past this many slices on a phone. */
export const WHEEL_MAX_SLICES = 8;

export type WheelCandidate = { id: string };

/**
 * Choose the winner before any animation, so travel never decides it.
 * A pool of 2 alternates; 3+ never repeats the last winner when possible.
 */
export function pickWheelWinner<T extends WheelCandidate>(
  candidates: readonly T[],
  opts?: { excludeId?: string | null; random?: () => number },
): { winner: T; index: number } | null {
  const n = candidates.length;
  if (n === 0) return null;
  const excludeId = opts?.excludeId ?? null;
  let indexes = candidates.map((_, index) => index);
  if (excludeId && n >= 2) {
    const without = indexes.filter((i) => candidates[i]?.id !== excludeId);
    if (without.length > 0) indexes = without;
  }
  const random = opts?.random ?? Math.random;
  const choice =
    indexes[Math.floor(unitRandom(random) * indexes.length)] ?? indexes[0] ?? 0;
  const winner = candidates[choice];
  if (!winner) return null;
  return { winner, index: choice };
}

/**
 * Where to stop the pointer inside the winning slice, as a fraction of the
 * slice (0.3–0.7), so the wheel does not always land dead centre.
 */
export function landingOffset(random: () => number = Math.random): number {
  return 0.3 + 0.4 * unitRandom(random);
}

/**
 * Absolute clockwise rotation (degrees) that brings slice `index` under the
 * pointer at the top. Always turns forward from `current` by at least
 * `turns` full rotations, so a respin never rewinds.
 */
export function nextWheelRotation(opts: {
  current: number;
  count: number;
  index: number;
  offset?: number;
  turns?: number;
}): number {
  const { current, count, index } = opts;
  if (count <= 0) return current;
  const turns = Math.max(1, opts.turns ?? WHEEL_TURNS);
  const offset = Math.min(0.95, Math.max(0.05, opts.offset ?? 0.5));
  const slice = 360 / count;
  // Wheel angle (clockwise from the top) of the chosen point in the slice.
  const target = (index + offset) * slice;
  const desiredMod = (360 - (target % 360)) % 360;
  const currentMod = ((current % 360) + 360) % 360;
  const delta = (desiredMod - currentMod + 360) % 360;
  return current + turns * 360 + delta;
}

/** Which slice sits under the top pointer at a given rotation. */
export function sliceAtRotation(rotation: number, count: number): number {
  if (count <= 0) return 0;
  const slice = 360 / count;
  const atTop = ((-rotation % 360) + 360) % 360;
  return Math.floor(atTop / slice) % count;
}

/** Shorten a place name so it fits inside a wheel slice. */
export function wheelLabel(name: string, max = 18): string {
  const trimmed = name.trim();
  if (trimmed.length <= max) return trimmed;
  const cut = trimmed.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  return `${(space >= max / 2 ? cut.slice(0, space) : cut).trimEnd()}…`;
}
