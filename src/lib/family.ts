import {useEffect} from "react";
import type {Font} from "../server/types";

// One catalogue entry is a family. Every page lists, names and chooses its
// styles through these functions, so they can never disagree.

type Slant = "normal" | "italic";
type Family = Pick<Font, "weights" | "displayWeight"> & Partial<Pick<Font, "faces">>;
export interface FamilyStyle {key: string; weight: number; style: Slant; name: string}

const NAMES: Record<number, string> = {100: "Thin", 200: "ExtraLight", 300: "Light", 400: "Regular", 500: "Medium", 600: "SemiBold", 700: "Bold", 800: "ExtraBold", 900: "Black"};
function styleOf(weight: number, style: Slant): FamilyStyle {
  const name = NAMES[weight] ?? String(weight);
  return {weight, style, key: `${weight}${style === "italic" ? "i" : ""}`,
    name: style === "normal" ? name : weight === 400 ? "Italic" : `${name} Italic`};
}

/** A chosen style as it is kept in the address: "700" or "700i". */
export const faceParam = (value: string | undefined) => value && /^[1-9]\d{0,3}i?$/.test(value) ? value : undefined;

/** Every real style of a family, light to bold, each upright before its italic. */
export function stylesOf(font: Family): FamilyStyle[] {
  const all = font.faces?.length ? font.faces.flatMap(f => f.weights.map(w => styleOf(w, f.style))) : font.weights.map(w => styleOf(w, "normal"));
  return [...new Map(all.map(s => [s.key, s])).values()]
    .sort((a, b) => a.weight - b.weight || Number(a.style === "italic") - Number(b.style === "italic"));
}

/** The style a page draws: the chosen one, or the nearest real style this family has. */
export function chosenStyle(font: Family, face?: string): FamilyStyle {
  const styles = stylesOf(font);
  const weight = face ? parseInt(face, 10) : font.displayWeight, slant: Slant = face?.endsWith("i") ? "italic" : "normal";
  const distance = (s: FamilyStyle) => Math.abs(s.weight - weight) + (s.style === slant ? 0 : 1000);
  return styles.reduce<FamilyStyle | undefined>((best, s) => !best || distance(s) < distance(best) ? s : best, undefined) ?? styleOf(weight, slant);
}

/** The family narrowed to one style, for anything that draws a single style. */
export function inStyle(font: Font, face?: string): Font {
  if (!face) return font;
  const {weight, style} = chosenStyle(font, face);
  return {...font, displayWeight: weight, weights: [weight],
    faces: font.faces?.filter(f => f.style === style && f.weights.includes(weight)).map(f => ({...f, weights: [weight]}))};
}

export const styleCount = (font: Family) => `${stylesOf(font).length} загвар`;

/** Words that name a cut of a family rather than another design. */
const CUTS = "Thin|Light|Book|Medium|Demi|Bold|Heavy|Black|Ultra|Extra|Narrow|Cond|Condens|Condensed|Compressed|Wide|Ext|Extended|Italic|Oblique|Outline|Otl|Inline|Shadow|Contour|Rounded";
// "Arial black" or "KarollaBlack", but never the end of a word like "Handbook".
const WORD = new RegExp(`[\\s_-]+(?:${CUTS})$`, "i"), JOINED = new RegExp(`(?<=[a-z])(?:${CUTS})$`);
export function familyRoot(name: string): string {
  const short = name.trim().replace(WORD, "").replace(JOINED, "");
  // "Mogul Black" is a name of its own: a cut needs at least a maker and a design before it.
  return short !== name.trim() && short.length > 2 && !/^(mogul|mon|mn|ch)$/i.test(short) ? familyRoot(short) : name.trim().toLowerCase();
}
/** Separate entries that are cuts of the same design, such as "Arial" and "Arial Black". */
export function relatedFonts(font: Font, fonts: Font[]): Font[] {
  const root = familyRoot(font.name);
  return fonts.filter(f => f.id !== font.id && familyRoot(f.name) === root);
}

/** The catalogue loads one weight per Google font; this brings in the rest of the given families. */
export function useFamilyWeights(fonts: Font[], wanted = true) {
  const query = wanted ? fonts.filter(f => !f.previewUrl && f.googleFont && f.weights.length > 1)
    .map(f => `family=${encodeURIComponent(f.name)}:wght@${[...f.weights].sort((a, b) => a - b).join(";")}`).join("&") : "";
  useEffect(() => {
    if (!query) return;
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = `https://fonts.googleapis.com/css2?${query}&display=swap`;
    document.head.appendChild(link);
    return () => link.remove();
  }, [query]);
}
