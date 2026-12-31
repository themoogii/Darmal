import {lazy, Suspense, useMemo, useState} from "react";
import {GLYPH_ZOOM} from "../lib/specimen";
import type {Glyph, Letter, Start} from "../lib/mongol-letters";
import type {VectorScene} from "../lib/vector-editor";
import type {VectorTool} from "../lib/vector-engine";
const VectorBoard = lazy(() => import("./VectorBoard").then(module => ({default: module.VectorBoard})));

/** A drawing in progress. It joins the font when the person adds it. */
export interface Drawing {start: Start; from: Glyph; scene: VectorScene}
export interface StartOption {start: Start; from: string; glyph: Glyph; scene: VectorScene}
const LETTERS: readonly Letter[] = ["Ө", "ө", "Ү", "ү"];

/** Draw one of the four letters by hand, starting from the opened font's own shapes. */
export function LetterEditor({letter, onLetter, options, drawing, added, download, onDraw, onAdd, onClear}: {
  letter: Letter; onLetter: (letter: Letter) => void; options: StartOption[];
  drawing?: Drawing; onDraw: (drawing: Drawing) => void; onClear: () => void;
  /** Whether the drawing, as it is now, is in the font. */
  added: boolean; onAdd: () => void;
  /** Saves the font; absent while there is nothing new to save. */
  download?: {label: string; save: () => void};
}) {
  const [picked, setPicked] = useState<Start>(), [zoom, setZoom] = useState<number>(GLYPH_ZOOM.default), [tool, setTool] = useState<VectorTool>("nodes"), [round, setRound] = useState(0);
  const start = drawing?.start ?? picked, option = options.find(item => item.start === start) ?? options[0];
  const initial = useMemo(() => option?.scene, [option]);
  const name = (item: StartOption) => item.start === "own" ? `Фонтын өөрийн ${item.from}` : item.start === "base" ? `Фонтын ${item.from}` : `Автомат ${item.from}`;
  return <section className="add-hand" aria-labelledby="add-hand-title">
    <div className="add-hand-top">
      <h2 id="add-hand-title">Гараар зурах</h2>
      <div className="print-words" role="group" aria-label="Зурах үсэг">
        {LETTERS.map(item => <button key={item} type="button" aria-pressed={item === letter} onClick={() => {setPicked(undefined);onLetter(item);}}>{item}</button>)}
      </div>
      <div className="print-words" role="group" aria-label="Эхлэх дүрс">
        {options.map(item => <button key={item.start} type="button" aria-pressed={item === option} disabled={Boolean(drawing) && item !== option} onClick={() => setPicked(item.start)}>{name(item)}</button>)}
      </div>
    </div>
    {option && initial ? <div className="add-board"><Suspense fallback={<p role="status">Зурах хэрэгслийг ачаалж байна…</p>}>
      <VectorBoard key={`${letter}/${option.start}/${round}`} scene={drawing?.scene ?? initial} initial={initial} scale={zoom / 100} centerInitial onZoom={setZoom} tool={tool} onTool={setTool}
        onChange={scene => {
          setPicked(option.start);
          // Undoing everything gives the letter back to the font.
          if (scene === initial) onClear(); else onDraw({start: option.start, from: option.glyph, scene});
        }} />
    </Suspense></div> : <p>Энэ фонтод {letter} зурах эх үсэг алга.</p>}
    <div className="add-next">
      <p role="status">{!drawing ? `${letter} үсгийг засаад «Фонтод нэмэх» дар.` : added ? `${letter} фонтод нэмэгдсэн. Одоо фонтоо татах эсвэл дараагийн үсгээ засаарай.` : `${letter} засагдсан, фонтод хараахан нэмэгдээгүй.`}</p>
      {!added && <button className="print-button" type="button" disabled={!drawing} onClick={onAdd}>{letter} үсгийг фонтод нэмэх</button>}
      {added && download && <button className="print-button" type="button" onClick={download.save}>{download.label}</button>}
      {drawing && <button className="print-button add-second" type="button" onClick={() => {setRound(value => value + 1);onClear();}}>Зургаа арилгах</button>}
    </div>
  </section>;
}
