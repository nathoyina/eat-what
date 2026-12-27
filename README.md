<p align="center">
  <img src="public/puffy.svg" alt="Puffy, a smiling curry puff" width="160" height="160" />
</p>

# Eat What?

Can't decide what to eat in Singapore? Eat What picks three nearby makan spots.

**[Open Eat What](https://eat-what-sg.vercel.app)** · Free · No signup

Eat What is a Singapore makan picker. Choose a neighbourhood, spin with Puffy the curry puff, and get three real nearby spots from Google Maps.

## The problem

Lunch and dinner often stall on Maps reviews and a long argument. Eat What skips that: pick a neighbourhood, spin, and choose from three real nearby places.

## How it works

1. **Pick where you are eating.** Use your location, or choose one of 74 Singapore neighbourhoods.
2. **Filters start with defaults.** After you pick a place, Kind is Meal, Reach is Walk (500 m), Price is Any, and Cuisine is Any. Change Kind to Snack or Drinks, widen Reach, set a budget, or pick a cuisine.
3. **Find spots, then spin.** Eat What loads live Google Maps places. Puffy picks three.
4. **Swipe or tap.** Swipe left to skip. Tap a card for details, then Open in Maps, Share, or Save.

Saved spots stay on this device.

<p align="center">
  <img src="docs/three-cards-mobile.png" alt="Three nearby makan spots in Tiong Bahru after a spin" width="320" />
</p>

## Built for Singapore

Eat What searches live places around Singapore neighbourhoods: hawker stalls, restaurants, cafes, snack shops, and bars.

- **Meal** — lunch, dinner, hawker food
- **Snack** — dessert and bites
- **Drinks** — tea, coffee, cafes, and bars

Reach can be a walk (500 m, 1 km, or 1.5 km), a short ride, or anywhere in the area. Price runs from `$` to `$$$`. Meal searches can also filter cuisine: Chinese, Japanese, Korean, Thai, Indian, Vietnamese, Italian, Western, Malay, Salad, Seafood, or Fast Food.

Neighbourhoods include Tiong Bahru, Katong, Holland Village, Tampines, Jurong East, Woodlands, and the rest of the 74-area list in the app.

## Why Eat What

- Instant. No account.
- Real Singapore spots from Google Places.
- Built around Singapore neighbourhoods, plus GPS search around you.
- Made for a phone: spin, swipe, tap, open Maps.

## Local development

<details>
<summary>Tech stack, environment variables, and commands</summary>

**Stack:** Next.js 16, React 19, TypeScript, Tailwind CSS 4. Tests run with Vitest. Place search uses the Google Places API (New) on the server.

**Environment variables** (copy `.env.local.example` to `.env.local`):

| Name | Required | Purpose |
| --- | --- | --- |
| `GOOGLE_PLACES_API_KEY` | Yes, for live search | Server-side Places API key. `GOOGLE_MAPS_API_KEY` and `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` are fallbacks. |
| `PLACES_MONTHLY_CAP` | No | Soft monthly Places cap. Defaults to 900, hard max 1000. |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | No | Google Analytics 4 ID. Omit locally to skip loading gtag. |
| `NEXT_PUBLIC_SITE_URL` | No | Canonical site URL for metadata. Falls back to the Vercel URL, then `http://localhost:3000`. |

```bash
npm install
cp .env.local.example .env.local
# set GOOGLE_PLACES_API_KEY in .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

```bash
npm test        # vitest
npm run lint
npm run build
npm start       # serve the production build
```

</details>
