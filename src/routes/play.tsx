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
  return <>
    <SiteNav />
    <main className="wrap relax-page">
      <div className="relax-heading"><ProximityTitle as="h1">Стрессээ тайлах</ProximityTitle>
        <p>Түр завсарла. Тоглоод үз.</p></div>
      <div className="relax-activities">
      <section className="bubble-section" aria-labelledby="bubble-heading">
        <div className="relax-activity-heading"><h2 id="bubble-heading">Хөөс хагалах</h2><p>Дарж эсвэл шударч хагална.</p></div>
        <BubbleWrap key={phone ? "phone" : "wide"} cols={phone ? 4 : 6} />
      </section>
      <section className="relax-letter-section" aria-labelledby="letters-heading">
      <div className="relax-activity-heading"><h2 id="letters-heading">Үсгээр тоглох</h2></div>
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
