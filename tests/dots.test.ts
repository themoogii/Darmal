import assert from "node:assert/strict";
import test from "node:test";
import {dotRows} from "../src/components/Dots";

test("numbers and the sample letters have dots, and every row is equally wide", () => {
  for (const text of ["0123456789", "100%", "-15%", "Өө Үү", "Оо Уу", "₮ №", "« »"]) {
    const rows = dotRows(text);
    assert.ok(rows, text);
    assert.ok(rows.length >= 7);
    assert.equal(new Set(rows.map(row => row.length)).size, 1, text);
    assert.match(rows.join(""), /^[#.]+$/);
  }
});

test("text without a drawing stays ordinary text", () => {
  assert.equal(dotRows("Inter"), null);
  assert.equal(dotRows(""), null);
});
