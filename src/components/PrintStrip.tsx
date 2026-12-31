import type {CSSProperties} from "react";
import {MAX_WORD, family, fontStyle, type Face} from "../lib/catalog";

// Ш, Щ, Ж and their like take about half as much room again as other letters.
const room = (word: string) => [...word].reduce((sum, letter) => sum + (/[ЖМФШЩЪЫЮжмфшщыюWMwm]/.test(letter) ? 1.55 : 1), 0);
const MONGOL_BICHIG = /[\u1800-\u18AF]/;

/** One word printed on a sheet of paper, in the font's own letters.
 *  Cyrillic reads across; only traditional Mongolian script runs down. */
export function PrintStrip({font, text, weight = font.displayWeight, order = 0}: {
  font: Face; text: string; weight?: number; order?: number;
}) {
  const word = text.trim().slice(0, MAX_WORD);
  const down = MONGOL_BICHIG.test(word);
  return <span className="print-strip" style={{"--letters": Math.max(1, room(word)), "--order": order} as CSSProperties}>
    <span className="print-word" data-down={down || undefined} lang={down ? "mn-Mong" : "mn"} style={{fontFamily: down ? family(font).replace("var(--font-body)", "var(--font-mongolian-reference)") : family(font), fontWeight: weight, fontStyle: fontStyle(font, weight)}}>{word}</span>
  </span>;
}
