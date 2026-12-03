import {test} from "node:test";
import assert from "node:assert/strict";
import {METABALL_COUNT as N, solveBeads} from "../src/lib/metaball";

function pose(t: number) {
  const pos = new Float32Array(N * 4), rad = new Float32Array(N * 2), neck = new Float32Array(N);
  solveBeads(t, pos, rad, neck);
  return {pos, rad, neck};
}
test("metaball geometry stays finite with positive axes and necks throughout the loop", () => {
  for (let t = 0; t <= 24; t += .05) {
    const {pos, rad, neck} = pose(t);
    assert.ok([...pos, ...rad, ...neck].every(Number.isFinite));
    assert.ok([...rad, ...neck].every((value) => value > 0));
    for (let i = 0; i < N; i++) assert.ok(Math.abs(Math.hypot(pos[i * 4 + 2], pos[i * 4 + 3]) - 1) < 1e-6);
  }
});
test("the supplied motion returns continuously to its opening pose every twelve seconds", () => {
  const start = pose(0), end = pose(12 - 1e-5);
  assert.deepEqual(pose(12), start);
  assert.deepEqual(pose(24), start);
  for (const key of ["pos", "rad", "neck"] as const) for (let i = 0; i < start[key].length; i++) {
    assert.ok(Math.abs(start[key][i] - end[key][i]) < 1e-3, `${key}[${i}] jumps at the seam`);
  }
  assert.notDeepEqual(pose(1), start);
});
