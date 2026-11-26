import {db} from "../src/server/db";
import {inspectGoogleFont} from "../src/server/font-inspection";

try {
  const fonts = await db()("fonts").select("id", "name", "display_weight", "source_url");
  let checked = 0;
  for (const font of fonts) {
    if (font.source_url !== `https://fonts.google.com/specimen/${font.name.replace(/ /g, "+")}`) continue;
    try {
      const capabilities = await inspectGoogleFont(font.name, Number(font.display_weight));
      await db()("fonts").where({id: font.id}).update({capabilities: JSON.stringify(capabilities)});
      checked++;
      console.log(`${font.name}: ₮=${capabilities.glyphs["₮"]}, №=${capabilities.glyphs["№"]}, «»=${capabilities.glyphs["«"] && capabilities.glyphs["»"]}, Mongolian=${capabilities.traditional}; ${JSON.stringify(capabilities.features)}`);
    } catch {
      // Avoid displaying stale verification when a source cannot be rechecked.
      await db()("fonts").where({id: font.id}).update({capabilities: null});
      console.log(`${font.name}: unchecked`);
    }
  }
  console.log(`Checked ${checked}/${fonts.length} font files.`);
} finally {await db().destroy();}
