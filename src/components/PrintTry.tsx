import {DotText} from "./Dots";
import {useState, type CSSProperties} from "react";
import {Link} from "@tanstack/react-router";
import {PRESETS, family} from "../lib/catalog";
import {chosenStyle} from "../lib/family";
import {StylePicker} from "./StylePicker";
import {explorerSearch} from "../lib/explorer";
import type {Font} from "../server/types";

const TEXT = "Монгол үсэг";
const LIMIT = 400;

/** Type in the font on its own page; /try keeps the full tools. */
export function PrintTry({font, text, onText, face, onFace}: {font: Font; text?: string; onText: (text?: string) => void; face?: string; onFace: (face: string) => void}) {
  const [size, setSize] = useState(() => window.innerWidth <= 760 ? 56 : 120);
  const {weight, style} = chosenStyle(font, face);
  return <section className="print-try" aria-labelledby="print-try-title">
    <div className="print-try-tools">
      <h2 id="print-try-title">Туршаад үз</h2>
      <p>Өөрийн үгээ бич, эсвэл доороос сонго.</p>
      <div className="print-words">{PRESETS.map(word => <button key={word} type="button" aria-pressed={text === word} onClick={() => onText(word)}>{word}</button>)}</div>
      <StylePicker fonts={[font]} face={face} onFace={onFace} />
      <label><span>Хэмжээ <output><DotText>{size}</DotText></output></span>
        <input type="range" min={16} max={240} value={size} onChange={e => setSize(Number(e.target.value))} /></label>
      <Link className="print-more-tools" to="/try" search={prev => ({...explorerSearch(prev), feed: undefined, font: font.slug})}>Бүх тохиргоогоор турших</Link>
    </div>
    <textarea aria-label="Өөрийн үг" lang="mn" spellCheck={false} maxLength={LIMIT} value={text ?? TEXT} onChange={e => onText(e.target.value)}
      style={{"--try-size": `${size}px`, fontFamily: family(font), fontWeight: weight, fontStyle: style} as CSSProperties} />
  </section>;
}
