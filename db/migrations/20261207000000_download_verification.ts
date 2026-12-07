import type {Knex} from "knex";

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable("download_verifications", (t) => {
    t.uuid("id").primary();
    t.string("browser_hash", 64).notNullable();
    t.integer("font_id").notNullable().references("id").inTable("fonts").onDelete("CASCADE");
    t.integer("font_revision").notNullable();
    t.string("phone", 8).notNullable();
    t.string("session_id", 200).nullable().unique();
    t.string("shortcode", 8).nullable();
    t.string("message", 120).nullable();
    t.timestamp("created_at", {useTz: true}).notNullable().defaultTo(knex.fn.now());
    t.timestamp("expires_at", {useTz: true}).notNullable();
    t.timestamp("closed_at", {useTz: true}).nullable();
    t.timestamp("verified_at", {useTz: true}).nullable();
    t.timestamp("redeemed_at", {useTz: true}).nullable();
    t.timestamp("grant_expires_at", {useTz: true}).nullable();
    t.index(["browser_hash", "font_id", "created_at"]);
    t.index(["phone", "created_at"]);
    t.index(["created_at"]);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTable("download_verifications");
}
