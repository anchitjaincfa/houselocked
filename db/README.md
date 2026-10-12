# Data layer

`db/migrations/001_init.sql` creates a non-public `houselocked` schema. The GitHub Action applies it through the Neon unpooled connection. Application routes use `DATABASE_URL` and private Vercel Blob. Hosts have a random secret token; only its SHA-256 hash is stored. Guests receive an httpOnly session cookie. Home photos remain private and are re-encoded on the server before upload. The AI model returns suggestions only; compilation uses host-confirmed facts.

The API capability response reflects configured services, while `visionVerified` only becomes true after a real deployed photo analysis smoke test and `VISION_VERIFIED=true`. Daily purge and complete retention verification remain release gates.
