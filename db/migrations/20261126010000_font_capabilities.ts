import type {Knex} from "knex";
export async function up(knex: Knex): Promise<void> {
  await knex.schema.alterTable("fonts", (t) => {t.jsonb("capabilities").nullable();});
}
export async function down(knex: Knex): Promise<void> {
  await knex.schema.alterTable("fonts", (t) => {t.dropColumn("capabilities");});
}
