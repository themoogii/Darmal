import {createFileRoute}   from "@tanstack/react-router";
import SubmitPage          from "../pages/SubmitPage";
import {SiteFoot, SiteNav} from "../components/Site";

// Фонт илгээх: a designer sends their own font in to be checked.
export const Route = createFileRoute("/submit")({
  component: () => (
    <>
      <SiteNav />
      <SubmitPage />
      <SiteFoot />
    </>
  ),
});
