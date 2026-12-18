# NaijaPlate

An AI-driven food network that helps everyday Nigerians eat balanced meals on a budget.

Built at the Kwara AI Summit 2.0 AI Hackathon, Ilorin Innovation Hub, 18 to 19 December 2026.

Live: https://naijaplate.vercel.app

## What it does

- **Vendors** (canteens, street kitchens) never fill in forms. They type their menu in plain words, in English or Pidgin. An AI agent reads it back ("I understood: Jollof rice, ₦500...") and asks a Yes or No question when a dish could hide a food someone avoids (for example fish in egusi soup). Nothing is saved until the vendor taps Yes. After that they only answer one-tap questions such as "Do you still have jollof rice today?", and can mark a dish sold out.
- **Eaters** sign in with Google once and tell the app their area, daily budget, meals and foods they avoid. A second AI agent plans their day from open vendors near them (and simple home cooking), within budget, and explains every meal in plain words. If the budget cannot buy a balanced day, it says what is missing and what a little more money would fix.
- **When something changes** (a vendor sells out), the agent re-plans only the affected meal and says why.
- **Questions**: the eater can ask "why no fruit?" or "swap the fish". Answers come from the saved plan. Swaps go through the same checks as a normal plan.

Visitors can also open a **sample account** without signing in. Vendors, prices and the sample accounts are fictional sample data. This is general healthy-eating guidance, not medical advice.

## How the AI is used, and where the code has the final word

- The AI agents decide what a balanced meal is (using the FAO food-based dietary guidelines for Nigeria and the WHO healthy diet fact sheet) and write the explanations. Model: `anthropic/claude-haiku-5.5` through OpenRouter, behind one swappable model client (`src/lib/model/`).
- Plain code checks facts and never trusts the model for them (`src/lib/gate.ts`): that a vendor and dish exist and belong together, are open and available now, are served at that meal, avoid the person's foods, and fit the budget. Prices and names are copied from the database, never from model text. A plan that fails the checks is not saved.
- There is deliberately **no rules-based fallback planner**. If the model is offline, the app says so and keeps the last plan.
- Names, landmarks and coordinates of eaters are never sent to the model.
- Text typed by vendors and eaters is treated as data, not instructions (tested with an injection line).

## Stack

Next.js 16 (App Router), React 19, TypeScript, Tailwind 4, Supabase (Postgres and Google sign-in), OpenRouter, Vercel. Tests: vitest.

## Run it

```bash
npm install
cp .env.example .env.local   # fill in your own keys; never commit them
npm run dev
npm test && npm run lint
```

Database: run `supabase/migrations/*.sql` in order, then `supabase/seed.sql` (sample data), in the Supabase SQL editor.

## How this was built (disclosure)

Two AI tools were involved, and they are separate:

- **The app's AI** (meal agent and menu reader) runs on `anthropic/claude-haiku-5.5` through OpenRouter, using the API key the hackathon organisers provided.
- **The coding agents**: I built the app with Claude Code, my own tool and subscription. It was not provided by the hackathon. Two Claude Code sessions ran in two terminals, one for backend and database, one for frontend and design, with the work split in `WORKSPLIT.md`. They used Claude Opus 5.5 and Claude Sonnet 5.5.

The full record of what I asked, what the agents produced, how I checked it, what failed and what I decided or fixed myself is in [`AGENT-LOG.md`](./AGENT-LOG.md). Planning documents were also written with Claude Code before the event (entry 0 in the log).

Checks: unit tests run against a fake model (including the facts gate, which was mutation-checked); the agents were also run against the real model on the planning pack's test inputs, and the results are in the log, including the failures.

## Known limits

- Meal windows (breakfast 06:00 to 11:00, lunch 11:00 to 16:00, dinner 16:00 to 22:00) are an assumption.
- Food groups, not calories or nutrients.
- Areas, not exact locations or maps.
- Sample data covers Ilorin only.
