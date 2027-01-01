import type {CSSProperties} from "react";
import type {Font, FontCapabilities} from "../server/types";
import {faceParam, stylesOf} from "./family";
import {SAMPLE_LAYOUTS, SAMPLE_LIMITS, type SampleLayout} from "./real-specimen";

export const GLYPHS = ["₮", "№", "«", "»", "Ө", "ө", "Ү", "ү", "0", "1", "ᠮ", "ᠣ", "ᠩ", "ᠭ", "ᠯ"];
export const MONGOLIAN_SAMPLE = "ᠮᠣᠩᠭᠣᠯ ᠪᠢᠴᠢᠭ";
export const FEATURE_TAGS = ["locl", "tnum", "smcp"] as const;
export type FeatureTag = typeof FEATURE_TAGS[number];
export type CapabilityFilter = "tugrik" | "numero" | "quotes" | "traditional";
export interface SpecimenSearch {
  /** The chosen style of a family: "700" or "700i". */
  face?: string;
  /** Library: only families with two or more styles. */
  styles?: "on";
  needs?: string;
  vertical?: "on";
  locl?: "off";
  tnum?: "on";
  smcp?: "on";
  lang?: "ru" | "bg" | "sr";
  glyph?: string;
  zoom?: number;
  size?: number;
  tracking?: number;
  settings?: "on";
  sample?: Exclude<SampleLayout, "word">;
  headline?: string;
  body?: string;
  poster?: string;
  numbers?: string;
  mongol?: string;
}
export const FILTERS: {id: CapabilityFilter; label: string}[] = [
  {id: "tugrik", label: "₮"}, {id: "numero", label: "№"},
  {id: "quotes", label: "« »"}, {id: "traditional", label: "Монгол бичиг"},
];
export const needed = (s: SpecimenSearch): string[] => (s.needs ?? "").split(",").filter(Boolean);
export const GLYPH_ZOOM = {min: 50, max: 200, default: 100} as const;
export const FEED_TYPE = {minSize: 24, maxSize: 128, size: 72, minTracking: -.08, maxTracking: .2, tracking: 0} as const;
function feedNumber(value: unknown, min: number, max: number, fallback: number, precision = 1) {
  if (typeof value !== "number" && (typeof value !== "string" || !value.trim())) return undefined;
  const number = Number(value);
  if (!Number.isFinite(number)) return undefined;
  const bounded = Math.round(Math.max(min, Math.min(max, number)) * precision) / precision;
  return bounded === fallback ? undefined : bounded;
}
function parseZoom(value: unknown): number | undefined {
  // Keep old shared links close to their former 256/192 enlargement.
  if (value === "large") return 133;
  if (typeof value !== "number" && (typeof value !== "string" || !value.trim())) return undefined;
  const zoom = Number(value);
  if (!Number.isFinite(zoom)) return undefined;
  const bounded = Math.round(Math.max(GLYPH_ZOOM.min, Math.min(GLYPH_ZOOM.max, zoom)));
  return bounded === GLYPH_ZOOM.default ? undefined : bounded;
}
export function specimenSearch(s: Record<string, unknown>): SpecimenSearch {
  const need = typeof s.needs === "string" ? s.needs.split(",") : [];
  return {
    ...Object.fromEntries(Object.entries(SAMPLE_LIMITS).map(([key, limit]) => [key,
      typeof s[key] === "string" || typeof s[key] === "number" ? String(s[key]).slice(0, limit) : undefined])),
    sample: SAMPLE_LAYOUTS.some((layout) => layout.id !== "word" && layout.id === s.sample)
      ? s.sample as SpecimenSearch["sample"] : undefined,
    face: faceParam(typeof s.face === "string" || typeof s.face === "number" ? String(s.face) : undefined),
    styles: s.styles === "on" ? "on" : undefined,
    needs: FILTERS.filter((f) => need.includes(f.id)).map((f) => f.id).join(",") || undefined,
    vertical: s.vertical === "on" ? "on" : undefined,
    locl: s.locl === "off" ? "off" : undefined,
    tnum: s.tnum === "on" ? "on" : undefined,
    smcp: s.smcp === "on" ? "on" : undefined,
    lang: s.lang === "ru" || s.lang === "bg" || s.lang === "sr" ? s.lang : undefined,
    glyph: typeof s.glyph === "string" && GLYPHS.includes(s.glyph) ? s.glyph : undefined,
    zoom: parseZoom(s.zoom),
    size: feedNumber(s.size, FEED_TYPE.minSize, FEED_TYPE.maxSize, FEED_TYPE.size),
    tracking: feedNumber(s.tracking, FEED_TYPE.minTracking, FEED_TYPE.maxTracking, FEED_TYPE.tracking, 100),
    settings: s.settings === "on" ? "on" : undefined,
  };
}
export function support(font: Pick<Font, "capabilities">, key: CapabilityFilter): boolean | null {
  const c = font.capabilities;
  if (!c) return null;
  if (key === "traditional") return c.traditional;
  if (key === "quotes") {
    const left = c.glyphs["«"], right = c.glyphs["»"];
    return left === false || right === false ? false : left === true && right === true ? true : null;
  }
  return c.glyphs[key === "tugrik" ? "₮" : "№"] ?? null;
}
export function matchesNeeds(font: Font, s: SpecimenSearch) {
  return needed(s).every((key) => support(font, key as CapabilityFilter) === true);
}
export function matchesLibraryFont(font: Font, s: SpecimenSearch & {q?: string}) {
  const styles = stylesOf(font), q = (s.q ?? "").trim().toLocaleLowerCase();
  // "arial bold" finds the Arial family that has a Bold.
  const words = q.split(/\s+/), name = font.name.toLocaleLowerCase();
  const found = name.includes(q) || (words.some(word => name.includes(word)) && styles.some(({name: style}) => words.every(word => name.includes(word) || style.toLowerCase().split(" ").includes(word))));
  return found && (s.styles !== "on" || styles.length > 1) &&
    matchesNeeds(font, s) && (s.vertical !== "on" || support(font, "traditional") === true);
}
export function featureSupport(c: FontCapabilities | null, tag: FeatureTag, s: SpecimenSearch = {}): boolean | null {
  if (!c) return null;
  if (s.vertical === "on") return null;
  return c.featuresByLanguage?.[s.lang ?? "mn"]?.[tag] ?? null;
}
export const statusText = (value: boolean | null | undefined): string =>
  value === true ? "Байгаа" : value === false ? "Байхгүй" : "Шалгаагүй";
export function specimenStyle(s: SpecimenSearch): CSSProperties {
  return {fontFeatureSettings: `"locl" ${s.locl === "off" ? 0 : 1}, "tnum" ${s.tnum === "on" ? 1 : 0}, "smcp" ${s.smcp === "on" ? 1 : 0}`,
    fontSynthesis: "none"};
}
export function specimenWord(s: SpecimenSearch, typed: string | undefined, fallback: string) {
  return typed ?? (s.vertical === "on" ? MONGOLIAN_SAMPLE : fallback);
}
export const specimenLang = (s: SpecimenSearch) => s.vertical === "on" ? "mn-Mong" : s.lang ?? "mn";
