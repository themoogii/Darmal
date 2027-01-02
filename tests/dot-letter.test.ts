import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import test from "node:test";
import {readDots} from "../src/components/DotLetter";

test("every square of the logo letter becomes a dot inside the drawing", () => {
  const svg = readFileSync(new URL("../public/letter-dots.svg", import.meta.url), "utf8");
  const drawing = readDots(svg);
  assert.ok(drawing);
  assert.equal(drawing.dots.length, svg.match(/M/g)!.length);
  for (const [x, y, size] of drawing.dots)
    assert.ok(size > 0 && x >= 0 && y >= 0 && x <= drawing.width && y <= drawing.height);
});

test("anything that is not the drawing leaves the still letter", () => {
  assert.equal(readDots(""), null);
  assert.equal(readDots("<!DOCTYPE html><p>Not found</p>"), null);
});
