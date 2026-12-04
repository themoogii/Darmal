import {useEffect} from "react";
import type {CSSProperties} from "react";
import type {Font} from "../server/types";
import {family} from "../lib/catalog";
import {specimenLang, specimenStyle, support, type SpecimenSearch} from "../lib/specimen";
import {readingWeight, SAMPLE_COPY, SAMPLE_LAYOUTS, SAMPLE_LIMITS, sampleText, sampleTextKey} from "../lib/real-specimen";
import {FontSpecimen, MissingGlyphNotice} from "./SpecimenTools";
import {SupportBadge} from "./SupportBadge";

type Change = (patch: SpecimenSearch, replace?: boolean) => void;
export function SampleLayoutPicker({state, onChange}: {state: SpecimenSearch; onChange: Change}) {
  return <div className="sample-layout-picker" role="group" aria-label="Сорьцын загвар">
    {SAMPLE_LAYOUTS.map(({id, label}) => <button className="sample-choice" key={id} type="button"
      aria-pressed={(state.sample ?? "word") === id} onClick={() => onChange({sample: id === "word" ? undefined : id})}>
      {label}
    </button>)}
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
    {vertical && <p className="tool-note"><SupportBadge label="Монгол бичиг" value={support(font, "traditional")} /></p>}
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
