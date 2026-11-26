import {test} from "node:test";
import assert from "node:assert/strict";
import {comparisonPicks, selectedFont, togglePick} from "../src/lib/workflow";
import {matchesNeeds} from "../src/lib/specimen";
import type {Font} from "../src/server/types";

const fonts: Font[] = ["alpha", "beta"].map((slug, id) => ({
  id, slug, name: slug, category: "mongolian", weights: [400], displayWeight: 400,
  license: "Test", price: 0, sourceUrl: "", capabilities: null,
}));

test("tester resolves the explicit family even when library requirements exclude it", () => {
  assert.equal(matchesNeeds(fonts[1], {needs: "tugrik"}), false);
  assert.equal(selectedFont(fonts, "beta"), fonts[1]);
  assert.equal(selectedFont(fonts, "removed-family"), undefined);
  assert.equal(selectedFont(fonts), fonts[0]);
  assert.equal(selectedFont([]), undefined);
});

test("comparison links choose only supplied families and respect explicit clearing", () => {
  assert.deepEqual(comparisonPicks({}), []);
  assert.deepEqual(comparisonPicks({cmp: "alpha,beta"}), ["alpha", "beta"]);
  assert.deepEqual(comparisonPicks({f: " beta,alpha,beta ", cmp: "old"}), ["beta", "alpha"]);
  assert.deepEqual(comparisonPicks({f: "", cmp: "old"}), []);
});

test("shortlist additions and removals preserve the user's other choices", () => {
  const added = togglePick(["alpha"], "beta");
  const removed = togglePick(comparisonPicks({cmp: added}), "alpha");
  assert.equal(removed, "beta");
  assert.equal(togglePick(comparisonPicks({cmp: removed}), "beta"), undefined);
});
