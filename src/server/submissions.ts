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
    .url("Холбоос буруу байна")
    .refine((u) => /^https?:\/\//i.test(u),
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
  note          : string;
  status        : string;
  created_at    : Date | string;
}

const shownSubmission = (r: SubmissionRow): Submission => ({
  id           : Number(r.id),
  designerName : r.designer_name,
  email        : r.email,
  phone        : r.phone,
  fontName     : r.font_name,
  category     : r.font_group,
  fileUrl      : r.file_url,
  note         : r.note,
  status       : r.status as SubmissionStatus,
  createdAt    : new Date(r.created_at).toISOString(),
});

export const submitFont = createServerFn({method: "POST"})
  .inputValidator(Input)
  .handler(async ({data}): Promise<{ok: true}> => {
    const {db} = await import("./db");
    const [{n}] = await db()("submissions")
      .where({email: data.email})
      .where("created_at", ">", db().raw("now() - interval '24 hours'"))
      .count<{n: string}[]>("* as n");
    if (Number(n) >= 10)
      throw new Error(
        "Өнөөдөр хангалттай олон фонт илгээсэн байна. Маргааш дахин оролдоно уу.");
    await db()("submissions").insert({
      designer_name : data.designerName,
      email         : data.email,
      phone         : data.phone,
      font_name     : data.fontName,
      category      : data.category,
      font_group    : data.category,
      file_url      : data.fileUrl,
      note          : data.note,
      status        : "new",
    });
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
    return (await q).map(shownSubmission);
  });

export const setSubmissionStatus = createServerFn({method: "POST"})
  .inputValidator(z.object({id: z.number().int().positive(), status: Status}))
  .handler(async ({data}): Promise<Submission> => {
    const user = await (await import("./session")).requireUser();
    if (user.role !== "admin") throw new Error("Зөвхөн админ");
    const {db} = await import("./db");
    const [row] = await db()<SubmissionRow>("submissions")
      .where({id: data.id}).update({status: data.status}).returning("*");
    if (!row) throw new Error("Илгээлт олдсонгүй");
    return shownSubmission(row as SubmissionRow);
  });
