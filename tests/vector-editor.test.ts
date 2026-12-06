import {test} from "node:test";
import assert from "node:assert/strict";
import {editPoints, movePoint, pathData, sceneSvg, translateGlyph, type VectorCommand} from "../src/lib/vector-editor";
const contour: VectorCommand[] = [
  {kind: "M", points: [{x: 10, y: 10}]},
  {kind: "C", points: [{x: 20, y: 10}, {x: 40, y: 10}, {x: 50, y: 10}]},
  {kind: "Q", points: [{x: 30, y: 40}, {x: 10, y: 10}]}, {kind: "Z", points: []},
];
test("anchor editing keeps attached handles and the closed contour seam together", () => {
  const changed = movePoint(contour, {command: 0, point: 0}, {x: 15, y: 17});
  assert.deepEqual(changed[2].points[1], {x: 15, y: 17});
  assert.deepEqual(changed[1].points[0], {x: 25, y: 17});
  assert.deepEqual(changed[2].points[0], {x: 35, y: 47});
  assert.deepEqual(changed[1].points[2], {x: 50, y: 10});
  assert.deepEqual(contour[0].points[0], {x: 10, y: 10});
});
test("moving a control point changes only that handle, preserving cubic and quadratic curves", () => {
  const changed = movePoint(contour, {command: 1, point: 0}, {x: 25, y: 30});
  assert.deepEqual(changed[1].points[0], {x: 25, y: 30});
  assert.deepEqual(changed[0], contour[0]);assert.deepEqual(changed[2], contour[2]);
  assert.equal(editPoints(changed).filter(p => !p.anchor).length, 3);
  assert.match(pathData(changed), /C25 30 40 10 50 10 Q30 40 10 10 Z/);
});
test("moving and exporting edited shapes preserves geometry and escapes text without editor controls", () => {
  const glyph = translateGlyph({letter: "А", color: "rgb(255,77,0)", commands: contour}, 30, 40);
  assert.deepEqual(glyph.commands[0].points[0], {x: 40, y: 50});
  const svg = sceneSvg({width: 200, height: 100, glyphs: [glyph]}, '<script>&"');
  assert.match(svg, /&lt;script&gt;&amp;&quot;/);assert.match(svg, /M40 50/);
  assert.equal(/<(?:text|circle|line|script|image)\b/.test(svg), false);
});

test("vector tool locations validate defaults and survive shared links", async () => {
  const {explorerSearch} = await import("../src/lib/explorer");
  const {socialPreview} = await import("../src/lib/social-preview");
  assert.equal(explorerSearch({vector: "on", vectorTool: "nodes"}).vectorTool, "nodes");
  assert.equal(explorerSearch({vector: "bad", vectorTool: "bad"}).vector, undefined);
  assert.equal(explorerSearch({vector: "bad", vectorTool: "bad"}).vectorTool, undefined);
  const url = new URL(socialPreview(new URL("https://darmal.example/play?activity=letters&vector=on&vectorTool=nodes")).url);
  assert.equal(url.searchParams.get("vector"), "on");assert.equal(url.searchParams.get("vectorTool"), "nodes");
});

test("native glyph coordinates flatten through their placement, rotation and stretch matrix", async () => {
  const {vectorScene} = await import("../src/lib/play-svg");
  const scene = vectorScene({width: 300, height: 150, letters: [{letter: "А", width: 40, height: 40, size: 10,
    color: "orange", matrix: [0, 2, -.5, 0, 100, 40], origin: [10, 20], advance: 20, ascent: 8, descent: 2}]}, {
    unitsPerEm: 10, ascent: 8, descent: -2, letters: [{advanceWidth: 20, paths: [{d: "", x: 3, y: 4,
      commands: [{command: "moveTo", args: [1, 2]}, {command: "lineTo", args: [2, 3]}, {command: "closePath", args: []}]}]}],
  });
  assert.deepEqual(scene.glyphs[0].commands[0].points[0], {x: 111.5, y: 68});
  assert.deepEqual(scene.glyphs[0].commands[1].points[0], {x: 112, y: 70});
  assert.equal(sceneSvg(scene, "А").includes("NaN"), false);
});
