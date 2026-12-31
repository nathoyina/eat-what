import { describe, expect, it } from "vitest";
import {
  cleanNote,
  DISHES,
  dishById,
  guessDishIds,
  normaliseDishIds,
} from "./dishes";

describe("dishes", () => {
  it("has unique ids and covers the headline hawker categories", () => {
    const ids = DISHES.map((d) => d.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toEqual(
      expect.arrayContaining(["chicken-rice", "laksa", "prawn-mee"]),
    );
    expect(dishById("laksa")?.label).toBe("Laksa");
    expect(dishById("nope")).toBeNull();
  });

  it("keeps known ids only, in catalogue order", () => {
    expect(normaliseDishIds(["laksa", "fake", "chicken-rice", "laksa"])).toEqual([
      "chicken-rice",
      "laksa",
    ]);
    expect(normaliseDishIds("laksa")).toEqual([]);
  });

  it("guesses dishes from place names", () => {
    expect(guessDishIds("Tian Tian Hainanese Chicken Rice")).toEqual([
      "chicken-rice",
    ]);
    expect(guessDishIds("328 Katong Laksa")).toEqual(["laksa"]);
    expect(guessDishIds("Beach Road Prawn Noodle House")).toEqual(["prawn-mee"]);
    expect(guessDishIds("Some random cafe")).toEqual([]);
  });

  it("trims notes and caps their length", () => {
    expect(cleanNote("  queue   before 11  ")).toBe("queue before 11");
    expect(cleanNote("   ")).toBeUndefined();
    expect(cleanNote("x".repeat(500))?.length).toBe(140);
  });
});
