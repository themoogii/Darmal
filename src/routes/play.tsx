import {useId} from "react";
import {createFileRoute} from "@tanstack/react-router";
import {SiteNav} from "../components/Site";
import {SoundToggle} from "../components/SoundControls";
import {LetterPlayground} from "../components/LetterPlayground";
import {BubbleWrap} from "../components/BubbleWrap";
import {PlayFontPicker} from "../components/PlayFontPicker";
import {GLYPH_ZOOM} from "../lib/specimen";
import {explorerSearch} from "../lib/explorer";
import {family, FALLBACK_FONT, MAX_WORD, useFonts} from "../lib/catalog";

const DEFAULT_PLAY_WORD = "АМАР";
export const Route = createFileRoute("/play")({
  validateSearch: explorerSearch,
  head: () => ({meta: [{title: "Стрессээ тайлах — Дармал (Darmal)"}]}),
  component: Play,
});

function Play() {
  const state = Route.useSearch(), navigate = Route.useNavigate();
  const {fonts, failed, retry} = useFonts();
  const zoomId = useId(), zoom = state.zoom ?? GLYPH_ZOOM.default;
  const font = fonts.find(font => font.slug === state.font) ?? fonts[0] ?? FALLBACK_FONT;
  const typed = (state.ug ?? DEFAULT_PLAY_WORD).slice(0, MAX_WORD);
  const letters = state.activity === "letters";
  return <div className="relax-shell">
    <SiteNav />
    <main className="relax-page">
      <h1 className="sr">Стрессээ тайлах</h1>
      <div className="relax-controls">
      <SoundToggle />
      </div>
      <div className="relax-activities">
      <section className="bubble-section" role="region" id="relax-panel-bubbles" aria-label="Хөөс хагалах" hidden={letters}>
        <BubbleWrap fill />
      </section>
      <section className="relax-letter-section" role="region" id="relax-panel-letters" aria-label="Үсгээр тоглох" hidden={!letters}>
      <div className="relax-editor"><label className="sr" htmlFor="relax-word">Тоглох үг</label>
        <div className="type"><input id="relax-word" value={typed} maxLength={MAX_WORD} spellCheck={false} autoComplete="off"
          onChange={event => {const value = event.currentTarget.value; void navigate({search: previous => ({...previous, ug: value === DEFAULT_PLAY_WORD ? undefined : value}), replace: true, resetScroll: false});}} /></div>
        <PlayFontPicker fonts={fonts} font={font} onChange={slug => void navigate({search: previous => ({...previous, font: slug}), resetScroll: false})} />
        <div className="glyph-zoom relax-zoom">
          <div className="glyph-zoom-label"><label htmlFor={zoomId}>Томруулах</label><output htmlFor={zoomId}>{zoom}%</output></div>
          <input id={zoomId} type="range" min={GLYPH_ZOOM.min} max={GLYPH_ZOOM.max} step={1} value={zoom} aria-valuetext={`${zoom}%`}
            onChange={event => {const value = Number(event.currentTarget.value); void navigate({search: previous => ({...previous, zoom: value === GLYPH_ZOOM.default ? undefined : value}), replace: true, resetScroll: false});}} />
        </div>
      </div>
      {failed && <p className="state" role="alert">Фонтуудыг ачаалж чадсангүй. <button className="pill" type="button" onClick={retry}>Дахин оролдох</button></p>}
      <LetterPlayground text={typed.trim() || DEFAULT_PLAY_WORD} fontFamily={family(font)} weight={font.displayWeight} fontId={font.id} fontSlug={font.slug} zoom={zoom}
        active={letters} vector={state.vector === "on"} vectorTool={state.vectorTool === "nodes" ? "nodes" : "move"}
        onVector={enabled => void navigate({search: previous => ({...previous, vector: enabled ? "on" : undefined, vectorTool: enabled ? "nodes" : undefined}), resetScroll: false})}
        onVectorTool={tool => void navigate({search: previous => ({...previous, vectorTool: tool === "nodes" ? "nodes" : undefined}), resetScroll: false})} />
      </section>
      </div>
    </main>
  </div>;
}
