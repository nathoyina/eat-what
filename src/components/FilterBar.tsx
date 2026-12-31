"use client";

import { FILTER_CUISINES, FILTER_PRICES } from "@/lib/cuisine-types";
import {
  quietChipIdle,
  quietChipSelected,
  quietChipWalkSelected,
  quietPrimaryCta,
} from "@/lib/quiet-ui";
import {
  FILTER_FOOD_KINDS,
  filtersComplete,
  WALK_RADIUS_OPTIONS,
  type Filters,
  type Reach,
  type WalkRadius,
} from "@/lib/types";
import type { ReactNode } from "react";

type Props = {
  filters: Filters;
  onChange: (filters: Filters) => void;
  loading?: boolean;
  canSearch: boolean;
  onSearch: () => void;
};

const REACH_OPTIONS: { id: Reach; label: string }[] = [
  { id: "walk", label: "Walk" },
  { id: "short", label: "Short ride" },
  { id: "anywhere", label: "Anywhere" },
];

function setReach(filters: Filters, reach: Reach): Filters {
  if (reach === "walk") {
    return { ...filters, reach, walkRadius: filters.walkRadius ?? "500" };
  }
  return { ...filters, reach, walkRadius: null };
}

function setWalkRadius(filters: Filters, walkRadius: WalkRadius): Filters {
  return { ...filters, reach: "walk", walkRadius };
}

function ChipRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-2">
      <p className="px-4 text-xs font-extrabold uppercase tracking-wider text-ink-muted">{label}</p>
      <div className="no-scrollbar flex gap-2 overflow-x-auto px-4 pb-1">{children}</div>
    </div>
  );
}

export function FilterBar({ filters, onChange, loading, canSearch, onSearch }: Props) {
  const ready = filtersComplete(filters);
  const chip = (on: boolean) => `${on ? quietChipSelected : quietChipIdle} shrink-0`;

  return (
    <section className="-mx-4 space-y-4">
      <ChipRow label="What">
        {FILTER_FOOD_KINDS.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChange({ ...filters, kind: opt.id })}
            className={chip(filters.kind === opt.id)}
          >
            {opt.label}
          </button>
        ))}
      </ChipRow>

      <ChipRow label="How far">
        {REACH_OPTIONS.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChange(setReach(filters, opt.id))}
            className={chip(filters.reach === opt.id)}
          >
            {opt.label}
          </button>
        ))}
        {filters.reach === "walk"
          ? WALK_RADIUS_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChange(setWalkRadius(filters, opt.id))}
                className={`shrink-0 ${
                  filters.walkRadius === opt.id ? quietChipWalkSelected : quietChipIdle
                }`}
              >
                {opt.label}
              </button>
            ))
          : null}
      </ChipRow>

      <ChipRow label="Budget">
        {FILTER_PRICES.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChange({ ...filters, price: opt.id })}
            className={chip(filters.price === opt.id)}
          >
            {opt.label}
          </button>
        ))}
      </ChipRow>

      {filters.kind === "meal" || filters.kind == null ? (
        <ChipRow label="Cuisine">
          <button
            type="button"
            onClick={() => onChange({ ...filters, cuisines: ["any"] })}
            className={chip(Boolean(filters.cuisines?.includes("any")))}
          >
            Any
          </button>
          {FILTER_CUISINES.map((cuisine) => {
            const selected = filters.cuisines ?? [];
            const on = !selected.includes("any") && selected.includes(cuisine);
            return (
              <button
                key={cuisine}
                type="button"
                onClick={() => {
                  const withoutAny = selected.filter((c) => c !== "any");
                  const next = withoutAny.includes(cuisine)
                    ? withoutAny.filter((c) => c !== cuisine)
                    : [...withoutAny, cuisine];
                  onChange({ ...filters, cuisines: next.length > 0 ? next : null });
                }}
                className={chip(on)}
              >
                {cuisine}
              </button>
            );
          })}
        </ChipRow>
      ) : null}

      <div className="px-4 pt-1">
        <button
          type="button"
          onClick={onSearch}
          disabled={!canSearch || !ready || loading}
          className={quietPrimaryCta}
        >
          {loading ? "Finding spots…" : "Find spots"}
        </button>
      </div>
    </section>
  );
}
