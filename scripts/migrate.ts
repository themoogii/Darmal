import {pathToFileURL} from "node:url";
import {db}           from "../src/server/db";
import {hashPassword} from "../src/server/password";

/**
 * Supabase publishes every table of the public schema through its own web API.
 * Darmal never uses that API, so row security with no policies shuts it: only
 * the app's own connection, which owns the tables, still reads them.
 */
async function lockTables(): Promise<void> {
  const {rows} = await db().raw<{rows: {relname: string}[]}>(
    `select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relkind in ('r', 'p') and not c.relrowsecurity
       and pg_get_userbyid(c.relowner) = current_user`);
  for (const {relname} of rows)
    await db().raw("alter table public.?? enable row level security", [relname]);
}

/**
 * Bring the database up to date, then seed what the environment asks for.
 *
 * QA_EMAIL / QA_PASSWORD: the account maestro signs in with to look at the
 * preview. Set only there — production never gets them, so this seeds
 * nothing on the live site.
 */
export async function migrate(): Promise<void> {
  const [, done] = await db().migrate.latest();
  if (done.length) console.log(`[migrate] ${done.join(", ")}`);

  await lockTables();

  const email    = process.env.QA_EMAIL?.trim().toLowerCase();
  const password = process.env.QA_PASSWORD;
  if (!email || !password) return;
  const row = {
    email,
    name          : "QA",
    role          : "admin",
    password_hash : await hashPassword(password),
  };
  await db()("users").insert(row).onConflict("email")
    .merge(["role", "password_hash"]);
}

// Run on its own (pnpm migrate) as well as from dev and start.
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  await migrate();
  await db().destroy();
}
