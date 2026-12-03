"use client";

import { ResultCard } from "@/components/ResultCard";
import type { Restaurant } from "@/lib/types";
import { useEffect } from "react";

type Props = {
  restaurant: Restaurant;
  walkLabel?: string | null;
  saved: boolean;
  onSave: () => void;
  onClose: () => void;
};

export function SpotSheet({
  restaurant,
  walkLabel,
  saved,
  onSave,
  onClose,
}: Props) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={restaurant.name}
        className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white px-4 pb-8 pt-3"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mx-auto mb-2 h-1.5 w-12 rounded-full bg-border" aria-hidden />
        <div className="mb-2 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-border text-lg font-bold text-ink"
            aria-label="Close"
          >
            ✕
          </button>
        </div>
        <ResultCard
          restaurant={restaurant}
          walkLabel={walkLabel}
          saved={saved}
          onSave={onSave}
        />
      </div>
    </div>
  );
}
