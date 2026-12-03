import {useEffect} from "react";
import type {CSSProperties} from "react";
import type {Font} from "../server/types";
import {family} from "../lib/catalog";
import {specimenLang, specimenStyle, support, type SpecimenSearch} from "../lib/specimen";
import {readingWeight, SAMPLE_COPY, SAMPLE_LAYOUTS, SAMPLE_LIMITS, sampleText, sampleTextKey} from "../lib/real-specimen";
import {FontSpecimen, MissingGlyphNotice} from "./SpecimenTools";
import {positionHint} from "./CompareToggle";

type Change = (patch: SpecimenSearch, replace?: boolean) => void;
const ICONS = {
  word: "M3 19 8 5l5 14M5 14h6m4-2c4-3 6-1 6 2v5m0-5c-8-2-8 7 0 3",
  headline: "M4 5h16M4 11h16M4 17h9",
  paragraph: "M4 5h16M4 9h16M4 13h16M4 17h16M4 21h9",
  poster: "M5 3h14v18H5zM8 7h8M8 11h8M8 15h5M8 18h8",
  numbers: "M5 5v7m-2 0h4M12 5h5v3h-5v4h5M4 16h16M4 20h16",
};
export function SampleLayoutPicker({state, onChange}: {state: SpecimenSearch; onChange: Change}) {
  return <div className="sample-layout-picker">
    <div className="toggle view-toggle" role="group" aria-label="Сорьцын загвар">
      {SAMPLE_LAYOUTS.map(({id, label}) => <button className="hardware-icon" key={id} type="button" aria-label={label}
        aria-pressed={(state.sample ?? "word") === id} onClick={() => onChange({sample: id === "word" ? undefined : id})}
        onPointerEnter={(e) => positionHint(e.currentTarget, ".view-toggle-hint")}
        onFocus={(e) => positionHint(e.currentTarget, ".view-toggle-hint")}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICONS[id]} /></svg>
        <span className="view-toggle-hint" aria-hidden="true">{label}</span>
      </button>)}
    </div>
    <span className="sample-layout-name">{SAMPLE_LAYOUTS.find(({id}) => id === (state.sample ?? "word"))?.label}</span>
  </div>;
}

export function RealSpecimen({font, state}: {font: Font; state: SpecimenSearch}) {
  const bodyWeight = readingWeight(font);
  const google = !font.previewUrl && font.sourceUrl.startsWith("https://fonts.google.com/specimen/");
  useEffect(() => {
    if (!google || bodyWeight === font.displayWeight) return;
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(font.name)}:wght@${bodyWeight}&display=swap`;
    document.head.appendChild(link);
    return () => link.remove();
  }, [google, font.name, font.displayWeight, bodyWeight]);
  const text = sampleText(state);
  const vertical = state.vertical === "on";
  if (vertical && support(font, "traditional") === false) return <FontSpecimen font={font} text={text} state={state} hero />;
  const style: CSSProperties = {...specimenStyle(state), fontFamily: family(font),
    fontWeight: state.sample === "paragraph" ? bodyWeight : font.displayWeight};
  const posterNote = vertical ? "" : "Хэлбэр · Зай · Хэмнэл";
  return <>
    <div className={`real-specimen sample-${state.sample}${vertical ? " sample-vertical" : ""}`}
      aria-label={`${font.name} · ${SAMPLE_LAYOUTS.find(({id}) => id === state.sample)?.label}`}>
      <div className="sample-sheet" lang={specimenLang(state)} style={style}>
        {state.sample === "poster" && <span className="sample-poster-meta" style={{fontWeight: bodyWeight}}>{vertical ? "ᠮᠣᠩᠭᠣᠯ" : "ҮСГИЙН СОРЬЦ"}</span>}
        <p className="sample-content">{text}</p>
        {state.sample === "poster" && posterNote && <p className="sample-poster-note" style={{fontWeight: bodyWeight}}>{posterNote}</p>}
      </div>
    </div>
    {vertical && <p className="tool-note">Монгол бичиг · {support(font, "traditional") === true ? "Дэмждэг" : "Шалгаагүй"}</p>}
    <MissingGlyphNotice font={font} text={text + posterNote} />
  </>;
}

export function SampleTextEditor({state, onChange}: {state: SpecimenSearch; onChange: Change}) {
  const key = sampleTextKey(state);
  return <div className="sample-editor">
    <label htmlFor="sample-copy">{state.vertical === "on" ? "Монгол бичгээр бичих" : "Өөрийн бичвэр"}</label>
    <textarea id="sample-copy" rows={state.sample === "paragraph" ? 5 : 3} maxLength={SAMPLE_LIMITS[key]}
      value={sampleText(state)} spellCheck={false}
      onChange={(e) => onChange({[key]: e.target.value === SAMPLE_COPY[key] ? undefined : e.target.value}, true)} />
    {state[key] !== undefined && <button className="sample-choice" type="button" onClick={() => onChange({[key]: undefined})}>Эх бичвэр</button>}
  </div>;
}
