import assert from "node:assert/strict";
import {test} from "node:test";
import {FontEdit} from "../src/lib/admin-font";
import {draftValues, fontSlug, statedLicense} from "../src/lib/font-draft";

const facts = {familyName: "Mogul Arial", designerName: "", maker: "Mogul", copyright: "Copyright (c) 2010 by Mogul. All rights reserved.", licenseText: "", licenseUrl: "http://localhost/x",
  category: "mongolian", weights: [400, 700], displayWeight: 400, styles: ["Regular", "Bold"], glyphs: {"₮": true, "№": false}};

test("a font file fills in an entry that can be published as it is", () => {
  const values = draftValues(facts);
  assert.ok(FontEdit.safeParse({...values, published: true}).success);
  assert.equal(values.slug, "mogul-arial");assert.equal(values.designerName, "Mogul");assert.equal(values.licenseUrl, "");
  assert.equal(values.description, "Mogul Arial нь 2 загвартай (Regular, Bold), Ө ө Ү ү үсэгтэй фонт. ₮ тэмдэгтэй. Дизайнер: Mogul.");
  assert.equal(draftValues({...facts, maker: "Unknown maker"}).designerName, "");
});
test("a license is taken from the file and never guessed", () => {
  assert.equal(statedLicense("This Font Software is licensed under the SIL Open Font License, Version 1.1."), "SIL OFL");
  assert.equal(statedLicense(facts.copyright), "Бүх эрх хуулиар хамгаалагдсан");
  assert.equal(statedLicense("Copyright Somebody"), "");
});
test("Cyrillic names get a readable address", () => {
  assert.equal(fontSlug("Өвөлжөө Үсэг 2"), "uvuljuu-useg-2");
  assert.equal(fontSlug("«»"), "font");
});
