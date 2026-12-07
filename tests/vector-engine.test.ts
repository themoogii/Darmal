import {test} from "node:test";
import assert from "node:assert/strict";
import {addNode, alignNodes, bendSegment, booleanGlyph, containsPoint, contours, cutAt, defaultStroke, defaultStyle,
  buildRegions, cutNodes, deleteNodes, eraseGlyph, flattenGlyphs, fromContours, geometryArea, geometryBounds, joinPaths, moveNodes, nearestSegment, nodeCount,
  offsetGlyph, outlineStroke, removeSegment, renderParts, reverseGlyph, roundCorners, setNodeType, simplifyGlyph, snapPoint, splitIntersections} from "../src/lib/vector-engine";
import {sceneSvg, type VectorGlyph} from "../src/lib/vector-editor";
const rect = (x = 0, y = 0, w = 100, h = 100, color = "orange"): VectorGlyph => ({letter: "Box", color, commands: [
  {kind: "M", points: [{x, y}]}, {kind: "L", points: [{x: x + w, y}]}, {kind: "L", points: [{x: x + w, y: y + h}]}, {kind: "L", points: [{x, y: y + h}]}, {kind: "Z", points: []},
]});
const line = (): VectorGlyph => ({letter: "Line", color: "none", commands: [{kind: "M", points: [{x: 0, y: 0}]}, {kind: "L", points: [{x: 100, y: 0}]}], style: {...defaultStyle(), fills: [], stroke: {...defaultStroke("black"), cap: "butt", width: 10}}});
const close = (a: number, b: number, e = .1) => assert.ok(Math.abs(a - b) <= e, `${a} must be near ${b}`);
test("Boolean operations calculate actual overlapping, disjoint, nested and three-object areas", () => {
  const a = rect(), b = rect(50);
  for (const [op, area] of [["union", 15000], ["subtract", 5000], ["intersect", 5000], ["exclude", 10000]] as const) {
    const result = booleanGlyph([a, b], op);close(geometryArea(result), area);assert.ok(nodeCount(result));
  }
  close(geometryArea(booleanGlyph([a, rect(200)], "union")), 20000);
  close(geometryArea(booleanGlyph([a, rect(200)], "intersect")), 0);
  const hole = booleanGlyph([a, rect(25, 25, 50, 50)], "subtract");
  close(geometryArea(hole), 7500);assert.equal(containsPoint(hole, {x: 50, y: 50}), false);
  close(geometryArea(booleanGlyph([a, b, rect(100)], "union")), 20000);
  assert.throws(() => booleanGlyph([a, line()], "union"), /Close open/);
});
test("node insertion exactly subdivides curves; anchors/handles support symmetric and broken modes", () => {
  const curve: VectorGlyph = {...line(), commands: [{kind: "M", points: [{x: 0, y: 0}]}, {kind: "C", points: [{x: 30, y: 70}, {x: 70, y: 70}, {x: 100, y: 0}]}]};
  const hit = nearestSegment(curve, {x: 50, y: 52.5})!;
  const inserted = addNode(curve, hit);assert.equal(nodeCount(inserted), 3);
  for (let x = 0; x <= 100; x += 5) close(nearestSegment(inserted, {x, y: 20})!.distance, nearestSegment(curve, {x, y: 20})!.distance, .00001);
  const refs = [{glyph: 0, contour: 0, node: 1}];
  let smooth = setNodeType(inserted, refs, "symmetric");
  smooth = moveNodes(smooth, [{...refs[0], handle: "outgoing"}], {x: 5, y: 10});
  const n = contours(smooth)[0].nodes[1];close(n.incoming.x, -n.outgoing.x);close(n.incoming.y, -n.outgoing.y);
  const broken = setNodeType(smooth, refs, "corner", true);
  const moved = moveNodes(broken, [{...refs[0], handle: "incoming"}], {x: 5, y: 0});
  assert.deepEqual(contours(moved)[0].nodes[1].outgoing, contours(broken)[0].nodes[1].outgoing);
  assert.equal(nodeCount(deleteNodes(inserted, refs)), 2);
});
test("bend, split, erase, join and reverse preserve editable open and closed paths", () => {
  const source = line(), hit = nearestSegment(source, {x: 50, y: 0})!;
  const bent = bendSegment(source, hit, {x: 0, y: 20});close(nearestSegment(bent, {x: 50, y: 20})!.distance, 0);
  const split = cutAt(source, hit);assert.equal(contours(split).length, 2);
  assert.equal(contours(joinPaths([split])).length, 1);
  assert.equal(contours(cutAt(rect(), nearestSegment(rect(), {x: 50, y: 0})!))[0].closed, false);
  assert.equal(contours(removeSegment(rect(), nearestSegment(rect(), {x: 50, y: 0})!))[0].closed, false);
  close(geometryArea(reverseGlyph(rect())), 10000);
  const intersections = splitIntersections([source, {...source, commands: [{kind: "M", points: [{x: 50, y: -50}]}, {kind: "L", points: [{x: 50, y: 50}]}]}]);
  assert.equal(contours(intersections[0]).length, 2);assert.equal(contours(intersections[1]).length, 2);
});
test("stroke outlines preserve cap/width/dashes and inside/outside geometry", () => {
  const source = line();close(geometryArea(outlineStroke(source)), 1000);
  const square = outlineStroke({...source, style: {...source.style!, stroke: {...source.style!.stroke!, cap: "square"}}});close(geometryArea(square), 1100);
  const round = outlineStroke({...source, style: {...source.style!, stroke: {...source.style!.stroke!, cap: "round"}}});close(geometryArea(round), 1000 + Math.PI * 25, 2);
  const dashed = outlineStroke({...source, style: {...source.style!, stroke: {...source.style!.stroke!, dash: [10, 10]}}});close(geometryArea(dashed), 500);
  for (const [alignment, area] of [["inside", 3600], ["outside", 4400]] as const) {
    const box = rect();box.style = {...defaultStyle(), stroke: {...defaultStroke("black"), width: 10, alignment, join: "miter"}};
    close(geometryArea(outlineStroke(box)), area);
  }
  const variable = outlineStroke({...source, style: {...source.style!, stroke: {...source.style!.stroke!, widths: [{t: .5, width: 30}]}}});
  assert.ok(containsPoint(variable, {x: 50, y: 12}));assert.ok(geometryArea(variable) > 1500);
  const profiled = {...source, style: {...source.style!, stroke: {...source.style!.stroke!, widths: [{t: .5, width: 30}]}}};
  const splitProfile = cutAt(profiled, nearestSegment(profiled, {x: 50, y: 0})!);
  assert.equal(renderParts(splitProfile).length, 2);
  close(renderParts(splitProfile)[0].style.stroke!.widths!.at(-1)!.width, 30);
  close(renderParts(splitProfile)[1].style.stroke!.widths![0].width, 30);
  for (const cap of ["butt", "round", "square"] as const) {
    const plain = {...source, style: {...source.style!, stroke: {...source.style!.stroke!, cap}}};
    close(geometryArea(outlineStroke({...plain, style: {...plain.style!, stroke: {...plain.style!.stroke!, widths: [{t: .5, width: 10}]}}})), geometryArea(outlineStroke(plain)), 2);
  }
  const variableDash = {...source, style: {...source.style!, stroke: {...source.style!.stroke!, dash: [10, 10], widths: [{t: .5, width: 10}]}}};
  close(geometryArea(outlineStroke(variableDash)), 500);
  const elbow = {...source, commands: [...source.commands, {kind: "L" as const, points: [{x: 100, y: 100}]}], style: {...source.style!, stroke: {...source.style!.stroke!, join: "bevel" as const}}};
  close(geometryArea(outlineStroke(elbow)), 1987.5);
});
test("offset expansion/contraction retains holes and supports editable open offsets", () => {
  close(geometryArea(offsetGlyph(rect(), 10, "miter")), 14400);
  close(geometryArea(offsetGlyph(rect(), -10, "miter")), 6400);
  const donut = booleanGlyph([rect(), rect(25, 25, 50, 50)], "subtract");
  assert.equal(containsPoint(offsetGlyph(donut, 5, "round"), {x: 50, y: 50}), false);
  const open = offsetGlyph(line(), 10, "miter");assert.equal(contours(open)[0].closed, false);close(Math.abs(geometryBounds(open).y), 10);
  assert.ok(contours(roundCorners(rect(), 10))[0].nodes.some(n => Math.hypot(n.incoming.x, n.incoming.y) > 0));
});
test("simplification removes redundant nodes, preserves corners/holes and bounds fitting error", () => {
  const points = Array.from({length: 51}, (_, i) => ({x: i * 2, y: Math.sin(i / 50 * Math.PI) * 20}));
  const dense: VectorGlyph = {...line(), commands: points.map((p, i) => ({kind: i === 0 ? "M" : "L", points: [p]}))};
  const simple = simplifyGlyph(dense, .5);assert.ok(nodeCount(simple) < nodeCount(dense));
  const translated = {...dense, commands: dense.commands.map(c => ({...c, points: c.points.map(p => ({x: 40 + p.x * 2, y: p.y + 160}))}))};
  assert.ok(nodeCount(simplifyGlyph(translated, 1)) < 10, "fitting must remain stable after translation and scaling");
  points.forEach(p => assert.ok(nearestSegment(simple, p)!.distance <= .5));
  const box = simplifyGlyph(rect(), 15);close(geometryArea(box), 10000);assert.equal(nodeCount(box), 4);
  const bow = {...rect(), commands: [{kind: "M" as const, points: [{x: 0, y: 0}]}, ...[{x: 100, y: 100}, {x: 0, y: 100}, {x: 100, y: 0}].map(p => ({kind: "L" as const, points: [p]})), {kind: "Z" as const, points: []}]};
  assert.ok(simplifyGlyph(bow, 3).commands.every(c => c.points.every(p => Number.isFinite(p.x))));
});
test("flatten preserves distinct paints and curves; snapping/alignment move selected anchors only", () => {
  const flat = flattenGlyphs([rect(0, 0, 100, 100, "red"), rect(50, 0, 100, 100, "blue")]);
  assert.equal(flat.runs?.length, 2);assert.equal(nodeCount(flat), 8);
  const svg = sceneSvg({width: 200, height: 150, glyphs: [flat]}, "Test");assert.match(svg, /fill="red"/);assert.match(svg, /fill="blue"/);
  const scene = {width: 200, height: 150, glyphs: [rect()]};
  const refs = [{glyph: 0, contour: 0, node: 0}, {glyph: 0, contour: 0, node: 1}];
  close(snapPoint({x: 99, y: 9}, scene, [], 10, 3).point.x, 100);
  const aligned = alignNodes(scene, refs, "x", "center");close(contours(aligned.glyphs[0])[0].nodes[0].p.x, 50);
  assert.deepEqual(contours(aligned.glyphs[0])[0].nodes[2].p, {x: 100, y: 100});
  assert.deepEqual(contours(fromContours(rect(), contours(rect())))[0].nodes.map(n => n.p), contours(rect())[0].nodes.map(n => n.p));
});
test("Shape builder merges membership regions and removes overlap with real geometry", () => {
  const shapes = [rect(), rect(50)];
  const removed = buildRegions(shapes, [{x: 75, y: 50}], true);
  close(removed.reduce((n, g) => n + geometryArea(g), 0), 10000);
  assert.ok(removed.every(g => !containsPoint(g, {x: 75, y: 50})));
  const merged = buildRegions(shapes, [{x: 25, y: 50}, {x: 75, y: 50}, {x: 125, y: 50}], false);
  assert.equal(merged.length, 1);close(geometryArea(merged[0]), 15000);
  const islands = booleanGlyph([rect(), rect(200)], "union"), remaining = buildRegions([islands, rect(50)], [{x: 25, y: 50}], true);
  assert.ok(remaining.some(g => containsPoint(g, {x: 250, y: 50})), "clicking one region must not remove a disconnected island");
  assert.ok(remaining.every(g => !containsPoint(g, {x: 25, y: 50})));
  const both = buildRegions([islands, rect(50)], [{x: 25, y: 50}, {x: 250, y: 50}], true);
  assert.ok(both.every(g => !containsPoint(g, {x: 250, y: 50})), "dragging can select both disconnected regions");
});
test("eraser removes filled regions and splits curves, and selected-anchor cuts do not approximate endpoints", () => {
  const erased = eraseGlyph(rect(), [{x: 50, y: 50}], 10);close(geometryArea(erased), 10000 - Math.PI * 100, 2);
  const open = eraseGlyph(line(), [{x: 50, y: 0}], 10);assert.equal(contours(open).length, 2);
  assert.ok(nearestSegment(open, {x: 50, y: 0})!.distance > 9.9);
  const cut = cutNodes(rect(), [{glyph: 0, contour: 0, node: 1}]);
  assert.equal(contours(cut)[0].closed, false);assert.deepEqual(contours(cut)[0].nodes[0].p, {x: 100, y: 0});
});
