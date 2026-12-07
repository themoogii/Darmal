import {test} from "node:test";
import assert from "node:assert/strict";
import {fixSource, fontFixScene} from "../src/lib/font-fix";
import {explorerSearch} from "../src/lib/explorer";
import {sceneSvg} from "../src/lib/vector-editor";
import {socialPreview} from "../src/lib/social-preview";

test("missing target presets request available base glyphs and bound custom source text", () => {
  for (const [target, base] of Object.entries({Ө: "О", ө: "о", Ү: "У", ү: "у"})) {
    const state = explorerSearch({fixGlyph: target, ug: "missing target"});
    assert.equal(fixSource(state), base);
  }
  assert.equal(fixSource({ug: " A\nБ "}), "AБ");
  assert.equal(Array.from(fixSource({ug: "А".repeat(100)})).length, 24);
  assert.equal(fixSource({}), "ОоУу");
});

test("starting shapes retain source geometry while naming the intended target in SVG", () => {
  const outlines = {unitsPerEm: 1000, ascent: 800, descent: -200, letters: [{advanceWidth: 600,
    paths: [{d: "", x: 0, y: 0, commands: [{command: "moveTo" as const, args: [0, 0]}, {command: "lineTo" as const, args: [500, 700]}, {command: "closePath" as const, args: []}]}]}]};
  const source = fontFixScene("О", outlines), target = fontFixScene("О", outlines, "Ө");
  assert.equal(target.glyphs[0].letter, "Ө");
  assert.deepEqual(target.glyphs[0].commands, source.glyphs[0].commands);
  assert.equal(outlines.letters[0].paths[0].commands[1].args[0], 500);
  const svg = sceneSvg(target, "Ө");assert.ok(!svg.includes("NaN"));assert.ok(!svg.includes("<text"));
});

test("new modes and glyph presets validate safely and survive public shared links", () => {
  assert.equal(explorerSearch({mode: "bad", fixGlyph: "bad"}).mode, undefined);
  assert.equal(explorerSearch({mode: "bad", fixGlyph: "bad"}).fixGlyph, undefined);
  for (const path of ["/try?mode=compare&cmp=a,b", "/fix?font=pt-sans&fixGlyph=Ө&vectorTool=pen"]) {
    const preview = socialPreview(new URL(path, "https://darmal.example"));
    assert.equal(preview.indexable, true);
    const params = new URL(preview.url).searchParams;
    assert.equal(params.get(path.startsWith("/try") ? "mode" : "fixGlyph"), path.startsWith("/try") ? "compare" : "Ө");
  }
});
