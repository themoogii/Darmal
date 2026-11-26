import {z} from "zod";
import type {Font} from "../server/types";

// Links are displayed, never fetched by the app. Reject non-public destinations.
export function publicLink(value: string) {
  try {
    const u = new URL(value);
    const h = u.hostname.toLowerCase();
    return ["https:", "http:"].includes(u.protocol) && !u.username && !u.password &&
      !h.includes(":") && !h.startsWith("[") && h.includes(".") &&
      !/^(localhost|127\.|0\.|10\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(h) &&
      !/\.(internal|local|localhost)$/.test(h);
  } catch {return false;}
}
const link = z.string().trim().max(1000).refine((v) => !v || publicLink(v), "Нийтийн http(s) холбоос оруулна уу.");
export const FontEdit = z.object({
  id: z.number().int().positive().optional(),
  revision: z.number().int().nonnegative().default(0),
  name: z.string().trim().min(1, "Фонтын нэр оруулна уу.").max(120),
  slug: z.string().trim().min(1).max(80).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Хаягт латин жижиг үсэг, тоо, зураас ашиглана уу."),
  category: z.enum(["cyrillic", "mongolian"]),
  weights: z.array(z.number().int().min(1).max(1000)).min(1).max(100),
  displayWeight: z.number().int().min(1).max(1000),
  license: z.string().trim().min(1, "Лиценз оруулна уу.").max(120),
  price: z.number().int().min(0).max(2_000_000_000),
  sourceUrl: link,
  designerName: z.string().trim().max(200),
  description: z.string().trim().max(4000),
  licenseUrl: link,
  licenseNotes: z.string().trim().max(4000),
  sort: z.number().int().min(0).max(1_000_000),
  published: z.boolean(),
}).refine((v) => v.weights.includes(v.displayWeight), {message: "Сорьцын зузаан сонгосон зузаанд багтана.", path: ["displayWeight"]});
export type FontEditInput = z.infer<typeof FontEdit>;
export interface AdminFont extends Font {
  published: boolean;
  designerName: string;
  description: string;
  licenseUrl: string;
  licenseNotes: string;
  sort: number;
  revision: number;
  submissionId: number | null;
  updatedAt: string;
}

export type {AdminSearch} from "./admin-search";
