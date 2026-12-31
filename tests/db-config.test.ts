import assert from "node:assert/strict";
import {test} from "node:test";
import {dbConfig} from "../src/server/db";

const KEYS = ["DB_HOST", "DB_PORT", "DB_NAME", "DB_USER", "DB_PASS", "DB_CA", "POSTGRES_URL"];
function connectionWith(env: Record<string, string>) {
  const saved = Object.fromEntries(KEYS.map((k) => [k, process.env[k]]));
  for (const k of KEYS) delete process.env[k];
  Object.assign(process.env, env);
  try {return dbConfig().connection as Record<string, unknown> & {ssl?: {ca: string; rejectUnauthorized?: boolean}};}
  finally {for (const k of KEYS) if (saved[k] === undefined) delete process.env[k]; else process.env[k] = saved[k];}
}

test("a Supabase address is read whole and always checked against its certificate", () => {
  const c = connectionWith({POSTGRES_URL: "postgres://postgres.abc:p%40ss%2F1@aws-1-ap-northeast-2.pooler.supabase.com:6543/postgres?sslmode=require&supa=base-pooler.x"});
  assert.deepEqual([c.host, c.port, c.user, c.password, c.database],
    ["aws-1-ap-northeast-2.pooler.supabase.com", 6543, "postgres.abc", "p@ss/1", "postgres"]);
  assert.match(c.ssl!.ca, /BEGIN CERTIFICATE/);
  assert.notEqual(c.ssl!.rejectUnauthorized, false);
});

test("DB_* wins over POSTGRES_URL, and missing settings are named", () => {
  const db = {DB_HOST: "h", DB_PORT: "5432", DB_NAME: "n", DB_USER: "u", DB_PASS: "p"};
  assert.equal(connectionWith({...db, POSTGRES_URL: "postgres://a:b@c/d"}).host, "h");
  assert.throws(() => connectionWith({}), /DB_HOST/);
});
