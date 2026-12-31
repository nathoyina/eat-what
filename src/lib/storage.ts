import { cleanNote, guessDishIds, normaliseDishIds } from "./dishes";
import type { SavedSpot } from "./types";

const SAVED_KEY = "eat-what:saved";
const RECENT_AREAS_KEY = "eat-what:recent-areas";
const RECENT_AREAS_LIMIT = 5;
export const SAVED_EVENT = "eat-what:saved-change";

function canUseStorage(): boolean {
  return typeof window !== "undefined";
}

function emit() {
  if (canUseStorage()) {
    window.dispatchEvent(new Event(SAVED_EVENT));
  }
}

/** Tidy one stored record. Older saves without dish tags get a best-effort guess. */
export function normaliseSavedSpot(raw: unknown): SavedSpot | null {
  if (!raw || typeof raw !== "object") return null;
  const s = raw as Partial<SavedSpot>;
  if (typeof s.id !== "string" || typeof s.name !== "string") return null;
  const dishes =
    s.dishes === undefined
      ? normaliseDishIds(guessDishIds(`${s.name} ${s.cuisine ?? ""}`))
      : normaliseDishIds(s.dishes);
  return {
    id: s.id,
    placeId: typeof s.placeId === "string" ? s.placeId : undefined,
    name: s.name,
    cuisine: typeof s.cuisine === "string" ? s.cuisine : "Food",
    priceLevel: s.priceLevel ?? null,
    priceRangeText:
      typeof s.priceRangeText === "string" ? s.priceRangeText : undefined,
    address: typeof s.address === "string" ? s.address : "",
    googleMapsQuery:
      typeof s.googleMapsQuery === "string" ? s.googleMapsQuery : s.name,
    googleMapsUri:
      typeof s.googleMapsUri === "string" ? s.googleMapsUri : undefined,
    savedAt: typeof s.savedAt === "string" ? s.savedAt : new Date().toISOString(),
    dishes,
    note: cleanNote(s.note),
    rating: typeof s.rating === "number" ? s.rating : undefined,
    photoName: typeof s.photoName === "string" ? s.photoName : undefined,
  };
}

export function loadSaved(): SavedSpot[] {
  if (!canUseStorage()) return [];
  try {
    const raw = localStorage.getItem(SAVED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map(normaliseSavedSpot)
      .filter((s): s is SavedSpot => s !== null);
  } catch {
    return [];
  }
}

function writeSaved(next: SavedSpot[]): SavedSpot[] {
  localStorage.setItem(SAVED_KEY, JSON.stringify(next));
  emit();
  return next;
}

/** Add a spot, or update its dish tags / note if it is already saved. */
export function saveSpot(spot: SavedSpot): SavedSpot[] {
  const clean = normaliseSavedSpot(spot);
  if (!clean) return loadSaved();
  const current = loadSaved();
  const existing = current.find((s) => s.id === clean.id);
  if (existing) {
    return writeSaved(
      current.map((s) =>
        s.id === clean.id
          ? { ...s, dishes: clean.dishes, note: clean.note ?? s.note }
          : s,
      ),
    );
  }
  return writeSaved([clean, ...current]);
}

/** Merge shared spots in; spots already saved keep their place and details. */
export function importSpots(spots: SavedSpot[]): number {
  const current = loadSaved();
  const ids = new Set(current.map((s) => s.id));
  const fresh = spots
    .map(normaliseSavedSpot)
    .filter((s): s is SavedSpot => s !== null && !ids.has(s.id));
  if (fresh.length) writeSaved([...fresh, ...current]);
  return fresh.length;
}

export function updateSavedSpot(
  id: string,
  patch: { dishes?: string[]; note?: string },
): SavedSpot[] {
  const next = loadSaved().map((s) =>
    s.id === id
      ? {
          ...s,
          dishes: patch.dishes ? normaliseDishIds(patch.dishes) : s.dishes,
          note: "note" in patch ? cleanNote(patch.note) : s.note,
        }
      : s,
  );
  return writeSaved(next);
}

export function removeSaved(id: string): SavedSpot[] {
  return writeSaved(loadSaved().filter((s) => s.id !== id));
}

export function isSaved(id: string): boolean {
  return loadSaved().some((s) => s.id === id);
}

export function loadRecentAreas(): string[] {
  if (!canUseStorage()) return [];
  try {
    const raw = localStorage.getItem(RECENT_AREAS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === "string").slice(0, RECENT_AREAS_LIMIT)
      : [];
  } catch {
    return [];
  }
}

export function rememberArea(areaId: string): string[] {
  const next = [
    areaId,
    ...loadRecentAreas().filter((id) => id !== areaId),
  ].slice(0, RECENT_AREAS_LIMIT);
  if (canUseStorage()) {
    localStorage.setItem(RECENT_AREAS_KEY, JSON.stringify(next));
  }
  return next;
}

export function subscribeSaved(onChange: () => void) {
  window.addEventListener(SAVED_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(SAVED_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}
