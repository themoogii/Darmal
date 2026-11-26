import {createFileRoute, redirect} from "@tanstack/react-router";
import {explorerSearch} from "../lib/explorer";

// Retain old bookmarks; all contact information now lives in the footer.
export const Route = createFileRoute("/contact")({
  validateSearch: explorerSearch,
  beforeLoad: ({search}) => {
    throw redirect({to: "/", search, hash: "holboo", replace: true});
  },
});
