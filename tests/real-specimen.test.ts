import {test} from "node:test";
import assert from "node:assert/strict";
import {specimenSearch} from "../src/lib/specimen";
import {readingWeight, SAMPLE_COPY, SAMPLE_LIMITS, sampleText, sampleTextKey} from "../src/lib/real-specimen";
import {socialPreview} from "../src/lib/social-preview";

test("shared specimen state validates layouts and bounds each independent text", () => {
  const state = specimenSearch({sample: "paragraph", body: "Ө".repeat(2000), headline: "Гарчиг", numbers: 12345});
  assert.equal(state.sample, "paragraph");
  assert.equal(state.body?.length, SAMPLE_LIMITS.body);
  assert.equal(state.numbers, "12345");
  assert.equal(sampleText(state), state.body);
  assert.equal(sampleText({...state, sample: "headline"}), "Гарчиг");
  assert.equal(sampleText({...state, sample: "poster"}), SAMPLE_COPY.poster);
  assert.equal(specimenSearch({sample: "unknown", body: {bad: true}}).sample, undefined);
  assert.equal(specimenSearch({body: {bad: true}}).body, undefined);
});

test("traditional samples preserve whole runs and separate script text from Cyrillic drafts", () => {
  const state = {sample: "paragraph" as const, body: "Өөрийн урт бичвэр", vertical: "on" as const};
  assert.equal(sampleTextKey(state), "mongol");
  assert.equal(sampleText(state), SAMPLE_COPY.mongol);
  const joined = "ᠮᠣᠩᠭᠣᠯ ᠪᠢᠴᠢᠭ";
  assert.equal(sampleText({...state, mongol: joined}), joined);
  assert.equal(sampleText({...state, vertical: undefined}), state.body);
});

test("reading weight is an available face even for single-weight uploads", () => {
  assert.equal(readingWeight({weights: [100, 300, 400, 700, 900], displayWeight: 900}), 400);
  assert.equal(readingWeight({weights: [700], displayWeight: 700}), 700);
  assert.equal(readingWeight({weights: [300, 600], displayWeight: 600}), 300);
  assert.equal(readingWeight({weights: [], displayWeight: 800}), 800);
});

test("canonical share links retain specimen layouts, line breaks and independent drafts", () => {
  const url = new URL("https://darmal.example/try");
  for (const [key, value] of Object.entries({sample: "paragraph", body: SAMPLE_COPY.body, headline: "Миний\nгарчиг", ug: "Өвөлжөө", cmp: "inter,roboto", zoom: "150"})) url.searchParams.set(key, value);
  const shared = new URL(socialPreview(url).url);
  assert.equal(shared.searchParams.get("body"), SAMPLE_COPY.body);
  assert.equal(shared.searchParams.get("headline"), "Миний\nгарчиг");
  assert.equal(shared.searchParams.get("sample"), "paragraph");
  assert.equal(shared.searchParams.get("ug"), "Өвөлжөө");
  assert.equal(shared.searchParams.get("cmp"), "inter,roboto");
  assert.equal(shared.searchParams.get("zoom"), "150");
});
