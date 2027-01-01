import {useId} from "react";
import {chosenStyle, stylesOf} from "../lib/family";
import type {Font} from "../server/types";

/** Chooses one style of a family, or of several families side by side. */
export function StylePicker({fonts, face, onFace}: {fonts: Font[]; face?: string; onFace: (face: string) => void}) {
  const label = useId();
  const styles = [...new Map(fonts.flatMap(stylesOf).map(s => [s.key, s])).values()]
    .sort((a, b) => a.weight - b.weight || Number(a.style === "italic") - Number(b.style === "italic"));
  if (styles.length < 2) return null;
  const current = fonts.length === 1 ? chosenStyle(fonts[0], face).key : face;
  return <div className="style-picker" role="group" aria-labelledby={label}>
    <span className="f-label" id={label}>Загвар</span>
    <div className="setting-options">{styles.map(s => <button className="setting-choice" type="button" key={s.key}
      aria-pressed={s.key === current} onClick={() => onFace(s.key)}>{s.name}</button>)}</div>
  </div>;
}
