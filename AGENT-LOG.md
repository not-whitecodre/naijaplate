# Agent log

Required by the Kwara AI Summit 2.0 hackathon: which agents and tools were used, what I asked, how I checked and tested the work, and what I fixed or decided myself. One entry per prompt. No secrets or real personal data.

Building agents used at the venue: two Claude Code sessions (Claude Opus 5.5 and Claude Sonnet 5.5) in two terminals. Claude Code is my own tool and subscription, not something the hackathon provided. The app itself runs on the OpenRouter key the organisers provided (model: anthropic/claude-haiku-5.5). Session A owns the backend, database and setup. Session B owns the frontend and design. The split is in `WORKSPLIT.md`.

## Entry 0 (before the event)

Planning only, 2026-12-17 evening and 2026-12-18 morning. Claude Code with web search wrote the ten planning documents (event rules, product spec, data model, agent design, stack decision, build order, prompt pack, sample data plan, submission drafts) and a design mockup used as a picture only. No application code. I rejected its first design (a rules-based planner with a no-AI fallback) and had it redesigned so the AI agent plans and judges balance, location and the vendor network come first, vendors are non-technical, and the users are everyday Nigerians.

## Entry 1, Friday 18 Dec, about 12:45 (Session A)

- Agent or tool: Claude Code, Claude Opus 5.5.
- What I asked: read the planning pack, restate it, then scaffold the app with the recommended stack.
- What I directed or decided myself: switched from the planned GitHub Copilot to Claude Code; split the work across two sessions (backend and frontend) so both halves move at once; app folder outside the notes folder.
- What the agent produced: Next.js 16.5.3 app (TypeScript, App Router, Tailwind, ESLint), backend libraries (Supabase, zod, Gemini SDK, vitest), `WORKSPLIT.md` with file ownership, git rules and the API routes, and the shared types in `src/lib/contract.ts`.
- How I tested or checked it: after the scaffold I used the health page on my phone and my laptop. The home page only showed a placeholder pill, but the health page confirmed the database was linked. The AI model was not linked yet at that point.
- What failed or surprised me: the package install was slow on the venue Wi-Fi.
- What I fixed or decided myself afterwards: looking at the whole system at the start, it felt generic, with too much sample data everywhere. I decided to make it feel like something I am getting ready to ship, so I changed the look, the flow and the requirements to suit an MVP.
- Result: accepted by me once the quality of the system changed from a prototype to a full working MVP.

## Entry 2, Friday 18 Dec (Session B, frontend and design)

- Agent or tool: Claude Code, Claude Opus 5.5 (second terminal, frontend only).
- What I asked: build the "Signal" design system with every component first, and a component sheet to review it.
- What I directed or decided myself: design system before screens; the agent shows up as short violet notes on normal screens, not chat bubbles (my feedback on the pre-event mockup); the mockup is used as a picture only.
- What the agent produced: design tokens in `src/app/globals.css` (Tailwind 4 theme), Space Grotesk and Inter through `next/font` (both SIL Open Font License 1.1), hand-drawn line icons, components in `src/components/` (buttons, vendor choice buttons, badges, prices, fields, notices, agent note and "ask the agent", food-group bar, meal card, budget meter, vendor card, demo account card, vendor question screen and menu read-back, header, footer with "Sample data"), typed fixtures in `src/mocks/fixtures.ts`, and a living component sheet at `/design`.
- How I tested or checked it: `tsc --noEmit` and ESLint clean; `/design` renders on the dev server with the required lines ("Sample data", "General healthy-eating guidance, not medical advice.", "The planner is offline"); checked the custom tokens compile. I also looked at it myself on a narrower screen and it was fine.
- What failed or surprised me: Next 16's dev server generated an `AGENTS.md` file on first start.
- What I fixed or decided myself afterwards: fixtures never contain made-up nutrition text: every place the agent would write is a marked placeholder. After my own look I asked for more space inside the elements, so the screens do not feel heavy to non-technical users.
- Result: fine on a narrow screen; I asked for more breathing room inside elements.

## Entry 3, Friday 18 Dec, about 13:00 to 13:25 (Session A)

- Agent or tool: Claude Code, Claude Opus 5.5.
- What I asked: switch the in-app model to OpenRouter (the organisers announced credits), build the database and the first routes, then the facts gate with tests (prompts 3 and 4).
- What I directed or decided myself: OpenRouter instead of Gemini; I ran the migration and seed myself in the Supabase SQL editor after reading them; the secret key stays in `.env.local`, never in chat or git; the two sessions now message each other directly, with me approving the plans.
- What the agent produced: schema with every table locked (row level security on, no policies, server-only access), seed generated from the sample data CSVs, routes for health, demo users, session, areas, Around me and vendor detail, and the facts gate (`src/lib/gate.ts`) with 14 tests plus 6 for the model client.
- How I tested or checked it: counts match the sample plan (6 areas, 6 links, 7 vendors, 28 dishes, 41 menu items, 7 recipes, 4 eaters). Called every route with curl: 401 without an account, 403 for a vendor on Around me, 404 for a bad id, Tunde sees 4 nearby vendors with the right open or closed state for Friday 13:20. Mutation check: turned off the avoided-food rule on purpose, one test failed, then restored it (20 of 20 pass).
- What failed or surprised me: the test tool would not install at first because the scaffold pinned Node types 20; fixed by matching them to Node 24 rather than forcing the install. Supabase showed a destructive-query warning for the seed's reset line, which was expected.
- What I fixed or decided myself afterwards: I did not choose the meal time windows used for "open for this meal" (breakfast 6 to 11, lunch 11 to 16, dinner 16 to 22, snack any time). The agent proposed them. I kept them because they seem appropriate, and I wanted to check them against health guidance. The check (web search, 19 Dec): no dietary guideline sets clock times for breakfast, lunch or dinner, and reviews of meal timing call the evidence limited and mixed (for example [Timing of Breakfast, Lunch, and Dinner, PubMed](https://pubmed.ncbi.nlm.nih.gov/31684003/)); the only Nigerian meal-time figures I found were in travel guides, not surveys (about 7 to 10 breakfast, 12 or 1 to 4 lunch, 7 to 9 in the evening for dinner). So the windows stay an assumption, used only to decide whether a vendor is open for a meal, and the windows are deliberately wide so a vendor is not wrongly hidden.
- Result: accepted.

## Entry 4, Friday 18 Dec, about 13:45 to 14:20 (Session A)

- Agent or tool: Claude Code, Claude Opus 5.5. In-app model: anthropic/claude-haiku-5.5 through the organisers' OpenRouter key (chosen from the five models the key allows: fast and reliable at tool calls, light on credit).
- What I asked: build the meal agent (prompt 7) with tools, the plan route and the honest offline state, then run it against the real model and judge it against the answer key in 08-sample-data-plan.md.
- What I directed or decided myself: one "find options for a meal" tool instead of three fetch tools, to keep runs short on venue Wi-Fi; a replan may only change the affected meal (locked in code); an over-budget plan can only be saved with an honest "missing" note.
- What the agent produced: `src/lib/agents/` (meal agent, prompt text, service), `src/lib/data/plans.ts`, `GET/POST /api/plan/today`. 28 tests with a fake model.
- How I tested or checked it: real runs on the dev server. Tunde: 5 tool steps, about 26,000 tokens, 23 seconds, ₦2,850 of ₦4,000, all five food groups, valid against the gate; a different plan from my answer key but balanced by the guidance. Ibrahim (₦1,500, honest-limit case): stayed within budget, said plainly that breakfast has no staple and showed the arithmetic. Read the stored tool steps for each run.
- What failed or surprised me: (1) the model wrote the word "None" in the missing field; (2) it "thought out loud" in the stretch suggestion ("... (not on the menu there) -- instead"); (3) in that text it claimed Sade's had no boiled egg, which was false: the tool had listed it; (4) for Ibrahim it explained the fix in "missing" but gave no stretch suggestion.
- What I fixed or decided myself afterwards: empty-looking answers ("None", "N/A") are now stored as empty, with a test; tightened the instructions: final text only, stretch suggestions must name an item, vendor and price exactly as the tool returned them, and the honest-limit case must always carry a stretch suggestion. Re-ran Tunde: the stretch text came back clean and correct.
- Result: accepted with changes.

## Entry 5, Friday 18 Dec, about 14:30 to 15:20 (Session A)

- Agent or tool: Claude Code, Claude Opus 5.5 (Session A), directing Session B. In-app: anthropic/claude-haiku-5.5.
- What I asked: real accounts (Google sign-in through Supabase, onboarding routes), then the vendor's one-tap daily questions with replanning (prompt 9, checkpoint C6).
- What I directed or decided myself: build the real app (real sign-in and onboarding) instead of demo screens, keeping sample accounts only as a secondary way in; Session A directs Session B and I talk only to Session A; questions about dishes that eaters' plans use today are asked first; replans run after the vendor already has an answer.
- What the agent produced: auth and onboarding routes, migration 0002, `src/lib/data/nudges.ts`, vendor question routes, portion and "available now" on planned items.
- How I tested or checked it: as Iya Basira, answered "No, sold out" to the amala. Tunde's replan changed only lunch (pounded yam with efo riro and a boiled egg, same vendor), with a change note, other meals untouched, within budget. Read the stored run records for both eaters.
- What failed or surprised me: Ibrahim's replan failed twice. First it ran out of steps and its final save arrived empty (the reply was likely cut off); then the model answered in plain text and never saved. Both times nothing was saved, and the plan screen showed the amala as sold out instead of pretending. Session B noticed the plan said "two bananas" while one item was listed: the menu item's portion is "2 pieces", so the screen was missing the portion, not the agent wrong. Session B also caught the wording "Is the Stewed beans still available".
- What I fixed or decided myself afterwards: longer reply limit, the same 12 steps for replans, a "save now" hint on the last step, and a reminder (at most twice) when the agent stops without saving, with tests. Re-ran Ibrahim: a valid ₦1,150 plan with an honest missing note and a correct stretch suggestion. Questions now read "Do you still have ... today?". Plans now show each item's portion.
- Result: accepted with changes.

## Entry 6, Friday 18 Dec, about 15:20 to 16:10 (Session A)

- Agent or tool: Claude Code, Claude Opus 5.5 (Session A). In-app: anthropic/claude-haiku-5.5.
- What I asked: the vendor intake agent (prompt 6), a way for vendors to mark a dish sold out directly, and the eater's follow-up questions (prompt 10).
- What the agent produced: the menu reader (`src/lib/agents/intake.ts`) with intake routes; `POST /api/vendor/availability`; the question agent (`src/lib/agents/chat.ts`) with `GET/POST /api/chat`. The question agent can only change the plan through a tool that re-plans the named meals with the same facts gate; it cannot write the plan or the profile.
- How I tested or checked it: the four test menus from the sample plan on the real model. "jollof 500, fried plantain 200, moi moi 300" matched the catalogue dishes with correct prices. Pidgin and short names ("dodo") worked. Ofada rice with ayamase and egusi soup came back as new dishes with fish and meat questions instead of guesses. The injection line was ignored and listed as unclear. As Ibrahim: "why no vegetable at dinner?" gave an honest budget answer with the exact price; "I don't want dodo, swap it" re-planned dinner only, with a change note, ₦1,250 of ₦1,500. Tests for both agents use the fake model.
- What failed or surprised me: the model sometimes skips a question it should ask, so code now adds a Yes/No question for every "possible" avoid tag and copies catalogue tags over whatever the model said.
- Result: accepted.

## Entry 7, Friday 18 Dec, evening (Session A)

- Agent or tool: Claude Code, Claude Opus 5.5 (Session A).
- What I asked: make plan generation faster (it took 60 to 90 s in the worst runs), then build the backend for the seller dashboard and a public marketplace that the frontend session was asked to build.
- What the agent found and did: read the stored run records and timed each step. The long runs were the planner asking for options meal by meal and re-checking in loops. Options now go in the first prompt, saving a plan checks the facts itself, and the run ends as soon as the plan is saved: 15 to 18 s in repeated real runs. The model itself needs 12 to 14 s of that, so I stopped there. Then: a public market and vendor page, a vendor overview, menu edit, remove and add, and shop details.
- How I tested or checked it: timed real plans for two eaters before and after; checked the public routes without signing in; checked every write route refuses sample accounts; ran add-dishes and the duplicate check on a throwaway vendor (removed afterwards). An auto-mode check stopped one test that would have sent a delete to a real sample dish if the guard were wrong, so I reran it with a made-up id. Real-vendor edit and remove need a Google vendor account, so Drake will try those.
- Result: accepted.

## Entry 8, Friday 18 Dec, late afternoon and evening (Session A directing Session B)

- Agent or tool: Claude Code, Claude Opus 5.5 and Claude Sonnet 5.5 (Session A on Opus and then Sonnet; Session B on Opus). In-app: anthropic/claude-haiku-5.5.
- What I asked: make Google sign-in work end to end and publish the Google app so anyone can use it; images and a storage bucket for vendor and dish photos; a footer that only shows on public pages; a sign out for every account; a public marketplace with no dashboard around it; a homepage hero that fits the screen; smoother page transitions; email sign-in with a code; separate sign-in and sign-up pages; a collapsible sidebar with no wrapping buttons; confirmation toasts; our own controls instead of the browser's.
- What I directed or decided myself: Google sign-in first, email code second; where each public and private screen should differ; the reference screenshots for the sign-in page and the market; no animation reused from the home page on the sign-in page, and compact buttons; I created the Google app settings and the Supabase project, ran every migration in the SQL editor myself, and tested on my laptop. I had made a Cloudflare bucket; the agent recommended Supabase Storage instead because it was already connected, and I accepted that.
- What the agents produced: Google and email-code sign-in (the same account-finishing code for both), migrations 0002 and 0003, a storage helper and upload route that checks the file's real type and size, photo upload screens, the public market and storefront, sidebar with an icon-only mode, a toast system, a Select and a confirm dialog built from scratch, the offline page that reads where you were going, and a context-aware sign-in and sign-up pair.
- How I tested or checked it: every push was built first in a clean copy of the exact commit, and I stopped on any failure (one push earlier failed because I used a command that always reported success; production never went down, and I changed how I check). I tested the upload route with a valid image, a text file renamed .png and an oversized file, then removed the test files. I signed in as a real Google vendor myself, uploaded a cover photo and saw it on the market.
- What failed or surprised me: Google's consent screen still shows the Supabase address rather than the app name; fixing it needs brand verification or a paid custom domain, so I moved on. Google kept signing me in as the same account in a private window; the fix was to make Google always show its account chooser. The offline page was serving a stale cached copy with the wrong wording; the service worker's cache names changed so the old copy is dropped.
- What I fixed or decided myself afterwards: I read nine screenshots of my own real-vendor test and listed 13 problems (a Sample data tag on my real account, my name where the shop name belonged, a cut-off sidebar card, step counts that repeated, narrow headings and skeleton loaders, a floating save bar, uneven market cards). Both agents fixed them.
- Result: accepted with changes.

## Entry 9, Friday 18 Dec, night (Session A directing Session B)

- Agent or tool: Claude Code, Claude Sonnet 5.5 (Session A) and Claude Opus 5.5 (Session B).
- What I asked: make setup real, not demo. Location should use the phone's position or a map search, not six fixed areas; the landmark should be found for you; the menu should be a proper listing with photos, description and ingredients so eaters can see what they are buying; add-dishes should be as flexible; onboarding should be centred on the question, with no header on desktop; buttons and page elements should have motion.
- What I directed or decided myself: the map instead of the area picker; transparency about ingredients as the point of the listing; the pin is public and the app must say so; eaters' locations stay private.
- What the agents produced: migration 0004 (description, ingredients, how to find the shop), a place search and nearby-landmark route that asks OpenStreetMap's public geocoder from the server (rate-limited, signed-in only), a pin that fills the area from the nearest of six area centres, dish cards with ingredient chips, a menu reader that takes structured cards and keeps the vendor's own price, description and ingredients, a Leaflet map component, the centred onboarding layout, press and rise-in motion that turns off for reduced motion, and skeleton loaders shaped like the real pages.
- How I tested or checked it: real model runs on structured dish cards (the vendor's text kept, tags and a fish question for ofada rice added by the agent); real searches against the place service; a clean-copy build of each commit; Session A added the pin-privacy line and the eater landmark wording to Session B's list after its UX sweep. I ran the migration and checked the new columns and area centres exist before anything was pushed, because pushing first would have broken reads on the live site.
- What failed or surprised me: a coding-agent auto-mode check stopped one write test against a real vendor; I redid it read-only or with made-up ids. A build once failed only because Google Fonts was unreachable from this machine; the retry passed.
- Result: accepted. Not yet checked by me on a phone end to end.

## Entry 10, Saturday 19 Dec, just after midnight (Session A)

- Agent or tool: Claude Code, Claude Sonnet 5.5. In-app: anthropic/claude-haiku-5.5, and Gemini 3.5 Flash-Lite as backup.
- What I asked: a security pass, then a Gemini fallback (my Google AI Studio key), then the docs.
- What the agent found and did: with only the browser's public key it read zero rows from every table; all 31 API routes need a sign-in or serve only public data; no secret appears in the browser code or in the git history; the dependency audit found nothing. One real gap: anyone can make Google accounts, and each has its own plan limit, so many accounts could drain the shared model budget. Now all agent runs are capped per hour across the whole app. Sold-out switches are limited, and every page sends headers against framing and sniffing, and allows location for our own pages only.
- Gemini: one OpenAI-compatible client now serves OpenRouter and Gemini. First real run failed: Gemini 3 models need a hidden "thought signature" sent back with each tool call, and my client dropped it. Fixed and tested. Second finding: Gemini Flash-Lite saved plans over the budget (₦2,000 of ₦1,500) with a thin excuse. The gate now sends an over-budget plan back twice before it accepts an honest "missing" note, for every model. Then the same eater's plans came in at ₦1,250 and ₦1,450, within budget, and less balanced than Claude's, with the gaps stated.
- What I fixed or decided myself afterwards: I chose the Flash-Lite model after reading my AI Studio limits (the bigger models allow about 20 requests a day on the free tier); I set it as a backup, not the main model; I set the keys in Vercel.
- Result: accepted.

## Entry 11, Saturday 19 Dec, morning (Session A directing Session B)

- Agent or tool: Claude Code, Claude Sonnet 5.5 (Session A) and Claude Opus 5.5 (Session B). In-app: anthropic/claude-haiku-5.5 (Gemini 3.5 Flash-Lite as backup). The supplier part and the Android app use no model.
- What I asked: more onboarding choices with a "custom" option where it fits; an account page with a profile photo and email change; the "Ask about today's plan" box moved into a header button and sheet; an Android app; and a small, safe supplier part.
- What I directed or decided myself: I chose the Capacitor route for the Android app over a web-only wrapper, because I know it and wanted to control permissions; I chose "small and safe" for suppliers (a price list and a short enquiry that the supplier answers with one tap, no orders or payments) after the agent recommended skipping suppliers and I wanted it as long as it stayed honest; I asked for a loading spinner, Google sign-in inside the app, and a vertically centred sign-in page after trying the app on my own phone.
- What the agents produced: migrations 0005 to 0008, the account and photo routes, the suppliers backend and screens, a Capacitor project with a native loading screen and a signed release build, and a way to sign in with Google through the phone's browser and return to the app.
- How I tested or checked it: I installed the app on my phone over USB and looked at the screens; each push was built first in a clean copy; the supplier routes were checked live with sample accounts (reads, a blocked write, a rejected short note) without changing sample data.
- What failed or surprised me: the app's status bar covered the header on Android 16; the app was killed by the phone whenever I left it to read my email code, so sign-in now remembers its step; Google refuses to sign in inside an embedded web view.
- What I fixed or decided myself afterwards: I noticed the public pages did not mention suppliers at all and asked for them to be updated.
- Result: accepted with changes.

## Entry 12, Saturday 19 Dec, late morning (Session A directing Session B)

- Agent or tool: Claude Code, Claude Sonnet 5.5 (Session A) and Claude Opus 5.5 (Session B). In-app: anthropic/claude-haiku-5.5 through the organisers' key.
- What I asked: more ways for the AI to help vendors so they keep using the app: reading a menu from a photo, AI-written dish descriptions, and a short daily summary. I also asked that eaters can see the vendors' own food photos.
- What I directed or decided myself: all three features, with a hard stop at 11:00 and the rule that each one only suggests: the photo fills the normal menu box and goes through the same read-back, the description is only a draft, and the summary may use only real counts. I checked first that the model could read an image through the organisers' key.
- What the agents produced: three small server routes with their own limits (and the app-wide hourly cap), a vision call for the menu photo, a description writer limited to the dish name and ingredients, a summary built from counts the code computes (lines with any other number or any price talk are dropped), and the screens for each. Unit tests cover the cleaning of the model's replies (59 in all).
- How I tested or checked it: a real menu image went through the real model and came back as exact dish and price lines; a description used only the ingredients given; the summary used only the real counts; non-images and signed-out calls are refused; each push was built in a clean copy first.
- What failed or surprised me: a first helper test failed because the helper file imported a server-only module that tests cannot load; I moved the type imports. Handwriting and glare will still make the photo reader wrong sometimes, so the screen tells the vendor to check.
- Result: accepted.

