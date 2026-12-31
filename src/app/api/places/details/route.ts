import { fetchPlaceDetails, isValidPlaceId } from "@/lib/google-places";
import { getPlacesApiKey } from "@/lib/places-env";
import { tryConsumeQuota } from "@/lib/places-quota";
import type { Restaurant } from "@/lib/types";

export const runtime = "nodejs";

export const MAX_DETAIL_IDS = 10;

type CacheEntry = { place: Restaurant | null; expires: number };
const cache = new Map<string, CacheEntry>();
const TTL_MS = 1000 * 60 * 60 * 24;

/**
 * Live details for a handful of shared spots: `?ids=a,b,c` (max 10).
 * Cached for a day per place; each uncached lookup spends one quota unit.
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const ids = [...new Set((url.searchParams.get("ids") ?? "").split(","))]
    .map((id) => id.trim())
    .filter(isValidPlaceId)
    .slice(0, MAX_DETAIL_IDS);
  if (!ids.length) {
    return Response.json({ error: "Provide ids" }, { status: 400 });
  }

  const apiKey = getPlacesApiKey();
  const places: Record<string, Restaurant | null> = {};

  for (const id of ids) {
    const hit = cache.get(id);
    if (hit && hit.expires > Date.now()) {
      places[id] = hit.place;
      continue;
    }
    if (!apiKey) {
      places[id] = null;
      continue;
    }
    const quota = await tryConsumeQuota(1);
    if (!quota.allowed) {
      places[id] = null;
      continue;
    }
    try {
      const place = await fetchPlaceDetails({ apiKey, placeId: id });
      cache.set(id, { place, expires: Date.now() + TTL_MS });
      places[id] = place;
    } catch (err) {
      console.error(
        "[api/places/details]",
        err instanceof Error ? err.message : err,
      );
      places[id] = null;
    }
  }

  return Response.json({ places });
}
