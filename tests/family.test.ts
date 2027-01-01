import assert from "node:assert/strict";
import {test} from "node:test";
import {chosenStyle, faceParam, familyRoot, inStyle, relatedFonts, stylesOf} from "../src/lib/family";
import {matchesLibraryFont, specimenSearch} from "../src/lib/specimen";
import type {Font} from "../src/server/types";

const face = (weight: number, style: "normal" | "italic") => ({url: `${weight}${style}`, weights: [weight], style, name: "x"});
const font = (name: string, faces: Font["faces"], weights = [400]): Font => ({id: name.length, slug: name, name, category: "mongolian", weights,
  displayWeight: 400, license: "", price: 0, sourceUrl: "", capabilities: null, faces});
const arial = font("Mogul Arial", [face(700, "italic"), face(400, "normal"), face(700, "normal"), face(400, "italic")], [400, 700]);
const single = font("Mogul Arab", [face(400, "normal")]);

test("a family lists its real styles in reading order", () => {
  assert.deepEqual(stylesOf(arial).map(s => s.name), ["Regular", "Italic", "Bold", "Bold Italic"]);
  assert.deepEqual(stylesOf(font("Inter", undefined, [900, 400])).map(s => s.key), ["400", "900"]);
});

test("a chosen style falls back to the nearest one the family has", () => {
  assert.equal(chosenStyle(arial).key, "400");
  assert.equal(chosenStyle(arial, "700i").key, "700i");
  assert.equal(chosenStyle(arial, "900").key, "700");
  assert.equal(chosenStyle(single, "700i").key, "400");
  assert.equal(chosenStyle(font("Slanted", [face(400, "italic")])).key, "400i");
  const bold = inStyle(arial, "700i");
  assert.equal(bold.displayWeight, 700);assert.deepEqual(bold.faces?.map(f => f.url), ["700italic"]);
  assert.equal(inStyle(arial), arial);
});

test("the address keeps only a valid style", () => {
  assert.equal(specimenSearch({face: 700}).face, "700");
  assert.equal(specimenSearch({face: "700i"}).face, "700i");
  for (const bad of ["bold", "0", "70000", "7i0"]) assert.equal(faceParam(bad), undefined);
});

test("search and filter understand styles", () => {
  assert.equal(matchesLibraryFont(arial, {q: "arial bold italic"}), true);
  assert.equal(matchesLibraryFont(single, {q: "arab bold"}), false);
  assert.equal(matchesLibraryFont(arial, {q: "verdana bold"}), false);
  assert.equal(matchesLibraryFont(arial, {styles: "on"}), true);
  assert.equal(matchesLibraryFont(single, {styles: "on"}), false);
});

test("cuts of one design are related, similar names are not", () => {
  const all = ["Mogul Arial", "Mogul Arial Black", "Mogul Taurus", "Mogul Taurus Heavy", "Mogul Karolla", "Mogul KarollaBlack", "Mogul Antiqua", "Mogul Book Antiqua", "Mogul Handbook", "Mogul Hand"].map((n, i) => ({...font(n, undefined), id: i}));
  const related = (i: number) => relatedFonts(all[i], all).map(f => f.name);
  assert.deepEqual(related(0), ["Mogul Arial Black"]);
  assert.deepEqual(related(3), ["Mogul Taurus"]);
  assert.deepEqual(related(5), ["Mogul Karolla"]);
  assert.deepEqual(related(6), []);
  assert.deepEqual(related(8), []);
  assert.equal(familyRoot("Mon Black"), "mon black");
});
