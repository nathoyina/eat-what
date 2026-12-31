/**
 * Singaporean food categories for bookmarking hidden spots.
 * `query` is what we send to Google Text Search when scouting a new spot.
 */
export type Dish = {
  id: string;
  label: string;
  /** Short label for chips and tabs. */
  short: string;
  emoji: string;
  query: string;
};

export const DISHES: readonly Dish[] = [
  { id: "chicken-rice", label: "Hainanese Chicken Rice", short: "Chicken rice", emoji: "🍗", query: "Hainanese chicken rice" },
  { id: "laksa", label: "Laksa", short: "Laksa", emoji: "🍜", query: "laksa" },
  { id: "prawn-mee", label: "Prawn Mee", short: "Prawn mee", emoji: "🦐", query: "prawn mee" },
  { id: "nasi-lemak", label: "Nasi Lemak", short: "Nasi lemak", emoji: "🍚", query: "nasi lemak" },
  { id: "char-kway-teow", label: "Char Kway Teow", short: "Char kway teow", emoji: "🥘", query: "char kway teow" },
  { id: "bak-chor-mee", label: "Bak Chor Mee", short: "Bak chor mee", emoji: "🍝", query: "bak chor mee" },
  { id: "wanton-mee", label: "Wanton Mee", short: "Wanton mee", emoji: "🥟", query: "wanton mee" },
  { id: "hokkien-mee", label: "Hokkien Mee", short: "Hokkien mee", emoji: "🍤", query: "Hokkien prawn mee" },
  { id: "bak-kut-teh", label: "Bak Kut Teh", short: "Bak kut teh", emoji: "🍲", query: "bak kut teh" },
  { id: "satay", label: "Satay", short: "Satay", emoji: "🍢", query: "satay" },
  { id: "roti-prata", label: "Roti Prata", short: "Roti prata", emoji: "🫓", query: "roti prata" },
  { id: "chilli-crab", label: "Chilli Crab", short: "Chilli crab", emoji: "🦀", query: "chilli crab" },
  { id: "kaya-toast", label: "Kaya Toast & Kopi", short: "Kaya toast", emoji: "☕", query: "kaya toast kopitiam" },
  { id: "cai-fan", label: "Cai Fan", short: "Cai fan", emoji: "🍛", query: "economy rice cai fan" },
];

export const DISH_NOTE_MAX = 140;

const BY_ID = new Map(DISHES.map((dish) => [dish.id, dish]));

export function dishById(id: string | null | undefined): Dish | null {
  if (!id) return null;
  return BY_ID.get(id) ?? null;
}

export function isDishId(id: unknown): id is string {
  return typeof id === "string" && BY_ID.has(id);
}

/** Known dish ids only, de-duplicated, in DISHES order. */
export function normaliseDishIds(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const wanted = new Set(raw.filter(isDishId));
  return DISHES.filter((dish) => wanted.has(dish.id)).map((dish) => dish.id);
}

/** Best-effort guess from a place or dish name, e.g. "Tian Tian Hainanese Chicken Rice". */
export function guessDishIds(text: string | null | undefined): string[] {
  if (!text) return [];
  const t = text.toLowerCase();
  const rules: [string, RegExp][] = [
    ["chicken-rice", /chicken rice|hainanese/],
    ["laksa", /laksa|lemak( |-)?(bee ?hoon|noodles)/],
    ["prawn-mee", /prawn (mee|noodle)|hae mee|har mee/],
    ["nasi-lemak", /nasi lemak/],
    ["char-kway-teow", /char kway teow|char kuay teow|\bckt\b/],
    ["bak-chor-mee", /bak chor mee|minced meat noodle|bak chor/],
    ["wanton-mee", /wan ?ton mee|wantan mee/],
    ["hokkien-mee", /hokkien (prawn )?(mee|noodle)/],
    ["bak-kut-teh", /bak kut teh|\bbkt\b/],
    ["satay", /satay/],
    ["roti-prata", /prata|roti canai/],
    ["chilli-crab", /chilli crab|chili crab|pepper crab/],
    ["kaya-toast", /kaya|kopitiam|kopi/],
    ["cai-fan", /cai fan|economy rice|mixed rice|nasi padang/],
  ];
  return rules.filter(([, re]) => re.test(t)).map(([id]) => id);
}

export function cleanNote(raw: unknown): string | undefined {
  if (typeof raw !== "string") return undefined;
  const note = raw.replace(/\s+/g, " ").trim().slice(0, DISH_NOTE_MAX);
  return note || undefined;
}
