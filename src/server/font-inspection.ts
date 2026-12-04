// Server-only. Inspect actual font tables rather than measuring browser fallback.
import {createHash} from "node:crypto";
import {create} from "fontkit";
import type {FontCapabilities} from "./types";

const CHECK = "₮№«»ӨөҮү0123456789ᠮᠣᠩᠭᠯ";
export function inspectFontBytes(bytes: Buffer, weight: number): FontCapabilities {
  const font = create(bytes);
  if (!("characterSet" in font)) throw new Error("Нэг фонтын файл шаардлагатай.");
  const chars = new Set(font.characterSet);
  const featuresByLanguage = Object.fromEntries(Object.entries({mn: "MNG ", ru: "RUS ", bg: "BGR ", sr: "SRB "}).map(([lang, tag]) => {
    const tags = new Set(font.getAvailableFeatures("cyrl", tag));
    return [lang, {locl: tags.has("locl"), tnum: tags.has("tnum"), smcp: tags.has("smcp")}];
  }));
  const features = new Set([...font.availableFeatures, ...Object.entries(featuresByLanguage).flatMap(([, v]) =>
    Object.entries(v).filter(([, on]) => on).map(([tag]) => tag))]);
  const mongolianFeatures = new Set(font.getAvailableFeatures("mong", "MNG "));
  const glyphs = Object.fromEntries(Array.from(CHECK, (ch) => [ch, chars.has(ch.codePointAt(0)!)]));
  const baseLetters = Array.from({length: 0x1842 - 0x1820 + 1}, (_, i) => 0x1820 + i);
  // Coverage alone is insufficient: require contextual joining substitutions too.
  const joining = baseLetters.every((cp) => chars.has(cp)) &&
    ["init", "medi", "fina"].every((tag) => mongolianFeatures.has(tag));
  const probe = "ᠮᠣᠩᠭᠣᠯ";
  const run = joining ? font.layout(probe, undefined, "mong", "MNG ", "ltr") : null;
  const isolated = Array.from(probe, (ch) => font.glyphForCodePoint(ch.codePointAt(0)!).id);
  const traditional = !!run && run.glyphs.every((g) => g.id !== 0) &&
    (run.glyphs.length !== isolated.length || run.glyphs.some((g, i) => g.id !== isolated[i]));
  return {version: 1, checkedAt: new Date().toISOString(), weight, glyphs, traditional,
    featuresByLanguage,
    features: {locl: features.has("locl"), tnum: features.has("tnum"), smcp: features.has("smcp")},
    sourceHash: createHash("sha256").update(bytes).digest("hex")};
}

// Deliberately confined to public Google Fonts hosts; never fetch a supplied URL.
export async function googleFontBytes(name: string, weight: number): Promise<Buffer> {
  const cssUrl = new URL("https://fonts.googleapis.com/css2");
  cssUrl.searchParams.set("family", `${name}:wght@${weight}`);
  const cssRes = await fetch(cssUrl, {redirect: "error", signal: AbortSignal.timeout(20000)});
  if (!cssRes.ok) throw new Error("Фонтын файлыг авч чадсангүй.");
  const css = await cssRes.text();
  const urls = Array.from(css.matchAll(/url\((https:\/\/[^)]+)\)/g), (m) => m[1]);
  // The default server user agent receives a complete TTF, not Unicode subsets.
  if (urls.length !== 1) throw new Error("Бүрэн фонтын файл шаардлагатай.");
  const url = new URL(urls[0]);
  if (url.protocol !== "https:" || url.hostname !== "fonts.gstatic.com" || url.port || url.username || url.password)
    throw new Error("Фонтын эх сурвалж тохирохгүй байна.");
  const res = await fetch(url, {redirect: "error", signal: AbortSignal.timeout(20000)});
  if (!res.ok || Number(res.headers.get("content-length")) > 20_000_000)
    throw new Error("Фонтын файлыг авч чадсангүй.");
  const bytes = Buffer.from(await res.arrayBuffer());
  if (bytes.length > 20_000_000) throw new Error("Фонтын файл хэт том байна.");
  return bytes;
}

export async function inspectGoogleFont(name: string, weight: number): Promise<FontCapabilities> {
  return inspectFontBytes(await googleFontBytes(name, weight), weight);
}
