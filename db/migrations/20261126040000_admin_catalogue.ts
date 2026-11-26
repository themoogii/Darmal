import type {Knex} from "knex";

export async function up(knex: Knex): Promise<void> {
  await knex.schema.alterTable("fonts", (t) => {
    t.boolean("published").notNullable().defaultTo(true);
    t.string("designer_name", 200).notNullable().defaultTo("");
    t.text("description").notNullable().defaultTo("");
    t.string("license_url", 1000).notNullable().defaultTo("");
    t.text("license_notes").notNullable().defaultTo("");
    t.string("preview_path", 1000).nullable();
    t.integer("submission_id").nullable().unique().references("id").inTable("submissions").onDelete("SET NULL");
    t.integer("revision").notNullable().defaultTo(0);
    t.timestamp("updated_at", {useTz: true}).notNullable().defaultTo(knex.fn.now());
  });
  await knex.schema.alterTable("submissions", (t) => {
    t.text("review_note").notNullable().defaultTo("");
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.alterTable("submissions", (t) => t.dropColumn("review_note"));
  await knex.schema.alterTable("fonts", (t) => {
    t.dropColumn("submission_id");
    for (const name of ["published", "designer_name", "description", "license_url", "license_notes", "preview_path", "revision", "updated_at"]) t.dropColumn(name);
  });
}
