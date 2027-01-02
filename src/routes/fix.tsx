import {DotText} from "../components/Dots";
import {useId} from "react";
import {Link, createFileRoute} from "@tanstack/react-router";
import {SiteNav} from "../components/Site";
import {FontFixWorkspace} from "../components/FontFixWorkspace";
import {StylePicker} from "../components/StylePicker";
import {PlayFontPicker} from "../components/PlayFontPicker";
import {explorerSearch, type ExplorerSearch} from "../lib/explorer";
import {DEFAULT_FIX_TEXT, FIX_BASES, fixSource} from "../lib/font-fix";
import {selectedFont} from "../lib/workflow";
import {FALLBACK_FONT, useFonts} from "../lib/catalog";
import {GLYPH_ZOOM} from "../lib/specimen";

export const Route = createFileRoute("/fix")({
  validateSearch: explorerSearch,
  head: () => ({meta: [{title: "Үсэг засах — Дармал (Darmal)"}]}),
  component: FontFix,
});

function FontFix() {
  const state = Route.useSearch(), navigate = Route.useNavigate();
  const {fonts, loading, failed, retry} = useFonts();
  const font = selectedFont(fonts, state.font), zoom = state.zoom ?? GLYPH_ZOOM.default, zoomId = useId();
  const text = fixSource(state);
  const set = (patch: ExplorerSearch, replace = false) => void navigate({search: previous => ({...previous, ...patch}), replace, resetScroll: false});
  return <div className="relax-shell font-fix-shell">
    <SiteNav />
    <main className="relax-page font-fix-page">
      <div className="font-fix-intro"><h1 className="h2">Үсэг засах</h1><p className="tool-note">Ө/Ү үсгийг эх дүрсээс зурж, SVG болгон хадгална. Фонтын файл өөрчлөгдөхгүй. <Link to="/add" search={previous => ({...explorerSearch(previous), feed: undefined})}>Өөрийн фонтод үсэг нэмэх</Link></p></div>
      <div className="font-fix-presets setting-options" role="group" aria-label="Нөхөх үсэг">
        {Object.entries(FIX_BASES).map(([target, base]) => <button className="setting-choice" key={target} type="button" aria-pressed={state.fixGlyph === target}
          onClick={() => set({fixGlyph: target as ExplorerSearch["fixGlyph"], ug: undefined})}>{target} ← {base}</button>)}
      </div>
      <div className="relax-editor font-fix-controls">
        <div className="type"><label className="f-label" htmlFor="fix-source">Эх үсэг</label><input id="fix-source" value={state.fixGlyph ? text : state.ug ?? DEFAULT_FIX_TEXT} maxLength={24} spellCheck={false} autoComplete="off"
          onChange={event => set({ug: event.currentTarget.value, fixGlyph: undefined}, true)} /></div>
        <PlayFontPicker fonts={fonts} font={font ?? FALLBACK_FONT} onChange={slug => set({font: slug})} />
        <div className="glyph-zoom relax-zoom"><div className="glyph-zoom-label"><label htmlFor={zoomId}>Томруулах</label><output htmlFor={zoomId}><DotText>{`${zoom}%`}</DotText></output></div>
          <input id={zoomId} type="range" min={GLYPH_ZOOM.min} max={GLYPH_ZOOM.max} value={zoom} aria-valuetext={`${zoom}%`}
            onChange={event => {const value = Number(event.currentTarget.value);set({zoom: value === GLYPH_ZOOM.default ? undefined : value}, true);}} /></div>
      </div>
      {font && <StylePicker fonts={[font]} face={state.face} onFace={face => set({face}, true)} />}
      {loading && <p role="status">Фонтуудыг ачаалж байна…</p>}
      {failed && <p role="alert">Фонт ачаалагдсангүй. <button className="pill" type="button" onClick={retry}>Дахин оролдох</button></p>}
      {!loading && !failed && !font && <p role="alert">{state.font ? "Сонгосон фонт олдсонгүй. Өөр фонт сонгоно уу." : "Фонтын сан хоосон байна."}</p>}
      {font && <FontFixWorkspace key={`${font.id}/${state.face ?? ""}/${text}/${state.fixGlyph ?? ""}`} font={font} face={state.face} text={text} target={state.fixGlyph} zoom={zoom} tool={state.vectorTool ?? "move"}
        onZoom={value => set({zoom: value === GLYPH_ZOOM.default ? undefined : value}, true)}
        onTool={tool => set({vectorTool: tool === "move" ? undefined : tool})} />}
    </main>
  </div>;
}
