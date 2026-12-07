import {CATEGORIES, parseList, str} from "./catalog";

import {specimenSearch, type SpecimenSearch} from "./specimen";
import type {VectorTool} from "./vector-engine";

export interface ExplorerSearch extends SpecimenSearch {
  ug?: string;
  font?: string;
  view?: "grid";
  cmp?: string;
  cats?: string;
  q?: string;
  filters?: "on";
  activity?: "letters";
  vector?: "on";
  vectorTool?: Exclude<VectorTool, "move">;
}

export function explorerSearch(s: Record<string, unknown>): ExplorerSearch {
  const raw = str(s.cats);
  const valid = parseList(raw).filter((id) => CATEGORIES.some((c) => c.id === id));
  return {
    ...specimenSearch(s),
    ug: str(s.ug),
    font: str(s.font) || undefined,
    q: str(s.q)?.slice(0, 100) || undefined,
    filters: s.filters === "on" ? "on" : undefined,
    activity: s.activity === "letters" ? "letters" : undefined,
    vector: s.vector === "on" ? "on" : undefined,
    vectorTool: ["nodes", "pen", "bend", "width", "builder", "cut", "eraser", "lasso"].includes(String(s.vectorTool)) ? s.vectorTool as Exclude<VectorTool, "move"> : undefined,
    view: s.view === "grid" ? "grid" : undefined,
    cmp: str(s.cmp),
    cats: raw === undefined || (raw !== "" && !valid.length) ? undefined : valid.join(","),
  };
}
