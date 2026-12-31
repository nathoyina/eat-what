"use client";

import { dishById } from "@/lib/dishes";
import { placePhotoSrc } from "@/lib/place-photo";
import Image from "next/image";
import { useState, type ReactNode } from "react";

type Props = {
  name: string;
  subtitle?: string | null;
  dishes?: string[];
  note?: string;
  photoName?: string;
  rating?: number;
  onOpen: () => void;
  action?: ReactNode;
};

export function SpotTile({ name, subtitle, dishes, note, photoName, rating, onOpen, action }: Props) {
  const [photoFailed, setPhotoFailed] = useState(false);
  const tags = (dishes ?? []).flatMap((id) => {
    const dish = dishById(id);
    return dish ? [dish] : [];
  });

  return (
    <div className="flex gap-3 rounded-3xl bg-white p-3 ring-1 ring-border">
      <button type="button" onClick={onOpen} className="flex min-w-0 flex-1 gap-3 text-left">
        <span className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-bg-soft">
          {photoName && !photoFailed ? (
            <Image
              src={placePhotoSrc(photoName)}
              alt=""
              fill
              unoptimized
              sizes="80px"
              className="object-cover"
              onError={() => setPhotoFailed(true)}
            />
          ) : (
            <span className="flex h-full w-full items-center justify-center text-3xl" aria-hidden>
              {tags[0]?.emoji ?? "🍽️"}
            </span>
          )}
        </span>
        <span className="min-w-0 flex-1 py-0.5">
          <span className="block truncate text-base font-extrabold text-ink">{name}</span>
          <span className="mt-0.5 block truncate text-xs font-semibold text-ink-muted">
            {[rating ? `★ ${rating.toFixed(1)}` : null, subtitle].filter(Boolean).join(" · ")}
          </span>
          {tags.length ? (
            <span className="mt-1.5 flex flex-wrap gap-1">
              {tags.slice(0, 3).map((dish) => (
                <span key={dish.id} className="rounded-full bg-pandan/70 px-2 py-0.5 text-[11px] font-bold text-ink">
                  {dish.emoji} {dish.short}
                </span>
              ))}
            </span>
          ) : null}
          {note ? <span className="mt-1 block truncate text-xs italic text-ink-muted">“{note}”</span> : null}
        </span>
      </button>
      {action ? <div className="flex shrink-0 items-center">{action}</div> : null}
    </div>
  );
}
