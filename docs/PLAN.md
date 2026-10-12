# Houselocked: product and delivery plan

Source: IdeaBrowser email, October 11, 2026, “Your house as a Halloween biz.” The brief is a mobile haunted escape room built from 10–15 photos of a real home: use vision to identify rooms and objects, fit 20–30 reusable puzzle templates to the house, guide guests from room to room, and run manual test orders before automating the business.


## Release status (October 11 production trial)

**Live verified:** Private GitHub repo and Vercel trial; persistent game creation; consented private photo upload with server re-encoding; AI room/object suggestions; host review, edits, manual facts and confirmation; deterministic compilation from confirmed safe facts; publishing; accountless guest joins, hints, answers, progress and a final lock; explicit game/photo deletion. Synthetic-image production tests covered the photo path, and a full manual-fact game was played to completion and deleted. The compiler registers 28 template implementations, several of which are transformations of the same physical clue rather than distinct puzzle mechanisms.

**Live verified controls and retention:** Host team progress, skip/unblock, guest-code rotation and session revocation, guest safety instructions, whole-game deletion, and the authenticated scheduled purge. A remote synthetic production smoke covered upload, fact confirmation, stale compile rejection, publish/join, skip, cooldown/unblock, code rotation and deletion. The deletion tombstone job rechecks private Blob prefixes for two days to clean up late or interrupted uploads. CI checks TypeScript, engine tests and a production build.

**Planned after this trial:** Multiple seasonal themes, intensity and age presets, accessible clue variants, printable cards, QR checkpoints, richer team controls, orders/payments and a staffed manual-test service. The journeys and feature inventory below describe the product direction; this release status defines what has actually been verified.

## Product promise

A host uploads home photos, reviews suggested rooms and objects, confirms every fact used by a puzzle, and publishes a physical room-to-room game. Guests play on phones with clues, answer entry, hints, shared progress, and a final escape. Halloween is the first theme; theme data permits birthdays and seasonal packs later. A sample game and manual tagging are useful fallback modes, but neither counts as verified live vision.

## Review decisions

Four adversarial Claude planning rounds were completed on October 11. Round 1 exposed solvability, physical-versus-virtual, safety and privacy risks. Round 2 restored real photo analysis to the intended first release. Round 3 specified private storage, immutable compiled versions, server-side answers, token separation, deletion, and publish gates. Round 4 argued for a photo puzzle pack; we retained the original physical room-to-room game and accepted its warning to report partial capability honestly. Every build step receives a Claude review after executable checks.

## Host journey

1. Create a game with a secret host link; choose theme, intensity, length (5, 8, or 12 puzzles), age band and accessible rooms.
2. Upload 10–15 photos. Browser and server re-encode images to remove EXIF. Store privately and use a configured vision provider to suggest rooms, objects, hazards and sensitive content. Failed photos enter a manual review path.
3. Review only the suggestions needed for selected puzzles. Edit labels, locations, counts and text; reject sensitive or unsafe items; mark rooms and objects off-limits. All answer-bearing facts require explicit host confirmation and a day-of check.
4. Compile, inspect and playtest the puzzle graph. The host can edit and recompile. Publish only when all gates pass.
5. Share the guest link and optional print cards, watch team progress, send hints, skip an impossible puzzle, revoke access, and delete the game and photos.

## Guest journey

Join without an account, read physical safety rules, follow room clues, enter answers, request tiered hints, collect fragments and solve a final meta puzzle. Phone state resumes after reload. Guest payloads contain no answers or private photos by default. Accessible variants avoid color-only clues and unsafe movement.

## Architecture

Next.js App Router and TypeScript on Vercel; private GitHub repository and GitHub Actions for remote CI. A server-side Postgres adapter stores games, rooms, photos, facts, compiled versions, puzzles, secrets, sessions and progress. A private object store holds photos. A vision adapter yields schema-validated suggestions; a manual adapter enters the same fact schema. No browser bundle receives database or model credentials. No project working tree is kept on the user's computer.

An immutable compiler takes confirmed facts, configuration and seed. Templates declare eligibility, answer derivation, hints, physical action and estimated duration. The compiler rejects unconfirmed, ambiguous, sensitive, hazardous and off-limits facts; unreachable graph nodes; cycles; answer leakage; excessive repetition; and duration outside the chosen preset. The same confirmed input and seed yield the same ordered puzzles. Each compiled snapshot has its own ID, and a running guest session stays pinned to one compiled snapshot.

Host bearer token: 256 random bits, placed in a URL fragment, supplied by the host page in a request header and stored server-side only as a hash. Guest join token is separate, revocable and scoped to a game session. Mutating routes check Origin. Attempts and analysis calls are rate limited. Responses use no-referrer, noindex and no-store. GET routes have no side effects.

Photo processing explicitly records consent and the configured provider. Host delete-now and daily purge remove stored images and rows; failed deletes remain queued for retry. The app never claims a retention guarantee or zero-retention provider policy without an actual verification of the configured infrastructure.

## Feature inventory

P0 product scope (see release status above for verification): private game creation and editing; 10–15 photo intake; EXIF removal; private storage; per-photo vision analysis and manual recovery; room/object/hazard/sensitive review; fact confirmation; deterministic template compiler; short/standard/long games; Halloween theme and intensity; mobile guest play; hints, skips and progress; host live controls; accountless guest joins; deletion and retention jobs; sample game; security headers and rate limits; accessible clue variants; CI and real deployment smoke.

P1: expand to 20–30 distinct eligible mechanisms, room QR checkpoints, printable clue kit, photo crops by explicit consent, richer host analytics, replay and more theme packs. P2: concierge orders, payments, multi-house host accounts, timed team competition, offline play and calibrated difficulty. The 20–30 template target belongs to the product brief and is a release target; report the actual implemented count.

## Execution gates

1. Private repo, documented plan, remote CI and production deployment. The trial link identifies demo/manual/live capability truthfully.
2. Host data/auth routes and cross-game authorization tests.
3. Photo pipeline with real private storage, EXIF verification, actual vision smoke and host confirmation.
4. Compiler invariants, independent solve simulation and guest-safe projection tests.
5. Mobile host and guest end-to-end run on a deployed URL, including reload, hints, override, revoke and deletion.
6. Claude review and fixes for each step, then final privacy/security and production smoke checks.

If infrastructure credentials are missing, the repository and demo can be deployed, but the photo-to-game product remains incomplete. The final report must distinguish code present, deployed behavior and verified live vision.
