# Houselocked

A mobile-first Halloween house hunt. A host provides 10–15 photos, confirms the room and object facts, then reviews a deterministic set of room-to-room puzzles before publishing a guest link. Guests see room clues, answer prompts, and request hints. Interior photos are private to the host by default.

## Production trial

Try the live app at **https://houselocked.vercel.app**. The bundled demo needs no account. The live host flow uses private photo storage and AI room/object suggestions, with every clue fact reviewed and confirmed by the host before publishing. A synthetic-image production test verified upload, analysis, and deletion; a complete manual-fact game was published and played through all eight puzzles. See [the plan](docs/PLAN.md) for verified scope and planned features.

To try your own hunt, open `/create`, save the private host link, upload room photos or enter facts manually, confirm safe clues, assemble and review the route, then share only the guest link. Do a physical walkthrough before guests arrive.

## Local development

```bash
npm ci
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
