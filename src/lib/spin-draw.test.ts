import { describe, expect, it } from "vitest";
import { mulberry32 } from "./random";
import {
  discardDrawCard,
  pickSpinDraw,
  SPIN_DRAW_COUNT,
  SPIN_REVEAL_MS,
  spinRevealDelay,
} from "./spin-draw";

function spots(ids: string[]) {
  return ids.map((id) => ({ id, name: id }));
}

describe("pickSpinDraw", () => {
  const pool = spots(["a", "b", "c", "d", "e", "f"]);

  it("picks three distinct places, and the same seed picks the same hand", () => {
    const first = pickSpinDraw(pool, { random: mulberry32(21) });
    const second = pickSpinDraw(pool, { random: mulberry32(21) });
    expect(first.map((spot) => spot.id)).toEqual(second.map((spot) => spot.id));
    expect(first).toHaveLength(SPIN_DRAW_COUNT);
    expect(new Set(first.map((spot) => spot.id)).size).toBe(SPIN_DRAW_COUNT);
    for (const spot of first) {
      expect(pool.map((item) => item.id)).toContain(spot.id);
    }
  });

  it("is uniform enough that every place shows up in the hand", () => {
    const rng = mulberry32(99);
    const trials = 4000;
    const counts = new Map(pool.map((spot) => [spot.id, 0]));
    for (let i = 0; i < trials; i++) {
      const draw = pickSpinDraw(pool, { random: rng });
      expect(new Set(draw.map((spot) => spot.id)).size).toBe(3);
      for (const spot of draw) {
        counts.set(spot.id, (counts.get(spot.id) ?? 0) + 1);
      }
    }
    const expected = (trials * SPIN_DRAW_COUNT) / pool.length;
    for (const count of counts.values()) {
      expect(count).toBeGreaterThan(expected * 0.8);
      expect(count).toBeLessThan(expected * 1.2);
    }
  });

  it("samples past the old ten-name shortlist", () => {
    const wide = Array.from({ length: 30 }, (_, i) => ({ id: `p${i}` }));
    const rng = mulberry32(5);
    const trials = 800;
    let sawTail = 0;
    for (let i = 0; i < trials; i++) {
      const draw = pickSpinDraw(wide, { random: rng });
      if (draw.some((spot) => Number(spot.id.slice(1)) >= 10)) sawTail++;
    }
    expect(sawTail).toBeGreaterThan(trials * 0.8);
  });

  it("returns as many spots as exist when the pool has fewer than three", () => {
    const two = spots(["near", "far"]);
    const drawn = pickSpinDraw(two, { random: mulberry32(2) });
    expect(drawn.map((spot) => spot.id).sort()).toEqual(["far", "near"]);
    expect(pickSpinDraw(spots(["only"]))).toEqual([{ id: "only", name: "only" }]);
    expect(pickSpinDraw([])).toEqual([]);
    expect(pickSpinDraw(two, { excludeIds: ["near", "far"] })).toHaveLength(2);
  });

  it("does not bring back the places just shown when the pool can spare three new ones", () => {
    const wide = spots(["a", "b", "c", "d", "e", "f", "g", "h", "i"]);
    const rng = mulberry32(11);
    for (let i = 0; i < 40; i++) {
      const shown = pickSpinDraw(wide, { random: rng });
      const again = pickSpinDraw(wide, {
        random: rng,
        excludeIds: shown.map((spot) => spot.id),
      });
      expect(again).toHaveLength(3);
      const shownIds = new Set(shown.map((spot) => spot.id));
      for (const spot of again) {
        expect(shownIds.has(spot.id)).toBe(false);
      }
    }
  });

  it("keeps every unseen spot when a full fresh hand is impossible", () => {
    const five = spots(["a", "b", "c", "d", "e"]);
    const shown = ["a", "b", "c"];
    for (let seed = 1; seed <= 40; seed++) {
      const next = pickSpinDraw(five, {
        excludeIds: shown,
        random: mulberry32(seed),
      });
      const ids = next.map((spot) => spot.id);
      expect(ids).toHaveLength(3);
      expect(new Set(ids).size).toBe(3);
      expect(ids).toContain("d");
      expect(ids).toContain("e");
    }
  });

  it("still fills a hand of three when the whole pool was just shown", () => {
    const three = spots(["a", "b", "c"]);
    const again = pickSpinDraw(three, {
      excludeIds: ["a", "b", "c"],
      random: mulberry32(4),
    });
    expect(again.map((spot) => spot.id).sort()).toEqual(["a", "b", "c"]);
  });
});

describe("discardDrawCard", () => {
  const cards = spots(["a", "b", "c"]);

  it("removes the discarded card and leaves the others in order", () => {
    expect(discardDrawCard(cards, "b").map((spot) => spot.id)).toEqual([
      "a",
      "c",
    ]);
    expect(discardDrawCard(cards, "a").map((spot) => spot.id)).toEqual([
      "b",
      "c",
    ]);
    expect(cards.map((spot) => spot.id)).toEqual(["a", "b", "c"]);
  });

  it("leaves the hand alone when the id is not on the table", () => {
    expect(discardDrawCard(cards, "nope")).toEqual(cards);
  });
});

describe("spinRevealDelay", () => {
  it("waits out the shuffle, and skips the wait when motion is reduced", () => {
    expect(spinRevealDelay(false)).toBe(SPIN_REVEAL_MS);
    expect(SPIN_REVEAL_MS).toBeGreaterThanOrEqual(2000);
    expect(SPIN_REVEAL_MS).toBeLessThanOrEqual(3000);
    expect(spinRevealDelay(true)).toBe(0);
  });
});
