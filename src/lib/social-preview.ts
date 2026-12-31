import type {Font} from "../server/types";

export const SHARE_IMAGE = "/share-card.png";
export const SHARE_IMAGE_ALT = "Дармал — Монгол фонтын сан. Ө ө Ү ү · ₮ № « »";
export const SITE_TITLE = "Дармал (Darmal) — Монгол фонтын сан";
const DESCRIPTION = "Монгол фонт хайж, өөрийн үгээр туршиж, үсгийн дэмжлэгийг шалгаад харьцуулаарай.";
const SECTIONS: Record<string, {title: string; description: string}> = {
  "/": {title: SITE_TITLE, description: DESCRIPTION},
  "/fonts": {title: "Фонтын сан — Дармал (Darmal)", description: "Монгол кирилл фонтын сан. Ө/Ү, ₮, № болон Монгол бичгийн дэмжлэгээр шүүж, тохирох фонтоо сонгоорой."},
  "/fix": {title: "Үсэг засах — Дармал (Darmal)", description: "Ө/Ү үсгийн дүрсийг вектор багажаар зурж, SVG болгон хадгалаарай."},
  "/add": {title: "Фонтод Ө, Ү нэмэх — Дармал (Darmal)", description: "Фонтоо оруулаад дутуу Ө ө Ү ү үсгийг өөрийнх нь хэлбэрээс зуруулж, шинэ файлаар татаж аваарай."},
  "/try": {title: "Турших — Дармал (Darmal)", description: "Өөрийн үгийг сонгосон фонтоор туршиж, үсгийн хэлбэр, OpenType болон Монгол бичгийн залгалтыг шалгаарай."},
  "/compare": {title: "Харьцуулах — Дармал (Darmal)", description: "Сонгосон фонтуудаа ижил үг, хэмжээ, тохиргоогоор зэрэгцүүлэн харьцуулаарай."},
  "/play": {title: "Стрессээ тайлах — Дармал (Darmal)", description: "Түр завсарлаад хөөс хагалаарай."},
  "/license": {title: "Лиценз — Дармал (Darmal)", description: "Фонтын хувийн болон арилжааны хэрэглээний лиценз, ашиглах эрхийн талаар танилцаарай."},
  "/submit": {title: "Фонт илгээх — Дармал (Darmal)", description: "Өөрийн бүтээсэн фонтыг Дармалын санд хянуулахаар илгээгээрэй."},
};
const PUBLIC_PARAMS = new Set(["q", "font", "cmp", "f", "ug", "needs", "vertical", "locl", "tnum", "smcp", "lang", "glyph", "zoom", "size", "tracking", "view", "cats", "filters", "settings", "sample", "headline", "body", "poster", "numbers", "mongol", "activity", "vector", "vectorTool", "mode", "fixGlyph"]);
export type PreviewFont = Pick<Font, "name" | "description" | "designerName" | "license">;
export interface SocialPreview {
  title: string;
  description: string;
  url: string;
  image: string;
  indexable: boolean;
}
export function previewFontSlug(pathname: string): string | undefined {
  return /^\/font\/([a-z0-9]+(?:-[a-z0-9]+)*)\/?$/.exec(pathname)?.[1];
}
export function socialPreview(url: URL, font?: PreviewFont | null): SocialPreview {
  const pathname = url.pathname.replace(/\/$/, "") || "/";
  const slug = previewFontSlug(pathname);
  const section = SECTIONS[pathname];
  const canonical = new URL(pathname, url.origin);
  for (const [key, value] of url.searchParams) {
    if (PUBLIC_PARAMS.has(key) && value.length <= 4000) canonical.searchParams.append(key, value);
  }
  const fontDescription = font && (font.description?.trim() || [
    `${font.name} фонтын сорьц, зузаан болон үсгийн дэмжлэг.`,
    font.designerName ? `Дизайнер: ${font.designerName}.` : "",
    font.license ? `Лиценз: ${font.license}.` : "",
  ].filter(Boolean).join(" "));
  return {
    title: slug ? font ? `${font.name} — Дармал (Darmal)` : font === null ? "Фонт олдсонгүй — Дармал (Darmal)" : "Фонтын мэдээлэл — Дармал (Darmal)" : section?.title ?? SITE_TITLE,
    description: (fontDescription || section?.description || DESCRIPTION).replace(/\s+/g, " ").slice(0, 240),
    url: canonical.href,
    image: new URL(SHARE_IMAGE, url.origin).href,
    indexable: Boolean(section || (slug && font)),
  };
}
export function previewTags(preview: SocialPreview): Array<{property?: string; name?: string; content: string}> {
  const {title, description, image, url} = preview;
  if (!preview.indexable) return [{name: "robots", content: "noindex, nofollow"}];
  return [
    {property: "og:site_name", content: "Дармал (Darmal)"},
    {property: "og:type", content: "website"},
    {property: "og:locale", content: "mn_MN"},
    {property: "og:title", content: title},
    {property: "og:description", content: description},
    {property: "og:url", content: url},
    {property: "og:image", content: image},
    {property: "og:image:type", content: "image/png"},
    {property: "og:image:width", content: "1200"},
    {property: "og:image:height", content: "630"},
    {property: "og:image:alt", content: SHARE_IMAGE_ALT},
    {name: "twitter:card", content: "summary_large_image"},
    {name: "twitter:title", content: title},
    {name: "twitter:description", content: description},
    {name: "twitter:image", content: image},
    {name: "twitter:image:alt", content: SHARE_IMAGE_ALT},
  ];
}
