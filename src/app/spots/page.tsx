"use client";

import { AddSpotSheet } from "@/components/AddSpotSheet";
import { FavouriteSheet } from "@/components/FavouriteSheet";
import { Puffy } from "@/components/Puffy";
import { SpotSheet } from "@/components/SpotSheet";
import { SpotTile } from "@/components/SpotTile";
import { DISHES, dishById } from "@/lib/dishes";
import { useSavedSpots } from "@/lib/hooks";
import { buildSharePayload, shareResult } from "@/lib/result-card";
import { encodeShareList, shareableSpots } from "@/lib/share-spots";
import { removeSaved } from "@/lib/storage";
import type { Restaurant, SavedSpot } from "@/lib/types";
import Link from "next/link";
import { useMemo, useState } from "react";

export default function SpotsPage() {
  const spots = useSavedSpots();
  const [dishFilter, setDishFilter] = useState<string | null>(null);
  const [adding, setAdding] = useState<{ dishId: string | null } | null>(null);
  const [pending, setPending] = useState<{ spot: Restaurant; dishId: string | null } | null>(null);
  const [editing, setEditing] = useState<SavedSpot | null>(null);
  const [open, setOpen] = useState<SavedSpot | null>(null);
  const [shareStatus, setShareStatus] = useState<string | null>(null);

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const spot of spots) {
      for (const id of spot.dishes ?? []) map.set(id, (map.get(id) ?? 0) + 1);
    }
    return map;
  }, [spots]);

  const shown = dishFilter
    ? spots.filter((spot) => spot.dishes?.includes(dishFilter))
    : spots;

  const shareList = async () => {
    const list = shareableSpots(shown);
    const dish = dishById(dishFilter);
    const title = dish ? `My ${dish.short} spots` : "My hidden spots";
    const encoded = encodeShareList({ title, spots: list });
    if (!encoded) {
      setShareStatus("Nothing to share yet");
      return;
    }
    const url = `${window.location.origin}/shared#l=${encoded}`;
    const outcome = await shareResult(
      buildSharePayload({
        name: title,
        line: `${list.length} spot${list.length === 1 ? "" : "s"} from Eat What`,
        url,
      }),
    );
    if (outcome === "copied") setShareStatus("Share link copied");
    else if (outcome === "shared") setShareStatus("Shared");
    else if (outcome === "failed") setShareStatus("Couldn’t share");
  };

  const openSaved = open ? spots.find((s) => s.id === open.id) ?? null : null;

  return (
    <div className="space-y-5 px-4 pt-5">
      <header className="flex items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-4xl leading-none text-ink">My spots</h1>
          <p className="mt-1.5 text-sm font-semibold text-ink-muted">
            Hidden gems, sorted by what they’re famous for.
          </p>
        </div>
        {spots.length > 0 ? (
          <button
            type="button"
            onClick={shareList}
            className="shrink-0 rounded-full bg-ink px-4 py-2 text-sm font-extrabold text-white"
          >
            Share
          </button>
        ) : null}
      </header>
      {shareStatus ? (
        <p className="text-sm font-bold text-ink-muted" role="status">
          {shareStatus}
        </p>
      ) : null}

      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
        <button
          type="button"
          onClick={() => setDishFilter(null)}
          className={`shrink-0 rounded-full px-3.5 py-2 text-sm font-bold ${
            dishFilter === null ? "bg-ink text-white" : "bg-white text-ink ring-1 ring-border"
          }`}
        >
          All · {spots.length}
        </button>
        {DISHES.map((dish) => {
          const count = counts.get(dish.id) ?? 0;
          const on = dishFilter === dish.id;
          return (
            <button
              key={dish.id}
              type="button"
              onClick={() => setDishFilter(on ? null : dish.id)}
              className={`shrink-0 rounded-full px-3.5 py-2 text-sm font-bold ${
                on ? "bg-ink text-white" : count ? "bg-pandan text-ink" : "bg-white text-ink-muted ring-1 ring-border"
              }`}
            >
              {dish.emoji} {dish.short}
              {count ? ` · ${count}` : ""}
            </button>
          );
        })}
      </div>

      {spots.length === 0 && dishFilter === null ? (
        <div className="rounded-3xl bg-white px-5 py-8 text-center ring-1 ring-border">
          <Puffy mood="happy" className="mx-auto h-28 w-28" />
          <p className="mt-3 text-lg font-extrabold">No hidden spots yet</p>
          <p className="mt-1 text-sm text-ink-muted">
            Save the laksa, chicken rice or prawn mee stall you swear by, then send the list to friends.
          </p>
          <button
            type="button"
            onClick={() => setAdding({ dishId: null })}
            className="mt-5 rounded-full bg-chilli px-6 py-3 text-sm font-extrabold text-white"
          >
            Add your first spot
          </button>
          <Link href="/" className="mt-3 block text-sm font-bold text-ink-muted underline-offset-2 hover:underline">
            Or spin the wheel
          </Link>
        </div>
      ) : shown.length === 0 ? (
        <div className="rounded-3xl bg-white px-5 py-8 text-center ring-1 ring-border">
          <p className="font-extrabold">
            No {dishById(dishFilter)?.short.toLowerCase() ?? ""} spots yet
          </p>
          <button
            type="button"
            onClick={() => setAdding({ dishId: dishFilter })}
            className="mt-4 rounded-full bg-chilli px-5 py-2.5 text-sm font-extrabold text-white"
          >
            Find one to save
          </button>
        </div>
      ) : (
        <ul className="space-y-2">
          {shown.map((spot) => (
            <li key={spot.id}>
              <SpotTile
                name={spot.name}
                subtitle={spot.address}
                dishes={spot.dishes}
                note={spot.note}
                photoName={spot.photoName}
                rating={spot.rating}
                onOpen={() => setOpen(spot)}
                action={
                  <button
                    type="button"
                    onClick={() => setEditing(spot)}
                    className="rounded-full px-2 py-1 text-xs font-extrabold text-ink-muted"
                    aria-label={`Edit ${spot.name}`}
                  >
                    Edit
                  </button>
                }
              />
            </li>
          ))}
        </ul>
      )}

      <button
        type="button"
        onClick={() => setAdding({ dishId: dishFilter })}
        className={`fixed bottom-[calc(var(--tabbar-h)+env(safe-area-inset-bottom,0px)+1rem)] right-[max(1rem,calc(50%-13rem))] z-30 flex h-14 items-center gap-2 rounded-full bg-chilli px-5 text-base font-extrabold text-white shadow-[0_4px_0_#b91c1c] ${
          spots.length === 0 ? "hidden" : ""
        }`}
      >
        <span className="text-xl leading-none" aria-hidden>
          +
        </span>
        Add spot
      </button>

      {adding ? (
        <AddSpotSheet
          initialDishId={adding.dishId}
          onClose={() => setAdding(null)}
          onPick={(spot, dishId) => {
            setAdding(null);
            setPending({ spot, dishId });
          }}
        />
      ) : null}

      {pending ? (
        <FavouriteSheet
          spot={pending.spot}
          existing={spots.find((s) => s.id === pending.spot.id) ?? null}
          suggestedDishId={pending.dishId}
          onClose={() => setPending(null)}
          onDone={() => {
            setPending(null);
            setShareStatus("Saved");
          }}
          onRemove={
            spots.some((s) => s.id === pending.spot.id)
              ? () => {
                  removeSaved(pending.spot.id);
                  setPending(null);
                }
              : undefined
          }
        />
      ) : null}

      {editing ? (
        <FavouriteSheet
          spot={editing}
          existing={editing}
          onClose={() => setEditing(null)}
          onDone={() => setEditing(null)}
          onRemove={() => {
            removeSaved(editing.id);
            setEditing(null);
          }}
        />
      ) : null}

      {openSaved ? (
        <SpotSheet
          restaurant={{
            id: openSaved.id,
            placeId: openSaved.placeId,
            name: openSaved.name,
            area: "",
            cuisine: openSaved.cuisine,
            priceLevel: openSaved.priceLevel ?? null,
            lat: 0,
            lng: 0,
            address: openSaved.address,
            googleMapsQuery: openSaved.googleMapsQuery,
            googleMapsUri: openSaved.googleMapsUri,
            priceRangeText: openSaved.priceRangeText,
            rating: openSaved.rating,
            photoName: openSaved.photoName,
          }}
          saved={openSaved}
          onSave={() => {
            setEditing(openSaved);
            setOpen(null);
          }}
          onClose={() => setOpen(null)}
        />
      ) : null}
    </div>
  );
}
