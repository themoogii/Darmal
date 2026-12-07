import {vectorScene} from "./play-vector-scene";
import type {outlineLetters} from "../server/outline-data";
import type {ExplorerSearch} from "./explorer";

export const FIX_BASES = {Ө: "О", ө: "о", Ү: "У", ү: "у"} as const;
export const DEFAULT_FIX_TEXT = "ОоУу";
export function fixSource(state: Pick<ExplorerSearch, "ug" | "fixGlyph">): string {
  return state.fixGlyph ? FIX_BASES[state.fixGlyph] : (Array.from(state.ug ?? DEFAULT_FIX_TEXT).filter(ch => ch.trim()).slice(0, 24).join("") || DEFAULT_FIX_TEXT);
}

/** Start from actual available glyphs, never browser fallback shapes. */
export function fontFixScene(text: string, outlines: ReturnType<typeof outlineLetters>, target?: ExplorerSearch["fixGlyph"]) {
  const letters = Array.from(text), size = 128, cell = 168, columns = 4;
  const scene = vectorScene({width: columns * cell + 80, height: Math.max(400, Math.ceil(letters.length / columns) * cell + 80),
    letters: letters.map((letter, index) => ({letter, width: cell, height: cell, size, color: "black",
      matrix: [1, 0, 0, 1, 40 + (index % columns) * cell, 40 + Math.floor(index / columns) * cell], origin: [0, 0],
      advance: outlines.letters[index].advanceWidth * size / outlines.unitsPerEm,
      ascent: outlines.ascent * size / outlines.unitsPerEm, descent: -outlines.descent * size / outlines.unitsPerEm})),
  }, outlines);
  return target && scene.glyphs.length === 1 ? {...scene, glyphs: scene.glyphs.map(glyph => ({...glyph, letter: target}))} : scene;
}
