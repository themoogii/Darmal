import {migrate} from "./migrate";
import {db}      from "../src/server/db";

// Vercel has no start-up step, so the database is brought up to date during
// the build, before the new code goes live. Only production may touch it.
if (process.env.VERCEL_ENV === "production") {
  await migrate();
  await db().destroy();
}
