# Data layer status

No live database migration is applied by this build. The playable sample uses checked-in, hand-tagged facts and browser-local progress. `/api/capabilities` reports `mode: demo`, and `/api/games` returns 503. The app must not suggest it has stored or analyzed user home photos.

Live mode needs a private database schema, private photo storage, host and guest capability-token sessions, server-side answer persistence, image re-encoding and EXIF verification, a real vision adapter, deletion jobs, and retention checks before the capability response changes.
