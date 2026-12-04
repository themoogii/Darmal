import {createFileRoute} from "@tanstack/react-router";
import {SiteFoot, SiteNav} from "../components/Site";
import {ProximityTitle} from "../components/ProximityTitle";
import {LetterPlayground} from "../components/LetterPlayground";
import {BubbleWrap} from "../components/BubbleWrap";
import {usePhoneLayout} from "../lib/phone-layout";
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
  const phone = usePhoneLayout();
  const {fonts} = useFonts();
  const font = fonts.find(font => font.slug === state.font) ?? fonts[0] ?? FALLBACK_FONT;
  const typed = (state.ug ?? DEFAULT_PLAY_WORD).slice(0, MAX_WORD);
  const letters = state.activity === "letters";
  const selectActivity = (next: boolean, focus = false) => {
    const id = next ? "relax-tab-letters" : "relax-tab-bubbles";
    if (next === letters) {if (focus) document.getElementById(id)?.focus(); return;}
    void navigate({search: previous => ({...previous, activity: next ? "letters" : undefined}), resetScroll: false})
      .then(() => {if (focus) document.getElementById(id)?.focus();});
  };
  return <>
    <SiteNav />
    <main className="wrap relax-page">
      <div className="relax-heading"><ProximityTitle as="h1">Стрессээ тайлах</ProximityTitle>
        <p>Түр завсарла. Тоглоод үз.</p></div>
      <div className="relax-tabs" role="tablist" aria-label="Тоглоом сонгох" onKeyDown={event => {
        const next = event.key === "Home" ? false : event.key === "End" ? true : ["ArrowLeft", "ArrowRight"].includes(event.key) ? !letters : undefined;
        if (next !== undefined) {event.preventDefault(); selectActivity(next, true);}
      }}>
        <button type="button" className="sample-choice" role="tab" id="relax-tab-bubbles" aria-selected={!letters}
          aria-controls="relax-panel-bubbles" tabIndex={letters ? -1 : 0} onClick={() => selectActivity(false)}>Хөөс хагалах</button>
        <button type="button" className="sample-choice" role="tab" id="relax-tab-letters" aria-selected={letters}
          aria-controls="relax-panel-letters" tabIndex={letters ? 0 : -1} onClick={() => selectActivity(true)}>Үсгээр тоглох</button>
      </div>
      <div className="relax-activities">
      <section className="bubble-section" role="tabpanel" id="relax-panel-bubbles" aria-labelledby="relax-tab-bubbles" hidden={letters}>
        <p className="relax-panel-hint">Дарж эсвэл шударч хагална.</p>
        <BubbleWrap key={phone ? "phone" : "wide"} cols={phone ? 4 : 6} />
      </section>
      <section className="relax-letter-section" role="tabpanel" id="relax-panel-letters" aria-labelledby="relax-tab-letters" hidden={!letters}>
      <div className="relax-editor"><label className="sr" htmlFor="relax-word">Тоглох үг</label>
        <div className="type"><input id="relax-word" value={typed} maxLength={MAX_WORD} spellCheck={false} autoComplete="off"
          onChange={event => {const value = event.currentTarget.value; void navigate({search: previous => ({...previous, ug: value === DEFAULT_PLAY_WORD ? undefined : value}), replace: true, resetScroll: false});}} /></div>
        <span className="relax-family">{font.name}</span>
      </div>
      <LetterPlayground text={typed.trim() || DEFAULT_PLAY_WORD} fontFamily={family(font)} weight={font.displayWeight} />
      </section>
      </div>
    </main>
    <SiteFoot />
  </>;
}
