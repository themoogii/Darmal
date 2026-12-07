import {createFileRoute} from "@tanstack/react-router";
import {SiteNav, SiteFoot} from "../components/Site";
import ComparePage from "../pages/ComparePage";
import TesterPage from "../pages/TesterPage";
import {explorerSearch, type ExplorerSearch} from "../lib/explorer";

export const Route = createFileRoute("/try")({
  validateSearch: explorerSearch,
  head: () => ({meta: [{title: "Турших — Дармал (Darmal)"}]}),
  component: Page,
});

function Page() {
  const s = Route.useSearch();
  const navigate = Route.useNavigate();
  const set = (patch: ExplorerSearch, replace = false) => void navigate({
    search: (prev) => ({...prev, ...patch}),
    replace,
    resetScroll: false,
  });
  return <>
    <SiteNav />
    <main>
      <div className="wrap try-heading">
        <h1 className="h2">Турших</h1>
        <div className="setting-options" role="group" aria-label="Турших хэлбэр">
          <button className="setting-choice" type="button" aria-pressed={!s.mode} onClick={() => set({mode: undefined})}>Нэг фонт</button>
          <button className="setting-choice" type="button" aria-pressed={s.mode === "compare"} onClick={() => set({mode: "compare"})}>Харьцуулах{s.cmp ? ` · ${s.cmp.split(",").filter(Boolean).length}` : ""}</button>
        </div>
      </div>
      {s.mode === "compare" ? <ComparePage s={s} onChange={set} /> : <TesterPage s={s} onChange={set} />}
    </main>
    <SiteFoot />
  </>;
}
