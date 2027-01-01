import {z} from "zod";
import {createServerFn} from "@tanstack/react-start";
import type {Inspected} from "../lib/bulk-font";

/** Reads several files; one broken file never fails the others. */
export const inspectUploads = createServerFn({method: "POST"})
  .inputValidator((data: FormData) => {if (!(data instanceof FormData)) throw new Error("Choose font files.");return data;})
  .handler(async ({data}): Promise<Inspected[]> => {
    const user = await (await import("./session")).requireUser();
    if (user.role !== "admin") throw new Error("Administrator access required.");
    const files = data.getAll("files");
    const {BULK_FILE_LIMIT} = await import("../lib/bulk-font");
    if (!files.length || files.length > BULK_FILE_LIMIT || files.some(f => !(f instanceof File))) throw new Error("Choose 1–40 font files.");
    const {inspectFile} = await import("./bulk-font-data");
    const results: Inspected[] = [];
    for (const file of files as File[]) results.push(await inspectFile(file));
    return results;
  });

/** Reads one family's files and returns a filled-in entry. Stores nothing. */
export const draftFont = createServerFn({method: "POST"})
  .inputValidator((data: FormData) => {if (!(data instanceof FormData)) throw new Error("Фонтын файл сонгоно уу.");return data;})
  .handler(async ({data}) => {
    const user = await (await import("./session")).requireUser();
    if (user.role !== "admin") throw new Error("Зөвхөн админ");
    const {draftFromFiles} = await import("./bulk-font-data");
    return draftFromFiles(data.getAll("files"));
  });

export const addFontStyles = createServerFn({method: "POST"})
  .inputValidator((data: FormData) => {if (!(data instanceof FormData)) throw new Error("Фонтын файл сонгоно уу.");return data;})
  .handler(async ({data}) => {
    const user = await (await import("./session")).requireUser();
    if (user.role !== "admin") throw new Error("Зөвхөн админ");
    const {addStyles} = await import("./bulk-font-data");
    return addStyles(z.coerce.number().int().positive().parse(data.get("id")), data.getAll("files"));
  });

export const importFontFamily = createServerFn({method: "POST"})
  .inputValidator((data: FormData) => {if (!(data instanceof FormData)) throw new Error("Choose font files.");return data;})
  .handler(async ({data}) => {
    const user = await (await import("./session")).requireUser();
    if (user.role !== "admin") throw new Error("Administrator access required.");
    const {importFamily} = await import("./bulk-font-data");
    return importFamily(data);
  });

/** Empty text fields are left as they are on every font. */
const DraftEdit = z.object({
  ids: z.array(z.number().int().positive()).min(1).max(5000),
  designerName: z.string().trim().max(200).default(""),
  license: z.string().trim().max(120).default(""),
  licenseNotes: z.string().trim().max(4000).default(""),
  renameFrom: z.string().trim().max(120).default(""),
  renameTo: z.string().trim().max(120).default(""),
  published: z.boolean().optional(),
});
export type DraftEditInput = z.input<typeof DraftEdit>;
export const editManyFonts = createServerFn({method: "POST"})
  .inputValidator(DraftEdit)
  .handler(async ({data}) => {
    const user = await (await import("./session")).requireUser();
    if (user.role !== "admin") throw new Error("Зөвхөн админ");
    const {editFonts} = await import("./bulk-font-data");
    return editFonts(data);
  });
