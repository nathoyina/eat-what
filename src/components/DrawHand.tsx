"use client";

import { formatConfidenceLine } from "@/lib/result-card";
import { placePhotoSrc } from "@/lib/place-photo";
import Image from "next/image";
import { useEffect, useRef, useState, type PointerEvent } from "react";

export type DrawCardModel = {
  id: string;
  name: string;
  cuisine: string;
  rating?: number | null;
  openNow?: boolean | null;
  photoName?: string;
  walkLabel?: string | null;
};

type Props = {
  cards: DrawCardModel[];
  openedId: string | null;
  onOpen: (id: string) => void;
  onDiscard: (id: string) => void;
};

export function DrawHand({ cards, openedId, onOpen, onDiscard }: Props) {
  return (
    <ul className="flex flex-col gap-3">
      {cards.map((card) => (
        <li key={card.id}>
          <DrawSlip
            card={card}
            opened={openedId === card.id}
            onOpen={onOpen}
            onDiscard={onDiscard}
          />
        </li>
      ))}
    </ul>
  );
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function DrawSlip({
  card,
  opened,
  onOpen,
  onDiscard,
}: {
  card: DrawCardModel;
  opened: boolean;
  onOpen: (id: string) => void;
  onDiscard: (id: string) => void;
}) {
  const [offset, setOffset] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [photoFailed, setPhotoFailed] = useState(false);
  const moved = useRef(false);
  const leavingRef = useRef(false);
  const drag = useRef({ x: 0, y: 0, pointerId: -1, locked: false });
  const timer = useRef<number | null>(null);
  const line = formatConfidenceLine({
    rating: card.rating,
    walkLabel: card.walkLabel,
    openNow: card.openNow,
  });
  const showPhoto = Boolean(card.photoName) && !photoFailed;

  useEffect(() => {
    return () => {
      if (timer.current != null) window.clearTimeout(timer.current);
    };
  }, []);

  const beginDiscard = () => {
    if (leavingRef.current) return;
    leavingRef.current = true;
    if (prefersReducedMotion()) {
      onDiscard(card.id);
      return;
    }
    setOffset(-480);
    timer.current = window.setTimeout(() => onDiscard(card.id), 160);
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (leavingRef.current) return;
    if ((event.target as HTMLElement).closest("[data-skip]")) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = {
      x: event.clientX,
      y: event.clientY,
      pointerId: event.pointerId,
      locked: false,
    };
    moved.current = false;
    setDragging(true);
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (drag.current.pointerId !== event.pointerId) return;
    const dx = event.clientX - drag.current.x;
    const dy = event.clientY - drag.current.y;
    if (!drag.current.locked) {
      if (Math.abs(dy) > 18 && Math.abs(dy) > Math.abs(dx)) {
        drag.current.pointerId = -1;
        setDragging(false);
        setOffset(0);
        return;
      }
      if (Math.abs(dx) < 8) return;
      drag.current.locked = true;
    }
    moved.current = true;
    setOffset(Math.min(16, dx));
  };

  const endDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (drag.current.pointerId !== event.pointerId) return;
    const dx = event.clientX - drag.current.x;
    drag.current.pointerId = -1;
    setDragging(false);
    if (dx <= -72) {
      beginDiscard();
      return;
    }
    setOffset(0);
  };

  const reduced = prefersReducedMotion();

  return (
    <div className="relative overflow-hidden rounded-[1.4rem]">
      <div className="absolute inset-0 flex items-center justify-end bg-ink px-6 text-base font-bold text-white">
        Skip
      </div>
      <div
        className={`draw-slip relative touch-pan-y bg-white ${opened ? "ring-2 ring-lime-quiet" : ""}`}
        style={{
          transform: `translateX(${offset}px)`,
          transition: dragging || reduced ? "none" : "transform 160ms ease",
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onDragStart={(event) => event.preventDefault()}
        onKeyDown={(event) => {
          if (event.key === "ArrowLeft") {
            event.preventDefault();
            beginDiscard();
          }
        }}
      >
        <button
          type="button"
          data-skip
          onClick={(event) => {
            event.stopPropagation();
            beginDiscard();
          }}
          className="absolute right-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-full border border-border bg-white text-lg font-bold leading-none text-ink"
          aria-label={`Skip ${card.name}`}
        >
          ✕
        </button>
        <button
          type="button"
          id={`draw-open-${card.id}`}
          onClick={() => {
            if (moved.current) {
              moved.current = false;
              return;
            }
            onOpen(card.id);
          }}
          className="block w-full text-left"
          aria-expanded={opened}
          aria-label={`See ${card.name}`}
        >
          {showPhoto && card.photoName ? (
            <div className="relative h-36 w-full bg-bg-soft">
              <Image
                src={placePhotoSrc(card.photoName)}
                alt=""
                fill
                unoptimized
                draggable={false}
                sizes="100vw"
                className="pointer-events-none object-cover"
                onError={() => setPhotoFailed(true)}
              />
            </div>
          ) : null}
          <div className="px-4 py-3 pr-12">
            <p className="font-display text-2xl font-bold leading-tight text-ink">
              {card.name}
            </p>
            {line ? (
              <p className="mt-1 text-sm text-ink-muted">{line}</p>
            ) : null}
          </div>
        </button>
      </div>
    </div>
  );
}
