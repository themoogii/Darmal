import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {create} from "fontkit";
import {FontError, finishFont, loadFont} from "../src/lib/mongol-letters";

// A font of plain boxes drawn for this test, as TrueType and as PostScript outlines.
const files = JSON.parse(readFileSync(new URL("./fixtures/plain-font.json", import.meta.url), "utf8")) as Record<"ttf" | "otf", string>;
const bytes = (kind: "ttf" | "otf") => new Uint8Array(Buffer.from(files[kind], "base64"));
const reopen = (font: Uint8Array) => {const kit = create(Buffer.from(font));assert.ok(!("fonts" in kit));return kit;};

for (const kind of ["ttf", "otf"] as const) test(`${kind}: the four letters are added and the old ones stay as they were`, async () => {
  const loaded = await loadFont(bytes(kind));
  assert.deepEqual(loaded.missing, ["Ө", "ө", "Ү", "ү"]);
  const done = finishFont(loaded), kit = reopen(done.font), before = reopen(bytes(kind));
  assert.equal(done.extension, kind);
  assert.deepEqual(done.failed, []);
  assert.equal(kit.familyName, "Fixture MN");
  assert.equal(kit.numGlyphs, before.numGlyphs + 4);
  for (const letter of "OoYvpH") assert.equal(kit.glyphForCodePoint(letter.codePointAt(0)!).path.toSVG(), before.glyphForCodePoint(letter.codePointAt(0)!).path.toSVG());
  const box = (letter: string) => kit.glyphForCodePoint(letter.codePointAt(0)!).path.bbox;
  assert.deepEqual({...box("Ө")}, {...box("O")});
  assert.equal(box("ү").maxY, box("v").maxY);
  assert.equal(box("ү").minY, box("p").minY);
  assert.equal(kit.glyphForCodePoint("Ү".codePointAt(0)!).path.toSVG(), kit.glyphForCodePoint("Y".codePointAt(0)!).path.toSVG());
  assert.deepEqual((await loadFont(done.font)).missing, []);
});

test("the bar takes the thickness of H and follows its sliders", async () => {
  const loaded = await loadFont(bytes("ttf"));
  // The counter of O runs from 100 to 600; the bar of H is 80 units.
  assert.match(finishFont(loaded).added[0].path, /390/);
  assert.match(finishFont(loaded).added[0].path, /310/);
  const thick = finishFont(loaded, {bar: 1.5, barHeight: 0, tail: 1}).added[0].path;
  assert.match(thick, /410/);
  assert.match(thick, /290/);
  const short = reopen(finishFont(loaded, {bar: 1, barHeight: 0, tail: .75}).font).glyphForCodePoint("ү".codePointAt(0)!).path.bbox;
  assert.equal(short.minY, -150);
});

test("files that are not fonts are refused with a readable message", async () => {
  for (const file of [new Uint8Array(), new Uint8Array(200), bytes("ttf").slice(0, 300)])
    await assert.rejects(loadFont(file), FontError);
});
