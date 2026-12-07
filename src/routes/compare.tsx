import {createFileRoute, redirect} from "@tanstack/react-router";
import {explorerSearch} from "../lib/explorer";
import {comparisonPicks} from "../lib/workflow";
import {str} from "../lib/catalog";

// Preserve old shared comparison links, including an explicitly empty f.
export const Route = createFileRoute("/compare")({
  validateSearch: raw => ({...explorerSearch(raw), f: str(raw.f)}),
  beforeLoad: ({search}) => {
    const {f, ...state} = search;
    throw redirect({to: "/try", search: {...state, mode: "compare", cmp: comparisonPicks({f, cmp: state.cmp}).join(",") || undefined}, replace: true});
  },
});
