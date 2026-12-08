import type {Font} from "../server/types";
import type {SpecimenSearch} from "../lib/specimen";
import {TRY_TEXT_LIMIT, tryTextLayout} from "../lib/try-text";
import {FontSpecimen} from "./SpecimenTools";
import {RealSpecimen} from "./RealSpecimen";

export function TryTextEditor({text, onChange}: {text: string; onChange: (text: string) => void}) {
  return <div className="sample-editor">
    <label htmlFor="ug">Өөрийн үгээ бич</label>
    <textarea id="ug" rows={3} maxLength={TRY_TEXT_LIMIT} value={text}
      placeholder="Үг, өгүүлбэр эсвэл урт бичвэр…" autoComplete="off" spellCheck={false}
      onChange={event => onChange(event.target.value)} />
  </div>;
}

export function TryTextSpecimen({font, text, state}: {font: Font; text: string; state: SpecimenSearch}) {
  const layout = tryTextLayout(text);
  if (layout === "word" || state.vertical === "on") return <FontSpecimen font={font} text={text} state={state} hero />;
  return <RealSpecimen font={font} state={{...state, sample: layout, headline: text, body: text}} />;
}
