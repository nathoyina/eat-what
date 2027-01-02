import { describe, expect, it } from "vitest";
import { mulberry32 } from "./random";
import {
  landingOffset,
  nextWheelRotation,
  pickWheelWinner,
  sliceAtRotation,
  wheelLabel,
  WHEEL_TURNS,
} from "./wheel";

const pool = ["a", "b", "c", "d", "e"].map((id) => ({ id }));

describe("pickWheelWinner", () => {
  it("picks from the pool and skips the last winner when it can", () => {
    const random = mulberry32(7);
    for (let i = 0; i < 50; i++) {
      const pick = pickWheelWinner(pool, { excludeId: "c", random });
      expect(pick).not.toBeNull();
      expect(pool[pick!.index]?.id).toBe(pick!.winner.id);
      expect(pick!.winner.id).not.toBe("c");
    }
  });

  it("alternates a two-spot pool and handles empty pools", () => {
    const two = pool.slice(0, 2);
    expect(pickWheelWinner(two, { excludeId: "a", random: () => 0.9 })?.winner.id).toBe("b");
    expect(pickWheelWinner([])).toBeNull();
  });

  it("never repeats the last winner across respins when the pool has another spot", () => {
    const random = mulberry32(11);
    let lastId: string | null = null;
    for (let i = 0; i < 40; i++) {
      const pick: { winner: { id: string }; index: number } | null =
        pickWheelWinner(pool, { excludeId: lastId, random });
      expect(pick).not.toBeNull();
      if (!pick) throw new Error("expected a winner");
      if (lastId) expect(pick.winner.id).not.toBe(lastId);
      lastId = pick.winner.id;
    }
  });
});

describe("wheel rotation", () => {
  it("lands the picked slice under the pointer from any starting rotation", () => {
    for (const count of [2, 3, 5, 8]) {
      for (let index = 0; index < count; index++) {
        for (const current of [0, 37, 359, 1234.5, 9999]) {
          for (const offset of [0.3, 0.5, 0.7]) {
            const next = nextWheelRotation({ current, count, index, offset });
            expect(next).toBeGreaterThanOrEqual(current + WHEEL_TURNS * 360);
            expect(sliceAtRotation(next, count)).toBe(index);
          }
        }
      }
    }
  });

  it("keeps respins turning forward", () => {
    let rotation = 0;
    const seen: number[] = [];
    for (const index of [3, 0, 7, 7, 1]) {
      rotation = nextWheelRotation({ current: rotation, count: 8, index });
      seen.push(rotation);
      expect(sliceAtRotation(rotation, 8)).toBe(index);
    }
    for (let i = 1; i < seen.length; i++) {
      expect(seen[i]!).toBeGreaterThan(seen[i - 1]! + 360);
    }
  });

  it("keeps the landing point away from slice edges", () => {
    const random = mulberry32(3);
    for (let i = 0; i < 100; i++) {
      const o = landingOffset(random);
      expect(o).toBeGreaterThanOrEqual(0.3);
      expect(o).toBeLessThanOrEqual(0.7);
    }
  });
});

describe("wheelLabel", () => {
  it("shortens long names at a word boundary", () => {
    expect(wheelLabel("Laksa")).toBe("Laksa");
    expect(wheelLabel("Tian Tian Hainanese Chicken Rice")).toBe("Tian Tian…");
    expect(wheelLabel("Laksa", 18)).toBe("Laksa");
    expect(wheelLabel("Supercalifragilisticexpialidocious")).toBe("Supercalifragilis…");
  });
});
