import knex, {type Knex} from "knex";

// Postgres from the DB_* env. DB_CA (the provider's CA certificate, PEM) turns
// on TLS with the certificate checked; hosted databases need it.
const REQUIRED = ["DB_HOST", "DB_PORT", "DB_NAME", "DB_USER", "DB_PASS"];

export function dbConfig(): Knex.Config {
  const missing = REQUIRED.filter((k) => !process.env[k]);
  if (missing.length)
    throw new Error(`database env missing: ${missing.join(", ")}`);
  return {
    client     : "pg",
    connection : {
      host     : process.env.DB_HOST,
      port     : Number(process.env.DB_PORT),
      database : process.env.DB_NAME,
      user     : process.env.DB_USER,
      password : process.env.DB_PASS,
      ssl      : process.env.DB_CA
        ? {ca: process.env.DB_CA.replace(/\\n/g, "\n")} : undefined,
    },
    pool       : {min: 0, max: Number(process.env.DB_POOL) || 10},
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
