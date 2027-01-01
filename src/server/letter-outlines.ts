import {z} from "zod";
import {createServerFn} from "@tanstack/react-start";
import type {StoredFace} from "./admin-catalogue-data";

// Only published catalogue identities are accepted; clients never supply URLs.
export const letterOutlines = createServerFn({method: "POST"})
  .inputValidator(z.object({fontId: z.number().int().positive(), weight: z.number().int().min(1).max(1000).optional(), style: z.enum(["normal", "italic"]).default("normal"), letters: z.array(z.string().min(1).max(2)).min(1).max(24)}))
  .handler(async ({data}) => {
    const {db} = await import("./db");
    const row = await db()("fonts").where({id: data.fontId, published: true}).whereNotNull("font_group").first();
    if (!row) throw new Error("Фонт олдсонгүй.");
    // Only a style this family really has is opened; anything else falls back to its main file.
    const face = (row.uploaded_faces as StoredFace[] | null)?.find(f => data.weight !== undefined && f.style === data.style && f.weights.includes(data.weight));
    const weights: number[] = typeof row.weights === "string" ? JSON.parse(row.weights) : row.weights;
    const weight = data.weight !== undefined && (face || (!row.preview_path && weights.includes(data.weight))) ? data.weight : Number(row.display_weight);
    let bytes: Buffer;
    if (row.preview_path) bytes = await (await import("./font-upload")).readStoredFont(face?.path ?? row.preview_path);
    else if (row.source_url === `https://fonts.google.com/specimen/${row.name.replace(/ /g, "+")}`) {
      bytes = await (await import("./font-inspection")).googleFontBytes(row.name, weight);
    } else throw new Error("Энэ фонтын файлыг вектор болгоход ашиглах боломжгүй.");
    const {outlineLetters} = await import("./outline-data");
    return outlineLetters(bytes, data.letters, weight);
  });
