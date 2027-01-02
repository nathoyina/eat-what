"use client";

import { BottomSheet } from "@/components/BottomSheet";
import { ResultCard } from "@/components/ResultCard";
import type { Restaurant, SavedSpot } from "@/lib/types";

type Props = {
  restaurant: Restaurant;
  walkLabel?: string | null;
  saved: SavedSpot | null;
  onSave: () => void;
  onSpinAgain?: () => void;
  onClose: () => void;
};

export function SpotSheet({
  restaurant,
  walkLabel,
  saved,
  onSave,
  onSpinAgain,
  onClose,
}: Props) {
  return (
    <BottomSheet label={restaurant.name} onClose={onClose}>
      <ResultCard
        restaurant={restaurant}
        walkLabel={walkLabel}
        saved={saved !== null}
        savedDishes={saved?.dishes}
        note={saved?.note}
        onSave={onSave}
        onSpinAgain={onSpinAgain}
      />
    </BottomSheet>
  );
}
