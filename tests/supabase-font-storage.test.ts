import {test} from "node:test";
import assert from "node:assert/strict";
import {fontUploadAvailable, storedFontUrl, storeFontFile, readStoredFont, removeStoredFont} from "../src/server/font-upload";
import {supabaseFontPath} from "../src/server/supabase-font-storage";
import {FONT_FILE_LIMIT} from "../src/lib/submission-files";

const ENV = ["SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "SUPABASE_STORAGE_BUCKET", "FILES_URL", "FILES_APP", "FILES_KEY"];
const ORIGIN = "https://font-test.supabase.co";
async function fixture(run: () => Promise<void>) {
  const previous = ENV.map(key => [key, process.env[key]] as const), fetch = globalThis.fetch;
  try {
    for (const key of ENV) delete process.env[key];
    process.env.SUPABASE_URL = ORIGIN;process.env.SUPABASE_SERVICE_ROLE_KEY = "unit-test-server-key";
    await run();
  } finally {
    globalThis.fetch = fetch;
    for (const [key, value] of previous) {if (value === undefined) delete process.env[key];else process.env[key] = value;}
  }
}
function credentials(init?: RequestInit) {
  const headers = new Headers(init?.headers);
  assert.equal(headers.get("apikey"), "unit-test-server-key");
  assert.equal(headers.get("Authorization"), "Bearer unit-test-server-key");
  assert.equal(init?.redirect, "error");return headers;
}

test("Supabase uploads use unique ASCII keys and return a provider reference without credentials", () => fixture(async () => {
  const paths: string[] = [];
  globalThis.fetch = async (input, init) => {
    const url = String(input), headers = credentials(init);
    if (url.endsWith("/bucket/fonts")) return Response.json({public: true});
    assert.equal(init?.method, "POST");assert.equal(headers.get("Content-Type"), "font/ttf");
    assert.equal(headers.get("x-upsert"), "false");
    assert.match(url, /^https:\/\/font-test\.supabase\.co\/storage\/v1\/object\/fonts\/submissions\/[a-f0-9-]+\.ttf$/);
    assert.equal(Buffer.from(init?.body as Uint8Array).toString(), "font bytes");paths.push(url);
    return Response.json({Key: url.split("/object/")[1]});
  };
  const file = new File(["font bytes"], "Өгөөж.ttf");assert.equal(fontUploadAvailable(), true);
  const first = await storeFontFile(file, Buffer.from("font bytes")), second = await storeFontFile(file, Buffer.from("font bytes"));
  assert.match(first, /^supabase:fonts\/submissions\/[a-f0-9-]+\.ttf$/);assert.notEqual(first, second);assert.notEqual(paths[0], paths[1]);
  const url = storedFontUrl(first);assert.match(url, /\/object\/public\/fonts\/submissions\//);assert.ok(!url.includes("unit-test"));
  process.env.SUPABASE_STORAGE_BUCKET = "other-fonts";
  assert.match(storedFontUrl(first), /\/public\/fonts\//, "old references retain their original bucket");
}));

test("a missing bucket is created for public font previews with MIME and size limits", () => fixture(async () => {
  const calls: string[] = [];
  globalThis.fetch = async (input, init) => {
    const url = String(input);credentials(init);calls.push(url);
    if (url.endsWith("/bucket/fonts")) return Response.json({message: "not found"}, {status: 404});
    if (url.endsWith("/bucket")) {
      const body = JSON.parse(init!.body as string);
      assert.deepEqual(body, {id: "fonts", name: "fonts", public: true, file_size_limit: FONT_FILE_LIMIT,
        allowed_mime_types: ["font/ttf", "font/otf", "font/woff", "font/woff2"]});
      return Response.json({name: "fonts"});
    }
    return Response.json({Key: "stored"});
  };
  await storeFontFile(new File(["x"], "face.woff2"), Buffer.from("x"));assert.equal(calls.length, 3);
}));

test("Supabase's HTTP 400 wrapped bucket-not-found response creates the missing bucket", () => fixture(async () => {
  let created = false, uploaded = false;
  globalThis.fetch = async (input, init) => {
    credentials(init);
    if (String(input).endsWith("/bucket/fonts")) return Response.json({statusCode: "404", error: "Bucket not found", message: "Bucket not found"}, {status: 400});
    if (String(input).endsWith("/bucket")) {created = true;return Response.json({name: "fonts"});}
    uploaded = true;return Response.json({Key: "stored"});
  };
  assert.match(await storeFontFile(new File(["x"], "font.ttf"), Buffer.from("x")), /^supabase:/);
  assert.ok(created && uploaded);
}));

test("private buckets and failed writes stay failures without provider details or fallback uploads", () => fixture(async () => {
  process.env.FILES_URL = "https://storage.example";process.env.FILES_APP = "legacy";process.env.FILES_KEY = "legacy-test";
  let calls = 0;
  globalThis.fetch = async () => {calls++;return Response.json({public: false});};
  const file = new File(["x"], "face.otf");
  await assert.rejects(storeFontFile(file, Buffer.from("x")), /Supabase Storage/);assert.equal(calls, 1);
  globalThis.fetch = async input => String(input).includes("/bucket/") ? Response.json({public: true})
    : Response.json({error: "private provider detail unit-test-server-key"}, {status: 403});
  await assert.rejects(storeFontFile(file, Buffer.from("x")), error => {
    assert.ok(error instanceof Error);assert.ok(!error.message.includes("unit-test-server-key"));return true;
  });
}));

test("authenticated outline reads and rollback deletes use the stored object and bucket", () => fixture(async () => {
  const reference = "supabase:original-fonts/submissions/test.woff";
  globalThis.fetch = async (input, init) => {
    credentials(init);
    if (init?.method === "DELETE") {
      assert.equal(String(input), `${ORIGIN}/storage/v1/object/original-fonts`);
      assert.deepEqual(JSON.parse(init.body as string), {prefixes: ["submissions/test.woff"]});return Response.json([]);
    }
    assert.equal(String(input), `${ORIGIN}/storage/v1/object/authenticated/original-fonts/submissions/test.woff`);
    return new Response("font bytes");
  };
  assert.equal((await readStoredFont(reference)).toString(), "font bytes");await removeStoredFont(reference);
  globalThis.fetch = async () => new Response("", {headers: {"Content-Length": String(FONT_FILE_LIMIT + 1)}});
  await assert.rejects(readStoredFont(reference), /Фонтын файлыг уншиж чадсангүй/);
}));

test("incomplete Supabase settings disable uploads; legacy paths keep their original provider", () => fixture(async () => {
  process.env.FILES_URL = "https://storage.example";process.env.FILES_APP = "legacy";process.env.FILES_KEY = "legacy-test";
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;assert.equal(fontUploadAvailable(), false);
  assert.equal(storedFontUrl("submissions/Ө.ttf"), "https://storage.example/api/v1/legacy/submissions/%D3%A8.ttf");
  assert.equal(storedFontUrl("supabase:fonts/submissions/a.ttf"), `${ORIGIN}/storage/v1/object/public/fonts/submissions/a.ttf`);
  globalThis.fetch = async () => {throw new Error("must not request a provider");};
  await assert.rejects(storeFontFile(new File(["x"], "a.ttf"), Buffer.from("x")), /Supabase Storage/);
}));

test("invalid project URLs and traversal references are rejected before network access", () => fixture(async () => {
  for (const value of ["http://font-test.supabase.co", "https://example.com", `${ORIGIN}/other`, "not-a-url"]) {
    process.env.SUPABASE_URL = value;assert.equal(fontUploadAvailable(), false);
  }
  for (const path of ["supabase:fonts/../a.ttf", "supabase:fonts//a.ttf", "supabase:fonts/a\\b.ttf", "supabase:fonts"])
    assert.throws(() => supabaseFontPath(path));
}));

test("concurrent bucket creation accepts only a public bucket after the conflict", () => fixture(async () => {
  let reads = 0;
  globalThis.fetch = async (input, init) => {
    credentials(init);
    if (String(input).endsWith("/bucket/fonts")) return ++reads === 1 ? Response.json({}, {status: 404}) : Response.json({public: true});
    if (String(input).endsWith("/bucket")) return Response.json({}, {status: 409});
    return Response.json({Key: "stored"});
  };
  assert.match(await storeFontFile(new File(["x"], "font.ttf"), Buffer.from("x")), /^supabase:/);assert.equal(reads, 2);
}));
