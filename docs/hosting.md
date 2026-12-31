# Hosting on Vercel with Supabase

`vercel.json` runs `pnpm vercel-build`: it migrates the database (production
builds only), then builds with the Nitro plugin, which `vite.config.ts` adds
only when `VERCEL` is set. `pnpm dev`, `pnpm build` and `pnpm start` work as
before on any other host.

Settings come from Supabase's own Vercel integration (Supabase → organization →
Integrations → Vercel → add a project connection). It fills in `POSTGRES_URL`,
`SUPABASE_URL` and the server key, so no password is copied by hand. The app
checks Supabase's certificate with the root in `src/server/supabase-ca.ts`.

Add by hand, for **Production** only:

- `API_KEY`: Verify.MN, for the SMS step before a download.

For another Postgres host, set `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER` and
`DB_PASS` instead, plus `DB_CA` (PEM) for TLS. They win over `POSTGRES_URL`.
`DB_POOL` sets connections per instance (3 on Vercel, else 10).

Migrating also turns on row security for every table. Supabase otherwise lets
anyone with the public key read the `public` schema through its web API; the
app connects as the owner of the tables and is not affected.

Vercel refuses requests over 4.5 MB, so font uploads there are capped at 4 MB
per file, and per family in the bulk import. Adding Ө, Ү on `/add` runs in the
browser and keeps its 20 MB limit.
