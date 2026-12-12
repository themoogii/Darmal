import {useEffect} from "react";
import type {CSSProperties} from "react";
import type {Font} from "../server/types";
import {fontStyle, family, isGoogleFont} from "../lib/catalog";
import {specimenLang, specimenStyle, support, type SpecimenSearch} from "../lib/specimen";
import {readingWeight, SAMPLE_LAYOUTS, sampleText} from "../lib/real-specimen";
import {FontSpecimen, MissingGlyphNotice} from "./SpecimenTools";
import {SupportBadge} from "./SupportBadge";

export function RealSpecimen({font, state}: {font: Font; state: SpecimenSearch}) {
  const bodyWeight = readingWeight(font);
  const google = !font.previewUrl && isGoogleFont(font);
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
    fontStyle: fontStyle(font, state.sample === "paragraph" ? bodyWeight : font.displayWeight), fontWeight: state.sample === "paragraph" ? bodyWeight : font.displayWeight};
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
