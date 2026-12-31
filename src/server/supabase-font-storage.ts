import {randomUUID} from "node:crypto";
import {FONT_FILE_LIMIT} from "../lib/submission-files";

const PREFIX = "supabase:";
const unavailable = () => new Error("Supabase font storage is not configured correctly.");
const validBucket = (value: string) => /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,99}$/.test(value);
// Vercel's integration names the newer kind of key SUPABASE_SECRET_KEY.
const serverKey = () => process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
export const usesSupabaseFonts = () => Boolean(process.env.SUPABASE_URL || serverKey() || process.env.SUPABASE_STORAGE_BUCKET);

function projectUrl() {
  try {
    const url = new URL(process.env.SUPABASE_URL ?? "");
    if (url.protocol !== "https:" || !/^[a-z0-9-]+\.supabase\.co$/.test(url.hostname) || url.port || url.username || url.password || url.search || url.hash || url.pathname !== "/") throw unavailable();
    return url.origin;
  } catch {throw unavailable();}
}
function config() {
  const key = serverKey(), bucket = process.env.SUPABASE_STORAGE_BUCKET || "fonts";
  if (!key || !validBucket(bucket)) throw unavailable();
  return {base: `${projectUrl()}/storage/v1`, bucket, headers: {apikey: key, Authorization: `Bearer ${key}`}};
}
export function supabaseFontsAvailable() {
  try {config();return true;} catch {return false;}
}
export function supabaseFontPath(reference: string) {
  if (!reference.startsWith(PREFIX)) return null;
  const [bucket, ...parts] = reference.slice(PREFIX.length).split("/");
  if (!validBucket(bucket) || !parts.length || parts.some(part => !part || part === "." || part === ".." || /[\\\x00-\x1f]/.test(part))) throw unavailable();
  return {bucket, path: parts.join("/"), encoded: [bucket, ...parts].map(encodeURIComponent).join("/")};
}
export function supabaseFontUrl(reference: string) {
  const stored = supabaseFontPath(reference);if (!stored) throw unavailable();
  return `${projectUrl()}/storage/v1/object/public/${stored.encoded}`;
}

/** Existing private buckets are never made public automatically. */
async function ensureBucket(storage: ReturnType<typeof config>) {
  const endpoint = `${storage.base}/bucket/${encodeURIComponent(storage.bucket)}`;
  const request = () => fetch(endpoint, {headers: storage.headers, redirect: "error", signal: AbortSignal.timeout(10000)});
  const existing = await request();
  const body = await existing.json().catch(() => null);
  if (existing.ok) {
    if (body?.public !== true) throw new Error("Use a public font-preview bucket in Supabase Storage.");
    return;
  }
  // Storage can wrap a missing bucket's 404 in an HTTP 400 response.
  const missing = existing.status === 404 || (existing.status === 400 && String(body?.statusCode) === "404" && body?.error === "Bucket not found");
  if (!missing) throw unavailable();
  const created = await fetch(`${storage.base}/bucket`, {method: "POST", redirect: "error",
    headers: {...storage.headers, "Content-Type": "application/json"}, signal: AbortSignal.timeout(10000),
    body: JSON.stringify({id: storage.bucket, name: storage.bucket, public: true, file_size_limit: FONT_FILE_LIMIT,
      allowed_mime_types: ["font/ttf", "font/otf", "font/woff", "font/woff2"]}),
  });
  if (!created.ok) {
    // Another upload may have created the same bucket concurrently.
    const raced = await request();
    if (!raced.ok || (await raced.json()).public !== true) throw unavailable();
  }
}

export async function storeSupabaseFont(file: File, bytes: Buffer) {
  const storage = config();await ensureBucket(storage);
  const extension = file.name.split(".").at(-1)!.toLowerCase();
  if (!["ttf", "otf", "woff", "woff2"].includes(extension) || !bytes.length || bytes.length > FONT_FILE_LIMIT) throw new Error("Invalid font attachment.");
  // ASCII object keys work with Supabase/S3; original names stay in the database.
  const path = `submissions/${randomUUID()}.${extension}`;
  const response = await fetch(`${storage.base}/object/${encodeURIComponent(storage.bucket)}/${path}`, {
    method: "POST", headers: {...storage.headers, "Content-Type": `font/${extension}`, "x-upsert": "false"},
    body: new Uint8Array(bytes), redirect: "error", signal: AbortSignal.timeout(30000),
  });
  if (!response.ok) throw new Error("Could not store the font file.");
  return `${PREFIX}${storage.bucket}/${path}`;
}
export async function readSupabaseFont(reference: string) {
  const storage = config(), stored = supabaseFontPath(reference);if (!stored) throw unavailable();
  return fetch(`${storage.base}/object/authenticated/${stored.encoded}`, {
    headers: storage.headers, redirect: "error", signal: AbortSignal.timeout(30000),
  });
}
export async function removeSupabaseFont(reference: string) {
  const storage = config(), stored = supabaseFontPath(reference);if (!stored) throw unavailable();
  const response = await fetch(`${storage.base}/object/${encodeURIComponent(stored.bucket)}`, {
    method: "DELETE", headers: {...storage.headers, "Content-Type": "application/json"},
    body: JSON.stringify({prefixes: [stored.path]}), redirect: "error", signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error("Could not remove the font file.");
}
