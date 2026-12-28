import {create, type Font as KitFont, type Glyph as KitGlyph, type FontCollection} from "fontkit";
import {join, view} from "./bytes";
import {addGlyphs, freeze, weightName, type NewGlyph} from "./sfnt";
import {DEFAULT_TUNING, DrawError, barredO, bounds, crossbar, rounded, straightU, svgPath, type Contour, type Glyph, type Pt, type Tuning} from "./shapes";

export {DEFAULT_TUNING, weightName, type Tuning};
export const LETTERS = ["Ө", "ө", "Ү", "ү"] as const;
export type Letter = typeof LETTERS[number];
export const MAX_FILE = 20 * 1024 * 1024;

export interface LoadedFont {bytes: Uint8Array; kit: KitFont; family: string; style: string; missing: Letter[];
  /** Weights to choose from when the file is a variable font. */
  weights: number[];
  /** Whether the font has the rest of the Cyrillic alphabet. */
  cyrillic: boolean;
}
export interface Finished {
  font: Uint8Array; family: string; extension: "ttf" | "otf";
  added: {letter: Letter; path: string; advance: number}[];
  failed: Letter[];
}

/** Messages the page shows as they are. */
export class FontError extends Error {}

async function inflate(bytes: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([bytes as BlobPart]).stream().pipeThrough(new DecompressionStream("deflate"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** WOFF holds the same tables as a TTF, each compressed on its own. */
async function unwoff(woff: Uint8Array): Promise<Uint8Array> {
  const d = view(woff), count = d.getUint16(12), head = new Uint8Array(12 + count * 16), h = view(head);
  const bodies: Uint8Array[] = [];
  h.setUint32(0, d.getUint32(4));h.setUint16(4, count);
  let offset = head.length, budget = MAX_FILE * 4;
  for (let i = 0; i < count; i++) {
    const at = 44 + i * 20, from = d.getUint32(at + 4), packed = d.getUint32(at + 8), size = d.getUint32(at + 12);
    if ((budget -= size) < 0) throw new Error("size");
    const raw = woff.subarray(from, from + packed), table = packed < size ? await inflate(raw) : raw;
    if (table.length !== size) throw new Error("size");
    const body = new Uint8Array(Math.ceil(size / 4) * 4);
    body.set(table);bodies.push(body);
    head.set(woff.subarray(at, at + 4), 12 + i * 16);
    h.setUint32(12 + i * 16 + 4, d.getUint32(at + 16));h.setUint32(12 + i * 16 + 8, offset);h.setUint32(12 + i * 16 + 12, size);
    offset += body.length;
  }
  return join(head, ...bodies);
}

function outline(found: KitGlyph): Glyph {
  const contours: Contour[] = [];
  let start: Pt = [0, 0], pen: Pt = [0, 0], contour: Contour = [];
  const close = () => {
    if (pen[0] !== start[0] || pen[1] !== start[1]) contour.push([pen, start]);
    if (contour.length) contours.push(contour);
    contour = [];
  };
  for (const {command, args} of found.path.commands) {
    const points: Pt[] = [];
    for (let i = 0; i < args.length; i += 2) points.push([args[i], args[i + 1]]);
    if (command === "moveTo") {if (contour.length) close();start = pen = points[0];}
    else if (command === "closePath") {close();pen = start;}
    else {contour.push([pen, ...points]);pen = points[points.length - 1];}
  }
  if (contour.length) close();
  return {contours, advance: Math.round(found.advanceWidth)};
}

function glyphOf(kit: KitFont, ...codes: number[]): {glyph: Glyph; id: number} | null {
  for (const code of codes) {
    if (!kit.hasGlyphForCodePoint(code)) continue;
    const found = kit.glyphForCodePoint(code), glyph = outline(found);
    if (glyph.contours.length) return {glyph, id: found.id};
  }
  return null;
}

const UNREADABLE = "Файлыг уншиж чадсангүй. TTF, OTF, WOFF эсвэл WOFF2 фонт оруулна уу.";

export async function loadFont(file: Uint8Array): Promise<LoadedFont> {
  if (file.length > MAX_FILE) throw new FontError("Файл 20 МБ-аас том байна.");
  // Tables are read on demand, so a damaged file can fail at any of these steps.
  try {return await read(file);}
  catch (error) {throw error instanceof FontError ? error : new FontError(UNREADABLE);}
}

async function read(file: Uint8Array): Promise<LoadedFont> {
  const signature = String.fromCharCode(...file.subarray(0, 4));
  const bytes = signature === "wOFF" ? await unwoff(file)
    : signature === "wOF2" ? await (await import("woff2-encoder")).decompress(file) : file;
  const kit = create(bytes as Buffer) as KitFont | FontCollection;
  if ("fonts" in kit) throw new FontError("Энэ файлд хэд хэдэн фонт байна (TTC). Нэг фонтын файл оруулна уу.");
  if (!kit.hasGlyphForCodePoint(0x41E) && !kit.hasGlyphForCodePoint(0x4F)) throw new FontError("Энэ фонтод О үсэг алга, тиймээс Ө зурах боломжгүй.");
  return {
    bytes, kit, family: familyOf(kit), style: kit.subfamilyName ?? "",
    missing: LETTERS.filter(letter => !kit.hasGlyphForCodePoint(letter.codePointAt(0)!)),
    weights: weightsOf(kit), cyrillic: ALPHABET.every(letter => kit.hasGlyphForCodePoint(letter.codePointAt(0)!)),
  };
}

const ALPHABET = [..."АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯабвгдеёжзийклмнопрстуфхцчшщъыьэюя"];

/** The family without its weight; the types leave out fontkit's name table. */
function familyOf(kit: KitFont): string {
  const {name} = kit as KitFont & {name?: {records?: {preferredFamily?: Record<string, string>}}};
  return name?.records?.preferredFamily?.en ?? kit.familyName ?? "Font";
}

function weightsOf(kit: KitFont): number[] {
  const axes = kit.variationAxes ?? {}, axis = axes.wght;
  if (!axis) return Object.keys(axes).length ? [400] : [];
  const steps = [100, 200, 300, 400, 500, 600, 700, 800, 900].filter(w => w >= axis.min && w <= axis.max);
  return steps.length ? steps : [Math.round(axis.default)];
}

/** One weight of a variable font, ready for finishFont. */
export async function atWeight(loaded: LoadedFont, weight: number): Promise<LoadedFont> {
  const {kit, bytes, family} = loaded, axis = (kit.variationAxes ?? {}).wght;
  const varied = kit.getVariation(axis ? {wght: weight} : {});
  const glyphs = Array.from({length: kit.numGlyphs}, (_, id) => outline(varied.getGlyph(id)));
  return loadFont(freeze(bytes, glyphs, weight, family, (kit.italicAngle ?? 0) !== 0));
}

export function finishFont({bytes, kit, missing}: LoadedFont, tuning: Tuning = DEFAULT_TUNING): Finished {
  const get = (...letters: string[]) => glyphOf(kit, ...letters.map(l => l.codePointAt(0)!));
  const capBar = crossbar(get("Н", "H")?.glyph ?? null, "bar"), smallBar = crossbar(get("н")?.glyph ?? null, "bar") ?? crossbar(get("е", "e")?.glyph ?? null, "e");
  const fallback = kit.unitsPerEm * .07;
  const draw: Record<Letter, () => {glyph: Glyph; like: number}> = {
    "Ө": () => {const o = get("О", "O");if (!o) throw new DrawError("О");return {glyph: barredO(o.glyph, capBar ?? smallBar ?? fallback, tuning), like: o.id};},
    "ө": () => {const o = get("о", "o");if (!o) throw new DrawError("о");return {glyph: barredO(o.glyph, smallBar ?? capBar ?? fallback, tuning), like: o.id};},
    // Ү is the Latin Y, letter for letter.
    "Ү": () => {const y = get("Y", "Υ");if (!y) throw new DrawError("Y");return {glyph: y.glyph, like: y.id};},
    "ү": () => {const v = get("v", "ν"), p = get("р", "p");if (!v || !p) throw new DrawError("v");
      // All-capitals fonts keep capitals in the lowercase slots; there ү is Ү too.
      const y = get("Y", "Υ");
      if (y && bounds(v.glyph.contours).top > bounds(y.glyph.contours).top * .95) return {glyph: y.glyph, like: y.id};
      return {glyph: straightU(v.glyph, p.glyph, kit.italicAngle ?? 0, tuning), like: v.id};},
  };
  const glyphs: (NewGlyph & {letter: Letter})[] = [], failed: Letter[] = [];
  for (const letter of missing) {
    try {glyphs.push({letter, code: letter.codePointAt(0)!, ...draw[letter]()});}
    catch (error) {if (!(error instanceof DrawError)) throw error;failed.push(letter);}
  }
  if (!glyphs.length) throw new FontError("Энэ фонтын үсгийн хэлбэрээс Ө, Ү-г автоматаар зурж чадсангүй.");
  const characters = new Map(kit.characterSet.map(code => [code, kit.glyphForCodePoint(code).id]));
  const {font, family, truetype} = addGlyphs(bytes, glyphs, characters);
  return {font, family, extension: truetype ? "ttf" : "otf", failed,
    added: glyphs.map(g => ({letter: g.letter, advance: g.glyph.advance, path: svgPath(rounded(g.glyph.contours))}))};
}
