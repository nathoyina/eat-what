"use client";

import { Puffy } from "@/components/Puffy";
import { areas } from "@/lib/restaurants";

type Props = {
  onStart: () => void;
};

export function LandingHero({ onStart }: Props) {
  return (
    <div className="relative isolate min-h-[calc(100dvh-57px)] overflow-hidden bg-white">
      <div
        className="pointer-events-none absolute left-[8%] top-16 h-3 w-3 rounded-full bg-[#F6C453]"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute left-[18%] top-40 h-2 w-2 rounded-full bg-[#E39B2E]"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute bottom-24 right-[12%] h-2.5 w-2.5 rounded-full bg-[#F6C453]"
        aria-hidden
      />

      <div className="mx-auto max-w-5xl px-5 pb-16 pt-8 md:px-8 md:pt-12">
        <div className="relative md:min-h-[540px]">
          <div className="max-w-xl">
            <p className="inline-flex items-center gap-2 rounded-full border border-border bg-white px-3 py-1.5 text-xs font-bold uppercase tracking-[0.14em] text-ink">
              <span className="h-2 w-2 rounded-full bg-ink" aria-hidden />
              Still deciding?
            </p>
            <h1 className="mt-5 font-display text-6xl font-bold leading-[0.92] tracking-[-0.03em] text-ink sm:text-7xl lg:text-8xl">
              Eat What?
            </h1>
            <svg
              viewBox="0 0 220 18"
              className="mt-2 h-4 w-44 text-[#E0A43A]"
              aria-hidden
            >
              <path
                d="M2 11C28 3 46 16 74 8s52-8 78 2 46 6 66-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
              />
            </svg>
            <p className="mt-5 max-w-md font-display text-2xl font-semibold leading-snug text-ink sm:text-3xl">
              A curry puff picks your makan.
            </p>
            <p className="mt-4 max-w-md text-base leading-relaxed text-ink-muted sm:text-lg">
              Choose a neighbourhood. We check live Google Maps spots, then
              spin one real place. Open it in Maps, or spin again if the table
              says no.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={onStart}
                className="group inline-flex items-center gap-3 rounded-full bg-lime-quiet px-7 py-3.5 text-lg font-bold text-ink transition hover:brightness-95"
              >
                Find my makan
                <span
                  className="text-xl transition-transform group-hover:translate-x-1"
                  aria-hidden
                >
                  →
                </span>
              </button>
              <span className="text-sm font-semibold text-ink-muted">
                No signup.
              </span>
            </div>
          </div>

          <div className="relative mt-10 md:absolute md:right-0 md:top-2 md:mt-0 md:w-[320px]">
            <div className="relative ml-6 max-w-[15rem] -rotate-2 rounded-[1.4rem] border-2 border-ink bg-white px-4 py-3 text-sm font-bold leading-snug text-ink shadow-[3px_3px_0_#1c1917]">
              Hungry already? Give me a spin.
              <span
                className="absolute -bottom-2 left-8 h-4 w-4 rotate-45 border-b-2 border-r-2 border-ink bg-white"
                aria-hidden
              />
            </div>
            <div className="puff-bob mt-2 w-56 sm:w-64">
              <Puffy mood="happy" className="h-56 w-56 sm:h-64 sm:w-64" />
            </div>
            <p className="absolute bottom-6 left-0 -rotate-6 rounded-full bg-ink px-4 py-2 text-sm font-bold text-white">
              Confirm can eat!
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-end gap-x-8 gap-y-4 border-t border-dashed border-ink/20 pt-5 md:mt-2">
          <p className="font-display leading-none text-ink">
            <span className="text-3xl font-bold">{areas.length}</span>
            <span className="mt-1 block font-sans text-xs font-semibold text-ink-muted">
              neighbourhoods
            </span>
          </p>
          <p className="-rotate-1 border-b-2 border-dashed border-ink/30 pb-1 text-sm font-semibold text-ink">
            Live Google spots, not a made-up list
          </p>
          <p className="rotate-1 rounded-full bg-ink px-3 py-1.5 text-sm font-bold text-white">
            One spin, then you go
          </p>
        </div>
      </div>
    </div>
  );
}
