import assert from "node:assert/strict";
import {after, test} from "node:test";
import {randomUUID} from "node:crypto";
import {db} from "../src/server/db";
import {readSavedFonts, mutateSavedFonts} from "../src/server/saved-font-data";
import {SavedChange} from "../src/lib/saved-fonts";
import {explorerSearch} from "../src/lib/explorer";

const database = !!process.env.DB_NAME;
after(async () => {if (database) await db().destroy();});
test("saved filters reject malformed collection IDs and collection names are bounded", () => {
  assert.equal(explorerSearch({saved: "collections", collection: "24"}).collection, 24);
  for (const collection of [0, -1, 1.3, "wrong", Number.MAX_SAFE_INTEGER + 1]) assert.equal(explorerSearch({saved: "collections", collection}).collection, undefined);
  assert.equal(explorerSearch({saved: "favourites", collection: 24}).collection, undefined);
  assert.equal(explorerSearch({saved: "invalid"}).saved, undefined);
  assert.equal(SavedChange.safeParse({action: "create", name: "  "}).success, false);
  assert.equal(SavedChange.safeParse({action: "rename", collectionId: 2, name: "x".repeat(81)}).success, false);
});

test("private favourites and collection CRUD persist, isolate owners, and reject drafts", {skip: !database}, async () => {
  const ids: number[] = [];let fontId: number | undefined;
  try {
    for (let i = 0; i < 2; i++) {
      const [user] = await db()("users").insert({email: `saves-test-${randomUUID()}@example.com`, name: "Saved fonts test", role: "user", password_hash: "unusable-test-fixture"}).returning("id");ids.push(Number(user.id));
    }
    const [font] = await db()("fonts").insert({slug: `saves-test-${randomUUID()}`, name: "Saved test", category: "custom", font_group: "mongolian", weights: "[400]", display_weight: 400, license: "Test", source_url: "", published: false}).returning("id");fontId = Number(font.id);
    const [owner, stranger] = ids;
    await assert.rejects(mutateSavedFonts(owner!, {action: "favourite", fontId, saved: true}), /no longer available/);
    await db()("fonts").where({id: fontId}).update({published: true});
    await mutateSavedFonts(owner!, {action: "favourite", fontId, saved: true});
    await mutateSavedFonts(owner!, {action: "favourite", fontId, saved: true});
    const {id} = await mutateSavedFonts(owner!, {action: "create", name: "Brand work"});assert.ok(id);
    await assert.rejects(mutateSavedFonts(owner!, {action: "create", name: "Brand work"}), /already have/);
    await mutateSavedFonts(owner!, {action: "membership", collectionId: id!, fontId, saved: true});
    await mutateSavedFonts(owner!, {action: "membership", collectionId: id!, fontId, saved: true});
    assert.deepEqual(await readSavedFonts(owner!), {favourites: [fontId], collections: [{id, name: "Brand work", fontIds: [fontId]}]});
    assert.deepEqual(await readSavedFonts(stranger!), {favourites: [], collections: []});
    for (const change of [{action: "rename", collectionId: id!, name: "Stolen"}, {action: "delete", collectionId: id!}, {action: "membership", collectionId: id!, fontId, saved: true}] as const)
      await assert.rejects(mutateSavedFonts(stranger!, change), /Collection not found/);
    await mutateSavedFonts(owner!, {action: "rename", collectionId: id!, name: "Editorial"});
    assert.equal((await readSavedFonts(owner!)).collections[0]!.name, "Editorial");
    await mutateSavedFonts(owner!, {action: "membership", collectionId: id!, fontId, saved: false});
    assert.deepEqual((await readSavedFonts(owner!)).collections[0]!.fontIds, []);
    await mutateSavedFonts(owner!, {action: "delete", collectionId: id!});
    assert.deepEqual((await readSavedFonts(owner!)).favourites, [fontId]);
    await db()("fonts").where({id: fontId}).update({published: false});
    assert.deepEqual((await readSavedFonts(owner!)).favourites, []);
    await mutateSavedFonts(owner!, {action: "favourite", fontId, saved: false});
  } finally {
    if (fontId) await db()("fonts").where({id: fontId}).delete();
    if (ids.length) await db()("users").whereIn("id", ids).delete();
  }
});
