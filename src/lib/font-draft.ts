import {publicLink, type FontEditInput} from "./admin-font";

// What a font file says about itself, turned into a catalogue entry to check.

const LATIN: Record<string, string> = {а: "a", б: "b", в: "v", г: "g", д: "d", е: "ye", ё: "yo", ж: "j", з: "z", и: "i", й: "i", к: "k", л: "l", м: "m", н: "n", о: "o", ө: "u", п: "p", р: "r", с: "s", т: "t", у: "u", ү: "u", ф: "f", х: "kh", ц: "ts", ч: "ch", ш: "sh", щ: "sh", ъ: "", ы: "y", ь: "i", э: "e", ю: "yu", я: "ya"};
/** A page address made from a font name; Cyrillic is written in Latin letters. */
export const fontSlug = (name: string) => name.toLowerCase().replace(/[а-яёөү]/g, ch => LATIN[ch] ?? "").replace(/[^a-z0-9]+/g, "-")
  .replace(/^-|-$/g, "").slice(0, 60).replace(/-$/, "") || "font";

/** The license a font states. An unclear one stays empty instead of being guessed. */
export function statedLicense(text: string) {
  if (/open font licen[cs]e|\bOFL\b/i.test(text)) return "SIL OFL";
  if (/apache licen[cs]e/i.test(text)) return "Apache 2.0";
  if (/all rights reserved/i.test(text)) return "Бүх эрх хуулиар хамгаалагдсан";
  return "";
}

export interface FontFacts {
  familyName: string; designerName: string; maker: string; copyright: string; licenseText: string; licenseUrl: string;
  category: string; weights: number[]; displayWeight: number; styles: string[]; glyphs: Record<string, boolean>;
}
export function draftValues(facts: FontFacts): FontEditInput {
  const {familyName: name, copyright, licenseText, styles, glyphs} = facts;
  const designerName = facts.designerName || (facts.maker === "Unknown maker" ? "" : facts.maker);
  const mongolian = facts.category === "mongolian", signs = ["₮", "№"].filter(ch => glyphs[ch]);
  const description = [
    `${name} нь ${styles.length} загвартай${styles.length > 1 ? ` (${styles.join(", ")})` : ""}, ${mongolian ? "Ө ө Ү ү үсэгтэй" : "Ө, Ү үсэг дутуу"} фонт.`,
    signs.length && `${signs.join(", ")} тэмдэгтэй.`, designerName && `Дизайнер: ${designerName}.`].filter(Boolean).join(" ");
  return {
    revision: 0, name, slug: fontSlug(name), category: mongolian ? "mongolian" : "cyrillic", weights: facts.weights, displayWeight: facts.displayWeight,
    license: statedLicense(`${licenseText} ${copyright}`), price: 0, sourceUrl: "", designerName, description,
    licenseUrl: facts.licenseUrl.length <= 1000 && publicLink(facts.licenseUrl) ? facts.licenseUrl : "",
    licenseNotes: [...new Set([copyright, licenseText])].filter(Boolean).join("\n\n").slice(0, 4000), sort: 1000, published: false,
  };
}
