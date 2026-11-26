import {createFileRoute} from "@tanstack/react-router";
import HomePage from "../pages/HomePage";
import {explorerSearch} from "../lib/explorer";

export const Route = createFileRoute("/")({
  validateSearch: explorerSearch,
  head: () => ({meta: [{title: "Дармал (Darmal) — Монгол дизайнерын фонтын сан"}]}),
  component: () => <HomePage state={Route.useSearch()} />,
});
