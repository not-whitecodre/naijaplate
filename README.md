# NaijaPlate

A tool for small food vendors in Ilorin, with an AI food network on top. Vendors set up a menu by typing or photo and an AI agent helps them run it; a second agent plans everyday Nigerians' balanced, on-budget meals from the vendors that are open nearby, so the vendors get the customers.

Built for the Build track (tools for small businesses and builders).

Built at the Kwara AI Summit 2.0 AI Hackathon, Ilorin Innovation Hub, 18 to 19 December 2026.

Live: https://naijaplate.vercel.app

## What it does

- **Vendors** (canteens, street kitchens, grill stands, fruit stalls) sign in with Google or an email code and set up a shop in a few short steps: a business name, the shop's spot on a map (use my location, or search and drag a pin; nearby landmarks are suggested and the area is worked out from the pin), opening days and hours, and the menu. The menu is a listing: a card per dish with a photo, price, portion, a short description and ingredients. They can also paste a list in plain words (English or Pidgin). An AI agent reads it back ("I understood: Jollof rice, ₦1,000...") and asks a Yes or No question when a dish could hide a food someone avoids (for example fish in egusi soup). Nothing is saved until the vendor confirms. After that they answer one-tap questions such as "Do you still have jollof rice today?", mark a dish sold out, and edit prices, dishes, photos and shop details.
- **Help for vendors from the agent** (it suggests, the vendor confirms; nothing saves by itself): photograph a menu board or a paper menu and the agent types it into the menu box (the vendor edits it and goes through the same read-back, so nothing is saved unchecked; the photo is sent to the model to be read and is not stored); a "Write it for me" button drafts a short dish description from the dish name and ingredients only; and "Your day at a glance" on the Overview gives a short plain summary written from real counts (how many eaters' plans use the vendor's food today, the top dish, dishes without photos, old prices). The counts are computed by code and the agent may only use those numbers; lines with any other number or any price talk are dropped.
- **Eaters** sign in once and tell the app their area, daily budget, meals and foods they avoid. A second AI agent plans their day from open vendors near them (and simple home cooking), within budget, and explains every meal in plain words. If the budget cannot buy a balanced day, it says what is missing and what a little more money would fix.
- **Suppliers** (market sellers of rice, tomatoes, pepper, oil and similar) sign up in one page: a business name, an area, and a price list with an in-stock switch for each item. Vendors open "Suppliers near you" (nearest first, search by ingredient), read a supplier's price list and send a short enquiry; the supplier answers with one tap: Seen, Can supply or Can't supply. There are no orders, payments, delivery, chat or phone numbers, and no AI model on this part. Prices are the supplier's own; NaijaPlate does not check them.
- **When something changes** (a vendor sells out, removes a dish or changes a price), the agent re-plans only the affected meal and says why.
- **Questions**: the eater can ask "why no fruit?" or "swap the fish". Answers come from the saved plan. Swaps go through the same checks as a normal plan.
- **The public market** (no sign-in) shows open vendors with photos, dishes, prices, descriptions, ingredients and a map, so people can look before they join.

Visitors can also open a **sample account** without signing in. The seeded vendors, prices and sample accounts are fictional sample data and are labelled as such. This is general healthy-eating guidance, not medical advice.

## How the AI is used, and where the code has the final word

- The AI agents decide what a balanced meal is (using the FAO food-based dietary guidelines for Nigeria and the WHO healthy diet fact sheet) and write the explanations. Model: `anthropic/claude-haiku-5.5` through OpenRouter, behind one swappable model client (`src/lib/model/`). A second provider, Google's Gemini (`gemini-3.5-flash-lite` through its OpenAI-compatible endpoint), can be the main model or an automatic backup when OpenRouter is unreachable (`MODEL_PROVIDER`, `MODEL_FALLBACK_PROVIDER`).
- Plain code checks facts and never trusts the model for them (`src/lib/gate.ts`): that a vendor and dish exist and belong together, are open and available now, are served at that meal, avoid the person's foods, and fit the budget. Prices and names are copied from the database, never from model text. A plan that fails the checks is not saved.
- There is deliberately **no rules-based fallback planner**. If the model is offline, the app says so and keeps the last plan.
- Names, landmarks and coordinates of eaters are never sent to the model. A shop's pin is public once a vendor sets it (the app says so where they set it).
- One shared model budget serves everyone, so all agent runs are capped per hour, and each person is limited per ten minutes (counted in the database).
- Text typed by vendors and eaters is treated as data, not instructions (tested with an injection line).

## Stack

Next.js 16 (App Router), React 19, TypeScript, Tailwind 4, Supabase (Postgres, Google and email-code sign-in, Storage for photos), OpenRouter and Google Gemini for the models, Vercel for hosting. Tests: vitest (51 tests).

Open-source code and services used besides the frameworks: [Leaflet](https://leafletjs.com) (BSD-2) for the map, map tiles and place data from [OpenStreetMap](https://www.openstreetmap.org/copyright) (© OpenStreetMap contributors, ODbL), place search and nearby landmarks through the public [Photon](https://photon.komoot.io) geocoder (OpenStreetMap data), Space Grotesk and Inter fonts (SIL Open Font License 1.1). The icons and illustrations are drawn for this project.

## Run it

```bash
npm install
cp .env.example .env.local   # fill in your own keys; never commit them
npm run dev
npm test && npm run lint
```

Database: run `supabase/migrations/*.sql` in order (0001 to 0008), then `supabase/seed.sql` (sample data), in the Supabase SQL editor. Photos need a public Supabase Storage bucket (name in `SUPABASE_STORAGE_BUCKET`, default `naijaplate-images`). Optional: `npx tsx --env-file=.env.local scripts/upload-dish-images.mts <folder>` sets catalogue dish photos from files named by dish id.

Settings (names only, see `.env.example`): `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `SUPABASE_PUBLISHABLE_KEY`, `OPENROUTER_API_KEY`, `OPENROUTER_MODEL`, `MODEL_PROVIDER`, `MODEL_FALLBACK_PROVIDER`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `SUPABASE_STORAGE_BUCKET`. Google sign-in is switched on in Supabase Auth. Email-code sign-in sends a 6-digit code through custom SMTP set up in Supabase (Authentication, Emails), with the code length set to 6.

## How this was built (disclosure)

Two AI tools were involved, and they are separate:

- **The app's AI** (meal agent and menu reader) runs on `anthropic/claude-haiku-5.5` through OpenRouter, using the API key the hackathon organisers provided.
- **The coding agents**: I built the app with Claude Code, my own tool and subscription. It was not provided by the hackathon. Two Claude Code sessions ran in two terminals, one for backend and database, one for frontend and design, with the work split in `WORKSPLIT.md`. They used Claude Opus 5.5 and Claude Sonnet 5.5.

The full record of what I asked, what the agents produced, how I checked it, what failed and what I decided or fixed myself is in [`AGENT-LOG.md`](./AGENT-LOG.md). Planning documents were also written with Claude Code before the event (entry 0 in the log).

Android app: `mobile/` is a small Capacitor shell that loads the live site (one codebase, always current), with only internet, location and camera permissions, a native loading screen, an offline screen, and Google sign-in handed through the phone's browser. Build steps and what differs from the web are in `mobile/README.md`. The signed APK is served at `/naijaplate.apk`; the signing key is kept out of the repo.

Checks: 56 unit tests run against a fake model (including the facts gate, which was mutation-checked); the agents were also run against the real model on the planning pack's test inputs, and the results are in the log, including the failures.

## Known limits

- Meal windows (breakfast 06:00 to 11:00, lunch 11:00 to 16:00, dinner 16:00 to 22:00) are an assumption.
- Food groups, not calories or nutrients.
- The supplier part is small on purpose: it is an enquiry board, not a marketplace. Sample suppliers' prices are illustrative.
- Ilorin only. Walking time between the six areas is approximate, and a shop's area is the nearest of six area centres to its pin.
- Prices on the sample vendors are illustrative. Real vendors set their own, and the app asks them to confirm when a price is old.
- A dish's avoid-tags (fish, egg, meat, milk, groundnut) are suggested by the agent and confirmed by the vendor, so an allergy still needs a word with the vendor. The app says so on dish pages.
- The backup model (Gemini Flash-Lite) writes plans that are less balanced than the main model's, and it is slower. It is a backup.
- Place search and landmarks depend on the free public OpenStreetMap services. If they are down, a vendor can still choose an area by hand.
- Rate limits for sign-in codes and place search are per server instance, so they are soft. The limits that protect the model budget are counted in the database.
