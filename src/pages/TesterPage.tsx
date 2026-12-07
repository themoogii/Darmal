import {CompareToggle} from "../components/CompareToggle";
import {LoadingState} from "../components/LoadingState";
import {RealSpecimen, SampleLayoutPicker, SampleTextEditor} from "../components/RealSpecimen";
import {useEffect} from "react";
import {Link} from "@tanstack/react-router";
import {ProximityTitle} from "../components/ProximityTitle";
import {SpecimenControls, FontSpecimen, GlyphInspector, CapabilityBadges} from "../components/SpecimenTools";
import {DEFAULT_WORD, MAX_WORD, PRESETS, FALLBACK_NOTE, useFonts, shownWord, wordParam} from "../lib/catalog";
import {SupportBadge} from "../components/SupportBadge";
import type {ExplorerSearch} from "../lib/explorer";
import {specimenWord} from "../lib/specimen";
import {comparisonPicks, selectedFont, togglePick} from "../lib/workflow";

export default function TesterPage({s, onChange: set}: {
  s: ExplorerSearch;
  onChange: (patch: ExplorerSearch, replace?: boolean) => void;
}) {
  const {fonts, loading, failed, retry} = useFonts();
  const font = selectedFont(fonts, s.font);
  const index = font ? fonts.indexOf(font) : -1;
  const typed = specimenWord(s, s.ug, DEFAULT_WORD).slice(0, MAX_WORD);
  const word = shownWord(typed);
  const picks = comparisonPicks({cmp: s.cmp});
  const state = {...s, font: font?.slug ?? s.font};
  const step = (offset: number) => {
    if (fonts.length && index >= 0) set({font: fonts[(index + offset + fonts.length) % fonts.length].slug});
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || target?.closest("input, textarea, button, a, [contenteditable]")) return;
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {e.preventDefault(); step(e.key === "ArrowLeft" ? -1 : 1);}
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  });

  return <>
      <section className="wrap hero tester-page" id="turshih">
        <ProximityTitle as="h2" className="h2 explorer-title">Үгээр турших</ProximityTitle>
        <div className="tester-selection">
          <h2>{font?.name ?? "Фонт сонгох"}</h2>
          <div className="card-actions">
            <button className="setting-choice" type="button" disabled={!font || fonts.length < 2} onClick={() => step(-1)}>← Өмнөх</button>
            <button className="setting-choice" type="button" disabled={!font || fonts.length < 2} onClick={() => step(1)}>Дараагийн →</button>
          </div>
        </div>
        {loading && <LoadingState label="Фонтыг ачаалж байна…" />}
        {failed && <div className="state" role="alert"><p>Фонт ачаалагдсангүй.</p><button className="pill" type="button" onClick={retry}>Дахин оролдох</button></div>}
        {!loading && !failed && !font && <p className="state">{s.font ? "Сонгосон фонт санд байхгүй байна. Сангаас өөр фонт сонгоно уу." : "Фонтын сан одоогоор хоосон байна."}</p>}
        {font && <>
          <SampleLayoutPicker state={s} onChange={set} />
          {s.sample ? <SampleTextEditor state={s} onChange={set} /> : <div className="controls">
            <form className="type" onSubmit={(e) => e.preventDefault()}>
              <label className="sr" htmlFor="ug">Өөрийн үгээ бич</label>
              <input id="ug" type="text" value={typed} maxLength={MAX_WORD} placeholder="Үгээ энд бич" autoComplete="off" spellCheck={false}
                onChange={(e) => set({ug: wordParam(e.target.value)}, true)} />
            </form>
            <div className="setting-options" role="group" aria-label="Бэлэн үгс">
              {PRESETS.map((w) => <button key={w} className="sample-choice" type="button" aria-pressed={w === word}
                onClick={() => set({ug: wordParam(w)})}>{w}</button>)}
            </div>
          </div>}
          {s.sample ? <RealSpecimen font={font} state={s} /> : <FontSpecimen font={font} text={word} state={s} hero />}
          <SpecimenControls state={s} onChange={(patch) => set({...patch, ...("ug" in patch ? {sample: undefined} : {})})} font={font} />
          <CapabilityBadges font={font} />
          <div className="coverage-note"><SupportBadge label="Ө/Ү" value={font.category === "mongolian"} />{font.category === "cyrillic" && <p>{FALLBACK_NOTE}</p>}</div>
          <div className="acts">
            <Link className="pill" to="/font/$slug" params={{slug: font.slug}} search={state}>Мэдээлэл ба лиценз ↗</Link>
            <Link className="pill" to="/fix" search={{...state, ug: undefined, fixGlyph: "Ө"}}>Үсэг засах ↗</Link>
            <CompareToggle name={font.name} selected={picks.includes(font.slug)}
              onToggle={() => set({cmp: togglePick(picks, font.slug)})} />
          </div>
        </>}
      </section>
      {font && <div className="wrap"><GlyphInspector font={font} state={s} onChange={set} /></div>}
  </>;
}
