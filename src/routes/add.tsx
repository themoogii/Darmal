import {createFileRoute} from "@tanstack/react-router";
import AddLettersPage from "../pages/AddLettersPage";
import {explorerSearch} from "../lib/explorer";

export const Route = createFileRoute("/add")({
  validateSearch: explorerSearch,
  head: () => ({meta: [{title: "Фонтод Ө, Ү нэмэх — Дармал (Darmal)"}]}),
  component: AddLettersPage,
});
