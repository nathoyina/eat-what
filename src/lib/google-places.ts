import {
  DEFAULT_INCLUDED_TYPES,
  cuisineUsesTextSearch,
  googleTypesForFilters,
} from "./cuisine-types";
import { circleToViewport, isWithinRadiusKm } from "./geo";
import {
  fallbackTextQuery,
  googlePriceLevels,
  shouldSendPriceLevels,
} from "./shortlist";
import { parsePlacePhotoName } from "./place-photo";
import {
  matchesPriceFilter,
  type FoodKind,
  type PriceFilter,
  type PriceLevel,
  type Restaurant,
} from "./types";

type Money = {
  currencyCode?: string;
  units?: string;
  nanos?: number;
};

type PlaceOpeningHours = {
  openNow?: boolean;
  periods?: unknown[];
  weekdayDescriptions?: string[];
};

type PlacesNearbyResponse = {
  places?: Array<{
    id?: string;
    displayName?: { text?: string };
    formattedAddress?: string;
    location?: { latitude?: number; longitude?: number };
    primaryType?: string;
    primaryTypeDisplayName?: { text?: string };
    types?: string[];
    googleMapsUri?: string;
    priceLevel?: string;
    priceRange?: { startPrice?: Money; endPrice?: Money };
    businessStatus?: string;
    regularOpeningHours?: PlaceOpeningHours;
    currentOpeningHours?: PlaceOpeningHours;
    rating?: number;
    photos?: Array<{ name?: string }>;
  }>;
  error?: { message?: string; status?: string };
};

export type PlaceResult = NonNullable<PlacesNearbyResponse["places"]>[number];

/** Non-eateries that slip into Nearby/Text (malls, parks, transit, lodging). */
const EXCLUDED_PRIMARY_TYPES = new Set([
  "bus_stop",
  "bus_station",
  "transit_stop",
  "transit_station",
  "transit_depot",
  "subway_station",
  "train_station",
  "light_rail_station",
  "ferry_terminal",
  "airport",
  "taxi_stand",
  "park_and_ride",
  "grocery_store",
  "manufacturer",
  "supermarket",
  "convenience_store",
  "shopping_mall",
  "department_store",
  "market",
  "store",
  "clothing_store",
  "womens_clothing_store",
  "sportswear_store",
  "shoe_store",
  "jewelry_store",
  "gift_shop",
  "thrift_store",
  "discount_store",
  "liquor_store",
  "electronics_store",
  "home_goods_store",
  "furniture_store",
  "hardware_store",
  "book_store",
  "pet_store",
  "pharmacy",
  "tailor",
  "hair_salon",
  "hair_care",
  "beauty_salon",
  "beautician",
  "barber_shop",
  "nail_salon",
  "laundry",
  "florist",
  "condominium_complex",
  "apartment_building",
  "apartment_complex",
  "housing_complex",
  "hotel",
  "lodging",
  "motel",
  "hostel",
  "guest_house",
  "resort_hotel",
  "bed_and_breakfast",
  "campground",
  "park",
  "national_park",
  "state_park",
  "dog_park",
  "cycling_park",
  "amusement_park",
  "picnic_ground",
  "playground",
  "hiking_area",
  "tourist_attraction",
  "historical_landmark",
  "observation_deck",
  "visitor_center",
  "parking",
  "parking_lot",
  "parking_garage",
  "rest_stop",
]);

const SNACK_PRIMARY_TYPES = new Set([
  "acai_shop",
  "ice_cream_shop",
  "dessert_shop",
  "dessert_restaurant",
  "candy_store",
  "chocolate_shop",
  "chocolate_factory",
  "confectionery",
  "donut_shop",
  "pastry_shop",
  "cake_shop",
  "bagel_shop",
  "bakery",
  "snack_bar",
]);

/**
 * Drink venues. `cafe` counts as drinks (UI: tea, coffee & bars).
 * Do NOT include `coffee_shop` — in SG that is a kopitiam (meals).
 */
const DRINK_PRIMARY_TYPES = new Set([
  "juice_shop",
  "tea_house",
  "tea_store",
  "coffee_roastery",
  "coffee_stand",
  "cafe",
  "wine_bar",
  "cocktail_bar",
  "bar",
  "pub",
  "brewery",
  "sports_bar",
  "hookah_bar",
  "lounge_bar",
  "brewpub",
  "bar_and_grill",
]);

/** Tea / juice — check `types[]` too; Google often sets primaryType to `service`. */
const DRINK_TYPES_ANY = new Set([
  "juice_shop",
  "tea_house",
  "tea_store",
]);

/** Malls / parks / transit / lodging — never treat as makan at Nearby time. */
const EXCLUDED_NON_EATERY_NEARBY = [
  "shopping_mall",
  "department_store",
  "supermarket",
  "grocery_store",
  "convenience_store",
  "market",
  "clothing_store",
  "liquor_store",
  "hotel",
  "lodging",
  "park",
  "national_park",
  "parking",
  "tourist_attraction",
  "observation_deck",
  "picnic_ground",
  "playground",
  "hiking_area",
  "bus_station",
  "bus_stop",
  "transit_station",
  "ferry_terminal",
  "campground",
  "motel",
  "hostel",
] as const;

const SNACK_NEARBY_TYPES = [
  "ice_cream_shop",
  "dessert_shop",
  "dessert_restaurant",
  "candy_store",
  "chocolate_shop",
  "confectionery",
  "donut_shop",
  "pastry_shop",
  "cake_shop",
  "bakery",
  "snack_bar",
  "bagel_shop",
  "acai_shop",
] as const;

const DRINK_SHOP_NEARBY_TYPES = [
  "juice_shop",
  "tea_house",
  "tea_store",
  "coffee_roastery",
  "coffee_stand",
  "wine_bar",
  "cocktail_bar",
  "bar",
  "pub",
  "brewery",
  "sports_bar",
  "hookah_bar",
  "lounge_bar",
  "brewpub",
  "bar_and_grill",
] as const;

/** Cafe = coffee; omit coffee_shop so kopitiams don't fill the 20-result cap. */
const DRINK_NEARBY_TYPES = [...DRINK_SHOP_NEARBY_TYPES, "cafe"] as const;

/** Secondary types for mall kiosks Google tags as `service` (Beutea @ Mapletree). */
const DRINK_TEA_JUICE_TYPES = ["juice_shop", "tea_house", "tea_store"] as const;

/** Mall / plaza names that aren't food venues even if Google is fuzzy. */
const MALL_NAME_PATTERN =
  /\b(mall|shopping\s*(centre|center|plaza)|town\s*square)\b/i;

/** SG malls Google often returns without the word “mall” (e.g. primaryType food_court). */
const NAMED_MALL_PATTERN = /\b(hillion)\b/i;

/** Drink shop names Google often mistags as restaurant/cafe. */
const DRINK_NAME_PATTERN =
  /\b(bubble\s*tea|boba|bbt|milk\s*tea|fruit\s*tea|smoothie|juice\s*bar|kombucha|tea\s*(shop|house|bar)|coffee\s*(bean|roaster|lab)|wine\s*bar|cocktail\s*bar|liquor)\b/i;

/** SG kopitiams are typed coffee_shop — meals, not drink bars. */
const KOPITIAM_NAME_PATTERN =
  /\b(coffeeshop|coffee\s*shop|kopitiam|nasi|beehoon|noodle|mee\b|hor\s*fun|economic|ekonomik|food\s*court|foodcourt)\b/i;

/** Real coffee counters still typed coffee_shop (Luckin, Italian Coffee Lab). */
const CAFE_NAME_PATTERN =
  /\b(coffee|cafe|café|kopi|luckin|starbucks|barista)\b/i;

/** Snack / dessert names Google often mistags as restaurant/cafe. */
const SNACK_NAME_PATTERN =
  /\b(ice\s*cream|gelato|yogurt|yoghurt|dessert|snack\s*bar|donut|doughnut|pastry|cake\s*shop|candy|chocolat)\b/i;

/**
 * SG drink / bubble-tea chains whose names don't say “tea” / “boba”.
 * Google usually tags these as cafe or restaurant.
 */
const DRINK_CHAIN_NAME_PATTERN =
  /\b(playmade|play\s*made|丸作|liho|li\s*ho|gong\s*cha|gongcha|koi\s*th[eé]|koi\b|each\s*a\s*cup|sharetea|share\s*tea|the\s*alley|tiger\s*sugar|chicha|hey\s*tea|heytea|chagee|beutea|mr\.?\s*coconut|boost\s*juice|r\s*&\s*b\s*tea|xing\s*fu\s*tang|yi\s*fang|milksha|chatime|tealive|happy\s*lemon|presotea|come\s*buy|comebuy|one\s*zo|onezo|chun\s*yang|春陽|春阳|daboba|tea\s*hut|teahut|craft\s*tea|i.?teashop|trtea|tenren|五十嵐|50\s*lan|coco\s*fresh|coco\b|peach\s*garden|hong\s*tang|black\s*ball|moo\s*tea|teapot\b|tea\s*plus|tea\s*culture|tea\s*work|tea\s*story|kft\b|kung\s*fu\s*tea)\b/i;

/** Parks / parking / transit POIs Google Text Search sometimes ranks as food. */
const NON_EATERY_NAME_PATTERN =
  /\b(park(\s+side)?|national\s+park|theme\s+park|dog\s+park|playground|picnic\s+(ground|area)|viewpoint|lookout(\s+point)?|observation\s+(deck|tower|point)|car\s*park|carpark|parking(\s+(lot|garage|area|bay))?|bus(\s+interchange|\s+stop|\s+terminal)|mrt(\s+station)?|lrt(\s+station)?|train\s+station|ferry\s+terminal|taxi\s+stand)\b/i;

/** Food words that keep a park-side hawker / cafe from the name drop. */
const FOOD_VENUE_NAME_PATTERN =
  /\b(restaurant|hawker|eatery|canteen|stall|kopitiam|cafe|café|bistro|diner|kitchen|bakery|bar|pub)\b/i;

/** Jeans / clothing shops Google Text Search ranks for “jeans” near Beauty World. */
const CLOTHING_NAME_PATTERN =
  /\b(jeans|denim|clothing|apparel|alterations?|tailors?)\b/i;

/** Display labels that still count as makan when Google's type is fuzzy. */
const FOOD_DISPLAY_PATTERN =
  /\b(restaurant|cafe|café|coffee|bakery|bar|pub|food|hawker|dessert|ice cream|snack|noodle|bistro|diner|kitchen|grill|steak|pizza|sushi|ramen|bbq|barbecue|kopitiam|canteen|eatery|takeaway|takeout|buffet|brunch|deli|salad|juice|tea)\b/i;

const CLOSED_BUSINESS_STATUSES = new Set([
  "CLOSED_TEMPORARILY",
  "CLOSED_PERMANENTLY",
  "BUSINESS_STATUS_UNSPECIFIED",
  "FUTURE_OPENING",
]);

const EXCLUDED_PRIMARY_DISPLAY = new Set([
  "park",
  "parking",
  "parking lot",
  "parking garage",
  "tourist attraction",
  "observation deck",
  "picnic ground",
  "playground",
  "hotel",
  "lodging",
  "bus stop",
  "bus station",
  "transit station",
  "train station",
  "subway station",
  "ferry terminal",
  "clothing store",
  "shoe store",
  "jewelry store",
  "liquor store",
  "tailor",
  "hair salon",
  "beauty salon",
  "barber shop",
  "nail salon",
  "laundry",
  "florist",
  "condominium complex",
  "apartment building",
  "apartment complex",
  "housing complex",
  "services",
  "service",
]);

function nameLooksLikeSitDownRestaurant(primary: string): boolean {
  return Boolean(
    primary &&
      primary.endsWith("_restaurant") &&
      primary !== "dessert_restaurant",
  );
}

function isNamedFoodCourt(name: string): boolean {
  return /\bfood\s*(court|centre|center)\b/i.test(name);
}

/** Park POIs — food-court / cafe names at a park still count as makan. */
const PARK_LIKE_PRIMARY_TYPES = new Set([
  "park",
  "national_park",
  "state_park",
  "dog_park",
  "cycling_park",
  "amusement_park",
  "picnic_ground",
  "playground",
  "hiking_area",
  "tourist_attraction",
  "historical_landmark",
  "observation_deck",
  "visitor_center",
]);

function hasFoodVenueName(name: string): boolean {
  return (
    isNamedFoodCourt(name) ||
    DRINK_CHAIN_NAME_PATTERN.test(name) ||
    DRINK_NAME_PATTERN.test(name) ||
    SNACK_NAME_PATTERN.test(name) ||
    KOPITIAM_NAME_PATTERN.test(name) ||
    CAFE_NAME_PATTERN.test(name) ||
    FOOD_VENUE_NAME_PATTERN.test(name)
  );
}

function hasFoodTypeHint(p: PlaceResult): boolean {
  const tokens = [p.primaryType, ...(p.types ?? [])].filter(
    (t): t is string => Boolean(t),
  );
  return tokens.some(
    (t) =>
      t === "food" ||
      t === "restaurant" ||
      t.endsWith("_restaurant") ||
      SNACK_PRIMARY_TYPES.has(t) ||
      DRINK_PRIMARY_TYPES.has(t) ||
      t === "coffee_shop" ||
      t === "food_court" ||
      t === "meal_takeaway" ||
      t === "meal_delivery" ||
      t === "fast_food_restaurant" ||
      t === "salad_shop" ||
      t === "sandwich_shop" ||
      t === "deli",
  );
}

function displayLooksLikeFood(display: string): boolean {
  return Boolean(display) && FOOD_DISPLAY_PATTERN.test(display);
}

/** True when Google gave a food type, a makan name, or a food display label. */
export function hasFoodEvidence(p: PlaceResult): boolean {
  const name = p.displayName?.text ?? "";
  const display = (p.primaryTypeDisplayName?.text ?? "").trim();
  return (
    hasFoodVenueName(name) || hasFoodTypeHint(p) || displayLooksLikeFood(display)
  );
}

/** Closed / never-open — keep OPERATIONAL; missing status is unknown, not closed. */
function isClosedBusiness(p: PlaceResult): boolean {
  const status = p.businessStatus;
  if (status == null || status === "") return false;
  if (status === "OPERATIONAL") return false;
  return CLOSED_BUSINESS_STATUSES.has(status);
}

/**
 * Empty `periods` (present, not absent) means never open — e.g. shut for
 * renovations. Do not use `openNow`; a closed-for-lunch restaurant is still
 * a real spot for the wheel.
 */
function openingHoursNeverOpen(hours?: PlaceOpeningHours): boolean {
  if (!hours) return false;
  if (Array.isArray(hours.periods) && hours.periods.length === 0) return true;
  const days = hours.weekdayDescriptions;
  if (
    Array.isArray(days) &&
    days.length > 0 &&
    days.every((d) => /:\s*closed\b/i.test(d) || /^\s*closed\b/i.test(d))
  ) {
    return true;
  }
  return false;
}

function isNeverOpenPlace(p: PlaceResult): boolean {
  if (openingHoursNeverOpen(p.regularOpeningHours)) return true;
  if (!p.regularOpeningHours && openingHoursNeverOpen(p.currentOpeningHours)) {
    return true;
  }
  return false;
}

export function classifyFoodKind(p: PlaceResult): FoodKind {
  const primary = p.primaryType ?? "";
  const types = p.types ?? [];
  const name = p.displayName?.text ?? "";

  if (DRINK_CHAIN_NAME_PATTERN.test(name)) return "drinks";
  if (primary && DRINK_PRIMARY_TYPES.has(primary)) return "drinks";
  if (
    types.some((t) => DRINK_TYPES_ANY.has(t)) &&
    !nameLooksLikeSitDownRestaurant(primary)
  ) {
    return "drinks";
  }
  if (
    primary === "coffee_shop" &&
    !KOPITIAM_NAME_PATTERN.test(name) &&
    CAFE_NAME_PATTERN.test(name)
  ) {
    return "drinks";
  }
  if (primary && SNACK_PRIMARY_TYPES.has(primary)) return "snack";

  if (DRINK_NAME_PATTERN.test(name) && !nameLooksLikeSitDownRestaurant(primary)) {
    return "drinks";
  }
  if (SNACK_NAME_PATTERN.test(name) && !nameLooksLikeSitDownRestaurant(primary)) {
    return "snack";
  }

  return "meal";
}

/**
 * Mall *buildings* aren't makan. Tenants often inherit `shopping_mall` on
 * types[] (Beutea @ Mapletree, Gong Cha Hillion) — dropping those emptied
 * drinks / hawker shortlists inside malls.
 */
export function isMallPlace(p: PlaceResult): boolean {
  const name = p.displayName?.text ?? "";
  if (isNamedFoodCourt(name)) return false;
  if (
    DRINK_CHAIN_NAME_PATTERN.test(name) ||
    DRINK_NAME_PATTERN.test(name) ||
    SNACK_NAME_PATTERN.test(name)
  ) {
    return false;
  }
  if (MALL_NAME_PATTERN.test(name)) return true;
  // Bare mall titles Google sometimes types as food_court (e.g. "Hillion").
  if (NAMED_MALL_PATTERN.test(name) && name.trim().split(/\s+/).length <= 2) {
    return true;
  }
  return false;
}

export function isNonEateryPlace(p: PlaceResult): boolean {
  if (isClosedBusiness(p)) return true;
  if (isNeverOpenPlace(p)) return true;

  const primary = p.primaryType ?? "";
  const types = p.types ?? [];
  const name = p.displayName?.text ?? "";
  const display = (p.primaryTypeDisplayName?.text ?? "").trim().toLowerCase();
  const foodName = hasFoodVenueName(name);

  if (primary && EXCLUDED_PRIMARY_TYPES.has(primary)) {
    if (foodName && PARK_LIKE_PRIMARY_TYPES.has(primary)) return false;
    return true;
  }
  if (display && EXCLUDED_PRIMARY_DISPLAY.has(display) && !foodName) {
    return true;
  }
  if (isMallPlace(p)) return true;
  if (NON_EATERY_NAME_PATTERN.test(name) && !foodName) return true;
  if (CLOTHING_NAME_PATTERN.test(name) && !foodName) return true;
  if (
    display &&
    !displayLooksLikeFood(display) &&
    !foodName &&
    !hasFoodTypeHint(p)
  ) {
    return true;
  }

  if (foodName || hasFoodTypeHint(p)) return false;

  if (types.some((t) => EXCLUDED_PRIMARY_TYPES.has(t))) return true;

  return false;
}

const SALAD_PRIMARY_TYPES = new Set([
  "salad_shop",
  "vegetarian_restaurant",
  "vegan_restaurant",
  "sandwich_shop",
  "deli",
]);

/** Always salad — Google tagged correctly. */
const CORE_SALAD_TYPES = new Set(["salad_shop"]);

/** Salad-adjacent — require a name match so vegan cafes don't slip in. */
const SECONDARY_SALAD_TYPES = new Set([
  "vegetarian_restaurant",
  "vegan_restaurant",
  "sandwich_shop",
  "deli",
]);

/** Cafes, hawkers, bars — unless the name screams salad. */
const NON_SALAD_PRIMARY_TYPES = new Set([
  "cafe",
  "coffee_shop",
  "bakery",
  "tea_house",
  "bar",
  "pub",
  "wine_bar",
  "food_court",
  "night_club",
  "thai_restaurant",
  "chinese_restaurant",
  "japanese_restaurant",
  "korean_restaurant",
  "indian_restaurant",
  "vietnamese_restaurant",
  "italian_restaurant",
  "fast_food_restaurant",
  "hamburger_restaurant",
  "meal_takeaway",
]);

const SALAD_NAME_PATTERN =
  /\b(salad|salads|grain|grains|poke|super\s*green|stuff'?d|stuffed|green\s+(box|elephant)|autobus|harvest|tossed|saladthyme|salad\s*crunch|salad\s*stop|salad\s*box|just\s*salad|healthy\s*(kitchen|eats|bowl)|grain\s*bowl|salad\s*bowl)\b/i;

function isSaladPlace(p: PlaceResult): boolean {
  const name = p.displayName?.text ?? "";
  const primary = p.primaryType ?? "";

  if (primary && EXCLUDED_PRIMARY_TYPES.has(primary)) return false;

  if (
    primary &&
    NON_SALAD_PRIMARY_TYPES.has(primary) &&
    !SALAD_NAME_PATTERN.test(name)
  ) {
    return false;
  }

  const types = p.types ?? [];
  const hasCoreType =
    (primary && CORE_SALAD_TYPES.has(primary)) ||
    types.some((t) => CORE_SALAD_TYPES.has(t));
  if (hasCoreType) return true;

  const hasSecondaryType =
    (primary && SECONDARY_SALAD_TYPES.has(primary)) ||
    types.some((t) => SECONDARY_SALAD_TYPES.has(t));
  if (hasSecondaryType) {
    return SALAD_NAME_PATTERN.test(name);
  }

  if (SALAD_NAME_PATTERN.test(name)) return true;

  return false;
}

/**
 * Nearby and Text Search share this mask via `callPlacesApi` (no extra calls).
 * priceLevel / priceRange / hours are Enterprise; rating / photos are Pro.
 */
export const PLACES_SEARCH_FIELD_MASK = [
  "places.id",
  "places.displayName",
  "places.formattedAddress",
  "places.location",
  "places.primaryType",
  "places.primaryTypeDisplayName",
  "places.types",
  "places.googleMapsUri",
  "places.priceLevel",
  "places.priceRange",
  "places.businessStatus",
  "places.regularOpeningHours",
  "places.currentOpeningHours",
  "places.rating",
  "places.photos",
].join(",");

const TYPE_CUISINE: Record<string, string> = {
  chinese_restaurant: "Chinese",
  dim_sum_restaurant: "Chinese",
  hot_pot_restaurant: "Chinese",
  japanese_restaurant: "Japanese",
  korean_restaurant: "Korean",
  thai_restaurant: "Thai",
  indian_restaurant: "Indian",
  vietnamese_restaurant: "Vietnamese",
  italian_restaurant: "Italian",
  french_restaurant: "French",
  mexican_restaurant: "Mexican",
  mediterranean_restaurant: "Mediterranean",
  greek_restaurant: "Mediterranean",
  seafood_restaurant: "Seafood",
  steak_house: "Western",
  hamburger_restaurant: "Western",
  american_restaurant: "Western",
  brunch_restaurant: "Western",
  pizza_restaurant: "Italian",
  sushi_restaurant: "Japanese",
  ramen_restaurant: "Japanese",
  asian_restaurant: "Asian",
  indonesian_restaurant: "Malay",
  malaysian_restaurant: "Malay",
  middle_eastern_restaurant: "Middle Eastern",
  cafe: "Cafe",
  coffee_shop: "Cafe",
  coffee_stand: "Cafe",
  coffee_roastery: "Cafe",
  bakery: "Bakery",
  pastry_shop: "Bakery",
  bagel_shop: "Bakery",
  tea_house: "Drinks",
  tea_store: "Drinks",
  juice_shop: "Drinks",
  food_court: "Hawker",
  salad_shop: "Salad",
  vegetarian_restaurant: "Salad",
  vegan_restaurant: "Salad",
  sandwich_shop: "Salad",
  deli: "Salad",
  meal_takeaway: "Fast Food",
  meal_delivery: "Delivery",
  fast_food_restaurant: "Fast Food",
  restaurant: "Restaurant",
  ice_cream_shop: "Dessert",
  dessert_shop: "Dessert",
  dessert_restaurant: "Dessert",
  donut_shop: "Dessert",
  cake_shop: "Dessert",
  snack_bar: "Snack",
  candy_store: "Snack",
  chocolate_shop: "Snack",
  confectionery: "Snack",
  acai_shop: "Snack",
  bar: "Bar",
  pub: "Bar",
  wine_bar: "Bar",
  cocktail_bar: "Bar",
  brewery: "Bar",
  sports_bar: "Bar",
};

function cuisineFromPlace(
  p: PlaceResult,
  selectedCuisines: string[],
): string {
  if (p.primaryType && TYPE_CUISINE[p.primaryType]) {
    return TYPE_CUISINE[p.primaryType];
  }
  for (const t of p.types ?? []) {
    if (TYPE_CUISINE[t]) return TYPE_CUISINE[t];
  }
  if (p.primaryTypeDisplayName?.text) {
    const label = p.primaryTypeDisplayName.text.replace(/_/g, " ");
    if (selectedCuisines.includes(label)) return label;
    return label;
  }
  return selectedCuisines[0] ?? "Food";
}

function moneyAmount(m: Money | undefined): number | null {
  if (!m) return null;
  if (m.units == null && m.nanos == null) return null;
  const amount = Number(m.units ?? 0) + (m.nanos ?? 0) / 1e9;
  return Number.isFinite(amount) ? amount : null;
}

/** When Google has a range but no categorical priceLevel. */
function priceLevelFromRange(p: PlaceResult): PriceLevel | null {
  const start = moneyAmount(p.priceRange?.startPrice);
  if (start == null) return null;
  if (start < 15) return 1;
  if (start < 40) return 2;
  if (start < 80) return 3;
  return 4;
}

function priceLevelFromPlace(p: PlaceResult): PriceLevel | null {
  switch (p.priceLevel) {
    case "PRICE_LEVEL_FREE":
    case "PRICE_LEVEL_INEXPENSIVE":
      return 1;
    case "PRICE_LEVEL_MODERATE":
      return 2;
    case "PRICE_LEVEL_EXPENSIVE":
      return 3;
    case "PRICE_LEVEL_VERY_EXPENSIVE":
      return 4;
    default:
      return priceLevelFromRange(p);
  }
}

function formatMoney(m: Money | undefined): string | null {
  if (!m) return null;
  if (m.units == null && m.nanos == null) return null;
  const code = (m.currencyCode ?? "SGD").toUpperCase();
  const units = Number(m.units ?? 0);
  const nanos = m.nanos ?? 0;
  const amount = units + nanos / 1e9;
  if (!Number.isFinite(amount)) return null;
  const prefix = code === "SGD" ? "S$" : code === "USD" ? "US$" : `${code} `;
  const rounded = Number.isInteger(amount) ? String(amount) : amount.toFixed(0);
  return `${prefix}${rounded}`;
}

function priceRangeTextFromPlace(p: PlaceResult): string | undefined {
  const range = p.priceRange;
  if (!range) return undefined;
  const start = formatMoney(range.startPrice);
  const end = formatMoney(range.endPrice);
  if (start && end) return `${start}–${end}`;
  if (start && !end) return `${start}+`;
  if (!start && end) return `up to ${end}`;
  return undefined;
}

/** Prefer live hours; omit rather than guess. */
export function openNowFromPlace(p: PlaceResult): boolean | undefined {
  if (typeof p.currentOpeningHours?.openNow === "boolean") {
    return p.currentOpeningHours.openNow;
  }
  if (typeof p.regularOpeningHours?.openNow === "boolean") {
    return p.regularOpeningHours.openNow;
  }
  return undefined;
}

export function ratingFromPlace(p: PlaceResult): number | undefined {
  if (typeof p.rating !== "number" || !Number.isFinite(p.rating) || p.rating <= 0) {
    return undefined;
  }
  return p.rating;
}

export function photoNameFromPlace(p: PlaceResult): string | undefined {
  return parsePlacePhotoName(p.photos?.[0]?.name) ?? undefined;
}

function restaurantFromPlace(
  p: PlaceResult,
  opts: { areaId: string; cuisine: string },
): Restaurant | null {
  if (!p.id || !p.displayName?.text) return null;
  const lat = p.location?.latitude;
  const lng = p.location?.longitude;
  if (lat == null || lng == null) return null;
  const name = p.displayName.text;
  const address = p.formattedAddress ?? name;
  return {
    id: p.id,
    placeId: p.id,
    name,
    area: opts.areaId,
    cuisine: opts.cuisine,
    priceLevel: priceLevelFromPlace(p),
    lat,
    lng,
    address,
    googleMapsQuery: `${name} ${address}`,
    googleMapsUri: p.googleMapsUri,
    priceRangeText: priceRangeTextFromPlace(p),
    rating: ratingFromPlace(p),
    photoName: photoNameFromPlace(p),
    openNow: openNowFromPlace(p),
  };
}

/**
 * Map Text Search hits for bookmarking. Unlike the spin shortlist this keeps
 * every kind of eatery (a kaya toast spot is a cafe; a drinks kiosk is fine)
 * and only drops closed businesses and non-eateries.
 */
export function placesToSpots(
  places: PlaceResult[],
  opts: { areaId: string },
): Restaurant[] {
  const byId = new Map<string, Restaurant>();
  for (const p of places) {
    if (isClosedBusiness(p) || isNonEateryPlace(p) || !hasFoodEvidence(p)) {
      continue;
    }
    const spot = restaurantFromPlace(p, {
      areaId: opts.areaId,
      cuisine: cuisineFromPlace(p, []),
    });
    if (spot) byId.set(spot.id, spot);
  }
  return [...byId.values()];
}

const SG_CENTRE = { latitude: 1.3521, longitude: 103.8198 };

/**
 * Scout spots to bookmark: Text Search for a dish (optionally near an area).
 * One Places call. Results outside the bias radius are dropped.
 */
export async function searchSpotsToBookmark(opts: {
  apiKey: string;
  query: string;
  areaName?: string;
  lat?: number;
  lng?: number;
  radiusMeters?: number;
}): Promise<Restaurant[]> {
  const where = opts.areaName?.trim();
  const textQuery = `${opts.query.trim()} ${where ? `${where} ` : ""}Singapore`.trim();
  const hasPoint = opts.lat != null && opts.lng != null;
  const radius = Math.min(50000, opts.radiusMeters ?? (hasPoint ? 5000 : 30000));
  const centre = hasPoint
    ? { latitude: opts.lat as number, longitude: opts.lng as number }
    : SG_CENTRE;

  const data = await callPlacesApi(opts.apiKey, "searchText", {
    textQuery,
    maxResultCount: 10,
    languageCode: "en",
    regionCode: "SG",
    locationBias: { circle: { center: centre, radius } },
  });

  const spots = placesToSpots(data.places ?? [], {
    areaId: where ?? "singapore",
  });
  if (!hasPoint) return spots;
  return spots.filter((spot) =>
    isWithinRadiusKm(centre.latitude, centre.longitude, spot.lat, spot.lng, radius / 1000),
  );
}

const PLACE_ID_PATTERN = /^[A-Za-z0-9_-]{6,200}$/;

export function isValidPlaceId(id: string | null | undefined): id is string {
  return typeof id === "string" && PLACE_ID_PATTERN.test(id);
}

/**
 * Live details for spots someone shared. Place Details (New) with the same
 * field set as search. Returns null when Google has no such place.
 */
export async function fetchPlaceDetails(opts: {
  apiKey: string;
  placeId: string;
}): Promise<Restaurant | null> {
  if (!isValidPlaceId(opts.placeId)) return null;
  const res = await fetch(
    `https://places.googleapis.com/v1/places/${encodeURIComponent(opts.placeId)}?languageCode=en&regionCode=SG`,
    {
      headers: {
        "X-Goog-Api-Key": opts.apiKey,
        "X-Goog-FieldMask": PLACES_SEARCH_FIELD_MASK.replaceAll("places.", ""),
      },
      cache: "no-store",
    },
  );
  if (res.status === 404) return null;
  const data = (await res.json()) as PlaceResult & {
    error?: { message?: string };
  };
  if (!res.ok) {
    throw new Error(data.error?.message ?? `Places API error (${res.status})`);
  }
  return (
    placesToSpots([{ ...data, id: data.id ?? opts.placeId }], {
      areaId: "shared",
    })[0] ?? null
  );
}

export function placesToRestaurants(
  places: PlaceResult[],
  opts: {
    areaId: string;
    selected: string[];
    forceCuisine?: string;
    textSearch?: boolean;
    priceFilter?: PriceFilter;
    foodKind?: FoodKind;
  },
): Restaurant[] {
  const byId = new Map<string, Restaurant>();
  const priceFilter = opts.priceFilter ?? "any";
  const foodKind = opts.foodKind ?? "meal";

  for (const p of places) {
    if (!p.id || !p.displayName?.text) continue;
    if (isNonEateryPlace(p)) {
      continue;
    }
    // Text Search ranks anything matching the query, including jeans shops
    // with no food type. Nearby is already constrained to makan types.
    if (opts.textSearch && !hasFoodEvidence(p)) {
      continue;
    }
    if (classifyFoodKind(p) !== foodKind) {
      continue;
    }
    if (opts.textSearch && opts.forceCuisine === "Salad" && !isSaladPlace(p)) {
      continue;
    }

    const lat = p.location?.latitude;
    const lng = p.location?.longitude;
    if (lat == null || lng == null) continue;

    const priceLevel = priceLevelFromPlace(p);
    if (!matchesPriceFilter(priceLevel, priceFilter)) continue;

    const name = p.displayName.text;
    const address = p.formattedAddress ?? name;
    const placeId = p.id;
    // Nearby already constrained by cuisine types. Do not drop on the mapped
    // label — mistags like dumpling_restaurant → "Dumpling restaurant" were
    // wiping Chinese shortlists even though Google returned them for Chinese.
    const cuisine =
      opts.forceCuisine ?? cuisineFromPlace(p, opts.selected);

    byId.set(placeId, {
      id: placeId,
      placeId,
      name,
      area: opts.areaId,
      cuisine,
      priceLevel,
      lat,
      lng,
      address,
      googleMapsQuery: `${name} ${address}`,
      googleMapsUri: p.googleMapsUri,
      priceRangeText: priceRangeTextFromPlace(p),
      rating: ratingFromPlace(p),
      photoName: photoNameFromPlace(p),
      openNow: openNowFromPlace(p),
    });
  }

  return [...byId.values()];
}

function mealExcludedTypes(): string[] {
  return [...EXCLUDED_NON_EATERY_NEARBY];
}

/** Primary only — `bar`/`cafe` on types[] is common on restaurants & kopitiams. */
function mealExcludedPrimaryTypes(): string[] {
  return [...SNACK_NEARBY_TYPES, ...DRINK_NEARBY_TYPES];
}

async function fetchByFoodKind(opts: {
  apiKey: string;
  lat: number;
  lng: number;
  radiusMeters: number;
  areaId: string;
  areaName?: string;
  priceFilter: PriceFilter;
  foodKind: "snack" | "drinks";
}): Promise<Restaurant[]> {
  const includedPrimaryTypes = [
    ...(opts.foodKind === "snack" ? SNACK_NEARBY_TYPES : DRINK_NEARBY_TYPES),
  ];
  const excludedTypes = [
    ...EXCLUDED_NON_EATERY_NEARBY,
    ...(opts.foodKind === "snack" ? DRINK_NEARBY_TYPES : SNACK_NEARBY_TYPES),
  ];

  const circle = {
    center: {
      latitude: opts.lat,
      longitude: opts.lng,
    },
    radius: opts.radiusMeters,
  };

  const nearbyBody = {
    includedPrimaryTypes,
    excludedTypes,
    excludedPrimaryTypes: excludedTypes,
    maxResultCount: 20,
    rankPreference: "DISTANCE" as const,
    languageCode: "en",
    regionCode: "SG",
    locationRestriction: { circle },
  };

  // Tea kiosks in malls are often primaryType "service" (Beutea @ Mapletree)
  // so includedPrimaryTypes misses them. A second Nearby on types[] catches them
  // without a Text Search that ranks island-wide bubble-tea chains.
  const [nearbyData, teaTypeData] = await Promise.all([
    callPlacesApi(opts.apiKey, "searchNearby", nearbyBody),
    opts.foodKind === "drinks"
      ? callPlacesApi(opts.apiKey, "searchNearby", {
          includedTypes: [...DRINK_TEA_JUICE_TYPES],
          excludedTypes: [...EXCLUDED_NON_EATERY_NEARBY, "manufacturer"],
          maxResultCount: 20,
          rankPreference: "DISTANCE",
          languageCode: "en",
          regionCode: "SG",
          locationRestriction: { circle },
        })
      : Promise.resolve({ places: [] as PlaceResult[] }),
  ]);

  const merged = new Map<string, PlaceResult>();
  for (const p of [...(nearbyData.places ?? []), ...(teaTypeData.places ?? [])]) {
    if (p.id) merged.set(p.id, p);
  }

  return placesToRestaurants([...merged.values()], {
    areaId: opts.areaId,
    selected: [],
    priceFilter: opts.priceFilter,
    foodKind: opts.foodKind,
  });
}

async function callPlacesApi(
  apiKey: string,
  endpoint: "searchNearby" | "searchText",
  body: Record<string, unknown>,
): Promise<PlacesNearbyResponse> {
  const res = await fetch(
    `https://places.googleapis.com/v1/places:${endpoint}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": apiKey,
        "X-Goog-FieldMask": PLACES_SEARCH_FIELD_MASK,
      },
      body: JSON.stringify(body),
    },
  );

  const data = (await res.json()) as PlacesNearbyResponse;
  if (!res.ok) {
    throw new Error(
      data.error?.message ?? `Places API error (${res.status})`,
    );
  }
  return data;
}

async function fetchSaladViaTextSearch(opts: {
  apiKey: string;
  lat: number;
  lng: number;
  radiusMeters: number;
  areaId: string;
  areaName?: string;
  priceFilter?: PriceFilter;
  foodKind?: FoodKind;
}): Promise<Restaurant[]> {
  const locationLabel = opts.areaName?.trim() || "near me";
  const circle = {
    center: {
      latitude: opts.lat,
      longitude: opts.lng,
    },
    radius: opts.radiusMeters,
  };

  const [nearbyData, textData] = await Promise.all([
    callPlacesApi(opts.apiKey, "searchNearby", {
      includedPrimaryTypes: [...SALAD_PRIMARY_TYPES],
      excludedTypes: mealExcludedTypes(),
      excludedPrimaryTypes: mealExcludedPrimaryTypes(),
      maxResultCount: 20,
      rankPreference: "DISTANCE",
      languageCode: "en",
      regionCode: "SG",
      locationRestriction: { circle },
    }),
    callPlacesApi(opts.apiKey, "searchText", {
      textQuery: `salad ${locationLabel} Singapore`,
      maxResultCount: 20,
      languageCode: "en",
      regionCode: "SG",
      locationBias: { circle },
      includedType: "restaurant",
    }),
  ]);

  const merged = new Map<string, PlaceResult>();
  for (const p of [...(nearbyData.places ?? []), ...(textData.places ?? [])]) {
    if (p.id) merged.set(p.id, p);
  }

  return placesToRestaurants([...merged.values()], {
    areaId: opts.areaId,
    selected: ["Salad"],
    forceCuisine: "Salad",
    textSearch: true,
    priceFilter: opts.priceFilter ?? "any",
    foodKind: "meal",
  });
}

/** Salad lookups use 2 Places API calls. */
export const SALAD_SEARCH_API_COST = 2;

/** Drinks: cafe/bar Nearby + tea/juice types Nearby. */
export const DRINKS_SEARCH_API_COST = 2;

/**
 * Nearby / Text Search with priceLevel → Enterprise SKU
 * (free tier ~1,000/month). Salad and drinks use 2 calls.
 */
export async function fetchNearbyFoodPlaces(opts: {
  apiKey: string;
  lat: number;
  lng: number;
  radiusMeters: number;
  areaId: string;
  areaName?: string;
  cuisines?: string[];
  priceFilter?: PriceFilter;
  foodKind?: FoodKind;
}): Promise<Restaurant[]> {
  const foodKind = opts.foodKind ?? "meal";
  const selected = foodKind === "meal" ? (opts.cuisines ?? []) : [];
  // Always fetch every price; the API route filters. Google Nearby
  // ignores priceLevels, so post-filter on a mixed 20-hit set is the
  // only way — and sharing that set across $ / $$ / any saves quota.
  const priceFilter: PriceFilter = "any";

  if (foodKind === "meal" && cuisineUsesTextSearch(selected)) {
    return fetchSaladViaTextSearch({ ...opts, priceFilter });
  }

  if (foodKind === "snack" || foodKind === "drinks") {
    return fetchByFoodKind({
      ...opts,
      foodKind,
      priceFilter,
    });
  }

  const picked = selected.filter((c) => c && c !== "any");
  // One Nearby call with several primary types under-fills: Bukit Panjang
  // with Chinese + Thai + Japanese + Korean came back with 4 places, while
  // the same cuisines searched one at a time returned about 20. Search each
  // cuisine on its own and merge.
  if (picked.length > 1) {
    const batches = await Promise.all(
      picked.map((cuisine) =>
        fetchNearbyFoodPlaces({ ...opts, cuisines: [cuisine], priceFilter }),
      ),
    );
    const byId = new Map<string, Restaurant>();
    for (const batch of batches) {
      for (const spot of batch) byId.set(spot.id, spot);
    }
    return [...byId.values()];
  }

  const primaryTypes = googleTypesForFilters(selected);
  const rankPreference = "DISTANCE" as const;

  const usePrimary = selected.length > 0;
  const excludedTypes = mealExcludedTypes();
  const excludedPrimaryTypes = mealExcludedPrimaryTypes();

  const body = usePrimary
    ? {
        includedPrimaryTypes: (primaryTypes.length
          ? primaryTypes
          : [...DEFAULT_INCLUDED_TYPES]
        ).slice(0, 50),
        excludedTypes,
        excludedPrimaryTypes,
        maxResultCount: 20,
        rankPreference,
        languageCode: "en",
        regionCode: "SG",
        locationRestriction: {
          circle: {
            center: {
              latitude: opts.lat,
              longitude: opts.lng,
            },
            radius: opts.radiusMeters,
          },
        },
      }
    : {
        includedTypes: [...DEFAULT_INCLUDED_TYPES],
        excludedTypes,
        excludedPrimaryTypes,
        maxResultCount: 20,
        rankPreference,
        languageCode: "en",
        regionCode: "SG",
        locationRestriction: {
          circle: {
            center: {
              latitude: opts.lat,
              longitude: opts.lng,
            },
            radius: opts.radiusMeters,
          },
        },
      };

  const data = await callPlacesApi(opts.apiKey, "searchNearby", body);

  return placesToRestaurants(data.places ?? [], {
    areaId: opts.areaId,
    selected,
    priceFilter,
    foodKind: "meal",
  });
}

/**
 * One Text Search when Nearby's mixed 20-hit set is too thin after price /
 * kind filters. Restricted to a viewport around the same circle, then
 * haversine-clipped so island-wide chains cannot leak in.
 */
export async function fetchThinShortlistFallback(opts: {
  apiKey: string;
  lat: number;
  lng: number;
  radiusMeters: number;
  areaId: string;
  areaName?: string;
  cuisines?: string[];
  priceFilter: PriceFilter;
  foodKind: FoodKind;
}): Promise<Restaurant[]> {
  const foodKind = opts.foodKind;
  const selected = foodKind === "meal" ? (opts.cuisines ?? []) : [];
  const rectangle = circleToViewport(opts.lat, opts.lng, opts.radiusMeters);
  const priceLevels = shouldSendPriceLevels(opts.priceFilter)
    ? googlePriceLevels(opts.priceFilter)
    : null;

  const body: Record<string, unknown> = {
    textQuery: fallbackTextQuery({
      kind: foodKind,
      cuisines: selected,
      price: opts.priceFilter,
      areaName: opts.areaName,
    }),
    maxResultCount: 20,
    languageCode: "en",
    regionCode: "SG",
    locationRestriction: { rectangle },
  };
  if (priceLevels?.length) {
    body.priceLevels = priceLevels;
  }

  const data = await callPlacesApi(opts.apiKey, "searchText", body);
  const mapped = placesToRestaurants(data.places ?? [], {
    areaId: opts.areaId,
    selected,
    forceCuisine:
      foodKind === "meal" && selected.length === 1 && selected[0] !== "any"
        ? selected[0]
        : undefined,
    textSearch: true,
    priceFilter: "any",
    foodKind,
  });

  const radiusKm = opts.radiusMeters / 1000;
  return mapped.filter((r) =>
    isWithinRadiusKm(opts.lat, opts.lng, r.lat, r.lng, radiusKm),
  );
}
