import {test} from "node:test";
import assert from "node:assert/strict";
import type {Font, FontCapabilities} from "../src/server/types";
import {
  featureSupport, matchesNeeds, matchesLibraryFont, MONGOLIAN_SAMPLE, specimenSearch,
  specimenStyle, specimenWord, support,
} from "../src/lib/specimen";

const capabilities: FontCapabilities = {
  version: 1, checkedAt: "2026-11-26T00:00:00.000Z", weight: 400,
  glyphs: {"₮": false, "№": true, "«": true, "»": true, "Ө": true, "Ү": true},
  traditional: false, sourceHash: "fixture",
  features: {locl: true, tnum: true, smcp: false},
  featuresByLanguage: {
    mn: {locl: false, tnum: true, smcp: false},
    bg: {locl: true, tnum: true, smcp: false},
  },
};
const font: Font = {
  id: 0, slug: "test", name: "Test", category: "mongolian", weights: [400],
  displayWeight: 400, license: "Test", price: 0, sourceUrl: "", capabilities,
};

test("Ө/Ү coverage does not imply native tugrik or traditional script support", () => {
  assert.equal(matchesNeeds(font, {}), true);
  assert.equal(matchesNeeds(font, {needs: "tugrik"}), false);
  assert.equal(matchesNeeds(font, {needs: "numero,quotes"}), true);
  assert.equal(matchesNeeds(font, {needs: "traditional"}), false);
  assert.equal(matchesNeeds({...font, capabilities: null}, {needs: "numero"}), false);
});

test("library script selection requires verified joining support rather than the Mongolian Cyrillic group", () => {
  const joined = {...font, capabilities: {...capabilities, traditional: true}};
  assert.equal(matchesLibraryFont(font, {vertical: "on"}), false);
  assert.equal(matchesLibraryFont({...font, capabilities: null}, {vertical: "on"}), false);
  assert.equal(matchesLibraryFont(joined, {vertical: "on"}), true);
  assert.equal(matchesLibraryFont({...joined, category: "cyrillic"}, {vertical: "on"}), true);
  assert.equal(matchesLibraryFont(font, {}), true);
  assert.equal(matchesLibraryFont({...font, capabilities: null}, {}), true);
});

test("script changes compose with name and capability filters without retaining an implicit traditional filter", () => {
  const joined = {...font, capabilities: {...capabilities, traditional: true}};
  const selection = {vertical: "on" as const, q: " TEST ", needs: "numero,quotes"};
  assert.equal(matchesLibraryFont(joined, selection), true);
  assert.equal(matchesLibraryFont(joined, {...selection, q: "other"}), false);
  assert.equal(matchesLibraryFont(joined, {...selection, needs: "tugrik"}), false);
  assert.equal(matchesLibraryFont(font, {...selection, vertical: undefined}), true);
  assert.equal(selection.needs, "numero,quotes");
});

test("partial guillemet audits remain unknown unless a missing glyph is verified", () => {
  assert.equal(support({...font, capabilities: {...capabilities, glyphs: {"«": true}}}, "quotes"), null);
  assert.equal(support({...font, capabilities: {...capabilities, glyphs: {"«": false}}}, "quotes"), false);
});

test("localized Cyrillic features are checked for the selected language", () => {
  assert.equal(featureSupport(capabilities, "locl", {}), false);
  assert.equal(featureSupport(capabilities, "locl", {lang: "bg"}), true);
  assert.equal(featureSupport(capabilities, "locl", {lang: "sr"}), null);
  assert.equal(featureSupport(null, "tnum"), null);
});

test("invalid shared-link values cannot inject CSS or unexpected glyph selections", () => {
  const s = specimenSearch({needs: "tugrik,unknown,quotes,tugrik", lang: "x; color:red", tnum: true,
    smcp: "on", locl: "off", glyph: "<script>", vertical: "on", zoom: "arbitrary"});
  assert.equal(s.needs, "tugrik,quotes");
  assert.equal(s.lang, undefined);
  assert.equal(s.glyph, undefined);
  assert.equal(s.zoom, undefined);
  assert.equal(s.tnum, undefined);
  assert.equal(specimenStyle(s).fontSynthesis, "none");
  assert.equal(specimenStyle(s).fontFeatureSettings, '"locl" 0, "tnum" 0, "smcp" 1');
});

test("vertical mode supplies a real traditional-script sample and preserves entered text", () => {
  assert.equal(specimenWord({vertical: "on"}, undefined, "Өгөөж"), MONGOLIAN_SAMPLE);
  assert.equal(specimenWord({vertical: "on"}, "ᠮᠣᠩᠭᠣᠯ", "Өгөөж"), "ᠮᠣᠩᠭᠣᠯ");
  const f = {...font, capabilities: {...capabilities, traditional: true}};
  assert.equal(matchesNeeds(f, {needs: "traditional,quotes"}), true);
  assert.equal(matchesNeeds(f, {needs: "traditional,tugrik"}), false);
});

test("glyph zoom accepts bounded percentages and preserves older shared links", () => {
  assert.equal(specimenSearch({zoom: "150"}).zoom, 150);
  assert.equal(specimenSearch({zoom: 175}).zoom, 175);
  assert.equal(specimenSearch({zoom: "124.6"}).zoom, 125);
  assert.equal(specimenSearch({zoom: "large"}).zoom, 133);
  assert.equal(specimenSearch({zoom: 9999}).zoom, 200);
  assert.equal(specimenSearch({zoom: -10}).zoom, 50);
  for (const zoom of [undefined, "", " ", "100", 100, NaN, Infinity, "NaN", "150%;color:red", {}, true]) {
    assert.equal(specimenSearch({zoom}).zoom, undefined);
  }
});

test("phone specimen controls keep bounded, shareable text settings", () => {
  assert.equal(specimenSearch({size: "96", tracking: "0.12"}).size, 96);
  assert.equal(specimenSearch({size: "96", tracking: "0.12"}).tracking, .12);
  assert.equal(specimenSearch({size: 999, tracking: -1}).size, 128);
  assert.equal(specimenSearch({size: 0, tracking: 1}).tracking, .2);
  assert.equal(specimenSearch({size: 0, tracking: -1}).size, 24);
  assert.equal(specimenSearch({size: 0, tracking: -1}).tracking, -.08);
  assert.equal(specimenSearch({size: 72, tracking: 0}).size, undefined);
  assert.equal(specimenSearch({size: 72, tracking: 0}).tracking, undefined);
  for (const invalid of ["", " ", "red", Infinity, NaN, {}, true]) {
    assert.equal(specimenSearch({size: invalid, tracking: invalid}).size, undefined);
    assert.equal(specimenSearch({size: invalid, tracking: invalid}).tracking, undefined);
  }
});
