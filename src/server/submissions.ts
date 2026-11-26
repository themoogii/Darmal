import {z}              from "zod";
import {createServerFn} from "@tanstack/react-start";
import type {Submission, SubmissionStatus, FontCategory} from "./types";

// Fonts designers send in to be checked. ⛔ Loaded by the browser too —
// server modules are imported INSIDE the handlers.
const Category = z.enum(["cyrillic", "mongolian"], {
  message: "Төрлөө сонгоно уу",
});
const Status = z.enum(["new", "checking", "accepted", "rejected"], {
  message: "Төлөв буруу байна",
});

const Input = z.object({
  designerName : z.string().trim().min(2, "Нэрээ бичнэ үү")
    .max(200, "Нэр хэт урт байна"),
  email        : z.string().trim().toLowerCase()
    .email("Имэйл буруу байна").max(320, "Имэйл хэт урт байна"),
  phone        : z.string().trim().max(40, "Утас хэт урт байна"),
  fontName     : z.string().trim().min(1, "Фонтын нэрээ бичнэ үү")
    .max(200, "Фонтын нэр хэт урт байна"),
  category     : Category,
  fileUrl      : z.string().trim().max(1000, "Холбоос хэт урт байна")
    .refine((u) => !u || (URL.canParse(u) && /^https?:\/\//i.test(u)),
      "Холбоос http:// эсвэл https://-ээр эхэлнэ"),
  note         : z.string().trim().max(2000, "Тайлбар хэт урт байна"),
});

interface SubmissionRow {
  id            : number;
  designer_name : string;
  email         : string;
  phone         : string;
  font_name     : string;
  font_group    : FontCategory | null;
  file_url      : string;
  file_path     : string | null;
  file_name     : string | null;
  file_size     : number | null;
  note          : string;
  status        : string;
  review_note   : string;
  created_at    : Date | string;
}

const shownSubmission = (r: SubmissionRow, fileUrl = r.file_url): Submission => ({
  id           : Number(r.id),
  designerName : r.designer_name,
  email        : r.email,
  phone        : r.phone,
  fontName     : r.font_name,
  category     : r.font_group,
  fileUrl,
  fileName     : r.file_name,
  fileSize     : r.file_size,
  note         : r.note,
  status       : r.status as SubmissionStatus,
  reviewNote   : r.review_note,
  createdAt    : new Date(r.created_at).toISOString(),
});

export const fontUploadStatus = createServerFn({method: "GET"}).handler(async () => {
  const {fontUploadAvailable} = await import("./font-upload");
  return {available: fontUploadAvailable()};
});

export const submitFont = createServerFn({method: "POST"})
  .inputValidator((data: FormData) => {
    if (!(data instanceof FormData)) throw new Error("Илгээлт буруу байна.");
    return data;
  })
  .handler(async ({data}): Promise<{ok: true}> => {
    const values = Input.parse(Object.fromEntries(data));
    const attachment = data.get("file");
    const file = attachment instanceof File && attachment.name ? attachment : null;
    if (!file && !values.fileUrl) throw new Error("Фонтын файл эсвэл холбоос оруулна уу.");
    const {db} = await import("./db");
    const {validatedFontBytes, storeFontFile, removeStoredFont} = await import("./font-upload");
    let path: string | null = null;
    try {
      await db().transaction(async (trx) => {
        await trx.raw("select pg_advisory_xact_lock(hashtext(?))", [`submission:${values.email}`]);
        const [{n}] = await trx("submissions")
          .where({email: values.email})
          .where("created_at", ">", db().raw("now() - interval '24 hours'"))
          .count<{n: string}[]>("* as n");
        if (Number(n) >= 10)
          throw new Error(
            "Өнөөдөр хангалттай олон фонт илгээсэн байна. Маргааш дахин оролдоно уу.");
        if (file) path = await storeFontFile(file, await validatedFontBytes(file));
        await trx("submissions").insert({
          designer_name : values.designerName,
          email         : values.email,
          phone         : values.phone,
          font_name     : values.fontName,
          category      : values.category,
          font_group    : values.category,
          file_url      : file ? "" : values.fileUrl,
          file_path     : path,
          file_name     : file?.name ?? null,
          file_size     : file?.size ?? null,
          note          : values.note,
          status        : "new",
        });
      });
    } catch (error) {
      if (path) await removeStoredFont(path).catch(() => {});
      throw error;
    }
    return {ok: true as const};
  });

export const listSubmissions = createServerFn({method: "GET"})
  .inputValidator(z.object({status: Status.optional()}).optional())
  .handler(async ({data}): Promise<Submission[]> => {
    const user = await (await import("./session")).requireUser();
    if (user.role !== "admin") throw new Error("Зөвхөн админ");
    const {db} = await import("./db");
    const q = db()<SubmissionRow>("submissions")
      .orderBy([{column: "created_at", order: "desc"},
        {column: "id", order: "desc"}]);
    if (data?.status) q.where({status: data.status});
    const {storedFontUrl} = await import("./font-upload");
    return (await q).map((r) => shownSubmission(r, r.file_path ? storedFontUrl(r.file_path) : r.file_url));
  });

export const setSubmissionStatus = createServerFn({method: "POST"})
  .inputValidator(z.object({id: z.number().int().positive(), status: Status, reviewNote: z.string().trim().max(4000).optional()}))
  .handler(async ({data}): Promise<Submission> => {
    const user = await (await import("./session")).requireUser();
    if (user.role !== "admin") throw new Error("Зөвхөн админ");
    const {db} = await import("./db");
    if (data.status === "accepted") throw new Error("Санд нэмэхийн тулд фонтын мэдээллийг нийтэлнэ үү.");
    const row = await db().transaction(async (trx) => {
      const linked = await trx("fonts").where({submission_id: data.id}).forUpdate().first();
      if (linked?.published) throw new Error("Нийтэлсэн фонтыг эхлээд ноорог болгоно уу.");
      const [saved] = await trx<SubmissionRow>("submissions").where({id: data.id})
        .update({status: data.status, ...(data.reviewNote !== undefined ? {review_note: data.reviewNote} : {})}).returning("*");
      if (!saved) throw new Error("Илгээлт олдсонгүй");
      return saved;
    });
    const {storedFontUrl} = await import("./font-upload");
    return shownSubmission(row, row.file_path ? storedFontUrl(row.file_path) : row.file_url);
  });
