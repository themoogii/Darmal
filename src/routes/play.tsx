import {createFileRoute, redirect} from "@tanstack/react-router";
import {SiteNav} from "../components/Site";
import {SoundToggle} from "../components/SoundControls";
import {BubbleWrap} from "../components/BubbleWrap";
import {explorerSearch} from "../lib/explorer";

export const Route = createFileRoute("/play")({
  validateSearch: explorerSearch,
  beforeLoad: ({search}) => {
    if (search.activity === "letters" || search.vector === "on") {
      throw redirect({to: "/fix", search: {...search, activity: undefined, vector: undefined}, replace: true});
    }
  },
  head: () => ({meta: [{title: "Стрессээ тайлах — Дармал (Darmal)"}]}),
  component: Play,
});

function Play() {
  return <div className="relax-shell">
    <SiteNav />
    <main className="relax-page">
      <h1 className="sr">Стрессээ тайлах</h1>
      <div className="relax-controls"><SoundToggle /></div>
      <div className="relax-activities">
        <section className="bubble-section" role="region" id="relax-panel-bubbles" aria-label="Хөөс хагалах"><BubbleWrap fill /></section>
      </div>
    </main>
  </div>;
}
