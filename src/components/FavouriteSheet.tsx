"use client";

import { BottomSheet } from "@/components/BottomSheet";
import { DishPicker } from "@/components/DishPicker";
import { DISH_NOTE_MAX, guessDishIds } from "@/lib/dishes";
import { saveSpot, updateSavedSpot } from "@/lib/storage";
import type { Restaurant, SavedSpot } from "@/lib/types";
import { quietPrimaryCta } from "@/lib/quiet-ui";
import { useState } from "react";

type Props = {
  spot: Restaurant | SavedSpot;
  /** Present when editing a spot that is already saved. */
  existing?: SavedSpot | null;
  /** Dish the user was browsing when they picked this spot. */
  suggestedDishId?: string | null;
  onDone: () => void;
  onClose: () => void;
  onRemove?: () => void;
};

function toSaved(spot: Restaurant | SavedSpot, dishes: string[], note: string): SavedSpot {
  const r = spot as Partial<Restaurant> & SavedSpot;
  return {
    id: r.id,
    placeId: r.placeId,
    name: r.name,
    cuisine: r.cuisine,
    priceLevel: r.priceLevel ?? null,
    priceRangeText: r.priceRangeText,
    address: r.address,
    googleMapsQuery: r.googleMapsQuery,
    googleMapsUri: r.googleMapsUri,
    savedAt: r.savedAt ?? new Date().toISOString(),
    dishes,
    note,
    rating: r.rating,
    photoName: r.photoName,
  };
}

/** Tag a spot with the dishes it is famous for, add a note, and bookmark it. */
export function FavouriteSheet({
  spot,
  existing,
  suggestedDishId,
  onDone,
  onClose,
  onRemove,
}: Props) {
  const [dishes, setDishes] = useState<string[]>(() => {
    if (existing?.dishes?.length) return existing.dishes;
    const guessed = guessDishIds(`${spot.name} ${spot.cuisine}`);
    if (suggestedDishId && !guessed.includes(suggestedDishId)) {
      return [...guessed, suggestedDishId];
    }
    return guessed;
  });
  const [note, setNote] = useState(existing?.note ?? "");

  const save = () => {
    if (existing) {
      updateSavedSpot(existing.id, { dishes, note });
    } else {
      saveSpot(toSaved(spot, dishes, note));
    }
    onDone();
  };

  return (
    <BottomSheet label={`Save ${spot.name}`} onClose={onClose}>
      <div className="space-y-5 pb-2">
        <div>
          <p className="text-sm font-bold text-chilli">
            {existing ? "Edit favourite" : "Save to your hidden spots"}
          </p>
          <h2 className="mt-1 text-2xl font-extrabold leading-tight text-ink">
            {spot.name}
          </h2>
        </div>

        <div className="space-y-2">
          <p className="text-sm font-extrabold text-ink">Famous for?</p>
          <DishPicker value={dishes} onChange={setDishes} />
          {dishes.length === 0 ? (
            <p className="text-xs text-ink-muted">
              Optional — pick one or more, or just save it under All.
            </p>
          ) : null}
        </div>

        <label className="block space-y-2">
          <span className="text-sm font-extrabold text-ink">Your tip</span>
          <input
            type="text"
            value={note}
            maxLength={DISH_NOTE_MAX}
            onChange={(event) => setNote(event.target.value)}
            placeholder="e.g. Go before 12, order extra sambal"
            className="w-full rounded-2xl bg-white px-4 py-3 text-base text-ink ring-1 ring-border outline-none focus:ring-2 focus:ring-ink"
          />
        </label>

        <button type="button" onClick={save} className={quietPrimaryCta}>
          {existing ? "Save changes" : "Save spot"}
        </button>
        {existing && onRemove ? (
          <button
            type="button"
            onClick={onRemove}
            className="w-full text-center text-sm font-bold text-chilli"
          >
            Remove from my spots
          </button>
        ) : null}
      </div>
    </BottomSheet>
  );
}
