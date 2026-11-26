import {ProximityTitle} from "../components/ProximityTitle";
import {createFileRoute} from "@tanstack/react-router";
import {ContactDetails, SiteNav, SiteFoot} from "../components/Site";
import {explorerSearch} from "../lib/explorer";

export const Route = createFileRoute("/contact")({
  validateSearch: explorerSearch,
  head: () => ({meta: [{title: "Холбоо барих — Дармал (Darmal)"}]}),
  component: () => (
    <>
      <SiteNav />
      <main>
        <div className="wrap page-head">
          <ProximityTitle as="h1" className="h2">Холбоо барих</ProximityTitle>
          <p className="lede">Фонт болон лицензийн асуултаар холбогдоорой.</p>
        </div>
        <div className="wrap">
          <div className="foot contact-grid"><ContactDetails /></div>
        </div>
      </main>
      <SiteFoot hideContact />
    </>
  ),
});
