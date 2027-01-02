import {DotMark} from "./Dots";
import {useRef, type CSSProperties} from "react";
import {Link, useNavigate} from "@tanstack/react-router";
import {DEFAULT_WORD, MAX_WORD, fontStyle, family, licenseName, wordParam} from "../lib/catalog";
import {FEED_TYPE, MONGOLIAN_SAMPLE, matchesLibraryFont, specimenLang, specimenStyle} from "../lib/specimen";
import {comparisonPicks, togglePick} from "../lib/workflow";
import type {ExplorerSearch} from "../lib/explorer";
import type {Font} from "../server/types";
import {CompareToggle} from "./CompareToggle";
import {LoadingState} from "./LoadingState";
import {MissingGlyphNotice} from "./SpecimenTools";
import {SiteFoot, SiteNav} from "./Site";
import {StylePicker} from "./StylePicker";
import {inStyle, styleCount, useFamilyWeights} from "../lib/family";

/** Native type, one family at a time; phone interaction inspired by 72pt. */
export function PhoneFontFeed({state, fonts, loading, failed, retry}: {
  state: ExplorerSearch; fonts: Font[]; loading: boolean; failed: boolean; retry: () => void;
}) {
  const navigate = useNavigate({from: "/"});
  const start = useRef<{x: number; y: number} | null>(null);
  const available = fonts.filter(font => matchesLibraryFont(font, state));
  const index = Math.max(0, available.findIndex(font => font.slug === state.font));
  const font = available[index], drawn = font && inStyle(font, state.face);
  useFamilyWeights(font ? [font] : [], Boolean(state.face));
  const picks = comparisonPicks(state);
  const text = state.ug ?? (state.vertical === "on" ? MONGOLIAN_SAMPLE : DEFAULT_WORD);
  const size = state.size ?? FEED_TYPE.size;
  const tracking = state.tracking ?? FEED_TYPE.tracking;
  const set = (patch: Partial<ExplorerSearch>, replace = false) => void navigate({search: prev => ({...prev, ...patch}), replace, resetScroll: false});
  const step = (direction: number) => {
    if (available.length > 1) set({font: available[(index + direction + available.length) % available.length].slug}, true);
  };
  const toggle = () => {if (font) set({cmp: togglePick(picks, font.slug)}, true);};
  const details = () => {if (font) void navigate({to: "/font/$slug", params: {slug: font.slug}, search: {...state, font: font.slug}});};
  return <>
    <SiteNav />
    <main className="phone-feed" style={{"--phone-type-size": `${size}px`, "--phone-type-spacing": `${tracking}em`} as CSSProperties}>
      <h1 className="sr">Фонт нээх</h1>
      {loading ? <LoadingState label="Фонтуудыг ачаалж байна…" /> : failed ? <div className="state" role="alert"><p>Фонтын сан ачаалагдсангүй.</p><button className="pill" onClick={retry}>Дахин оролдох</button></div> : !font ? <div className="state"><p>Сонгосон шүүлтэд тохирох фонт алга.</p>{(state.q || state.needs || state.styles || state.vertical) && <button className="pill" onClick={() => set({q: undefined, needs: undefined, styles: undefined, vertical: undefined})}>Шүүлт цэвэрлэх</button>}</div> : <>
        <div className="phone-feed-heading">
          <div><Link className="phone-feed-name" to="/font/$slug" params={{slug: font.slug}} search={{...state, font: font.slug}}>{font.name} <DotMark name="out" /></Link>
            <p>{styleCount(font)} · {licenseName(font)}</p></div>
          <CompareToggle name={font.name} selected={picks.includes(font.slug)} onToggle={toggle} />
        </div>
        <p className="sr" role="status">{font.name} · {index + 1} / {available.length}</p>
        <div className="phone-feed-stage" tabIndex={0} role="region" aria-label={`${font.name} сорьц. Дээш, доош шударч фонт солино. Зүүн тийш шударч мэдээллийг нээнэ.`}
          onKeyDown={e => {if (["ArrowDown", "ArrowUp"].includes(e.key)) {e.preventDefault();step(e.key === "ArrowDown" ? 1 : -1);}}}
          onPointerDown={e => {if (e.pointerType === "touch") {start.current = {x: e.clientX, y: e.clientY};e.currentTarget.setPointerCapture(e.pointerId);}}}
          onPointerCancel={() => {start.current = null;}}
          onPointerUp={e => {
            const point = start.current;start.current = null;if (!point) return;
            const x = e.clientX - point.x, y = e.clientY - point.y;
            if (Math.abs(y) > 48 && Math.abs(y) > Math.abs(x)) step(y < 0 ? 1 : -1);
            else if (x < -48 && Math.abs(x) > Math.abs(y)) details();
          }} onDoubleClick={toggle}>
          <p key={font.slug} className="phone-feed-specimen" data-vertical={state.vertical === "on"} lang={specimenLang(state)} style={{...specimenStyle(state), fontFamily: family(font), fontStyle: fontStyle(drawn, drawn.displayWeight), fontWeight: drawn.displayWeight}}>{text.trim() || DEFAULT_WORD}</p>
        </div>
        <MissingGlyphNotice font={font} text={text} />
        <div className="phone-feed-pagination"><span>{index + 1} / {available.length}</span><span>Дээш шударч дараагийн фонт</span>
          <div><button type="button" aria-label="Өмнөх фонт" disabled={available.length < 2} onClick={() => step(-1)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m6 15 6-6 6 6" /></svg></button>
            <button type="button" aria-label="Дараагийн фонт" disabled={available.length < 2} onClick={() => step(1)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg></button></div>
        </div>
        <StylePicker fonts={[font]} face={state.face} onFace={face => set({face}, true)} />
        <div className="phone-feed-sliders">
          <label><span>Хэмжээ <output>{size}px</output></span><input aria-label="Сорьцын хэмжээ" type="range" min={FEED_TYPE.minSize} max={FEED_TYPE.maxSize} value={size} onChange={e => set({size: Number(e.target.value) === FEED_TYPE.size ? undefined : Number(e.target.value)}, true)} /></label>
          <label><span>Үсгийн зай <output>{tracking.toFixed(2)}em</output></span><input aria-label="Сорьцын үсгийн зай" type="range" min={FEED_TYPE.minTracking} max={FEED_TYPE.maxTracking} step="0.01" value={tracking} onChange={e => set({tracking: Number(e.target.value) || undefined}, true)} /></label>
        </div>
        <label className="phone-feed-editor"><span className="sr">Өөрийн үгээ бич</span><span aria-hidden="true">Aa</span><input aria-label="Өөрийн үгээ бич" value={text} maxLength={MAX_WORD} spellCheck={false} onChange={e => set({ug: wordParam(e.target.value)}, true)} /></label>
      </>}
    </main>
    <SiteFoot />
  </>;
}
