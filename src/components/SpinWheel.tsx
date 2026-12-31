"use client";

import type { Restaurant } from "@/lib/types";
import {
  landingOffset,
  nextWheelRotation,
  sliceAtRotation,
  WHEEL_SPIN_MS,
  wheelLabel,
} from "@/lib/wheel";
import { quietPrimaryCtaCompact } from "@/lib/quiet-ui";
import { useEffect, useRef, useState } from "react";

const SLICE_COLOURS = [
  "var(--wheel-1)",
  "var(--wheel-2)",
  "var(--wheel-3)",
  "var(--wheel-4)",
  "var(--wheel-5)",
  "var(--wheel-6)",
  "var(--wheel-2)",
  "var(--wheel-5)",
];
const LIGHT_TEXT = new Set([0]);

type Props = {
  candidates: Restaurant[];
  spinning: boolean;
  targetIndex: number | null;
  /** Increments on every spin so a repeat index still turns forward. */
  spinId: number;
  onSpinEnd: (winner: Restaurant) => void;
  onSpinRequest: () => void;
  disabled?: boolean;
};

const SIZE = 320;
const R = 150;
const C = SIZE / 2;

function point(angleDeg: number, radius: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return [C + radius * Math.cos(rad), C + radius * Math.sin(rad)] as const;
}

function slicePath(index: number, count: number) {
  const slice = 360 / count;
  const [x1, y1] = point(index * slice, R);
  const [x2, y2] = point((index + 1) * slice, R);
  // Two half-circles: a single 360° arc would collapse to nothing.
  if (count === 2) {
    return `M ${C} ${C} L ${x1} ${y1} A ${R} ${R} 0 0 1 ${x2} ${y2} Z`;
  }
  const large = slice > 180 ? 1 : 0;
  return `M ${C} ${C} L ${x1} ${y1} A ${R} ${R} 0 ${large} 1 ${x2} ${y2} Z`;
}

/** Two short lines, split near the middle, so names stay readable on a slice. */
function labelLines(name: string, max: number): string[] {
  const short = wheelLabel(name, max * 2);
  if (short.length <= max) return [short];
  const words = short.split(" ");
  let best = 1;
  let bestDiff = Infinity;
  for (let i = 1; i < words.length; i++) {
    const left = words.slice(0, i).join(" ").length;
    const right = words.slice(i).join(" ").length;
    const diff = Math.abs(left - right);
    if (diff < bestDiff) {
      bestDiff = diff;
      best = i;
    }
  }
  return [words.slice(0, best).join(" "), wheelLabel(words.slice(best).join(" "), max + 2)];
}

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export function SpinWheel({
  candidates,
  spinning,
  targetIndex,
  spinId,
  onSpinEnd,
  onSpinRequest,
  disabled,
}: Props) {
  const n = candidates.length;
  const [rotation, setRotation] = useState(0);
  const [animate, setAnimate] = useState(false);
  const [tick, setTick] = useState(0);
  const rotationRef = useRef(0);
  const handledSpinRef = useRef<number | null>(null);
  const sliceRef = useRef(0);

  useEffect(() => {
    if (!spinning || targetIndex == null || n === 0) return;
    if (handledSpinRef.current === spinId) return;
    handledSpinRef.current = spinId;
    const reduced = prefersReducedMotion();
    const next = nextWheelRotation({
      current: rotationRef.current,
      count: n,
      index: targetIndex,
      offset: landingOffset(),
      turns: reduced ? 1 : undefined,
    });
    rotationRef.current = next;
    sliceRef.current = sliceAtRotation(next, n);
    setAnimate(!reduced);
    setRotation(next);
    const timeout = window.setTimeout(
      () => {
        const chosen = candidates[targetIndex];
        if (chosen) onSpinEnd(chosen);
      },
      reduced ? 0 : WHEEL_SPIN_MS,
    );
    return () => window.clearTimeout(timeout);
  }, [spinning, targetIndex, spinId, n, candidates, onSpinEnd]);

  // Nudge the pointer each time a new slice passes under it.
  useEffect(() => {
    if (!animate) return;
    let frame = 0;
    const start = performance.now();
    let last = sliceAtRotation(rotation, n);
    const step = (now: number) => {
      // We cannot read the animated transform cheaply, so tick on a cadence
      // that slows with the wheel instead.
      const t = Math.min(1, (now - start) / WHEEL_SPIN_MS);
      const eased = 1 - Math.pow(1 - t, 4);
      const slice = sliceAtRotation(rotation * eased, n);
      if (slice !== last) {
        last = slice;
        setTick((k) => k + 1);
      }
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [animate, rotation, n]);

  const fontSize = n <= 2 ? 15 : n <= 4 ? 13 : n <= 6 ? 11.5 : 10.5;
  const maxChars = n <= 2 ? 14 : n <= 4 ? 12 : 11;

  return (
    <div className="flex flex-col items-center gap-6">
      <div className="relative aspect-square w-full max-w-[21rem]">
        <div
          key={tick}
          className={`absolute left-1/2 top-[-6px] z-20 -ml-4 ${tick ? "pointer-tick" : ""}`}
          aria-hidden
        >
          <svg viewBox="0 0 32 40" className="h-10 w-8 drop-shadow">
            <path d="M16 38 3 10a13 13 0 1 1 26 0Z" fill="var(--ink)" />
            <circle cx="16" cy="12" r="5" fill="var(--kaya)" />
          </svg>
        </div>
        <svg
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          className="h-full w-full drop-shadow-[0_10px_0_rgba(35,26,21,0.08)]"
          role="img"
          aria-label={`Wheel with ${n} spots`}
        >
          <circle cx={C} cy={C} r={R + 8} fill="var(--ink)" />
          <g
            style={{
              transform: `rotate(${rotation}deg)`,
              transformOrigin: "50% 50%",
              transition: animate
                ? `transform ${WHEEL_SPIN_MS}ms cubic-bezier(0.12, 0.75, 0.08, 1)`
                : "none",
            }}
          >
            {candidates.map((spot, i) => {
              const slice = 360 / Math.max(1, n);
              const mid = (i + 0.5) * slice;
              const lines = labelLines(spot.name, maxChars);
              // Horizontal labels stay readable while the wheel turns.
              const [tx, ty] = point(mid, R * (n <= 2 ? 0.62 : 0.68));
              return (
                <g key={spot.id}>
                  <path
                    d={slicePath(i, n)}
                    fill={SLICE_COLOURS[i % SLICE_COLOURS.length]}
                    stroke="var(--ink)"
                    strokeWidth={2}
                  />
                  <text
                    x={tx}
                    y={ty}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fontSize={fontSize}
                    fontWeight={800}
                    fill={LIGHT_TEXT.has(i % SLICE_COLOURS.length) ? "#fff" : "var(--ink)"}
                    stroke={LIGHT_TEXT.has(i % SLICE_COLOURS.length) ? "var(--ink)" : "#fff"}
                    strokeWidth={3}
                    paintOrder="stroke"
                  >
                    {lines.map((line, li) => (
                      <tspan
                        key={li}
                        x={tx}
                        dy={li === 0 ? (lines.length > 1 ? -fontSize * 0.55 : 0) : fontSize * 1.1}
                      >
                        {line}
                      </tspan>
                    ))}
                  </text>
                </g>
              );
            })}
          </g>
          <circle cx={C} cy={C} r={30} fill="#fff" stroke="var(--ink)" strokeWidth={3} />
          <text
            x={C}
            y={C + 1}
            textAnchor="middle"
            dominantBaseline="middle"
            fontSize={22}
            aria-hidden
          >
            🥟
          </text>
        </svg>
        <p className="sr-only" role="status">
          {spinning ? "Spinning the wheel" : ""}
        </p>
      </div>

      <button
        type="button"
        onClick={onSpinRequest}
        disabled={disabled || spinning || n < 2}
        className={quietPrimaryCtaCompact}
      >
        {spinning ? "Spinning…" : "Spin!"}
      </button>
    </div>
  );
}
