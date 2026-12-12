# Font file storage

Uploaded fonts can use Supabase Storage. Catalogue metadata remains in the
existing PostgreSQL database and account/session handling is unchanged.

Set these server environment variables in **Darmal → Environment**:

- `SUPABASE_URL`: the project URL, such as `https://your-project.supabase.co`.
- `SUPABASE_SERVICE_ROLE_KEY`: the project's legacy service-role API key.
- `SUPABASE_STORAGE_BUCKET`: optional; defaults to `fonts`.

The service-role key must never have a `VITE_` prefix or be sent to the browser.
Use separate Supabase projects for preview and production. Configure each
environment independently; never point preview at the production project.

The first upload creates the bucket if it is missing. It is a **public font
preview bucket**, restricted to TTF, OTF, WOFF and WOFF2 files up to 20 MB.
Files must be publicly readable for browser font previews. Browser uploads,
updates, and deletes are not enabled: writes go through the app's existing
server validation and review/admin flows using the server key. An existing
private bucket is rejected rather than changing its privacy.

Object names use `submissions/<random UUID>.<extension>` to avoid collisions
and support original filenames containing Mongolian characters. Original
filenames remain in submission metadata. The database stores references as
`supabase:<bucket>/<object path>`; preview URLs never contain credentials.
Server outline inspection uses authenticated reads, and failed database saves
use the same provider reference to remove the newly uploaded object.

Supabase becomes the destination for new uploads when its settings are present.
Incomplete settings disable uploads rather than quietly writing elsewhere.
Unprefixed references remain with the previous file storage, so existing files
keep their original destination. Keep that provider's configuration while such
references remain. Existing Google Fonts continue to be served by Google.
No existing font files are moved or deleted by enabling this integration.

Validation:

```sh
pnpm exec tsx --test tests/submission-upload.test.ts tests/supabase-font-storage.test.ts
pnpm typecheck
pnpm build
```

After configuring the environment, verify the actual connection with:

```sh
pnpm exec tsx scripts/verify-font-storage.ts
```

This uploads one temporary Inter font, verifies authenticated and public reads,
then removes it. It does not add a catalogue entry or expose credentials.
