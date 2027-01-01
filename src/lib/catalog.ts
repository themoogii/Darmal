import {useEffect} from "react";
import {useQuery}  from "@tanstack/react-query";
import {listFonts} from "../server/fonts";
import type {Font, FontCategory} from "../server/types";

// What the pages share about the catalogue: the words, the categories, how
// a font is named in CSS and how a price is written.

export const DEFAULT_WORD = "Өгөөж";
export const MAX_WORD     = 24;
export const PRESETS      = [
  "Өвөлжөө", "Үүлэн чөлөө", "Улаанбаатар", "Хөх тэнгэр", "Цагаан сар",
];

export const CATEGORIES: {id: FontCategory; label: string}[] = [
  {id: "cyrillic", label: "Ө, Ү үсэг дутуу"},
  {id: "mongolian", label: "Ө, Ү үсэгтэй"},
];

export const catLabel = (c: FontCategory): string =>
  CATEGORIES.find((x) => x.id === c)?.label ?? c;

export const coverageNote = (category: FontCategory): string =>
  category === "mongolian"
    ? "Ө, ө, Ү, ү үсэгтэй кирилл фонтууд."
    : "Ө, ө, Ү, ү үсэг дутуу кирилл фонтууд.";

export const FALLBACK_NOTE = "Дутуу үсгийг хөтөч өөр фонтоор орлуулж харуулж болно.";

/** What a specimen needs to be drawn. */
export type Face = Pick<Font, "name" | "displayWeight"> & Partial<Pick<Font, "id" | "previewUrl" | "faces">>;

export function fontStyle(font: Partial<Pick<Font, "faces">>, weight: number): "normal" | "italic" {
  const choices = font.faces?.filter(f => f.weights.includes(weight));
  return choices?.length && !choices.some(f => f.style === "normal") ? "italic" : "normal";
}

export function loadUploadedFaces(font: Font) {
  const definitions = font.faces?.length ? font.faces : font.previewUrl ? [{url: font.previewUrl, weights: font.weights, style: "normal" as const}] : [];
  return definitions.map(f => {
    const face = new FontFace(`Darmal-${font.id}`, `url(${JSON.stringify(f.url)})`, {
      weight: f.weights.length > 1 ? `${Math.min(...f.weights)} ${Math.max(...f.weights)}` : String(f.weights[0]), style: f.style,
    });
    // Downloaded only when a page draws with it: the library can hold 1,000 fonts.
    document.fonts.add(face);
    return face;
  });
}

// Drawn while the catalogue is on its way, so screen one is never empty.
export const FALLBACK_FONT: Font = {
  id            : 0,
  slug          : "inter",
  name          : "Inter",
  category      : "mongolian",
  weights       : [100, 200, 300, 400, 500, 600, 700, 800, 900],
  displayWeight : 900,
  license       : "Нээлттэй лиценз",
  price         : 0,
  sourceUrl     : "https://fonts.google.com/specimen/Inter",
  capabilities  : null,
};

export const family = (f: Pick<Font, "name"> & Partial<Pick<Font, "id" | "previewUrl">>): string =>
  `${JSON.stringify(f.previewUrl ? `Darmal-${f.id}` : f.name)}, var(--font-body)`;

/** A font published without a license says so, so nobody reads it as free to use. */
export const licenseName = (f: Pick<Font, "license">) => f.license || "Лиценз тодорхойгүй";

export const isGoogleFont = (f: Pick<Font, "sourceUrl" | "googleFont">) =>
  f.googleFont === true || f.sourceUrl.startsWith("https://fonts.google.com/specimen/");

export const money = (n: number): string =>
  n === 0 ? "Үнэгүй" : `${n.toLocaleString("en-US").replace(/,/g, " ")}₮`;

/** The word on screen: what was typed, or the default when it is empty. */
export const shownWord = (typed: string | undefined): string => {
  const w = (typed ?? DEFAULT_WORD).slice(0, MAX_WORD);
  return w.trim() ? w : DEFAULT_WORD;
};

/** A word as it is kept in the address — the default stays out of it. */
export const wordParam = (w: string): string | undefined => {
  const cut = w.slice(0, MAX_WORD);
  return cut === DEFAULT_WORD ? undefined : cut;
};

export const parseList = (csv: string | undefined): string[] =>
  (csv ?? "").split(",").map((s) => s.trim()).filter(Boolean);

/** A search value as text: the router reads «123» back as a number. */
export const str = (v: unknown): string | undefined =>
  typeof v === "string" ? v : typeof v === "number" ? String(v) : undefined;

export const motionOK = (): boolean =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: no-preference)").matches;

export function useFonts() {
  const q = useQuery({
    queryKey  : ["fonts"],
    queryFn   : () => listFonts(),
    staleTime : 5 * 60_000,
  });
  const faces = (q.data ?? []).filter(isGoogleFont)
    .map((f) => `family=${encodeURIComponent(f.name)}:wght@${f.displayWeight}`).join("&");
  useEffect(() => {
    if (!faces) return;
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = `https://fonts.googleapis.com/css2?${faces}&display=swap`;
    document.head.appendChild(link);
    return () => link.remove();
  }, [faces]);
  useEffect(() => {
    const faces = (q.data ?? []).flatMap(loadUploadedFaces);
    return () => {for (const face of faces) document.fonts.delete(face);};
  }, [q.data]);
  return {
    fonts   : q.data ?? [],
    loading : q.isPending,
    failed  : q.isError,
    retry   : () => void q.refetch(),
  };
}
