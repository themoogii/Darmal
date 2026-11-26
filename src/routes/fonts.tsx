import {createFileRoute} from "@tanstack/react-router";
import LibraryPage from "../pages/LibraryPage";
import {explorerSearch, type ExplorerSearch} from "../lib/explorer";

export const Route = createFileRoute("/fonts")({
  validateSearch: explorerSearch,
  head: () => ({meta: [{title: "Фонтын сан — Дармал (Darmal)"}]}),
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
  return <LibraryPage s={s} onChange={set} />;
}
