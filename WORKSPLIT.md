# Work split (two Claude Code sessions, one repo)

Two building sessions work in this same folder at the same time. Read this before touching anything. The planning pack is in `../ai-summit/` (read `00-start-here.md` first, then `02-product-spec.md` for screens and the "Signal" design).

## Who owns what

Session A, backend (the main terminal): setup, database, data, agents, API.
- `supabase/` (migrations and seed), `scripts/`
- `src/lib/**` (database client, model client, facts gate, the two agents, session helpers)
- `src/app/api/**` (every route handler)
- `src/app/health/` (health page) and `src/app/auth/callback/route.ts` (Google sign-in callback)
- `package.json` and `package-lock.json` (installs), `.env.example`, `next.config.ts`, `vitest.config.ts`
- `src/lib/contract.ts`: the shared types. Backend owns it. Frontend imports it and asks for changes instead of editing it.

Session A leads: Drake talks only to Session A, and Session A directs Session B and pushes.

Session B, frontend and design (the second terminal): every screen and the look.
- `src/app/**` pages and layouts, except `src/app/api/**` and `src/app/health/`
- `src/components/**`, `src/app/globals.css`, fonts, `public/**`
- `src/mocks/**` (fixture data typed with `contract.ts`, so screens can be built before the API is live)

Both: `AGENT-LOG.md` (add your own entries, mark which session), `README.md` (backend writes setup, frontend writes the product part).

## Git rules for two sessions in one working tree

- Commit only your own paths: `git add <your paths>`, never `git add -A` or `git add .`.
- Never run `git stash`, `git reset`, `git checkout -- .` or `git clean`: they would wipe the other session's unsaved work.
- Plain commit messages, no attribution lines.
- Need a package? Session B asks Session A (through Drake) so `package.json` has one writer.
- Only Drake pushes, and only the branch he names.

## How the frontend talks to the backend

All data comes from JSON route handlers under `/api`. Types are in `src/lib/contract.ts`. Every response is either the data or `{ "error": string }` with a non-200 status. Money is whole naira (number). "Today" is Africa/Lagos.

Who is signed in: for the first version, a demo account switcher. `POST /api/session` with `{ "userId" }` sets a cookie; `GET /api/session` returns the current user or null; `DELETE /api/session` signs out. Google sign-in comes later and will not change these routes.

Routes (status: planned until the backend marks them live here):
- `GET /api/health`: `{ ok, db }`.
- `GET /api/demo-users`: the demo accounts for the switcher (`DemoUser[]`).
- `GET /api/areas`: `Area[]`.
- `GET /api/around-me`: vendors near the signed-in eater (`AroundMeVendor[]`).
- `GET /api/vendors/[id]`: one vendor with today's menu (`VendorDetail`).
- `GET /api/plan/today`: today's plan for the signed-in eater (`PlanResponse`). If there is no plan yet, the backend asks the meal agent. If no model is reachable, it returns `{ status: "offline" }` and the screen says "The planner is offline". Never show a made-up plan.
- `POST /api/plan/today`: plan again (same response).
- `POST /api/chat` with `{ message }`: the meal agent answers (`ChatReply`), for "why no fruit?".
- `GET /api/vendor/nudges`: open one-tap questions for the signed-in vendor (`VendorNudge[]`).
- `POST /api/vendor/nudges/[id]` with `{ answer }`: answer one. A "No" to "still available" makes the eater plans that used it re-plan.
- Vendor intake, one question per screen: `POST /api/intake/start` with `{ businessName }`, `POST /api/intake/location` with `{ areaId, landmark }`, `POST /api/intake/menu` with `{ text }` returns the agent's read-back (`IntakeReadBack`), `POST /api/intake/confirm` with `{ items }` saves after the vendor taps Yes.

## Rules both sessions keep

- The meal agent decides what is balanced and writes every reason. The frontend shows the agent's words in the violet "agent voice" style and never writes its own nutrition text.
- Every screen with food advice shows: "General healthy-eating guidance, not medical advice." The footer says "Sample data".
- Vendor screens: one question per screen, big buttons with an icon and a word, no map, no pin.
- Mobile first at 320 px, keyboard and screen-reader friendly, reduced motion respected, no hover-only controls, correct capitalisation.
- No secrets in the repo. Sample data only.

## Notes for both sessions

- This is Next.js 16.5.3. Its own docs are in `node_modules/next/dist/docs/`; read them instead of relying on memory (for example, route `params` are a Promise, and middleware is now called proxy).
- Do not run `next build` while a dev server is running (they share `.next`). Ask Drake first.
- Tests: `npm test` (vitest). Lint: `npm run lint`.
