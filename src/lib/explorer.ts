import {CATEGORIES, parseList, str} from "./catalog";

export interface ExplorerSearch {
  ug?: string;
  font?: string;
  view?: "grid";
  cmp?: string;
  cats?: string;
}

export function explorerSearch(s: Record<string, unknown>): ExplorerSearch {
  const cats = str(s.cats);
  return {
    ug: str(s.ug),
    font: str(s.font),
    view: s.view === "grid" ? "grid" : undefined,
    cmp: str(s.cmp),
    cats: cats === undefined ? undefined : parseList(cats)
      .filter((id) => CATEGORIES.some((c) => c.id === id)).join(","),
  };
}
