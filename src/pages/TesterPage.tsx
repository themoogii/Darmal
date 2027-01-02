import {DotMark} from "../components/Dots";
import {CompareToggle} from "../components/CompareToggle";
import {LoadingState} from "../components/LoadingState";
import {TryTextEditor, TryTextSpecimen} from "../components/TryText";
import OptionWheel from "../components/OptionWheel";
import {Link} from "@tanstack/react-router";
import {ProximityTitle} from "../components/ProximityTitle";
import {SpecimenControls, GlyphInspector, CapabilityBadges} from "../components/SpecimenTools";
import {DEFAULT_WORD, FALLBACK_NOTE, useFonts} from "../lib/catalog";
import {inStyle, useFamilyWeights} from "../lib/family";
import {StylePicker} from "../components/StylePicker";
import {tryText} from "../lib/try-text";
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
  const drawn = font && inStyle(font, s.face);
  useFamilyWeights(font ? [font] : [], Boolean(s.face));
  const index = font ? fonts.indexOf(font) : -1;
  const typed = tryText(s, specimenWord(s, s.ug, DEFAULT_WORD));
  const word = typed.trim() ? typed : specimenWord(s, undefined, DEFAULT_WORD);
  const picks = comparisonPicks({cmp: s.cmp});
  const state = {...s, font: font?.slug ?? s.font};

  return <>
      <section className="wrap hero tester-page" id="turshih">
        <ProximityTitle as="h2" className="h2 explorer-title">Үгээр турших</ProximityTitle>
        <div className="tester-input-row">
        <div className="tester-selection tester-font-wheel">
          <h2 className="sr">{font?.name ?? "Фонт сонгох"}</h2>
          <OptionWheel items={fonts.map(font => font.name)} selectedIndex={index}
            onChange={index => set({font: fonts[index].slug})} />
        </div>
        {font && <TryTextEditor text={typed} onChange={ug => set({ug: ug === DEFAULT_WORD ? undefined : ug, sample: undefined}, true)} />}
        </div>
        {loading && <LoadingState label="Фонтыг ачаалж байна…" />}
        {failed && <div className="state" role="alert"><p>Фонт ачаалагдсангүй.</p><button className="pill" type="button" onClick={retry}>Дахин оролдох</button></div>}
        {!loading && !failed && !font && <p className="state">{s.font ? "Сонгосон фонт санд байхгүй байна. Сангаас өөр фонт сонгоно уу." : "Фонтын сан одоогоор хоосон байна."}</p>}
        {font && drawn && <>
          <StylePicker fonts={[font]} face={s.face} onFace={face => set({face}, true)} />
          <TryTextSpecimen font={drawn} text={word} state={s} />
          <SpecimenControls state={s} onChange={(patch) => set({...patch, ...("ug" in patch ? {sample: undefined} : {})})} font={font} />
          <CapabilityBadges font={font} />
          <div className="coverage-note"><SupportBadge label="Ө/Ү" value={font.category === "mongolian"} />{font.category === "cyrillic" && <p>{FALLBACK_NOTE}</p>}</div>
          <div className="acts">
            <Link className="pill" to="/font/$slug" params={{slug: font.slug}} search={state}>Мэдээлэл ба лиценз <DotMark name="out" /></Link>
            <Link className="pill" to="/fix" search={{...state, ug: undefined, fixGlyph: "Ө"}}>Үсэг засах <DotMark name="out" /></Link>
            <CompareToggle name={font.name} selected={picks.includes(font.slug)}
              onToggle={() => set({cmp: togglePick(picks, font.slug)})} />
          </div>
        </>}
      </section>
      {drawn && <div className="wrap"><GlyphInspector font={drawn} state={s} onChange={set} /></div>}
  </>;
}
