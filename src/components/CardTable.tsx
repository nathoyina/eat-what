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
  openedId: string | null;
  spinId: number;
  onSpin: () => void;
  onReveal: () => void;
  onOpen: (id: string) => void;
  onDiscard: (id: string) => void;
};

export function CardTable({
  phase,
  poolCount,
  cards,
  openedId,
  spinId,
  onSpin,
  onReveal,
  onOpen,
  onDiscard,
}: Props) {
  const canSpin = poolCount >= 3;
  const pair = poolCount === 2;

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-ink">
          {pair ? "On the table" : "Let the puff pick"}
        </h2>
        <p className="mt-1 text-sm text-ink-muted">
          {pair
            ? "Swipe left to skip a spot. Tap a card for the rating, the walk, and the map."
            : "A short shuffle, then three spots. No names flying past. Swipe left to skip, or tap a card for the map."}
        </p>
      </div>

      {canSpin && phase === "idle" ? (
        <div className="flex flex-col items-center gap-4 py-2">
          <div className="puff-bob">
            <Puffy mood="happy" className="h-36 w-36" />
          </div>
          <p className="text-center text-sm font-semibold text-ink-muted">
            Spin when you&apos;re ready. The puff does the choosing.
          </p>
          <button type="button" onClick={onSpin} className={quietPrimaryCtaCompact}>
            Spin
          </button>
        </div>
      ) : null}

      {phase === "spinning" ? <PuffSpin spinId={spinId} onDone={onReveal} /> : null}

      {phase === "revealed" && cards.length > 0 ? (
        <DrawHand
          cards={cards}
          openedId={openedId}
          onOpen={onOpen}
          onDiscard={onDiscard}
        />
      ) : null}

      {phase === "revealed" && cards.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-2 text-center">
          <Puffy mood="sad" className="h-28 w-28" />
          <p className="font-semibold text-ink">Nothing left on the plate.</p>
          {canSpin ? (
            <button type="button" onClick={onSpin} className={quietPrimaryCtaCompact}>
              Spin again
            </button>
          ) : null}
        </div>
      ) : null}

      {phase === "revealed" && cards.length > 0 && !openedId && canSpin ? (
        <button
          type="button"
          onClick={onSpin}
          className="w-full text-sm font-semibold text-ink-muted underline-offset-2 hover:text-ink hover:underline"
        >
          Spin again
        </button>
      ) : null}
    </div>
  );
}
