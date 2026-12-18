# Agent log

Required by the Kwara AI Summit 2.0 hackathon: which agents and tools were used, what I asked, how I checked and tested the work, and what I fixed or decided myself. One entry per prompt. No secrets or real personal data.

Building agents used at the venue: two Claude Code sessions (Claude Opus 5.5) in two terminals. Session A owns the backend, database and setup. Session B owns the frontend and design. The split is in `WORKSPLIT.md`.

## Entry 0 (before the event)

Planning only, 2026-12-17 evening and 2026-12-18 morning. Claude Code with web search wrote the ten planning documents (event rules, product spec, data model, agent design, stack decision, build order, prompt pack, sample data plan, submission drafts) and a design mockup used as a picture only. No application code. I rejected its first design (a rules-based planner with a no-AI fallback) and had it redesigned so the AI agent plans and judges balance, location and the vendor network come first, vendors are non-technical, and the users are everyday Nigerians.

## Entry 1, Friday 18 Dec, about 12:45 (Session A)

- Agent or tool: Claude Code, Claude Opus 5.5.
- What I asked: read the planning pack, restate it, then scaffold the app with the recommended stack.
- What I directed or decided myself: switched from the planned GitHub Copilot to Claude Code; split the work across two sessions (backend and frontend) so both halves move at once; app folder outside the notes folder.
- What the agent produced: Next.js 16.5.3 app (TypeScript, App Router, Tailwind, ESLint), backend libraries (Supabase, zod, Gemini SDK, vitest), `WORKSPLIT.md` with file ownership, git rules and the API routes, and the shared types in `src/lib/contract.ts`.
- How I tested or checked it: (fill in: lint, build, dev server on phone at 320 px).
- What failed or surprised me: the package install was slow on the venue Wi-Fi.
- What I fixed or decided myself afterwards: (fill in).
- Result: (fill in).

## Entry 2, Friday 18 Dec (Session B, frontend and design)

- Agent or tool: Claude Code, Claude Opus 5.5 (second terminal, frontend only).
- What I asked: build the "Signal" design system with every component first, and a component sheet to review it.
- What I directed or decided myself: design system before screens; the agent shows up as short violet notes on normal screens, not chat bubbles (my feedback on the pre-event mockup); the mockup is used as a picture only.
- What the agent produced: design tokens in `src/app/globals.css` (Tailwind 4 theme), Space Grotesk and Inter through `next/font` (both SIL Open Font License 1.1), hand-drawn line icons, components in `src/components/` (buttons, vendor choice buttons, badges, prices, fields, notices, agent note and "ask the agent", food-group bar, meal card, budget meter, vendor card, demo account card, vendor question screen and menu read-back, header, footer with "Sample data"), typed fixtures in `src/mocks/fixtures.ts`, and a living component sheet at `/design`.
- How I tested or checked it: `tsc --noEmit` and ESLint clean; `/design` renders on the dev server with the required lines ("Sample data", "General healthy-eating guidance, not medical advice.", "The planner is offline"); checked the custom tokens compile. (Fill in: my own look on a phone at 320 px.)
- What failed or surprised me: Next 16's dev server generated an `AGENTS.md` file on first start.
- What I fixed or decided myself afterwards: fixtures never contain made-up nutrition text: every place the agent would write is a marked placeholder.
- Result: (fill in).

## Entry 3, Friday 18 Dec, about 13:00 to 13:25 (Session A)

- Agent or tool: Claude Code, Claude Opus 5.5.
- What I asked: switch the in-app model to OpenRouter (the organisers announced credits), build the database and the first routes, then the facts gate with tests (prompts 3 and 4).
- What I directed or decided myself: OpenRouter instead of Gemini; I ran the migration and seed myself in the Supabase SQL editor after reading them; the secret key stays in `.env.local`, never in chat or git; the two sessions now message each other directly, with me approving the plans.
- What the agent produced: schema with every table locked (row level security on, no policies, server-only access), seed generated from the sample data CSVs, routes for health, demo users, session, areas, Around me and vendor detail, and the facts gate (`src/lib/gate.ts`) with 14 tests plus 6 for the model client.
- How I tested or checked it: counts match the sample plan (6 areas, 6 links, 7 vendors, 28 dishes, 41 menu items, 7 recipes, 4 eaters). Called every route with curl: 401 without an account, 403 for a vendor on Around me, 404 for a bad id, Tunde sees 4 nearby vendors with the right open or closed state for Friday 13:20. Mutation check: turned off the avoided-food rule on purpose, one test failed, then restored it (20 of 20 pass).
- What failed or surprised me: the test tool would not install at first because the scaffold pinned Node types 20; fixed by matching them to Node 24 rather than forcing the install. Supabase showed a destructive-query warning for the seed's reset line, which was expected.
- What I fixed or decided myself afterwards: (fill in: meal time windows used for "open for this meal" are breakfast 6 to 11, lunch 11 to 16, dinner 16 to 22).
- Result: accepted.
