"use client";

import { Puffy } from "@/components/Puffy";
import { isCardSpin } from "@/lib/spin-version";

type Props = {
  onStart: () => void;
};

export function LandingHero({ onStart }: Props) {
  const cards = isCardSpin();
  return (
    <div className="relative isolate overflow-hidden bg-white">
      <div className="mx-auto max-w-5xl px-5 pb-8 pt-8 md:px-8 md:pb-10 md:pt-12">
        <div className="relative md:min-h-[26rem]">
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
              {cards
                ? "A curry puff picks three."
                : "A curry puff picks your makan."}
            </p>
            <p className="mt-4 max-w-md text-base leading-relaxed text-ink-muted sm:text-lg">
              {cards
                ? "Choose a neighbourhood. We pick three spots. Swipe left on the ones you don't want."
                : "Choose a neighbourhood. We check live Google Maps spots, then spin one real place. Open it in Maps, or spin again if the table says no."}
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

          <div className="relative mt-8 md:absolute md:right-0 md:top-0 md:mt-0 md:w-[280px]">
            <div className="relative ml-6 max-w-[15rem] -rotate-2 rounded-[1.4rem] border-2 border-ink bg-white px-4 py-3 text-sm font-bold leading-snug text-ink shadow-[3px_3px_0_#1c1917]">
              {cards ? "You can still say no." : "Hungry already? Give me a spin."}
              <span
                className="absolute -bottom-2 left-8 h-4 w-4 rotate-45 border-b-2 border-r-2 border-ink bg-white"
                aria-hidden
              />
            </div>
            <div className="puff-bob mx-auto mt-2 w-52 sm:w-60">
              <Puffy mood="happy" className="mx-auto h-52 w-52 sm:h-60 sm:w-60" />
            </div>
            <p className="mx-auto mt-3 w-fit -rotate-2 rounded-full bg-ink px-4 py-2 text-sm font-bold text-white md:absolute md:bottom-2 md:left-0 md:mx-0 md:mt-0 md:-rotate-6">
              Confirm can eat!
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
