"use client";

import { BottomSheet } from "@/components/BottomSheet";
import { SpotTile } from "@/components/SpotTile";
import { DISHES, dishById } from "@/lib/dishes";
import { useSavedIdSet } from "@/lib/hooks";
import { areas } from "@/lib/restaurants";
import type { Restaurant } from "@/lib/types";
import { useEffect, useState } from "react";

type Props = {
  initialDishId?: string | null;
  onPick: (spot: Restaurant, dishId: string | null) => void;
  onClose: () => void;
};

/** Scout a hidden spot by dish and area, then hand it to the favourite sheet. */
export function AddSpotSheet({ initialDishId, onPick, onClose }: Props) {
  const [dishId, setDishId] = useState<string | null>(initialDishId ?? null);
  const [text, setText] = useState("");
  const [areaId, setAreaId] = useState("");
  const [results, setResults] = useState<Restaurant[]>([]);
  const [status, setStatus] = useState<"idle" | "loading" | "done">("idle");
  const [message, setMessage] = useState<string | null>(null);
  const savedIds = useSavedIdSet();

  const dish = dishById(dishId);
  const query = text.trim() || dish?.query || "";

  useEffect(() => {
    if (query.length < 2) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setStatus("loading");
      const params = new URLSearchParams({ q: query });
      if (areaId) params.set("areaId", areaId);
      fetch(`/api/places/search?${params}`, { signal: controller.signal })
        .then(async (res) => {
          const data = (await res.json()) as {
            places?: Restaurant[];
            message?: string;
            source?: string;
          };
          setResults(data.places ?? []);
          setMessage(
            data.source === "none"
              ? "Spot search is taking a break. Try again later."
              : (data.message ?? null),
          );
          setStatus("done");
        })
        .catch(() => {
          if (controller.signal.aborted) return;
          setMessage("Search failed. Try again.");
          setStatus("done");
        });
    }, 350);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [query, areaId]);

  return (
    <BottomSheet label="Add a hidden spot" onClose={onClose}>
      <div className="space-y-4 pb-2">
        <div>
          <p className="text-sm font-bold text-chilli">Add a hidden spot</p>
          <h2 className="mt-1 text-2xl font-extrabold text-ink">What are you craving?</h2>
        </div>

        <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5">
          {DISHES.map((d) => (
            <button
              key={d.id}
              type="button"
              aria-pressed={dishId === d.id}
              onClick={() => {
                setDishId(dishId === d.id ? null : d.id);
                setText("");
              }}
              className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-bold ${
                dishId === d.id ? "bg-ink text-white" : "bg-white text-ink ring-1 ring-border"
              }`}
            >
              {d.emoji} {d.short}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-[1fr_auto] gap-2">
          <input
            type="search"
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder={dish ? `Search ${dish.short} spots` : "Search a stall or dish"}
            aria-label="Search spots"
            className="w-full rounded-2xl bg-white px-4 py-3 text-base ring-1 ring-border outline-none focus:ring-2 focus:ring-ink"
          />
          <select
            value={areaId}
            onChange={(event) => setAreaId(event.target.value)}
            aria-label="Near area"
            className="max-w-[8.5rem] rounded-2xl bg-white px-3 py-3 text-sm font-bold ring-1 ring-border outline-none"
          >
            <option value="">All SG</option>
            {areas.map((area) => (
              <option key={area.id} value={area.id}>
                {area.name}
              </option>
            ))}
          </select>
        </div>

        {query.length < 2 ? (
          <p className="py-6 text-center text-sm font-semibold text-ink-muted">
            Pick a dish or type a stall name to start.
          </p>
        ) : status === "loading" ? (
          <p className="py-6 text-center text-sm font-semibold text-ink-muted">Searching…</p>
        ) : results.length === 0 ? (
          <p className="py-6 text-center text-sm font-semibold text-ink-muted">
            {message ?? "No spots found."}
          </p>
        ) : (
          <ul className="space-y-2">
            {results.map((spot) => (
              <li key={spot.id}>
                <SpotTile
                  name={spot.name}
                  subtitle={spot.address}
                  photoName={spot.photoName}
                  rating={spot.rating}
                  onOpen={() => onPick(spot, dishId)}
                  action={
                    savedIds.has(spot.id) ? (
                      <span className="rounded-full bg-pandan px-2.5 py-1 text-xs font-extrabold">Saved</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onPick(spot, dishId)}
                        className="rounded-full bg-chilli px-3 py-1.5 text-xs font-extrabold text-white"
                      >
                        Save
                      </button>
                    )
                  }
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </BottomSheet>
  );
}
