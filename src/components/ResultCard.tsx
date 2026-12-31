"use client";

import { dishById } from "@/lib/dishes";
import {
  buildSharePayload,
  formatConfidenceLine,
  shareResult,
} from "@/lib/result-card";
import { placePhotoSrc } from "@/lib/place-photo";
import { googleMapsUrl } from "@/lib/restaurants";
import { quietPrimaryCta, quietSecondaryCta } from "@/lib/quiet-ui";
import { reelPriceSymbols, type Restaurant, type SavedSpot } from "@/lib/types";
import Image from "next/image";
import { useMemo, useState } from "react";

type Props = {
  restaurant: Restaurant | SavedSpot;
  walkLabel?: string | null;
  saved: boolean;
  /** Dish tags when the spot is already a favourite. */
  savedDishes?: string[];
  note?: string;
  onSave: () => void;
  onSpinAgain?: () => void;
};

function BookmarkIcon({ filled }: { filled: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
      <path d="M6 4.5A1.5 1.5 0 0 1 7.5 3h9A1.5 1.5 0 0 1 18 4.5v16L12 16.5 6 20.5v-16Z" />
    </svg>
  );
}

function ShareIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <path d="M8.6 13.5 15.4 17.5M15.4 6.5 8.6 10.5" />
    </svg>
  );
}

export function ResultCard({
  restaurant,
  walkLabel,
  saved,
  savedDishes,
  note,
  onSave,
  onSpinAgain,
}: Props) {
  const maps = googleMapsUrl(restaurant);
  const priceSymbol = reelPriceSymbols(restaurant.priceLevel);
  const [photoFailed, setPhotoFailed] = useState(false);
  const [shareStatus, setShareStatus] = useState<string | null>(null);
  const r = restaurant as Partial<Restaurant>;

  const confidence = useMemo(
    () =>
      formatConfidenceLine({
        rating: r.rating,
        walkLabel,
        openNow: r.openNow,
      }),
    [r.rating, r.openNow, walkLabel],
  );

  const photoName = r.photoName;
  const showPhoto = Boolean(photoName) && !photoFailed;

  const handleShare = async () => {
    const payload = buildSharePayload({ name: restaurant.name, line: confidence, url: maps });
    const outcome = await shareResult(payload);
    if (outcome === "copied") setShareStatus("Link copied");
    else if (outcome === "shared") setShareStatus("Shared");
    else if (outcome === "failed") setShareStatus("Couldn’t share");
    else setShareStatus(null);
  };

  const dishes = (savedDishes ?? []).flatMap((id) => {
    const dish = dishById(id);
    return dish ? [dish] : [];
  });

  return (
    <div className="animate-result-in space-y-4">
      {showPhoto && photoName ? (
        <div className="relative aspect-[16/10] w-full overflow-hidden rounded-3xl bg-bg-soft">
          <Image
            src={placePhotoSrc(photoName)}
            alt=""
            fill
            unoptimized
            sizes="(min-width: 480px) 440px, 100vw"
            className="object-cover"
            onError={() => setPhotoFailed(true)}
          />
        </div>
      ) : null}

      <div className="space-y-1.5">
        <h3 className="text-[1.75rem] font-extrabold leading-[1.1] tracking-tight text-ink">
          {restaurant.name}
        </h3>
        {confidence ? <p className="text-sm font-semibold text-ink-muted">{confidence}</p> : null}
      </div>

      <div className="flex flex-wrap gap-2">
        {restaurant.cuisine ? (
          <span className="rounded-full bg-white px-3 py-1 text-sm font-bold text-ink ring-1 ring-border">
            {restaurant.cuisine}
          </span>
        ) : null}
        {priceSymbol ? (
          <span className="rounded-full bg-white px-3 py-1 text-sm font-bold text-ink ring-1 ring-border">
            {priceSymbol}
          </span>
        ) : null}
        {dishes.map((dish) => (
          <span key={dish.id} className="rounded-full bg-pandan px-3 py-1 text-sm font-bold text-ink">
            {dish.emoji} {dish.short}
          </span>
        ))}
      </div>

      {note ? (
        <p className="rounded-2xl bg-bg-soft px-4 py-3 text-sm font-semibold text-ink">
          “{note}”
        </p>
      ) : null}

      {restaurant.address ? (
        <p className="text-sm text-ink-muted">{restaurant.address}</p>
      ) : null}

      <div className="grid grid-cols-[1fr_auto_auto] gap-2 pb-2 pt-1">
        <a href={maps} target="_blank" rel="noopener noreferrer" className={quietPrimaryCta}>
          Open in Maps
        </a>
        <button
          type="button"
          onClick={onSave}
          aria-pressed={saved}
          aria-label={saved ? "Edit saved spot" : "Save spot"}
          className={`flex h-full min-h-14 w-14 items-center justify-center rounded-2xl border-2 border-ink transition active:translate-y-0.5 ${
            saved ? "bg-ink text-white" : "bg-white text-ink"
          }`}
        >
          <BookmarkIcon filled={saved} />
        </button>
        <button
          type="button"
          onClick={handleShare}
          aria-label="Share spot"
          className="flex h-full min-h-14 w-14 items-center justify-center rounded-2xl border-2 border-ink bg-white text-ink transition active:translate-y-0.5"
        >
          <ShareIcon />
        </button>
      </div>
      {shareStatus ? (
        <p className="text-center text-xs text-ink-muted" role="status" aria-live="polite">
          {shareStatus}
        </p>
      ) : null}

      {onSpinAgain ? (
        <button type="button" onClick={onSpinAgain} className={`${quietSecondaryCta} mt-1`}>
          Spin again
        </button>
      ) : null}
    </div>
  );
}
