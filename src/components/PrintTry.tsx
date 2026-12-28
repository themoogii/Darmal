import {useState, type CSSProperties} from "react";
import {Link} from "@tanstack/react-router";
import {PRESETS, family, fontStyle} from "../lib/catalog";
import {explorerSearch} from "../lib/explorer";
import type {Font} from "../server/types";

const TEXT = "Монгол үсэг";
const LIMIT = 400;

/** Type in the font on its own page; /try keeps the full tools. */
export function PrintTry({font, text, onText}: {font: Font; text?: string; onText: (text?: string) => void}) {
  const [step, setStep] = useState(Math.max(0, font.weights.indexOf(font.displayWeight)));
  const [size, setSize] = useState(() => window.innerWidth <= 760 ? 56 : 120);
  const weight = font.weights[step] ?? font.displayWeight;
  return <section className="print-try" aria-labelledby="print-try-title">
    <div className="print-try-tools">
      <h2 id="print-try-title">Туршаад үз</h2>
      <p>Өөрийн үгээ бич, эсвэл доороос сонго.</p>
      <div className="print-words">{PRESETS.map(word => <button key={word} type="button" aria-pressed={text === word} onClick={() => onText(word)}>{word}</button>)}</div>
      {font.weights.length > 1 && <label><span>Зузаан <output>{weight}</output></span>
        <input type="range" min={0} max={font.weights.length - 1} value={step} aria-valuetext={String(weight)} onChange={e => setStep(Number(e.target.value))} /></label>}
      <label><span>Хэмжээ <output>{size}</output></span>
        <input type="range" min={16} max={240} value={size} onChange={e => setSize(Number(e.target.value))} /></label>
      <Link className="print-more-tools" to="/try" search={prev => ({...explorerSearch(prev), feed: undefined, font: font.slug})}>Бүх тохиргоогоор турших</Link>
    </div>
    <textarea aria-label="Өөрийн үг" lang="mn" spellCheck={false} maxLength={LIMIT} value={text ?? TEXT} onChange={e => onText(e.target.value)}
      style={{"--try-size": `${size}px`, fontFamily: family(font), fontWeight: weight, fontStyle: fontStyle(font, weight)} as CSSProperties} />
  </section>;
}
