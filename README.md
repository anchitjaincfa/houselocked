# Houselocked

A mobile-first Halloween house hunt. A host provides 10–15 photos, confirms the room and object facts, then reviews a deterministic set of room-to-room puzzles before publishing a guest link. Guests see room clues, answer prompts, and request hints. Interior photos are private to the host by default.

## Current prototype

The bundled demo is playable without accounts, storage, or AI. Demo progress stays in the browser. Live host creation and publishing depend on configured persistence and photo storage; the UI reports service availability rather than implying those actions succeeded.

## Local development

```bash
npm install
npm run dev
npm run typecheck
```

Copy `.env.example` to `.env.local` only when integrations are available. See `docs/PLAN.md` for the product and service plan.

## Routes

- `/` — overview and entry points
- `/create` — host workflow and service readiness
- `/host/[id]` — host session shell
- `/play` — guest code entry
- `/play/demo` — playable sample hunt
- `/play/live` — invited guest hunt

The API is documented in `docs/PLAN.md`. Never put a host token in a guest link. Guest responses must omit uploaded interior photos.
