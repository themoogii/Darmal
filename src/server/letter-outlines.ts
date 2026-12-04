import {z} from "zod";
import {createServerFn} from "@tanstack/react-start";

// Only published catalogue identities are accepted; clients never supply URLs.
export const letterOutlines = createServerFn({method: "POST"})
  .inputValidator(z.object({fontId: z.number().int().positive(), letters: z.array(z.string().min(1).max(2)).min(1).max(24)}))
  .handler(async ({data}) => {
    const {db} = await import("./db");
    const row = await db()("fonts").where({id: data.fontId, published: true}).whereNotNull("font_group").first();
    if (!row) throw new Error("Фонт олдсонгүй.");
    let bytes: Buffer;
    if (row.preview_path) bytes = await (await import("./font-upload")).readStoredFont(row.preview_path);
    else if (row.source_url === `https://fonts.google.com/specimen/${row.name.replace(/ /g, "+")}`) {
      bytes = await (await import("./font-inspection")).googleFontBytes(row.name, Number(row.display_weight));
    } else throw new Error("Энэ фонтын файлыг вектор болгоход ашиглах боломжгүй.");
    const {outlineLetters} = await import("./outline-data");
    return outlineLetters(bytes, data.letters, Number(row.display_weight));
  });
