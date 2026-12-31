<p align="center">
  <img src="public/puffy.svg" alt="Puffy, a smiling curry puff" width="160" height="160" />
</p>

# Eat What?

A phone-first makan app for Singapore. Spin the wheel to decide what to eat, bookmark the hidden spots you swear by, and send the list to friends.

## Spin

1. Pick **Near me** or a neighbourhood.
2. Set what, how far, budget, and cuisine. Defaults are filled in for you.
3. Tap **Find spots**, then **Spin!**. The wheel lands on one real nearby place.
4. Open it in Google Maps, spin again, or save it to your spots with the dishes it is famous for.

## Hidden spots

**Spots** keeps your favourites on this device, grouped by Singaporean food: Hainanese chicken rice, laksa, prawn mee, nasi lemak, char kway teow, bak chor mee, and more. Add a spot by dish and area, tag what it is famous for, and leave yourself a tip.

**Share** turns a list into a link. Friends open it, see the spots with live details, and can save them to their own list. Nothing is stored on a server; the list travels inside the link.

Spots stay on the device. There is no account.

## Local development

Next.js 16, React 19, TypeScript, Tailwind CSS 4. Tests run with Vitest. Place search uses the Google Places API (New) on the server.

Copy `.env.local.example` to `.env.local` and set:

| Name | Required | Purpose |
| --- | --- | --- |
| `GOOGLE_PLACES_API_KEY` | Yes, for live search | Server-side Places API key. |
| `PLACES_MONTHLY_CAP` | No | Soft monthly Places cap. |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | No | Google Analytics 4 ID. Omit to skip gtag. |

```bash
npm install
cp .env.local.example .env.local
npm run dev
```

```bash
npm test
npm run lint
npm run build
```
