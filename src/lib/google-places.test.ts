import { afterEach, describe, expect, it, vi } from "vitest";
import {
  classifyFoodKind,
  fetchNearbyFoodPlaces,
  fetchThinShortlistFallback,
  fetchPlaceDetails,
  isMallPlace,
  isNonEateryPlace,
  placesToRestaurants,
  placesToSpots,
  PLACES_SEARCH_FIELD_MASK,
  searchSpotsToBookmark,
  type PlaceResult,
} from "./google-places";

function place(partial: PlaceResult): PlaceResult {
  return {
    formattedAddress: "Singapore",
    location: { latitude: 1.3, longitude: 103.8 },
    ...partial,
  };
}

describe("classifyFoodKind", () => {
  it("keeps SG drink chains even when Google tags them as cafe/restaurant", () => {
    expect(
      classifyFoodKind(
        place({
          id: "1",
          displayName: { text: "CHAGEE" },
          primaryType: "cafe",
        }),
      ),
    ).toBe("drinks");
    expect(
      classifyFoodKind(
        place({
          id: "2",
          displayName: { text: "Gong Cha Hillion" },
          primaryType: "restaurant",
        }),
      ),
    ).toBe("drinks");
  });

  it("treats mall kiosks typed as service + tea_store as drinks", () => {
    expect(
      classifyFoodKind(
        place({
          id: "3",
          displayName: { text: "Beutea" },
          primaryType: "service",
          types: ["tea_store", "shopping_mall"],
        }),
      ),
    ).toBe("drinks");
  });

  it("keeps kopitiams as meals, not drink bars", () => {
    expect(
      classifyFoodKind(
        place({
          id: "4",
          displayName: { text: "ABC Eating House Kopitiam" },
          primaryType: "coffee_shop",
        }),
      ),
    ).toBe("meal");
  });
});

describe("mall tenant filtering", () => {
  it("does not drop tea shops that inherit shopping_mall on types[]", () => {
    const kiosk = place({
      id: "beutea",
      displayName: { text: "Beutea" },
      primaryType: "service",
      types: ["tea_store", "shopping_mall", "food"],
    });
    expect(isMallPlace(kiosk)).toBe(false);
    expect(isNonEateryPlace(kiosk)).toBe(false);
  });

  it("still drops the mall building itself", () => {
    expect(
      isMallPlace(
        place({
          id: "mall",
          displayName: { text: "Hillion" },
          primaryType: "food_court",
        }),
      ),
    ).toBe(true);
    expect(
      isNonEateryPlace(
        place({
          id: "ion",
          displayName: { text: "ION Orchard" },
          primaryType: "shopping_mall",
        }),
      ),
    ).toBe(true);
  });
});

describe("placesToRestaurants", () => {
  it("keeps cuisine-query hits even when the mapped label does not match", () => {
    const rows = placesToRestaurants(
      [
        place({
          id: "dumpling",
          displayName: { text: "The Dumpling Place" },
          primaryType: "dumpling_restaurant",
          primaryTypeDisplayName: { text: "Dumpling restaurant" },
        }),
      ],
      {
        areaId: "bugis",
        selected: ["Chinese"],
        foodKind: "meal",
        priceFilter: "any",
      },
    );
    expect(rows).toHaveLength(1);
    expect(rows[0]?.name).toBe("The Dumpling Place");
  });

  it("keeps unpriced hawkers on $ and drops them on $$", () => {
    const stall = place({
      id: "hawker",
      displayName: { text: "Chicken Rice Stall" },
      primaryType: "food_court",
    });
    const cheap = placesToRestaurants([stall], {
      areaId: "maxwell",
      selected: [],
      foodKind: "meal",
      priceFilter: "1",
    });
    const mid = placesToRestaurants([stall], {
      areaId: "maxwell",
      selected: [],
      foodKind: "meal",
      priceFilter: "2",
    });
    expect(cheap).toHaveLength(1);
    expect(mid).toHaveLength(0);
  });

  it("maps rating, first photo name, and openNow without inventing missing fields", () => {
    const namedPhoto =
      "places/ChIJsoup/photos/AUacShh3_Dd8yvV2JZMtNjjbbSbFhSv-0VmUN";
    const rows = placesToRestaurants(
      [
        place({
          id: "maxwell",
          displayName: { text: "Maxwell Fish Soup" },
          primaryType: "chinese_restaurant",
          rating: 4.6,
          photos: [{ name: namedPhoto }, { name: "places/ChIJsoup/photos/second" }],
          currentOpeningHours: { openNow: true },
          regularOpeningHours: { openNow: false },
        }),
        place({
          id: "no-extras",
          displayName: { text: "Plain Hawker" },
          primaryType: "food_court",
        }),
        place({
          id: "bad-photo",
          displayName: { text: "Mystery Stall" },
          primaryType: "food_court",
          rating: 0,
          photos: [{ name: "https://evil.example/photo.jpg" }],
        }),
      ],
      {
        areaId: "maxwell",
        selected: ["Chinese"],
        foodKind: "meal",
        priceFilter: "any",
      },
    );
    const soup = rows.find((r) => r.id === "maxwell");
    const plain = rows.find((r) => r.id === "no-extras");
    const bad = rows.find((r) => r.id === "bad-photo");
    expect(soup?.rating).toBe(4.6);
    expect(soup?.photoName).toBe(namedPhoto);
    expect(soup?.openNow).toBe(true);
    expect(plain?.rating).toBeUndefined();
    expect(plain?.photoName).toBeUndefined();
    expect(plain?.openNow).toBeUndefined();
    expect(bad?.rating).toBeUndefined();
    expect(bad?.photoName).toBeUndefined();
  });

  it("maps mall tea kiosks into a drinks shortlist", () => {
    const rows = placesToRestaurants(
      [
        place({
          id: "beutea",
          displayName: { text: "Beutea" },
          primaryType: "service",
          types: ["tea_store", "shopping_mall"],
        }),
      ],
      {
        areaId: "harbourfront",
        selected: [],
        foodKind: "drinks",
        priceFilter: "any",
      },
    );
    expect(rows).toHaveLength(1);
    expect(rows[0]?.name).toBe("Beutea");
  });
});

describe("non-eatery Places filtering", () => {
  it("drops Lakeside park side by name and by park primary type", () => {
    const byName = place({
      id: "lakeside-name",
      displayName: { text: "Lakeside park side" },
      types: ["point_of_interest", "establishment"],
    });
    const byType = place({
      id: "lakeside-type",
      displayName: { text: "Lakeside park side" },
      primaryType: "park",
      primaryTypeDisplayName: { text: "Park" },
      types: ["park", "point_of_interest"],
    });
    expect(isNonEateryPlace(byName)).toBe(true);
    expect(isNonEateryPlace(byType)).toBe(true);
    expect(
      placesToRestaurants([byName, byType], {
        areaId: "jurong",
        selected: [],
        foodKind: "meal",
        priceFilter: "any",
      }),
    ).toEqual([]);
  });

  it("drops viewpoints, parking, transit, and lodging", () => {
    const spots = [
      place({
        id: "view",
        displayName: { text: "Marina Barrage viewpoint" },
        primaryType: "observation_deck",
      }),
      place({
        id: "parking",
        displayName: { text: "Jurong Lake carpark" },
        primaryType: "parking",
      }),
      place({
        id: "mrt",
        displayName: { text: "Lakeside MRT" },
        primaryType: "subway_station",
      }),
      place({
        id: "hotel",
        displayName: { text: "Park Hotel Clarke Quay" },
        primaryType: "lodging",
      }),
    ];
    for (const spot of spots) {
      expect(isNonEateryPlace(spot)).toBe(true);
    }
    expect(
      placesToRestaurants(spots, {
        areaId: "singapore",
        selected: [],
        foodKind: "meal",
        priceFilter: "any",
      }),
    ).toEqual([]);
  });

  it("drops jeans shops, tailors, salons, and condos that Text Search ranks as food", () => {
    const leaks = [
      place({
        id: "compass-jeans",
        displayName: { text: "Compass Jeans SG" },
        formattedAddress: "25 Lor Kilat, #02-04, Singapore 598126",
      }),
      place({
        id: "tailor",
        displayName: { text: "68 Clothing Alteration" },
        primaryType: "tailor",
        primaryTypeDisplayName: { text: "Tailor" },
        types: ["tailor", "point_of_interest"],
      }),
      place({
        id: "linq",
        displayName: { text: "The LINQ @ Beauty World" },
        primaryType: "condominium_complex",
        primaryTypeDisplayName: { text: "Condominium complex" },
        types: ["condominium_complex"],
      }),
      place({
        id: "salon",
        displayName: { text: "Jean Hair & Beauty Salon" },
        primaryType: "hair_salon",
        primaryTypeDisplayName: { text: "Hair salon" },
      }),
    ];
    expect(isNonEateryPlace(leaks[0]!)).toBe(true);
    expect(isNonEateryPlace(leaks[1]!)).toBe(true);
    expect(isNonEateryPlace(leaks[2]!)).toBe(true);
    expect(isNonEateryPlace(leaks[3]!)).toBe(true);
    expect(
      placesToRestaurants(leaks, {
        areaId: "beauty-world",
        selected: [],
        foodKind: "meal",
        priceFilter: "any",
        textSearch: true,
      }),
    ).toEqual([]);
    expect(placesToSpots(leaks, { areaId: "beauty-world" })).toEqual([]);
  });

  it("drops closed businesses and never-open hours, but keeps lunch-break OPERATIONAL spots", () => {
    expect(
      isNonEateryPlace(
        place({
          id: "perm",
          displayName: { text: "Old Noodle House" },
          primaryType: "chinese_restaurant",
          businessStatus: "CLOSED_PERMANENTLY",
        }),
      ),
    ).toBe(true);
    expect(
      isNonEateryPlace(
        place({
          id: "temp",
          displayName: { text: "Renovation Cafe" },
          primaryType: "cafe",
          businessStatus: "CLOSED_TEMPORARILY",
        }),
      ),
    ).toBe(true);
    expect(
      isNonEateryPlace(
        place({
          id: "unknown-closed",
          displayName: { text: "Mystery Shop" },
          primaryType: "restaurant",
          businessStatus: "BUSINESS_STATUS_UNSPECIFIED",
        }),
      ),
    ).toBe(true);
    expect(
      isNonEateryPlace(
        place({
          id: "never-open",
          displayName: { text: "Boarded Up Stall" },
          primaryType: "restaurant",
          regularOpeningHours: { periods: [] },
        }),
      ),
    ).toBe(true);

    const lunchBreak = place({
      id: "open-later",
      displayName: { text: "Lunch Only Noodles" },
      primaryType: "chinese_restaurant",
      businessStatus: "OPERATIONAL",
      regularOpeningHours: {
        openNow: false,
        periods: [{ open: { day: 1, hour: 11 }, close: { day: 1, hour: 15 } }],
        weekdayDescriptions: ["Monday: 11:00 AM – 3:00 PM"],
      },
    });
    expect(isNonEateryPlace(lunchBreak)).toBe(false);
    expect(
      placesToRestaurants([lunchBreak], {
        areaId: "maxwell",
        selected: [],
        foodKind: "meal",
        priceFilter: "any",
      }),
    ).toMatchObject([{ name: "Lunch Only Noodles", openNow: false }]);
  });

  it("keeps real cafes, restaurants, hawkers, park food centres, and drink chains", () => {
    const keepers = [
      place({
        id: "cafe",
        displayName: { text: "Parkside Cafe" },
        primaryType: "cafe",
        businessStatus: "OPERATIONAL",
      }),
      place({
        id: "resto",
        displayName: { text: "Joo Chiat Restaurant" },
        primaryType: "chinese_restaurant",
        businessStatus: "OPERATIONAL",
      }),
      place({
        id: "hawker",
        displayName: { text: "Maxwell Food Centre" },
        primaryType: "food_court",
      }),
      place({
        id: "park-hawker",
        displayName: { text: "East Coast Park Food Centre" },
        primaryType: "park",
        types: ["park", "food_court"],
      }),
      place({
        id: "chagee",
        displayName: { text: "CHAGEE" },
        primaryType: "cafe",
      }),
      place({
        id: "gongcha",
        displayName: { text: "Gong Cha Hillion" },
        primaryType: "restaurant",
        types: ["restaurant", "shopping_mall"],
      }),
    ];
    for (const spot of keepers) {
      expect(isNonEateryPlace(spot)).toBe(false);
    }

    const meal = placesToRestaurants(keepers, {
      areaId: "singapore",
      selected: [],
      foodKind: "meal",
      priceFilter: "any",
    });
    const drinks = placesToRestaurants(keepers, {
      areaId: "singapore",
      selected: [],
      foodKind: "drinks",
      priceFilter: "any",
    });
    expect(meal.map((r) => r.name)).toEqual([
      "Joo Chiat Restaurant",
      "Maxwell Food Centre",
      "East Coast Park Food Centre",
    ]);
    expect(drinks.map((r) => r.name)).toEqual([
      "Parkside Cafe",
      "CHAGEE",
      "Gong Cha Hillion",
    ]);
  });
});

describe("Places field mask for Nearby + Text Search", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("requests status, types, and hours on both Nearby and Text Search without extra fan-out", async () => {
    expect(PLACES_SEARCH_FIELD_MASK).toContain("places.businessStatus");
    expect(PLACES_SEARCH_FIELD_MASK).toContain("places.primaryType");
    expect(PLACES_SEARCH_FIELD_MASK).toContain("places.types");
    expect(PLACES_SEARCH_FIELD_MASK).toContain("places.regularOpeningHours");
    expect(PLACES_SEARCH_FIELD_MASK).toContain("places.rating");
    expect(PLACES_SEARCH_FIELD_MASK).toContain("places.photos");

    const here = { latitude: 1.33, longitude: 103.73 };
    const lakeside = place({
      id: "lakeside-park-side",
      displayName: { text: "Lakeside park side" },
      primaryType: "park",
      types: ["park"],
      businessStatus: "OPERATIONAL",
      location: here,
    });
    const hawker = place({
      id: "hawker",
      displayName: { text: "Chicken Rice Stall" },
      primaryType: "food_court",
      businessStatus: "OPERATIONAL",
      location: here,
    });

    const masks: string[] = [];
    const urls: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string | URL, init?: RequestInit) => {
        urls.push(String(url));
        const headers = new Headers(init?.headers);
        masks.push(headers.get("X-Goog-FieldMask") ?? "");
        return {
          ok: true,
          json: async () => ({ places: [lakeside, hawker] }),
        };
      }),
    );

    const nearby = await fetchNearbyFoodPlaces({
      apiKey: "test",
      lat: 1.33,
      lng: 103.73,
      radiusMeters: 1500,
      areaId: "jurong",
      foodKind: "meal",
    });
    const text = await fetchThinShortlistFallback({
      apiKey: "test",
      lat: 1.33,
      lng: 103.73,
      radiusMeters: 1500,
      areaId: "jurong",
      areaName: "Jurong East",
      priceFilter: "any",
      foodKind: "meal",
    });

    expect(urls.some((u) => u.includes("searchNearby"))).toBe(true);
    expect(urls.some((u) => u.includes("searchText"))).toBe(true);
    expect(urls).toHaveLength(2);
    expect(masks.length).toBe(2);
    for (const mask of masks) {
      expect(mask).toBe(PLACES_SEARCH_FIELD_MASK);
    }
    expect(nearby.map((r) => r.name)).toEqual(["Chicken Rice Stall"]);
    expect(text.map((r) => r.name)).toEqual(["Chicken Rice Stall"]);
  });

  it("searches each selected cuisine separately and merges the places", async () => {
    const here = { latitude: 1.3786, longitude: 103.7622 };
    const byType: Record<string, PlaceResult[]> = {
      chinese_restaurant: [
        place({ id: "cn1", displayName: { text: "Sichuan Chef" }, primaryType: "chinese_restaurant", location: here }),
      ],
      thai_restaurant: [
        place({ id: "th1", displayName: { text: "My Thai Pot" }, primaryType: "thai_restaurant", location: here }),
      ],
      japanese_restaurant: [
        place({ id: "jp1", displayName: { text: "Sushiro" }, primaryType: "sushi_restaurant", location: here }),
      ],
      korean_restaurant: [
        place({ id: "kr1", displayName: { text: "Namu Bulgogi" }, primaryType: "korean_restaurant", location: here }),
      ],
    };
    const requested: string[][] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url: string | URL, init?: RequestInit) => {
        const body = JSON.parse(String(init?.body)) as { includedPrimaryTypes?: string[] };
        const types = body.includedPrimaryTypes ?? [];
        requested.push(types);
        const places = types.flatMap((type) => byType[type] ?? []);
        return { ok: true, json: async () => ({ places }) };
      }),
    );

    const spots = await fetchNearbyFoodPlaces({
      apiKey: "test",
      lat: here.latitude,
      lng: here.longitude,
      radiusMeters: 1500,
      areaId: "bukit-panjang",
      cuisines: ["Chinese", "Thai", "Japanese", "Korean"],
      foodKind: "meal",
    });

    expect(requested).toHaveLength(4);
    expect(requested.every((types) => types.length <= 3)).toBe(true);
    expect(spots.map((s) => s.name).sort()).toEqual([
      "My Thai Pot",
      "Namu Bulgogi",
      "Sichuan Chef",
      "Sushiro",
    ]);
  });
});

describe("bookmark search and shared spot details", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  const katong = { latitude: 1.305, longitude: 103.905 };

  it("keeps every eatery kind when scouting spots to bookmark", () => {
    const spots = placesToSpots(
      [
        place({ id: "cafe", displayName: { text: "Ya Kun Kaya Toast" }, primaryType: "cafe", location: katong }),
        place({ id: "stall", displayName: { text: "328 Katong Laksa" }, primaryType: "restaurant", location: katong }),
        place({ id: "mall", displayName: { text: "Parkway Parade Shopping Centre" }, primaryType: "shopping_mall", types: ["shopping_mall"], location: katong }),
        place({ id: "jeans", displayName: { text: "Compass Jeans SG" }, location: katong }),
        place({ id: "closed", displayName: { text: "Old Laksa" }, primaryType: "restaurant", businessStatus: "CLOSED_PERMANENTLY", location: katong }),
      ],
      { areaId: "katong" },
    );
    expect(spots.map((s) => s.name)).toEqual([
      "Ya Kun Kaya Toast",
      "328 Katong Laksa",
    ]);
  });

  it("runs one Text Search, biases to the area, and drops far-away hits", async () => {
    const bodies: Record<string, unknown>[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url: string | URL, init?: RequestInit) => {
        bodies.push(JSON.parse(String(init?.body)));
        return {
          ok: true,
          json: async () => ({
            places: [
              place({ id: "near", displayName: { text: "Katong Laksa" }, primaryType: "restaurant", location: katong }),
              place({ id: "far", displayName: { text: "Jurong Laksa" }, primaryType: "restaurant", location: { latitude: 1.33, longitude: 103.74 } }),
            ],
          }),
        };
      }),
    );
    const spots = await searchSpotsToBookmark({
      apiKey: "test",
      query: "laksa",
      areaName: "Katong",
      lat: katong.latitude,
      lng: katong.longitude,
    });
    expect(bodies).toHaveLength(1);
    expect(bodies[0]?.textQuery).toBe("laksa Katong Singapore");
    expect(spots.map((s) => s.id)).toEqual(["near"]);
  });

  it("loads Place Details with the search field set and rejects bad ids", async () => {
    const calls: { url: string; mask: string | null }[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string | URL, init?: RequestInit) => {
        calls.push({ url: String(url), mask: new Headers(init?.headers).get("X-Goog-FieldMask") });
        return {
          ok: true,
          status: 200,
          json: async () => ({
            id: "ChIJlaksa123",
            displayName: { text: "328 Katong Laksa" },
            formattedAddress: "51 E Coast Rd",
            primaryType: "restaurant",
            rating: 4.3,
            location: katong,
          }),
        };
      }),
    );
    expect(await fetchPlaceDetails({ apiKey: "k", placeId: "../evil" })).toBeNull();
    expect(calls).toHaveLength(0);
    const spot = await fetchPlaceDetails({ apiKey: "k", placeId: "ChIJlaksa123" });
    expect(spot?.name).toBe("328 Katong Laksa");
    expect(spot?.rating).toBe(4.3);
    expect(calls[0]?.url).toContain("/v1/places/ChIJlaksa123");
    expect(calls[0]?.mask).not.toContain("places.");
    expect(calls[0]?.mask).toContain("rating");
  });
});
