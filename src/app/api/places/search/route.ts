import { searchSpotsToBookmark } from "@/lib/google-places";
import { getPlacesApiKey } from "@/lib/places-env";
import { getQuotaStatus, tryConsumeQuota } from "@/lib/places-quota";
import { areaName, areas } from "@/lib/restaurants";

export const runtime = "nodejs";

const QUERY_MAX = 80;

export async function GET(req: Request) {
  const url = new URL(req.url);
  const query = (url.searchParams.get("q") ?? "").trim().slice(0, QUERY_MAX);
  if (query.length < 2) {
    return Response.json({ error: "Type at least 2 characters" }, { status: 400 });
  }

  const areaId = url.searchParams.get("areaId");
  const latRaw = url.searchParams.get("lat");
  const lngRaw = url.searchParams.get("lng");
  let where: { areaName?: string; lat?: number; lng?: number } = {};
  if (areaId) {
    const area = areas.find((a) => a.id === areaId);
    if (!area) return Response.json({ error: "Unknown area" }, { status: 400 });
    where = { areaName: areaName(area.id), lat: area.lat, lng: area.lng };
  } else if (latRaw && lngRaw) {
    const lat = Number(latRaw);
    const lng = Number(lngRaw);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return Response.json({ error: "Bad location" }, { status: 400 });
    }
    where = { lat, lng };
  }

  const apiKey = getPlacesApiKey();
  if (!apiKey) {
    return Response.json({
      places: [],
      source: "none",
      message: "Spot search is taking a break. Try again later.",
    });
  }

  const quota = await tryConsumeQuota(1);
  if (!quota.allowed) {
    return Response.json(
      {
        places: [],
        message: "Place lookups are paused for now. Come back later.",
      },
      { status: 429 },
    );
  }

  try {
    const places = await searchSpotsToBookmark({ apiKey, query, ...where });
    return Response.json({
      places,
      message: places.length ? undefined : `No spots found for “${query}”.`,
      quota: { used: quota.used, cap: quota.cap, remaining: quota.remaining },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Search failed";
    console.error("[api/places/search]", message);
    await getQuotaStatus();
    return Response.json({ places: [], message }, { status: 502 });
  }
}
