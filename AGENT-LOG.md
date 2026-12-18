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
