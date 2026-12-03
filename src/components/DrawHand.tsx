"use client";

import { Puffy } from "@/components/Puffy";
import { quietChipIdle } from "@/lib/quiet-ui";
import { useEffect, useRef, useState, type PointerEvent } from "react";

export type DrawCardModel = {
  id: string;
  name: string;
  cuisine: string;
};

type Props = {
  cards: DrawCardModel[];
  openedId: string | null;
  onOpen: (id: string) => void;
  onDiscard: (id: string) => void;
};

const TILTS = [-1.6, 1.4, -0.6];

export function DrawHand({ cards, openedId, onOpen, onDiscard }: Props) {
  return (
    <ul className="flex flex-col gap-4 sm:flex-row sm:items-stretch">
      {cards.map((card, index) => (
        <li key={card.id} className="min-w-0 sm:flex-1">
          <DrawSlip
            card={card}
            tilt={TILTS[index] ?? 0}
            opened={openedId === card.id}
            onOpen={onOpen}
            onDiscard={onDiscard}
          />
        </li>
      ))}
    </ul>
  );
}

function DrawSlip({
  card,
  tilt,
  opened,
  onOpen,
  onDiscard,
}: {
  card: DrawCardModel;
  tilt: number;
  opened: boolean;
  onOpen: (id: string) => void;
  onDiscard: (id: string) => void;
}) {
  const [offset, setOffset] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const moved = useRef(false);
  const leavingRef = useRef(false);
  const drag = useRef({ x: 0, y: 0, pointerId: -1, locked: false });
  const timer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current != null) window.clearTimeout(timer.current);
    };
  }, []);

  const beginDiscard = () => {
    if (leavingRef.current) return;
    leavingRef.current = true;
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      onDiscard(card.id);
      return;
    }
    setLeaving(true);
    setOffset(-440);
    timer.current = window.setTimeout(() => onDiscard(card.id), 190);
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
    setOffset(Math.min(28, dx));
  };

  const endDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (drag.current.pointerId !== event.pointerId) return;
    const dx = event.clientX - drag.current.x;
    drag.current.pointerId = -1;
    setDragging(false);
    if (dx <= -88) {
      beginDiscard();
      return;
    }
    setOffset(0);
  };

  const rotation = leaving ? -8 : tilt;

  return (
    <div
      className={`touch-pan-y select-none rounded-[1.6rem] border-2 bg-white shadow-[4px_4px_0_#1c1917] ${
        opened ? "border-lime-quiet" : "border-ink"
      }`}
      style={{
        transform: `translateX(${offset}px) rotate(${rotation}deg)`,
        transition: dragging ? "none" : "transform 180ms ease",
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") {
          event.preventDefault();
          beginDiscard();
        }
      }}
    >
      <div className="flex items-start justify-between gap-2 px-4 pt-4">
        <Puffy mood="happy" className="h-11 w-11 shrink-0" />
        <button
          type="button"
          data-skip
          onClick={(event) => {
            event.stopPropagation();
            beginDiscard();
          }}
          className={quietChipIdle}
          aria-label={`Skip ${card.name}`}
        >
          Skip
        </button>
      </div>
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
        className="block w-full px-4 pb-4 pt-2 text-left"
        aria-expanded={opened}
        aria-label={`See ${card.name}`}
      >
        <p className="font-display text-2xl font-bold leading-tight text-ink">
          {card.name}
        </p>
        {card.cuisine ? (
          <p className="mt-1 text-sm text-ink-muted">{card.cuisine}</p>
        ) : null}
        <p className="mt-3 text-xs font-semibold text-ink">
          {opened ? "On the table" : "Tap for the map"}
        </p>
      </button>
    </div>
  );
}
