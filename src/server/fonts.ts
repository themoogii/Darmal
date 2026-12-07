import {z} from "zod";
import {createServerFn} from "@tanstack/react-start";
import type {Font} from "./types";

// Public catalogue responses omit unpublished records and private review data.
export const listFonts = createServerFn({method: "GET"})
  .handler(async (): Promise<Font[]> => {
    const {db} = await import("./db");
    const {showFont} = await import("./admin-catalogue-data");
    const rows = await db()("fonts").where({published: true}).whereNotNull("font_group").orderBy([
      {column: "sort", order: "asc"}, {column: "id", order: "asc"},
    ]);
    return rows.map((row) => {
      const {published, sort, revision, submissionId, updatedAt, ...font} = showFont(row);
      return {...font,
        googleFont: !row.preview_path && row.source_url === `https://fonts.google.com/specimen/${row.name.replace(/ /g, "+")}`,
        hasDownload: Boolean(row.source_url || row.preview_path),
        sourceUrl: "", // Download destinations are released only after verification.
        licenseUrl: font.licenseUrl === font.sourceUrl ? undefined : font.licenseUrl,
      };
    });
  });

export const auditFont = createServerFn({method: "POST"})
  .inputValidator(z.object({id: z.number().int().positive()}))
  .handler(async ({data}) => {
    const user = await (await import("./session")).requireUser();
    if (user.role !== "admin") throw new Error("Зөвхөн админ");
    const {db} = await import("./db");
    const row = await db()("fonts").where({id: data.id}).first();
    if (!row) throw new Error("Фонт олдсонгүй.");
    if (row.source_url !== `https://fonts.google.com/specimen/${row.name.replace(/ /g, "+")}`)
      throw new Error("Энэ фонтыг шалгахын тулд эх файлын дэмжлэгийн мэдээллийг оруулна уу.");
    const {inspectGoogleFont} = await import("./font-inspection");
    const capabilities = await inspectGoogleFont(row.name, Number(row.display_weight)).catch(() => {
      throw new Error("Дэмжлэгийг шалгаж чадсангүй. Түр хүлээгээд дахин оролдоно уу.");
    });
    const changed = await db()("fonts").where({id: row.id, revision: row.revision})
      .update({capabilities: JSON.stringify(capabilities), revision: row.revision + 1, updated_at: db().fn.now()});
    if (!changed) throw new Error("Фонт өөрчлөгдсөн байна. Дахин шалгана уу.");
    return {ok: true};
  });
