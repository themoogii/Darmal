import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {create} from "fontkit";
import {FontError, finishFont, glyphOfScene, loadFont, sceneOf, startsFor} from "../src/lib/mongol-letters";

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

test("drawing by hand starts from the font's own letter, or from its О and У", async () => {
  const bare = await loadFont(bytes("ttf")), added = await loadFont(finishFont(bare).font);
  assert.deepEqual(startsFor(bare, "Ө").map(item => item.start), ["base", "auto"]);
  assert.deepEqual(startsFor(added, "Ө").map(item => item.start), ["own", "base"]);
  // An untouched drawing is the same letter again.
  const {glyph} = startsFor(added, "Ө")[0], again = glyphOfScene(sceneOf(glyph, 1000, "Ө"), glyph, 1000)!;
  const area = (font: Uint8Array) => reopen(font).glyphForCodePoint("Ө".codePointAt(0)!).path.bbox;
  assert.equal(again.advance, glyph.advance);
  assert.equal(again.contours.length, glyph.contours.length);
  const done = finishFont(added, undefined, {"Ө": again});
  assert.deepEqual({...area(done.font)}, {...area(finishFont(bare).font)});
  assert.equal(done.family, "Fixture MN");
});

test("a drawn bar laid over О becomes part of one letter and replaces the automatic one", async () => {
  const font = await loadFont(bytes("otf")), {glyph} = startsFor(font, "Ө")[0], scene = sceneOf(glyph, 1000, "Ө");
  const at = (x: number, y: number) => ({x: 260 + (x - 350) * .36, y: 260 - (y - 350) * .36});
  const bar = {letter: "bar", color: "black", commands: [
    {kind: "M" as const, points: [at(100, 330)]}, {kind: "L" as const, points: [at(600, 330)]}, {kind: "L" as const, points: [at(600, 370)]},
    {kind: "L" as const, points: [at(100, 370)]}, {kind: "Z" as const, points: []}]};
  const hand = glyphOfScene({...scene, glyphs: [...scene.glyphs, bar]}, glyph, 1000)!;
  assert.equal(hand.contours.length, 3);
  const done = finishFont(font, undefined, {"Ө": hand});
  assert.deepEqual(done.added.map(item => item.letter), ["Ө", "ө", "Ү", "ү"]);
  assert.match(done.added[0].path, /330/);
  assert.equal(glyphOfScene({...scene, glyphs: []}, glyph, 1000), null);
});
