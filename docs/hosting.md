# Hosting on Vercel with Supabase

`vercel.json` runs `pnpm vercel-build`: it migrates the database (production
builds only), then builds with the Nitro plugin, which `vite.config.ts` adds
only when `VERCEL` is set. `pnpm dev`, `pnpm build` and `pnpm start` work as
before on any other host.

Environment variables, for **Production** only:

- `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASS`: Supabase's transaction
  pooler (Project → Connect). The direct address needs IPv6, which Vercel lacks.
- `DB_CA`: the project's CA certificate (Database settings → SSL). With it the
  connection is encrypted and the certificate is checked.
- `DB_POOL`: connections per instance; `3` suits serverless.
- `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`: font files, see `font-storage.md`.
- `API_KEY`: Verify.MN, for the SMS step before a download.

Migrating also turns on row security for every table. Supabase otherwise lets
anyone with the public key read the `public` schema through its web API; the
app connects as the owner of the tables and is not affected.

Vercel refuses requests over 4.5 MB, so font uploads there are capped at 4 MB
per file, and per family in the bulk import. Adding Ө, Ү on `/add` runs in the
browser and keeps its 20 MB limit.
