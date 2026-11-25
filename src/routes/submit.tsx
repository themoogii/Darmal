import {createFileRoute}   from "@tanstack/react-router";
import SubmitPage          from "../pages/SubmitPage";
import {SiteFoot, SiteNav} from "../components/Site";

import {explorerSearch} from "../lib/explorer";

// Фонт илгээх: a designer sends their own font in to be checked.
export const Route = createFileRoute("/submit")({
  validateSearch: explorerSearch,
  head: () => ({meta: [{title: "Фонт илгээх — Дармал (Darmal)"}]}),
  component: () => (
    <>
      <SiteNav />
      <SubmitPage />
      <SiteFoot />
    </>
  ),
});
