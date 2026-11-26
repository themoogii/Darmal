import type {Knex} from "knex";

export async function up(knex: Knex): Promise<void> {
  await knex.schema.alterTable("submissions", (t) => {
    t.text("file_path").nullable();
    t.text("file_name").nullable();
    t.integer("file_size").nullable();
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.alterTable("submissions", (t) => {
    t.dropColumns("file_path", "file_name", "file_size");
  });
}
