import type {AdminFont} from "../lib/admin-font";
import type {FontCapabilities, FontCategory} from "./types";
import {fontMaker, isCommercialMaker} from "../lib/bulk-font";
import {storedFontUrl} from "./font-upload";

export interface CatalogueRow {
  id: number; name: string; slug: string; font_group: FontCategory | null;
  weights: number[] | string; display_weight: number; license: string; price: number;
  source_url: string; capabilities: FontCapabilities | null; published: boolean;
  designer_name: string; description: string; license_url: string; license_notes: string;
  preview_path: string | null; sort: number; revision: number; submission_id: number | null; updated_at: Date;
  uploaded_faces?: StoredFace[];
}
export interface StoredFace {path: string; weights: number[]; style: "normal" | "italic"; name: string; hash: string}
export function showFont(r: CatalogueRow): AdminFont {
  return {
    id: Number(r.id), name: r.name, slug: r.slug, category: r.font_group ?? "cyrillic",
    weights: typeof r.weights === "string" ? JSON.parse(r.weights) : r.weights,
    displayWeight: Number(r.display_weight), license: r.license, price: Number(r.price),
    sourceUrl: r.source_url || (r.preview_path ? storedFontUrl(r.preview_path) : ""),
    previewUrl: r.preview_path ? storedFontUrl(r.preview_path) : undefined,
    faces: r.uploaded_faces?.map(f => ({url: storedFontUrl(f.path), weights: f.weights, style: f.style, name: f.name})),
    capabilities: r.capabilities, published: r.published, designerName: r.designer_name,
    description: r.description, licenseUrl: r.license_url, licenseNotes: r.license_notes,
    sort: r.sort, revision: r.revision, submissionId: r.submission_id,
    updatedAt: new Date(r.updated_at).toISOString(),
  };
}

export async function fileMetadata(bytes: Buffer) {
  const {create} = await import("fontkit");
  const font = create(bytes);
  if (!("characterSet" in font)) throw new Error("Нэг фонтын файл шаардлагатай.");
  const names = font as typeof font & {getName?: (key: string) => string | undefined};
  const styleName = names.getName?.("preferredSubfamily") || font.subfamilyName || "Regular";
  const stated = Math.min(1000, Math.max(1, Math.round(font["OS/2"]?.usWeightClass || 400)));
  // Older fonts often mark a bold file as regular; its style name is right.
  const weight = stated < 600 && /^(bold|bold (italic|oblique))$/i.test(styleName.trim()) ? 700 : stated;
  const axis = font.variationAxes?.wght;
  const weights = axis ? [...new Set([Math.ceil(axis.min), weight,
    ...Array.from({length: 10}, (_, i) => (i + 1) * 100).filter((w) => w >= axis.min && w <= axis.max), Math.floor(axis.max)])].sort((a, b) => a - b) : [weight];
  const {inspectFontBytes} = await import("./font-inspection");
  const capabilities = inspectFontBytes(bytes, weight);
  // Name IDs 16/17 group extended static weights that use different legacy families.
  const familyName = (names.getName?.("preferredFamily") || font.familyName || font.fullName || "Unnamed font").normalize("NFKC").trim().slice(0, 120);
  const copyright = names.getName?.("copyright") ?? "", manufacturer = names.getName?.("manufacturer") ?? "";
  const style = font.italicAngle || /italic|oblique/i.test(styleName) ? "italic" as const : "normal" as const;
  return {familyName, style, styleName, weights, displayWeight: weight, capabilities,
    maker: fontMaker(manufacturer, copyright), commercial: isCommercialMaker(`${manufacturer} ${copyright}`),
    copyright: copyright.trim(), licenseText: (names.getName?.("license") || "").trim(), licenseUrl: (names.getName?.("licenseURL") || "").trim(),
    designerName: (names.getName?.("designer") || "").trim().slice(0, 200),
    category: ["Ө", "ө", "Ү", "ү"].every((ch) => capabilities.glyphs[ch]) ? "mongolian" : "cyrillic"};
}
