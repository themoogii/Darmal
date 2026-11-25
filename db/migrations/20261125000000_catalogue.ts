import type {Knex} from "knex";

const range = (from: number, to: number) =>
  Array.from({length: (to - from) / 100 + 1}, (_, i) => from + i * 100);

// [name, slug, category, weights, display weight]
const FONTS: [string, string, string, number[], number][] = [
  ["Inter",          "inter",          "grotesk", range(100, 900), 900],
  ["Roboto",         "roboto",         "grotesk", range(100, 900), 900],
  ["Noto Sans",      "noto-sans",      "grotesk", range(100, 900), 900],
  ["IBM Plex Sans",  "ibm-plex-sans",  "grotesk", range(100, 700), 700],
  ["PT Sans",        "pt-sans",        "grotesk", [400, 700],      700],
  ["PT Serif",       "pt-serif",       "serif",   [400, 700],      700],
  ["Noto Serif",     "noto-serif",     "serif",   range(100, 900), 900],
  ["Literata",       "literata",       "serif",   range(200, 900), 900],
  ["JetBrains Mono", "jetbrains-mono", "mono",    range(100, 800), 800],
  ["PT Mono",        "pt-mono",        "mono",    [400],           400],
];

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable("fonts", (t) => {
    t.increments("id").primary();
    t.string("slug", 80).notNullable().unique();
    t.string("name", 120).notNullable();
    t.string("category", 20).notNullable();
    t.jsonb("weights").notNullable();
    t.integer("display_weight").notNullable();
    t.string("license", 120).notNullable();
    t.integer("price").notNullable().defaultTo(0);
    t.string("source_url", 500).notNullable();
    t.integer("sort").notNullable().defaultTo(0);
    t.timestamp("created_at", {useTz: true}).notNullable()
      .defaultTo(knex.fn.now());
  });
  await knex.schema.createTable("submissions", (t) => {
    t.increments("id").primary();
    t.string("designer_name", 200).notNullable();
    t.string("email", 320).notNullable();
    t.string("phone", 40).notNullable().defaultTo("");
    t.string("font_name", 200).notNullable();
    t.string("category", 20).notNullable();
    t.string("file_url", 1000).notNullable();
    t.text("note").notNullable().defaultTo("");
    t.string("status", 20).notNullable().defaultTo("new");
    t.timestamp("created_at", {useTz: true}).notNullable()
      .defaultTo(knex.fn.now());
    t.index(["status"]);
    t.index(["created_at"]);
  });
  await knex("fonts").insert(FONTS.map(([name, slug, category, weights,
    displayWeight], i) => ({
    slug,
    name,
    category,
    weights        : JSON.stringify(weights),
    display_weight : displayWeight,
    license        : "Нээлттэй лиценз",
    price          : 0,
    source_url     :
      `https://fonts.google.com/specimen/${name.replace(/ /g, "+")}`,
    sort           : i + 1,
  })));
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists("submissions");
  await knex.schema.dropTableIfExists("fonts");
}
