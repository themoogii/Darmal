import type {Knex} from "knex";

// Preserve the old visual-style column and all records. Only the new group
// determines the public catalogue. An unset group stays unpublished until set.
const EXISTING = [
  ["inter", "Inter"], ["roboto", "Roboto"], ["noto-sans", "Noto Sans"],
  ["ibm-plex-sans", "IBM Plex Sans"], ["pt-sans", "PT Sans"],
  ["pt-serif", "PT Serif"], ["noto-serif", "Noto Serif"],
  ["literata", "Literata"], ["jetbrains-mono", "JetBrains Mono"], ["pt-mono", "PT Mono"],
];

export async function up(knex: Knex): Promise<void> {
  for (const table of ["fonts", "submissions"]) {
    await knex.schema.alterTable(table, (t) => {
      t.string("font_group", 20).nullable().checkIn(["cyrillic", "mongolian"]);
    });
  }
  // These existing Google Fonts have glyphs for U+04AE/04AF and U+04E8/04E9.
  // Do not classify any replacement/custom fonts merely by a similar name.
  for (const [slug, name] of EXISTING) {
    await knex("fonts").where({slug, name,
      source_url: `https://fonts.google.com/specimen/${name.replace(/ /g, "+")}`,
    }).update({font_group: "mongolian"});
  }
}

export async function down(knex: Knex): Promise<void> {
  for (const table of ["submissions", "fonts"]) {
    await knex.schema.alterTable(table, (t) => {t.dropColumn("font_group");});
  }
}
