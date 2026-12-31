import knex, {type Knex} from "knex";
import {SUPABASE_CA}     from "./supabase-ca";

// Postgres from the DB_* env, or from POSTGRES_URL, which Supabase's Vercel
// integration fills in. DB_CA (the provider's CA certificate, PEM) turns on TLS
// with the certificate checked; for Supabase it is built in.
const REQUIRED = ["DB_HOST", "DB_PORT", "DB_NAME", "DB_USER", "DB_PASS"];

function connection() {
  const given = process.env.DB_CA?.replace(/\\n/g, "\n");
  if (!process.env.DB_HOST && process.env.POSTGRES_URL) {
    const url = new URL(process.env.POSTGRES_URL);
    const ca  = given ??
      (/\.supabase\.(co|com)$/.test(url.hostname) ? SUPABASE_CA : undefined);
    return {
      host     : url.hostname,
      port     : Number(url.port) || 5432,
      database : decodeURIComponent(url.pathname.slice(1)),
      user     : decodeURIComponent(url.username),
      password : decodeURIComponent(url.password),
      ssl      : ca ? {ca} : undefined,
    };
  }
  const missing = REQUIRED.filter((k) => !process.env[k]);
  if (missing.length)
    throw new Error(`database env missing: ${missing.join(", ")}`);
  return {
    host     : process.env.DB_HOST,
    port     : Number(process.env.DB_PORT),
    database : process.env.DB_NAME,
    user     : process.env.DB_USER,
    password : process.env.DB_PASS,
    ssl      : given ? {ca: given} : undefined,
  };
}

export function dbConfig(): Knex.Config {
  return {
    client     : "pg",
    connection : connection(),
    pool       : {min: 0, max: Number(process.env.DB_POOL) || (process.env.VERCEL ? 3 : 10)},
    migrations : {
      directory      : "db/migrations",
      loadExtensions : [".ts"],
    },
  };
}

let instance: Knex | null = null;

/** The one connection pool of this process. */
export function db(): Knex {
  instance ??= knex(dbConfig());
  return instance;
}
