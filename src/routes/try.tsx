import {createFileRoute} from "@tanstack/react-router";
import ExplorerPage from "../pages/ExplorerPage";
import {explorerSearch, type ExplorerSearch} from "../lib/explorer";

export const Route = createFileRoute("/try")({
  validateSearch: explorerSearch,
  head: () => ({meta: [{title: "Үгээр турших — Дармал (Darmal)"}]}),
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
  return <ExplorerPage s={s} onChange={set} mode="try" />;
}
