"use client";

import { Puffy } from "@/components/Puffy";
import { spinRevealDelay } from "@/lib/spin-draw";
import { quietPrimaryCtaCompact } from "@/lib/quiet-ui";
import { useEffect, useRef } from "react";

type Props = {
  spinId: number;
  onDone: () => void;
};

const CHASE = [
  { delay: "0s", puff: "h-14 w-14" },
  { delay: "-0.43s", puff: "h-12 w-12" },
  { delay: "-0.86s", puff: "h-11 w-11" },
] as const;

/**
 * Names stay off the screen. The hand was chosen before this mounts.
 * `prefers-reduced-motion` reveals immediately and the CSS kills the motion.
 */
export function PuffSpin({ spinId, onDone }: Props) {
  const onDoneRef = useRef(onDone);

  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const ms = spinRevealDelay(reduced);
    if (ms === 0) {
      onDoneRef.current();
      return;
    }
    const timeout = window.setTimeout(() => onDoneRef.current(), ms);
    return () => window.clearTimeout(timeout);
  }, [spinId]);

  return (
    <div className="flex flex-col items-center gap-4">
      <p className="sr-only" role="status">
        Shuffling three spots
      </p>
      <div className="relative h-56 w-full max-w-sm" aria-hidden>
        {CHASE.map((item, index) => (
          <div
            key={index}
            className="puff-chase absolute left-1/2 top-1/2"
            style={{ animationDelay: item.delay }}
          >
            <Puffy mood="happy" className={item.puff} />
          </div>
        ))}
        <div className="puff-bob absolute left-1/2 top-1/2 -ml-16 -mt-16">
          <Puffy mood="happy" className="h-32 w-32" />
        </div>
      </div>
      <p className="text-sm font-semibold text-ink-muted">Shuffling the plate…</p>
      <button type="button" disabled className={quietPrimaryCtaCompact}>
        Spinning…
      </button>
    </div>
  );
}
