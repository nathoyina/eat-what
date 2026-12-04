"use client";

import { DrawHand } from "@/components/DrawHand";
import { PuffSpin } from "@/components/PuffSpin";
import { Puffy } from "@/components/Puffy";
import { quietPrimaryCtaCompact } from "@/lib/quiet-ui";
import type { Restaurant } from "@/lib/types";

type Phase = "idle" | "spinning" | "revealed";

type Props = {
  phase: Phase;
  poolCount: number;
  cards: Restaurant[];
  walkById: Record<string, string | null>;
  openedId: string | null;
  spinId: number;
  canWiden: boolean;
  onSpin: () => void;
  onReveal: () => void;
  onOpen: (id: string) => void;
  onDiscard: (id: string) => void;
  onWidenReach: () => void;
};

export function CardTable({
  phase,
  poolCount,
  cards,
  walkById,
  openedId,
  spinId,
  canWiden,
  onSpin,
  onReveal,
  onOpen,
  onDiscard,
  onWidenReach,
}: Props) {
  const canSpin = poolCount >= 3;

  return (
    <div className="space-y-4">
      {canSpin && phase === "idle" ? (
        <div className="flex flex-col items-center gap-4 py-2">
          <div className="puff-bob">
            <Puffy mood="happy" className="h-36 w-36" />
          </div>
          <button type="button" onClick={onSpin} className={quietPrimaryCtaCompact}>
            Spin
          </button>
        </div>
      ) : null}

      {phase === "spinning" ? <PuffSpin spinId={spinId} onDone={onReveal} /> : null}

      {phase === "revealed" && cards.length > 0 ? (
        <div className="space-y-3">
          <p className="text-center text-sm font-semibold text-ink-muted">
            Swipe left to skip · Tap to see it
          </p>
          <DrawHand
            cards={cards.map((spot) => ({
              id: spot.id,
              name: spot.name,
              cuisine: spot.cuisine,
              rating: spot.rating,
              openNow: spot.openNow,
              photoName: spot.photoName,
              walkLabel: walkById[spot.id] ?? null,
            }))}
            openedId={openedId}
            onOpen={onOpen}
            onDiscard={onDiscard}
          />
        </div>
      ) : null}

      {phase === "revealed" && cards.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-4 text-center">
          <Puffy mood="sad" className="h-32 w-32" />
          <p className="font-display text-xl font-bold text-ink">
            Puffy is out of picks
          </p>
          <button type="button" onClick={onSpin} className={quietPrimaryCtaCompact}>
            Spin again
          </button>
          <button
            type="button"
            onClick={onWidenReach}
            disabled={!canWiden}
            className="text-sm font-semibold text-ink underline-offset-2 hover:underline disabled:cursor-not-allowed disabled:opacity-40"
          >
            Widen reach
          </button>
        </div>
      ) : null}
    </div>
  );
}
