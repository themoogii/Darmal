import type {Knex} from "knex";

export async function up(knex: Knex) {
  await knex.schema.alterTable("fonts", t => {
    t.jsonb("uploaded_faces").notNullable().defaultTo("[]");
    t.string("import_key", 150).nullable().unique();
  });
  await knex.schema.createTable("font_favourites", t => {
    t.integer("user_id").notNullable().references("id").inTable("users").onDelete("CASCADE");
    t.integer("font_id").notNullable().references("id").inTable("fonts").onDelete("CASCADE");
    t.primary(["user_id", "font_id"]);
  });
  await knex.schema.createTable("font_collections", t => {
    t.increments("id").primary();
    t.integer("user_id").notNullable().references("id").inTable("users").onDelete("CASCADE");
    t.string("name", 80).notNullable();
    t.unique(["user_id", "name"]);
  });
  await knex.schema.createTable("font_collection_items", t => {
    t.integer("collection_id").notNullable().references("id").inTable("font_collections").onDelete("CASCADE");
    t.integer("font_id").notNullable().references("id").inTable("fonts").onDelete("CASCADE");
    t.primary(["collection_id", "font_id"]);
  });
}

export async function down(knex: Knex) {
  await knex.schema.dropTable("font_collection_items");
  await knex.schema.dropTable("font_collections");
  await knex.schema.dropTable("font_favourites");
  await knex.schema.alterTable("fonts", t => {t.dropColumn("uploaded_faces");t.dropColumn("import_key");});
}
