import {sampleText} from "./real-specimen";
import type {SpecimenSearch} from "./specimen";

export const TRY_TEXT_LIMIT = 1600;

/** Preserve the active text in old shared layout links, then use one editor. */
export function tryText(state: SpecimenSearch, word: string): string {
  return (state.sample ? sampleText(state) : word).slice(0, TRY_TEXT_LIMIT);
}

/** Presentation follows the content; it is not another user-selected mode. */
export function tryTextLayout(text: string): "word" | "headline" | "paragraph" {
  if (text.length <= 24 && !/[\r\n]/.test(text)) return "word";
  return text.length > 160 ? "paragraph" : "headline";
}
