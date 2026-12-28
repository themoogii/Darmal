import {CATEGORIES, parseList, str} from "./catalog";

import {specimenSearch, type SpecimenSearch} from "./specimen";
import type {VectorTool} from "./vector-engine";

export interface ExplorerSearch extends SpecimenSearch {
  saved?: "favourites" | "collections";
  collection?: number;
  ug?: string;
  /** The phone's one-font-at-a-time browser on the home page. */
  feed?: "on";
  font?: string;
  view?: "grid";
  cmp?: string;
  cats?: string;
  q?: string;
  filters?: "on";
  activity?: "letters";
  vector?: "on";
  mode?: "compare";
  fixGlyph?: "Ө" | "ө" | "Ү" | "ү";
  vectorTool?: Exclude<VectorTool, "move">;
}

export function explorerSearch(s: Record<string, unknown>): ExplorerSearch {
  const raw = str(s.cats);
  const valid = parseList(raw).filter((id) => CATEGORIES.some((c) => c.id === id));
  return {
    ...specimenSearch(s),
    saved: s.saved === "favourites" || s.saved === "collections" ? s.saved : undefined,
    collection: s.saved === "collections" && Number.isSafeInteger(Number(s.collection)) && Number(s.collection) > 0 ? Number(s.collection) : undefined,
    ug: str(s.ug),
    feed: s.feed === "on" ? "on" : undefined,
    font: str(s.font) || undefined,
    q: str(s.q)?.slice(0, 100) || undefined,
    filters: s.filters === "on" ? "on" : undefined,
    activity: s.activity === "letters" ? "letters" : undefined,
    mode: s.mode === "compare" ? "compare" : undefined,
    fixGlyph: ["Ө", "ө", "Ү", "ү"].includes(String(s.fixGlyph)) ? s.fixGlyph as ExplorerSearch["fixGlyph"] : undefined,
    vector: s.vector === "on" ? "on" : undefined,
    vectorTool: ["nodes", "pen", "bend", "width", "builder", "cut", "eraser", "lasso"].includes(String(s.vectorTool)) ? s.vectorTool as Exclude<VectorTool, "move"> : undefined,
    view: s.view === "grid" ? "grid" : undefined,
    cmp: str(s.cmp),
    cats: raw === undefined || (raw !== "" && !valid.length) ? undefined : valid.join(","),
  };
}
