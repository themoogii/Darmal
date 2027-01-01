/** One family is one request, so this caps a family, not a whole import. */
export const BULK_FILE_LIMIT = 40;
export const BULK_BYTE_LIMIT = 100 * 1024 * 1024;
/** Files one import can pick: a whole folder of fonts. */
export const BULK_PICK_LIMIT = 5000;
export interface DetectedFont {
  familyName: string;
  style: "normal" | "italic";
  styleName: string;
  weights: number[];
  displayWeight: number;
  hash: string;
  maker: string;
  commercial: boolean;
  mongolian: boolean;
}
export type Inspected = {meta: DetectedFont} | {error: string};
export const importKey = (name: string) => name.normalize("NFKC").trim().toLocaleLowerCase("en-US");
export function faceConflict(a: Pick<DetectedFont, "style" | "weights">, b: Pick<DetectedFont, "style" | "weights">) {
  return a.style === b.style && a.weights.some(w => b.weights.includes(w));
}

/** Who made a font, from its own manufacturer or copyright text. */
export function fontMaker(manufacturer: string, copyright: string) {
  const clean = (text: string) => text.replace(/[\x00-\x1f]/g, " ").replace(/©|\(c\)|\bcopyright\b|all rights reserved|\b(19|20)\d\d\b/gi, " ")
    .replace(/\s+/g, " ").replace(/^[\s.,;:–-]+|[\s.,;:–-]+$/g, "").replace(/^by\s+/i, "").slice(0, 60).trim();
  return clean(manufacturer) || clean(copyright) || "Unknown maker";
}
/** Large foundries sell their fonts, so these start unticked. */
export const isCommercialMaker = (text: string) =>
  /microsoft|monotype|adobe|apple (inc|computer)|hoefler|linotype|bitstream|ascender|agfa|international typeface|\bitc\b|paratype|paragraph/i.test(text);

/** Replaces every match of `find`, ignoring case; a name that would be empty or too long stays. */
export function renamed(name: string, find: string, replace: string): string {
  if (!find.trim()) return name;
  const pattern = new RegExp(find.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "giu");
  const next = name.replace(pattern, () => replace).replace(/\s+/g, " ").trim();
  return next && next.length <= 120 ? next : name;
}

/** Splits files into requests that stay under both limits, in order. */
export function inBatches<T extends {size: number}>(items: T[], maxFiles: number, maxBytes: number): T[][] {
  const batches: T[][] = [];
  let bytes = 0;
  for (const item of items) {
    const last = batches.at(-1);
    if (last && last.length < maxFiles && bytes + item.size <= maxBytes) {last.push(item);bytes += item.size;}
    else {batches.push([item]);bytes = item.size;}
  }
  return batches;
}
/** Runs jobs a few at a time; `stopped` ends it after the running ones. */
export async function inParallel<T>(items: T[], workers: number, run: (item: T) => Promise<void>, stopped = () => false) {
  const queue = [...items];
  await Promise.all(Array.from({length: workers}, async () => {
    while (queue.length && !stopped()) await run(queue.shift()!);
  }));
}
