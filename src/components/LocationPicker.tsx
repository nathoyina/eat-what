"use client";

import { Puffy } from "@/components/Puffy";
import { areas } from "@/lib/restaurants";
import { nearestArea } from "@/lib/geo";
import { loadRecentAreas, rememberArea } from "@/lib/storage";
import type { LocationMode } from "@/lib/types";
import { useEffect, useMemo, useState } from "react";

type Props = {
  location: LocationMode;
  onChange: (loc: LocationMode) => void;
};

export function LocationPicker({ location, onChange }: Props) {
  const [geoError, setGeoError] = useState<string | null>(null);
  const [geoLoading, setGeoLoading] = useState(false);
  const [recentAreaIds, setRecentAreaIds] = useState<string[]>([]);
  const [query, setQuery] = useState("");

  useEffect(() => {
    queueMicrotask(() => setRecentAreaIds(loadRecentAreas()));
  }, []);

  const recentAreas = recentAreaIds.flatMap((id) => {
    const area = areas.find((candidate) => candidate.id === id);
    return area ? [area] : [];
  });

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return areas;
    return areas.filter((area) => area.name.toLowerCase().includes(q));
  }, [query]);

  const pickArea = (areaId: string) => {
    setRecentAreaIds(rememberArea(areaId));
    onChange({ type: "area", areaId });
  };

  const useMyLocation = () => {
    setGeoError(null);
    if (!navigator.geolocation) {
      setGeoError("Location isn’t available here. Pick an area instead.");
      return;
    }
    setGeoLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeoLoading(false);
        onChange({ type: "geo", lat: pos.coords.latitude, lng: pos.coords.longitude });
      },
      () => {
        setGeoLoading(false);
        setGeoError("Couldn’t get your location. Pick an area instead.");
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const nearest =
    location.type === "geo" ? nearestArea(location.lat, location.lng, areas) : null;

  return (
    <section className="space-y-5">
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-display text-[2.6rem] leading-[0.95] text-ink">
            Where to
            <br />
            makan?
          </h1>
          <p className="mt-2 text-sm font-semibold text-ink-muted">
            Near you, or pick a neighbourhood.
          </p>
        </div>
        <div className="puff-bob shrink-0">
          <Puffy mood="happy" className="h-24 w-24" />
        </div>
      </div>

      <button
        type="button"
        onClick={useMyLocation}
        disabled={geoLoading}
        className={`flex w-full items-center gap-3 rounded-3xl px-4 py-4 text-left transition active:scale-[0.99] ${
          location.type === "geo" ? "bg-ink text-white" : "bg-chilli text-white shadow-[0_4px_0_#b91c1c]"
        }`}
      >
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/20 text-xl" aria-hidden>
          📍
        </span>
        <span>
          <span className="block text-base font-extrabold">
            {geoLoading ? "Finding you…" : "Near me"}
          </span>
          <span className="block text-xs font-semibold text-white/85">
            {nearest ? `Around ${nearest.name}` : "Spin spots around where you are"}
          </span>
        </span>
      </button>

      {geoError ? <p className="text-sm font-semibold text-ink-muted">{geoError}</p> : null}

      {recentAreas.length > 0 ? (
        <div>
          <p className="mb-2 text-xs font-extrabold uppercase tracking-wider text-ink-muted">Recent</p>
          <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
            {recentAreas.map((area) => {
              const selected = location.type === "area" && location.areaId === area.id;
              return (
                <button
                  key={area.id}
                  type="button"
                  onClick={() => pickArea(area.id)}
                  className={`shrink-0 rounded-full px-4 py-2 text-sm font-bold ${
                    selected ? "bg-ink text-white" : "bg-white text-ink ring-1 ring-border"
                  }`}
                >
                  {area.name}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      <div className="space-y-3">
        <label htmlFor="area-search" className="text-xs font-extrabold uppercase tracking-wider text-ink-muted">
          Neighbourhoods
        </label>
        <input
          id="area-search"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search Tiong Bahru, Katong…"
          className="w-full rounded-2xl bg-white px-4 py-3 text-base text-ink ring-1 ring-border outline-none focus:ring-2 focus:ring-ink"
        />
        <ul className="grid grid-cols-2 gap-2">
          {shown.map((area) => {
            const selected = location.type === "area" && location.areaId === area.id;
            return (
              <li key={area.id}>
                <button
                  type="button"
                  onClick={() => pickArea(area.id)}
                  className={`w-full rounded-2xl px-3 py-3 text-left text-sm font-bold transition active:scale-[0.98] ${
                    selected ? "bg-ink text-white" : "bg-white text-ink ring-1 ring-border"
                  }`}
                >
                  {area.name}
                </button>
              </li>
            );
          })}
        </ul>
        {shown.length === 0 ? (
          <p className="text-sm text-ink-muted">No neighbourhood matches “{query}”.</p>
        ) : null}
      </div>
    </section>
  );
}
