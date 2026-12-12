import assert from "node:assert/strict";
import {test} from "node:test";
import {FONT_FILE_LIMIT, fontFileError} from "../src/lib/submission-files";
import {fontUploadAvailable, validatedFontBytes, storeFontFile, storedFontUrl} from "../src/server/font-upload";

test("font attachments reject unsupported, empty and oversized files", () => {
  for (const name of ["Regular.ttf", "Regular.OTF", "Regular.woff", "Regular.woff2"])
    assert.equal(fontFileError({name, size: FONT_FILE_LIMIT}), undefined);
  assert.ok(fontFileError({name: "font.zip", size: 10}));
  assert.ok(fontFileError({name: "font.ttf", size: 0}));
  assert.ok(fontFileError({name: "font.ttf", size: FONT_FILE_LIMIT + 1}));
});

test("font validation rejects renamed documents and incomplete font headers", async () => {
  await assert.rejects(validatedFontBytes(new File(["<html>not a font</html>"], "font.ttf")), /Фонтын файл/);
  await assert.rejects(validatedFontBytes(new File([new Uint8Array([0, 1, 0, 0])], "font.ttf")), /Фонтын файл/);
  await assert.rejects(validatedFontBytes(new File(["wOFF"], "font.woff2")), /Фонтын файл/);
});

test("storage forwards multipart bytes server-side and returns only the durable path", async () => {
  const previous = Object.fromEntries(["FILES_URL", "FILES_APP", "FILES_KEY", "SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "SUPABASE_STORAGE_BUCKET"].map((key) => [key, process.env[key]]));
  const nativeFetch = globalThis.fetch;
  try {
    delete process.env.SUPABASE_URL;delete process.env.SUPABASE_SERVICE_ROLE_KEY;delete process.env.SUPABASE_STORAGE_BUCKET;
    process.env.FILES_URL = "https://storage.example";
    process.env.FILES_APP = "font-library";
    process.env.FILES_KEY = "test-only";
    let called = false;
    globalThis.fetch = async (input, init) => {
      assert.equal(String(input), "https://storage.example/api/v1/font-library/upload");
      assert.equal((init?.headers as Record<string, string>).Authorization, "App test-only");
      const form = init?.body as FormData;
      assert.equal(form.get("folder"), "submissions");
      const file = form.get("file") as File;
      assert.equal(file.name, "Өгөөж.ttf");
      assert.equal(await file.text(), "font bytes");
      called = true;
      return Response.json({path: "submissions/Өгөөж-1.ttf"});
    };
    const file = new File(["font bytes"], "Өгөөж.ttf");
    assert.equal(await storeFontFile(file, Buffer.from("font bytes")), "submissions/Өгөөж-1.ttf");
    assert.ok(called);
    assert.equal(storedFontUrl("submissions/Өгөөж-1.ttf"), "https://storage.example/api/v1/font-library/submissions/%D3%A8%D0%B3%D3%A9%D3%A9%D0%B6-1.ttf");
    globalThis.fetch = async () => Response.json({error: "provider detail"}, {status: 500});
    await assert.rejects(storeFontFile(file, Buffer.from("font bytes")), /Файлыг хадгалж чадсангүй/);
    delete process.env.FILES_KEY;
    assert.equal(fontUploadAvailable(), false);
    await assert.rejects(storeFontFile(file, Buffer.from("font bytes")), /Файл хадгалах боломжгүй/);
  } finally {
    globalThis.fetch = nativeFetch;
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key]; else process.env[key] = value;
    }
  }
});
