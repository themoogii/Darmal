import {createFileRoute} from "@tanstack/react-router";
import {SiteNav, SiteFoot} from "../components/Site";
import {LicenseSection} from "../components/LicenseSection";
import {explorerSearch} from "../lib/explorer";

export const Route = createFileRoute("/license")({
  validateSearch: explorerSearch,
  head: () => ({meta: [{title: "Лиценз — Дармал (Darmal)"}]}),
  component: () => (
    <>
      <SiteNav />
      <main><LicenseSection page /></main>
      <SiteFoot />
    </>
  ),
});
