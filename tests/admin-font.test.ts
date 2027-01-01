import {test} from "node:test";
import assert from "node:assert/strict";
import {adminSearch} from "../src/lib/admin-search";
import {FontEdit, publicLink} from "../src/lib/admin-font";

const font = {name: "Example", slug: "example-font", category: "mongolian", weights: [400, 700], displayWeight: 400,
  license: "SIL OFL", price: 0, sourceUrl: "https://fonts.google.com/specimen/Example", designerName: "Designer", description: "",
  licenseUrl: "https://example.com/license", licenseNotes: "", sort: 0, published: false};

test("catalogue editing rejects unsafe links, slugs, prices and inconsistent weights", () => {
  assert.ok(FontEdit.safeParse(font).success);
  assert.ok(FontEdit.safeParse({...font, license: '', published: true}).success, 'a license name is the administrator\'s choice');
  for (const patch of [{slug: '../bad'}, {slug: '<script>'}, {price: -1}, {price: 1.5}, {weights: []},
    {displayWeight: 900}, {sourceUrl: 'javascript:alert(1)'}, {licenseUrl: 'https://localhost/license'}])
    assert.equal(FontEdit.safeParse({...font, ...patch}).success, false);
});

test("external links cannot point at private destinations or carry credentials", () => {
  for (const link of ['http://127.0.0.1/a', 'http://2130706433/a', 'http://0x7f000001/a', 'http://10.0.0.1',
    'http://172.16.0.1', 'http://192.168.1.1', 'http://169.254.169.254', 'https://example.internal',
    'http://[::1]/', 'https://user:pass@example.com']) assert.equal(publicLink(link),false);
  assert.ok(publicLink('https://fonts.google.com/specimen/Inter'));
});

test("admin locations restore valid filters and discard malformed selections", () => {
  assert.deepEqual(adminSearch({tab:'catalogue',visibility:'draft',q:'Inter',edit:12,status:'checking',submission:'3'}),
    {bulk:undefined,tab:'catalogue',visibility:'draft',q:'Inter',edit:'12',status:'checking',submission:3});
  const malformed = adminSearch({tab:'unknown',visibility:'bad',status:'bad',edit:'../../',submission:-1});
  assert.equal(malformed.tab,undefined);assert.equal(malformed.visibility,undefined);
  assert.equal(malformed.edit,undefined);assert.equal(malformed.submission,undefined);
});
