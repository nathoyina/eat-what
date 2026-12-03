/**
 * Which spin the app shows.
 * wheel_v1 — names scroll on the reel, then one winner.
 * cards_v2 — a puff shuffle (the reel never shows), then up to three cards.
 * Flip this to roll back. The value is sent as `spin_version` on `spin_started`.
 */
export const SPIN_VERSIONS = ["wheel_v1", "cards_v2"] as const;

export type SpinVersion = (typeof SPIN_VERSIONS)[number];

export const SPIN_VERSION: SpinVersion = "cards_v2";

export function isCardSpin(version: SpinVersion = SPIN_VERSION): boolean {
  return version === "cards_v2";
}
