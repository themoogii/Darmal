import assert from "node:assert/strict";
import {googleFontBytes} from "../src/server/font-inspection";
import {fontUploadAvailable, readStoredFont, removeStoredFont, storedFontUrl, storeFontFile, validatedFontBytes} from "../src/server/font-upload";

// Uses the configured environment. Creates one temporary object, never a
// catalogue/submission row, then removes that same object in finally.
let phase = "configuration", reference: string | undefined;
try {
  assert.ok(fontUploadAvailable());
  phase = "font validation";
  const bytes = await googleFontBytes("Inter", 400);
  const file = new File([new Uint8Array(bytes)], "storage-verification.ttf", {type: "font/ttf"});
  await validatedFontBytes(file);
  try {
    phase = "upload";reference = await storeFontFile(file, bytes);
    phase = "authenticated read";assert.deepEqual(await readStoredFont(reference), bytes);
    phase = "public preview";
    const preview = await fetch(storedFontUrl(reference), {redirect: "error", signal: AbortSignal.timeout(15000)});
    assert.ok(preview.ok);assert.deepEqual(Buffer.from(await preview.arrayBuffer()), bytes);
  } finally {
    if (reference) {
      const previousPhase = phase;phase = "cleanup";await removeStoredFont(reference);
      const deleted = await fetch(`${storedFontUrl(reference)}?verification=${Date.now()}`, {redirect: "error", signal: AbortSignal.timeout(15000)});
      assert.ok(!deleted.ok, "Temporary font must no longer be readable");
      phase = previousPhase;
    }
  }
  console.log("Font storage verified: validation, upload, authenticated read, public preview, and temporary-file cleanup passed.");
} catch {
  console.error(`Font storage verification failed during ${phase}.`);
  process.exitCode = 1;
}
