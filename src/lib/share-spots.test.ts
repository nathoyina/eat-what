import { describe, expect, it } from "vitest";
import {
  decodeShareList,
  encodeShareList,
  SHARE_MAX_SPOTS,
  shareableSpots,
  shareListFromHash,
  sharedSpotToSaved,
} from "./share-spots";

const katong = {
  placeId: "ChIJlaksa123",
  name: "328 Katong Laksa",
  address: "51 E Coast Rd, Singapore",
  dishes: ["laksa"],
  note: "Order the large — cockles shiok",
};

describe("share links", () => {
  it("round-trips a list with dish tags, notes and non-ASCII names", () => {
    const encoded = encodeShareList({
      title: "Best laksa 🌶️",
      spots: [katong, { placeId: "ChIJchicken9", name: "天天海南鸡饭", dishes: [] }],
    });
    expect(encoded).toMatch(/^[A-Za-z0-9_-]+$/);
    const decoded = decodeShareList(encoded);
    expect(decoded?.title).toBe("Best laksa 🌶️");
    expect(decoded?.spots).toHaveLength(2);
    expect(decoded?.spots[0]).toEqual(katong);
    expect(decoded?.spots[1]?.name).toBe("天天海南鸡饭");
  });

  it("rejects tampered, empty, or oversized payloads", () => {
    expect(decodeShareList(null)).toBeNull();
    expect(decodeShareList("!!!")).toBeNull();
    expect(decodeShareList("aGVsbG8")).toBeNull();
    expect(decodeShareList("x".repeat(9000))).toBeNull();
    expect(encodeShareList({ title: "Empty", spots: [] })).toBeNull();
    const badId = encodeShareList({
      title: "x",
      spots: [{ placeId: "<script>", name: "Bad", dishes: [] }],
    });
    expect(badId).toBeNull();
  });

  it("drops unknown dish ids and caps the list size", () => {
    const spots = Array.from({ length: SHARE_MAX_SPOTS + 5 }, (_, i) => ({
      placeId: `ChIJplace${i}`,
      name: `Spot ${i}`,
      dishes: ["laksa", "made-up"],
    }));
    const decoded = decodeShareList(encodeShareList({ title: "Many", spots }));
    expect(decoded?.spots).toHaveLength(SHARE_MAX_SPOTS);
    expect(decoded?.spots[0]?.dishes).toEqual(["laksa"]);
  });

  it("reads the fragment and skips spots without a place id", () => {
    expect(shareListFromHash("#l=abc")).toBe("abc");
    expect(shareListFromHash("")).toBeNull();
    expect(
      shareableSpots([
        {
          id: "local-only",
          name: "Hand typed",
          cuisine: "Food",
          address: "",
          googleMapsQuery: "Hand typed",
          savedAt: "",
        },
        {
          id: "ChIJok1234",
          placeId: "ChIJok1234",
          name: "Real",
          cuisine: "Food",
          address: "SG",
          googleMapsQuery: "Real",
          savedAt: "",
          dishes: ["satay"],
        },
      ]).map((s) => s.placeId),
    ).toEqual(["ChIJok1234"]);
  });

  it("turns a shared spot into a saved spot, preferring live details", () => {
    const saved = sharedSpotToSaved(katong, { name: "328 Katong Laksa (live)", rating: 4.4 });
    expect(saved.id).toBe(katong.placeId);
    expect(saved.name).toBe("328 Katong Laksa (live)");
    expect(saved.rating).toBe(4.4);
    expect(saved.dishes).toEqual(["laksa"]);
    expect(saved.note).toBe(katong.note);
  });
});
