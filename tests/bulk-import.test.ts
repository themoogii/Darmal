import assert from "node:assert/strict";
import {after, test} from "node:test";
import {randomUUID} from "node:crypto";
import {db} from "../src/server/db";
import {editFonts} from "../src/server/bulk-font-data";
import {fontMaker, inBatches, inParallel, isCommercialMaker, renamed} from "../src/lib/bulk-font";

const database = !!process.env.DB_NAME;
after(async () => {if (database) await db().destroy();});

test("a maker is read from the manufacturer, then from the copyright text", () => {
  assert.equal(fontMaker("Mogul", "Copyright (c) 2010 by Mogul. All rights reserved."), "Mogul");
  assert.equal(fontMaker("", "Copyright (c) 2010 by Mogul. All rights reserved."), "Mogul");
  assert.equal(fontMaker("", "(c)Copyright ParaGraph International, 1992."), "ParaGraph International");
  assert.equal(fontMaker(" ", ""), "Unknown maker");
  assert.equal(isCommercialMaker("© 2017 Microsoft Corporation"), true);
  assert.equal(isCommercialMaker("Mogul Copyright (c) 2010 by Mogul."), false);
});

test("renaming replaces a word in any case, and keeps names that would vanish", () => {
  assert.equal(renamed("MOGUL Kaliakra", "Mogul", "Darmal"), "Darmal Kaliakra");
  assert.equal(renamed("Mogul Kaliakra", "Mogul", ""), "Kaliakra");
  assert.equal(renamed("Mogul", "Mogul", ""), "Mogul");
  assert.equal(renamed("A+ (b) $1", "a+ (b)", "$&"), "$& $1");
  assert.equal(renamed("Mogul", "", "x"), "Mogul");
});

test("batches respect both limits, keep order, and give a large file its own request", () => {
  const sizes = [3, 3, 5, 12, 1, 1, 1].map(size => ({size}));
  assert.deepEqual(inBatches(sizes, 2, 10).map(b => b.map(x => x.size)), [[3, 3], [5], [12], [1, 1], [1]]);
  assert.deepEqual(inBatches([], 2, 10), []);
});

test("parallel jobs all run once, and stopping leaves the rest alone", async () => {
  const seen: number[] = [];
  await inParallel([1, 2, 3, 4, 5], 2, async n => {seen.push(n);});
  assert.deepEqual(seen.sort(), [1, 2, 3, 4, 5]);
  let ran = 0;
  await inParallel([1, 2, 3, 4, 5], 1, async () => {ran++;}, () => ran >= 2);
  assert.equal(ran, 2);
});

test("editing many fonts fills only the given fields and publishes every font that has a file", {skip: !database}, async () => {
  const ids: number[] = [];
  const add = async (values: object) => {
    const [row] = await db()("fonts").insert({slug: `many-test-${randomUUID()}`, name: "Many test", category: "custom", font_group: "mongolian",
      weights: "[400]", display_weight: 400, license: "", source_url: "", published: false, preview_path: "test/one.ttf", ...values}).returning("id");
    ids.push(Number(row.id));return Number(row.id);
  };
  const read = (id: number) => db()("fonts").where({id}).first();
  try {
    const plain = await add({designer_name: "First designer"}), fileless = await add({preview_path: null}), other = await add({});
    const none = {designerName: "", license: "", licenseNotes: "", renameFrom: "", renameTo: ""};
    assert.deepEqual(await editFonts({...none, ids: [plain], published: true}), {changed: 1, named: 0, published: 1, skipped: 0});
    assert.deepEqual(await editFonts({...none, ids: [plain, fileless], license: "With permission", published: true}), {changed: 2, named: 0, published: 1, skipped: 1});
    const saved = await read(plain);
    assert.equal(saved.published, true);assert.equal(saved.license, "With permission");assert.equal(saved.designer_name, "First designer");
    assert.equal((await read(fileless)).published, false);
    assert.equal((await read(other)).license, "", "fonts that were not chosen are untouched");
    const draft = await add({name: "Mogul Arial", slug: `mogul-arial-${randomUUID().slice(0, 8)}`});
    const end = (await read(draft)).slug.slice(-9), address = saved.slug;
    assert.deepEqual(await editFonts({...none, ids: [draft, plain, fileless], renameFrom: "mogul", renameTo: "Darmal"}), {changed: 1, named: 1, published: 0, skipped: 0});
    assert.equal((await read(draft)).name, "Darmal Arial");assert.equal((await read(draft)).slug, `darmal-arial${end}`);
    await editFonts({...none, ids: [plain, fileless], renameFrom: "Many", renameTo: "New"});
    assert.equal((await read(plain)).name, "New test");assert.equal((await read(plain)).slug, address, "a public address stays");
    assert.equal((await read(fileless)).name, "Many test");
    await editFonts({...none, ids: [plain], published: false});
    assert.equal((await read(plain)).published, false);
  } finally {await db()("fonts").whereIn("id", ids).delete();}
});
