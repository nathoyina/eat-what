import type { Restaurant } from "./types";

const memory = new Map<string, Restaurant | null>();
const BATCH = 10;

/**
 * Live details (rating, photo, Maps link) for shared spots, fetched in
 * batches of 10 and cached for the session. Missing places map to null.
 */
export async function loadSpotDetails(
  placeIds: string[],
): Promise<Record<string, Restaurant | null>> {
  const out: Record<string, Restaurant | null> = {};
  const missing: string[] = [];
  for (const id of placeIds) {
    if (memory.has(id)) out[id] = memory.get(id) ?? null;
    else missing.push(id);
  }
  for (let i = 0; i < missing.length; i += BATCH) {
    const batch = missing.slice(i, i + BATCH);
    try {
      const res = await fetch(
        `/api/places/details?ids=${encodeURIComponent(batch.join(","))}`,
      );
      const data = (await res.json()) as {
        places?: Record<string, Restaurant | null>;
      };
      for (const id of batch) {
        const place = data.places?.[id] ?? null;
        // Only cache hits, so a quota pause can be retried later.
        if (place) memory.set(id, place);
        out[id] = place;
      }
    } catch {
      for (const id of batch) out[id] = null;
    }
  }
  return out;
}
