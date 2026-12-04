"use client";

import { Puffy } from "@/components/Puffy";
import { spinRevealDelay } from "@/lib/spin-draw";
import { useEffect, useRef } from "react";

type Props = {
  spinId: number;
  onDone: () => void;
};

/**
 * Names stay off the screen. The hand was chosen before this mounts.
 * Reduced motion skips the wobble and reveals the same hand immediately.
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
    <div className="flex flex-col items-center gap-3 py-4">
      <p className="sr-only" role="status">
        Puffy is picking
      </p>
      <div className="puff-wobble" aria-hidden>
        <Puffy mood="happy" className="h-40 w-40" />
      </div>
      <p className="text-base font-semibold text-ink">Puffy is picking…</p>
    </div>
  );
}
