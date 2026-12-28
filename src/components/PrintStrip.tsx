import type {CSSProperties} from "react";
import {MAX_WORD, family, fontStyle, type Face} from "../lib/catalog";

/** One word printed down a strip of paper, in the font's own letters. */
export function PrintStrip({font, text, weight = font.displayWeight, order = 0}: {
  font: Face; text: string; weight?: number; order?: number;
}) {
  const word = text.trim().slice(0, MAX_WORD);
  return <span className="print-strip" style={{"--letters": Math.max(1, [...word].length), "--order": order} as CSSProperties}>
    <span className="print-word" lang="mn" style={{fontFamily: family(font), fontWeight: weight, fontStyle: fontStyle(font, weight)}}>{word}</span>
  </span>;
}
