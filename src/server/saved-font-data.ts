import {db} from "./db";
import type {SavedFonts, SavedChangeInput} from "../lib/saved-fonts";

export async function readSavedFonts(userId: number): Promise<SavedFonts> {
  const favourites = await db()("font_favourites as saved").join("fonts", "fonts.id", "saved.font_id")
    .where({"saved.user_id": userId, "fonts.published": true}).whereNotNull("fonts.font_group").pluck("saved.font_id");
  const collections = await db()("font_collections").where({user_id: userId}).orderBy("id").select("id", "name");
  const items = await db()("font_collection_items as item").join("font_collections as c", "c.id", "item.collection_id")
    .join("fonts", "fonts.id", "item.font_id").where({"c.user_id": userId, "fonts.published": true}).whereNotNull("fonts.font_group").select("item.collection_id", "item.font_id");
  return {favourites: favourites.map(Number), collections: collections.map(c => ({id: Number(c.id), name: c.name,
    fontIds: items.filter(i => i.collection_id === c.id).map(i => Number(i.font_id))}))};
}

export async function mutateSavedFonts(userId: number, data: SavedChangeInput) {
  try {
    return await db().transaction(async trx => {
      if ("collectionId" in data) {
        const owned = await trx("font_collections").where({id: data.collectionId, user_id: userId}).forUpdate().first();
        if (!owned) throw new Error("Collection not found.");
      }
      if ("fontId" in data && data.saved) {
        const font = await trx("fonts").where({id: data.fontId, published: true}).whereNotNull("font_group").first("id");
        if (!font) throw new Error("Font is no longer available.");
      }
      switch (data.action) {
        case "favourite": {
          const row = {user_id: userId, font_id: data.fontId};
          if (data.saved) await trx("font_favourites").insert(row).onConflict(["user_id", "font_id"]).ignore();
          else await trx("font_favourites").where(row).delete();
          break;
        }
        case "create": {
          await trx("users").where({id: userId}).forUpdate().first("id");
          const [{count}] = await trx("font_collections").where({user_id: userId}).count();
          if (Number(count) >= 100) throw new Error("You can save up to 100 collections.");
          const [row] = await trx("font_collections").insert({user_id: userId, name: data.name}).returning("id");
          return {id: Number(row.id)};
        }
        case "rename": await trx("font_collections").where({id: data.collectionId, user_id: userId}).update({name: data.name});break;
        case "delete": await trx("font_collections").where({id: data.collectionId, user_id: userId}).delete();break;
        case "membership": {
          const row = {collection_id: data.collectionId, font_id: data.fontId};
          if (data.saved) await trx("font_collection_items").insert(row).onConflict(["collection_id", "font_id"]).ignore();
          else await trx("font_collection_items").where(row).delete();
          break;
        }
      }
      return {id: "collectionId" in data ? data.collectionId : undefined};
    });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error) {
      if (error.code === "23505") throw new Error("You already have a collection with that name.");
      throw new Error("Could not save your changes. Please retry.");
    }
    throw error;
  }
}
