import {z} from "zod";
import {createServerFn} from "@tanstack/react-start";
import type {AdminFont} from "../lib/admin-font";
import type {fileMetadata} from "./admin-catalogue-data";
import type {CatalogueRow} from "./admin-catalogue-data";

export const listAdminFonts = createServerFn({method: "GET"}).handler(async (): Promise<AdminFont[]> => {
  const user = await (await import("./session")).requireUser();
  if (user.role !== "admin") throw new Error("Зөвхөн админ");
  const {db} = await import("./db");
  const {showFont} = await import("./admin-catalogue-data");
  return (await db()<CatalogueRow>("fonts").orderBy([{column: "sort"}, {column: "id"}])).map(showFont);
});

export const draftFromSubmission = createServerFn({method: "POST"})
  .inputValidator(z.object({id: z.number().int().positive()}))
  .handler(async ({data}) => {
    const user = await (await import("./session")).requireUser();
    if (user.role !== "admin") throw new Error("Зөвхөн админ");
    const {db} = await import("./db");
    return db().transaction(async (trx) => {
      const submission = await trx("submissions").where({id: data.id}).forUpdate().first();
      if (!submission) throw new Error("Илгээлт олдсонгүй.");
      const existing = await trx("fonts").where({submission_id: data.id}).first("id");
      if (existing) return {id: Number(existing.id)};
      let metadata: Awaited<ReturnType<typeof fileMetadata>> | undefined;
      if (submission.file_path) {
        const {readStoredFont} = await import("./font-upload");
        const {fileMetadata} = await import("./admin-catalogue-data");
        metadata = await fileMetadata(await readStoredFont(submission.file_path));
      }
      const {publicLink} = await import("../lib/admin-font");
      const [row] = await trx("fonts").insert({
        name: submission.font_name.slice(0, 120), slug: `submission-${data.id}`,
        category: "custom", font_group: metadata?.category ?? submission.font_group ?? "cyrillic",
        weights: JSON.stringify(metadata?.weights ?? [400]), display_weight: metadata?.displayWeight ?? 400,
        license: "", price: 0, source_url: publicLink(submission.file_url) ? submission.file_url.slice(0, 500) : "",
        preview_path: submission.file_path, designer_name: submission.designer_name,
        published: false, submission_id: submission.id,
        capabilities: metadata ? JSON.stringify(metadata.capabilities) : null,
      }).returning("id");
      await trx("submissions").where({id: data.id}).update({status: "checking"});
      return {id: Number(row.id)};
    });
  });

export const saveAdminFont = createServerFn({method: "POST"})
  .inputValidator((data: FormData) => {
    if (!(data instanceof FormData)) throw new Error("Маягт буруу байна.");
    return data;
  })
  .handler(async ({data}): Promise<{id: number}> => {
    const user = await (await import("./session")).requireUser();
    if (user.role !== "admin") throw new Error("Зөвхөн админ");
    const {FontEdit} = await import("../lib/admin-font");
    const parsed = FontEdit.safeParse(JSON.parse(String(data.get("values"))));
    if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Маягтыг шалгана уу.");
    const values = parsed.data;
    if (values.sourceUrl.length > 500) throw new Error("Эх сурвалжийн холбоос хэт урт байна.");
    const {db} = await import("./db");
    const files = data.getAll("files").filter((f) => f instanceof File && f.name);
    let stored: Awaited<ReturnType<typeof import("./bulk-font-data").storeFamily>> | undefined;
    let family = "", familyWeights: number[] | undefined;
    try {
      let metadata: Awaited<ReturnType<typeof fileMetadata>> | undefined;
      if (files.length) {
        const {prepareFamily, storeFamily} = await import("./bulk-font-data");
        const ready = await prepareFamily(files);
        ({family, weights: familyWeights} = ready);
        metadata = ready.primary.metadata;
        stored = await storeFamily(ready);
      }
      return await db().transaction(async (trx) => {
        const old = values.id ? await trx<CatalogueRow>("fonts").where({id: values.id}).forUpdate().first() : undefined;
        if (values.id && !old) throw new Error("Фонт олдсонгүй.");
        if (old && old.revision !== values.revision) throw new Error("Энэ фонтыг өөр цонхонд өөрчилсөн байна. Дахин нээгээд хадгална уу.");
        const previewPath = stored?.previewPath ?? old?.preview_path ?? null;
        const google = values.sourceUrl === `https://fonts.google.com/specimen/${values.name.replace(/ /g, "+")}`;
        if (values.published && !previewPath && !google)
          throw new Error("Нийтлэхийн өмнө сорьцын файл эсвэл Google Fonts эх сурвалж оруулна уу.");
        const duplicate = await trx("fonts").where({slug: values.slug}).modify((q) => {if (old) q.whereNot({id: old.id});}).first("id");
        if (duplicate) throw new Error("Энэ хаягтай фонт байна. Өөр хаяг сонгоно уу.");
        // A stored single face cannot advertise arbitrary weights supplied by the form.
        if (previewPath && !metadata) {
          const {readStoredFont} = await import("./font-upload");
          const {fileMetadata} = await import("./admin-catalogue-data");
          metadata = await fileMetadata(await readStoredFont(previewPath));
        }
        let capabilities = metadata?.capabilities ?? old?.capabilities ?? null;
        if (!metadata && old && (old.name !== values.name || old.source_url !== values.sourceUrl || Number(old.display_weight) !== values.displayWeight)) capabilities = null;
        const record = {
          name: values.name, slug: values.slug, category: "custom",
          font_group: metadata?.category ?? values.category,
          weights: JSON.stringify(familyWeights ?? (!stored && old?.uploaded_faces?.length ? (typeof old.weights === "string" ? JSON.parse(old.weights) : old.weights) : metadata?.weights ?? [...new Set(values.weights)].sort((a, b) => a - b))),
          display_weight: metadata?.displayWeight ?? values.displayWeight,
          license: values.license, price: values.price, source_url: values.sourceUrl,
          designer_name: values.designerName, description: values.description,
          license_url: values.licenseUrl, license_notes: values.licenseNotes,
          published: values.published, sort: values.sort, preview_path: previewPath,
          uploaded_faces: JSON.stringify(stored?.faces ?? old?.uploaded_faces ?? []),
          capabilities: capabilities ? JSON.stringify(capabilities) : null,
          updated_at: trx.fn.now(), revision: (old?.revision ?? 0) + 1,
          // A later folder import then recognises this family.
          ...(!old && family && !await trx("fonts").where({import_key: family}).first("id") && {import_key: family}),
        };
        const [saved] = old ? await trx("fonts").where({id: old.id}).update(record).returning("id") : await trx("fonts").insert(record).returning("id");
        if (old?.submission_id) await trx("submissions").where({id: old.submission_id}).update({status: values.published ? "accepted" : "checking"});
        return {id: Number(saved.id)};
      });
    } catch (error) {
      await stored?.remove();
      if (error && typeof error === "object" && "code" in error && error.code === "23505")
        throw new Error("Энэ хаягтай фонт байна. Өөр хаяг сонгоно уу.");
      throw error;
    }
  });
