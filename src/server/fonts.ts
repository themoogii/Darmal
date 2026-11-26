import {z} from "zod";
import {createServerFn} from "@tanstack/react-start";
import type {Font, FontCategory, FontCapabilities} from "./types";

// The catalogue. ⛔ Loaded by the browser too — server modules are imported
// INSIDE the handler.
interface FontRow {
  id             : number;
  slug           : string;
  name           : string;
  font_group     : FontCategory;
  weights        : unknown;
  display_weight : number | string;
  license        : string;
  price          : number | string;
  source_url     : string;
  capabilities   : FontCapabilities | null;
}

const weightsOf = (w: unknown): number[] => {
  const list = typeof w === "string" ? JSON.parse(w) : w;
  return Array.isArray(list) ? list.map(Number) : [];
};

export const listFonts = createServerFn({method: "GET"})
  .handler(async (): Promise<Font[]> => {
    const {db} = await import("./db");
    const rows = await db()<FontRow>("fonts").whereNotNull("font_group").orderBy([
      {column: "sort", order: "asc"}, {column: "id", order: "asc"},
    ]);
    return rows.map((r) => ({
      id            : Number(r.id),
      slug          : r.slug,
      name          : r.name,
      category      : r.font_group,
      weights       : weightsOf(r.weights),
      displayWeight : Number(r.display_weight),
      license       : r.license,
      price         : Number(r.price),
      sourceUrl     : r.source_url,
      capabilities  : r.capabilities,
    }));
  });

export const auditFont = createServerFn({method: "POST"})
  .inputValidator(z.object({id: z.number().int().positive()}))
  .handler(async ({data}) => {
    const user = await (await import("./session")).requireUser();
    if (user.role !== "admin") throw new Error("Зөвхөн админ");
    const {db} = await import("./db");
    const row = await db()<FontRow>("fonts").where({id: data.id}).first();
    if (!row) throw new Error("Фонт олдсонгүй.");
    if (row.source_url !== `https://fonts.google.com/specimen/${row.name.replace(/ /g, "+")}`)
      throw new Error("Энэ фонтыг шалгахын тулд эх файлын дэмжлэгийн мэдээллийг оруулна уу.");
    const {inspectGoogleFont} = await import("./font-inspection");
    const capabilities = await inspectGoogleFont(row.name, Number(row.display_weight)).catch(() => {
      throw new Error("Дэмжлэгийг шалгаж чадсангүй. Түр хүлээгээд дахин оролдоно уу.");
    });
    await db()("fonts").where({id: row.id}).update({capabilities: JSON.stringify(capabilities)});
    return {ok: true};
  });
