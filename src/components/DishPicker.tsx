"use client";

import { DISHES } from "@/lib/dishes";

type Props = {
  value: string[];
  onChange: (next: string[]) => void;
};

export function DishPicker({ value, onChange }: Props) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="What is it famous for?">
      {DISHES.map((dish) => {
        const on = value.includes(dish.id);
        return (
          <button
            key={dish.id}
            type="button"
            aria-pressed={on}
            onClick={() =>
              onChange(
                on ? value.filter((id) => id !== dish.id) : [...value, dish.id],
              )
            }
            className={`rounded-full px-3 py-1.5 text-sm font-bold transition active:scale-95 ${
              on ? "bg-ink text-white" : "bg-white text-ink ring-1 ring-border"
            }`}
          >
            <span aria-hidden>{dish.emoji}</span> {dish.short}
          </button>
        );
      })}
    </div>
  );
}
