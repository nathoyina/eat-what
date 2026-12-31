import { cleanNote, normaliseDishIds } from "./dishes";
import type { SavedSpot } from "./types";

/**
 * Shared lists travel inside the link itself (`/shared#l=…`), so nothing is
 * stored on a server. Each spot is a compact tuple; receivers rehydrate it
 * and fetch live details from Places by id.
 */
export const SHARE_MAX_SPOTS = 30;
export const SHARE_TITLE_MAX = 40;
const SHARE_NAME_MAX = 80;
const SHARE_ADDRESS_MAX = 120;
const PLACE_ID_PATTERN = /^[A-Za-z0-9_-]{6,200}$/;

export type SharedSpot = {
  placeId: string;
  name: string;
  address?: string;
  dishes: string[];
  note?: string;
};

export type SharedList = {
  title: string;
  spots: SharedSpot[];
};

type WireSpot = [string, string, string, string[], string];
type WireList = { v: 1; t: string; s: WireSpot[] };

export function isPlaceId(id: unknown): id is string {
  return typeof id === "string" && PLACE_ID_PATTERN.test(id);
}

function clip(text: string, max: number): string {
  return text.replace(/\s+/g, " ").trim().slice(0, max);
}

export function encodeShareList(list: SharedList): string | null {
  const spots = list.spots
    .filter((spot) => isPlaceId(spot.placeId) && spot.name.trim())
    .slice(0, SHARE_MAX_SPOTS)
    .map(
      (spot): WireSpot => [
        spot.placeId,
        clip(spot.name, SHARE_NAME_MAX),
        clip(spot.address ?? "", SHARE_ADDRESS_MAX),
        normaliseDishIds(spot.dishes),
        cleanNote(spot.note) ?? "",
      ],
    );
  if (!spots.length) return null;
  const wire: WireList = {
    v: 1,
    t: clip(list.title, SHARE_TITLE_MAX) || "Hidden spots",
    s: spots,
  };
  return base64UrlEncode(JSON.stringify(wire));
}

export function decodeShareList(encoded: string | null | undefined): SharedList | null {
  if (!encoded || encoded.length > 8000) return null;
  try {
    const parsed = JSON.parse(base64UrlDecode(encoded)) as Partial<WireList>;
    if (parsed.v !== 1 || !Array.isArray(parsed.s)) return null;
    const seen = new Set<string>();
    const spots: SharedSpot[] = [];
    for (const row of parsed.s.slice(0, SHARE_MAX_SPOTS)) {
      if (!Array.isArray(row)) continue;
      const [placeId, name, address, dishes, note] = row;
      if (!isPlaceId(placeId) || typeof name !== "string" || !name.trim()) continue;
      if (seen.has(placeId)) continue;
      seen.add(placeId);
      spots.push({
        placeId,
        name: clip(name, SHARE_NAME_MAX),
        address:
          typeof address === "string" && address.trim()
            ? clip(address, SHARE_ADDRESS_MAX)
            : undefined,
        dishes: normaliseDishIds(dishes),
        note: cleanNote(note),
      });
    }
    if (!spots.length) return null;
    const title =
      typeof parsed.t === "string" && parsed.t.trim()
        ? clip(parsed.t, SHARE_TITLE_MAX)
        : "Hidden spots";
    return { title, spots };
  } catch {
    return null;
  }
}

/** Read the `#l=` fragment of a /shared URL. */
export function shareListFromHash(hash: string): string | null {
  const params = new URLSearchParams(hash.replace(/^#/, ""));
  return params.get("l");
}

/** Spots that can be shared: they need a Google place id so friends get live details. */
export function shareableSpots(spots: SavedSpot[]): SharedSpot[] {
  return spots.flatMap((spot) => {
    const placeId = spot.placeId;
    if (!isPlaceId(placeId)) return [];
    return [
      {
        placeId,
        name: spot.name,
        address: spot.address,
        dishes: normaliseDishIds(spot.dishes),
        note: spot.note,
      },
    ];
  });
}

export function sharedSpotToSaved(
  spot: SharedSpot,
  details?: Partial<SavedSpot>,
): SavedSpot {
  return {
    id: spot.placeId,
    placeId: spot.placeId,
    name: details?.name ?? spot.name,
    cuisine: details?.cuisine ?? "Food",
    priceLevel: details?.priceLevel ?? null,
    priceRangeText: details?.priceRangeText,
    address: details?.address ?? spot.address ?? "",
    googleMapsQuery:
      details?.googleMapsQuery ??
      `${spot.name} ${spot.address ?? "Singapore"}`.trim(),
    googleMapsUri: details?.googleMapsUri,
    savedAt: new Date().toISOString(),
    dishes: spot.dishes,
    note: spot.note,
    rating: details?.rating,
    photoName: details?.photoName,
  };
}

function base64UrlEncode(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64UrlDecode(encoded: string): string {
  if (!/^[A-Za-z0-9_-]+$/.test(encoded)) throw new Error("bad encoding");
  const base64 = encoded.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}
