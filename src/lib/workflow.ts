import type {Font} from "../server/types";

/** Explicit f (including empty) wins on comparison links; cmp travels elsewhere. */
export function comparisonPicks(state: {f?: string; cmp?: string}): string[] {
  return [...new Set((state.f ?? state.cmp ?? "").split(",").map((s) => s.trim()).filter(Boolean))];
}

export function togglePick(picks: string[], slug: string): string | undefined {
  const next = picks.includes(slug) ? picks.filter((s) => s !== slug) : [...picks, slug];
  return next.join(",") || undefined;
}

/** Library filters must never substitute a different font in the tester. */
export function selectedFont(fonts: Font[], slug?: string): Font | undefined {
  return slug === undefined ? fonts[0] : fonts.find((font) => font.slug === slug);
}
