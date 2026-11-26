import {createServerFn} from "@tanstack/react-start";
import type {Font, FontCategory} from "./types";

// The catalogue. ⛔ Loaded by the browser too — server modules are imported
// INSIDE the handler.
interface FontRow {
  id             : number;
  slug           : string;
  name           : string;
  font_group     : FontCategory;
  weights        : unknown;
  display_weight : number | string;
  license        : string;
  price          : number | string;
  source_url     : string;
}

const weightsOf = (w: unknown): number[] => {
  const list = typeof w === "string" ? JSON.parse(w) : w;
  return Array.isArray(list) ? list.map(Number) : [];
};

export const listFonts = createServerFn({method: "GET"})
  .handler(async (): Promise<Font[]> => {
    const {db} = await import("./db");
    const rows = await db()<FontRow>("fonts").whereNotNull("font_group").orderBy([
      {column: "sort", order: "asc"}, {column: "id", order: "asc"},
    ]);
    return rows.map((r) => ({
      id            : Number(r.id),
      slug          : r.slug,
      name          : r.name,
      category      : r.font_group,
      weights       : weightsOf(r.weights),
      displayWeight : Number(r.display_weight),
      license       : r.license,
      price         : Number(r.price),
      sourceUrl     : r.source_url,
    }));
  });
