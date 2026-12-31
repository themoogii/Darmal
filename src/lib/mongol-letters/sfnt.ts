import {Bytes, join, view} from "./bytes";
import {growCff} from "./cff";
import {bounds, rounded, toQuadratics, type Glyph, type Pt} from "./shapes";

/** Adds glyphs to a TrueType or OpenType font. Tables that do not know about
 *  glyph counts (kerning, features, hinting programs) keep their bytes. */
export interface NewGlyph {code: number; glyph: Glyph; like: number}
export type Tables = Map<string, Uint8Array>;

export function readTables(font: Uint8Array): {flavor: number; tables: Tables} {
  const d = view(font), tables: Tables = new Map();
  for (let i = 0; i < d.getUint16(4); i++) {
    const at = 12 + i * 16, tag = String.fromCharCode(...font.subarray(at, at + 4)), offset = d.getUint32(at + 8);
    if (offset + d.getUint32(at + 12) > font.length) throw new Error("damaged");
    tables.set(tag, font.slice(offset, offset + d.getUint32(at + 12)));
  }
  return {flavor: d.getUint32(0), tables};
}

export function writeTables(flavor: number, tables: Tables): Uint8Array {
  const sum = (bytes: Uint8Array) => {let total = 0;for (let i = 0; i < bytes.length; i += 4) total = (total + ((bytes[i] << 24 | (bytes[i + 1] ?? 0) << 16 | (bytes[i + 2] ?? 0) << 8 | (bytes[i + 3] ?? 0)) >>> 0)) >>> 0;return total;};
  const tags = [...tables.keys()].sort((a, b) => a < b ? -1 : 1), power = Math.floor(Math.log2(tags.length));
  view(tables.get("head")!).setUint32(8, 0);
  const head = new Bytes().u32(flavor).u16(tags.length, 16 << power, power, tags.length * 16 - (16 << power));
  let offset = 12 + tags.length * 16;
  const bodies = tags.map(tag => {
    const table = tables.get(tag)!, body = new Uint8Array(Math.ceil(table.length / 4) * 4);
    body.set(table);
    head.text(tag).u32(sum(table), offset, table.length);
    offset += body.length;
    return body;
  });
  const font = join(head.done(), ...bodies);
  const headAt = 12 + tags.length * 16 + bodies.slice(0, tags.indexOf("head")).reduce((n, b) => n + b.length, 0);
  view(font).setUint32(headAt + 8, (0xB1B0AFBA - sum(font)) >>> 0);
  return font;
}

function glyfRecord(glyph: Glyph, overlaps = false): {bytes: Uint8Array; points: number; contours: number} {
  const outlines = rounded(glyph.contours.map(c => c.flatMap(toQuadratics)));
  if (!outlines.length) throw new Error("empty glyph");
  const flags: number[] = [], xs: number[] = [], ys: number[] = [], ends: number[] = [];
  let pen: Pt = [0, 0];
  const point = (p: Pt, on: boolean) => {flags.push(on ? 1 : 0);xs.push(p[0] - pen[0]);ys.push(p[1] - pen[1]);pen = p;};
  for (const contour of outlines) {
    for (const seg of contour) {point(seg[0], true);if (seg.length === 3) point(seg[1], false);}
    ends.push(flags.length - 1);
  }
  if (overlaps) flags[0] |= 0x40;
  const box = bounds(outlines);
  const bytes = new Bytes().u16(outlines.length, Math.floor(box.left), Math.floor(box.bottom), Math.ceil(box.right), Math.ceil(box.top))
    .u16(...ends).u16(0).u8(...flags).u16(...xs).u16(...ys).pad(4).done();
  return {bytes, points: flags.length, contours: outlines.length};
}

function growCmap(cmap: Uint8Array, map: Map<number, number>): Uint8Array {
  const d = view(cmap), kept: {platform: number; encoding: number; bytes: Uint8Array}[] = [];
  for (let i = 0; i < d.getUint16(2); i++) {
    const platform = d.getUint16(4 + i * 8), encoding = d.getUint16(6 + i * 8), at = d.getUint32(8 + i * 8), format = d.getUint16(at);
    // Mac Roman and variation-selector subtables hold nothing we add to.
    if (platform === 1 && format < 8) kept.push({platform, encoding, bytes: cmap.slice(at, at + d.getUint16(at + 2))});
    if (platform === 0 && format === 14) kept.push({platform, encoding, bytes: cmap.slice(at, at + d.getUint32(at + 2))});
  }
  const codes = [...map.keys()].sort((a, b) => a - b);
  const groups: [number, number, number][] = [];
  for (const code of codes) {
    const last = groups[groups.length - 1], id = map.get(code)!;
    if (last && code === last[1] + 1 && id === last[2] + code - last[0] && code !== 0x10000) last[1] = code;
    else groups.push([code, code, id]);
  }
  const small = groups.filter(g => g[1] < 0xFFFF);
  const segments = [...small, [0xFFFF, 0xFFFF, 0] as [number, number, number]], n = segments.length, power = Math.floor(Math.log2(n));
  const four = new Bytes().u16(4, 16 + n * 8, 0, n * 2, 2 << power, power, n * 2 - (2 << power))
    .u16(...segments.map(s => s[1])).u16(0).u16(...segments.map(s => s[0]))
    .u16(...segments.map(s => s[0] === 0xFFFF ? 1 : s[2] - s[0])).u16(...segments.map(() => 0)).done();
  if (16 + n * 8 <= 0xFFFF) for (const [platform, encoding] of [[0, 3], [3, 1]]) kept.push({platform, encoding, bytes: four});
  if (codes[codes.length - 1] > 0xFFFF || 16 + n * 8 > 0xFFFF) {
    const twelve = new Bytes().u16(12, 0).u32(16 + groups.length * 12, 0, groups.length, ...groups.flat()).done();
    for (const [platform, encoding] of [[0, 4], [3, 10]]) kept.push({platform, encoding, bytes: twelve});
  }
  kept.sort((a, b) => a.platform - b.platform || a.encoding - b.encoding);
  const head = new Bytes().u16(0, kept.length), bodies: Uint8Array[] = [], placed = new Map<Uint8Array, number>();
  let at = 4 + kept.length * 8;
  for (const {platform, encoding, bytes} of kept) {
    if (!placed.has(bytes)) {
      const body = new Uint8Array(Math.ceil(bytes.length / 4) * 4);
      body.set(bytes);placed.set(bytes, at);at += body.length;bodies.push(body);
    }
    head.u16(platform, encoding).u32(placed.get(bytes)!);
  }
  return join(head.done(), ...bodies);
}

function growPost(post: Uint8Array, names: string[], truetype: boolean): Uint8Array {
  const d = view(post);
  if (d.getUint32(0) !== 0x20000 || !truetype) {
    const out = post.slice(0, 32);
    view(out).setUint32(0, 0x30000); // no glyph names; every system reads the character map instead
    return out;
  }
  const count = d.getUint16(32), indexes = Array.from({length: count}, (_, i) => d.getUint16(34 + i * 2));
  const strings = post.subarray(34 + count * 2);
  let known = 0;
  for (let i = 0; i < strings.length; i += strings[i] + 1) known++;
  const out = new Bytes().add(post.subarray(0, 32)).u16(count + names.length, ...indexes, ...names.map((_, i) => 258 + known + i)).add(strings);
  for (const name of names) out.u8(name.length).text(name);
  return out.done();
}

/** The family gets " MN" so the new font can sit beside the original. */
export function renamed(name: Uint8Array): {table: Uint8Array; family: string; postscript: string} {
  const d = view(name), count = d.getUint16(2), storage = d.getUint16(4);
  const records = Array.from({length: count}, (_, i) => {
    const at = 6 + i * 12, [platform, encoding, language, id, length, offset] = [0, 2, 4, 6, 8, 10].map(k => d.getUint16(at + k));
    const raw = name.slice(storage + offset, storage + offset + length), wide = platform !== 1;
    const text = wide ? Array.from({length: raw.length >> 1}, (_, k) => String.fromCharCode(raw[k * 2] << 8 | raw[k * 2 + 1])).join("") : String.fromCharCode(...raw);
    return {platform, encoding, language, id, raw, wide, text};
  });
  const pick = (id: number) => (records.find(r => r.id === id && r.platform === 3 && r.language === 0x409) ?? records.find(r => r.id === id))?.text;
  const family = pick(16) ?? pick(1) ?? "Font", old = pick(6) ?? family.replace(/[^\w-]/g, "");
  const dash = old.indexOf("-"), done = / MN$/.test(family);
  const postscript = done ? old : (dash < 0 ? `${old}MN` : `${old.slice(0, dash)}MN${old.slice(dash)}`).slice(0, 63);
  const bodies = new Bytes(), table = new Bytes();
  // Language-tag records (format 1) point into the old storage; plain records are enough.
  const list = records.filter(r => r.language < 0x8000);
  table.u16(0, list.length, 6 + list.length * 12);
  for (const r of list) {
    let text = r.text;
    if (done) text = r.text; // opened again after an earlier save: the name is already ours
    else if (r.id === 1 || r.id === 16 || r.id === 21) text = /\bMN$/.test(text) ? text : `${text} MN`;
    else if (r.id === 4 || r.id === 18) text = text.startsWith(family) ? `${family} MN${text.slice(family.length)}` : `${text} MN`;
    else if (r.id === 3) text = `${text};MN`;
    else if (r.id === 6) text = postscript;
    const bytes = text === r.text ? r.raw : new Bytes()[r.wide ? "u16" : "u8"](...Array.from({length: text.length}, (_, k) => text.charCodeAt(k))).done();
    table.u16(r.platform, r.encoding, r.language, r.id, bytes.length, bodies.length);
    bodies.add(bytes);
  }
  return {table: join(table.done(), bodies.done()), family: done ? family : `${family} MN`, postscript};
}

/** Points at variation data by offset; zero means there is none. */
function dropVariationOffsets(tables: Tables) {
  for (const [tag, minor, at] of [["GDEF", 3, 14], ["GSUB", 1, 10], ["GPOS", 1, 10], ["BASE", 1, 8]] as const) {
    const table = tables.get(tag);
    if (table && view(table).getUint16(2) >= minor && table.length >= at + 4) view(table).setUint32(at, 0);
  }
}

const VARIATION = ["fvar", "gvar", "avar", "cvar", "HVAR", "VVAR", "MVAR", "STAT", "CFF2"];
/** Per-glyph caches and signatures that a changed font must not keep. */
const STALE = ["hdmx", "LTSH", "VDMX", "DSIG", "PCLT"];

const WEIGHTS: Record<number, string> = {100: "Thin", 200: "ExtraLight", 300: "Light", 400: "Regular", 500: "Medium", 600: "SemiBold", 700: "Bold", 800: "ExtraBold", 900: "Black"};
export const weightName = (weight: number) => WEIGHTS[weight] ?? String(weight);

/** One weight of a variable font as an ordinary font. `glyphs` are its outlines at that weight. */
export function freeze(source: Uint8Array, glyphs: Glyph[], weight: number, family: string, italic: boolean): Uint8Array {
  const {tables} = readTables(source);
  dropVariationOffsets(tables);
  // Hinting programs were written for the default weight.
  for (const tag of [...VARIATION, ...STALE, "fpgm", "prep", "cvt ", "gasp", "VORG"]) tables.delete(tag);
  const records = glyphs.map(g => {try {return glyfRecord(g, true);} catch {return {bytes: new Uint8Array(), points: 0, contours: 0};}});
  let end = 0;
  tables.set("loca", new Bytes().u32(0, ...records.map(r => end += r.bytes.length)).done());
  tables.set("glyf", join(...records.map(r => r.bytes)));
  const most = (pick: (r: typeof records[number]) => number) => records.reduce((n, r) => Math.max(n, pick(r)), 0);
  tables.set("maxp", new Bytes().u32(0x10000).u16(glyphs.length, most(r => r.points), most(r => r.contours), 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0).done());
  const lefts = glyphs.map(g => {const c = rounded(g.contours);return c.length ? Math.floor(bounds(c).left) : 0;});
  tables.set("hmtx", new Bytes().u16(...glyphs.flatMap((g, i) => [Math.max(0, Math.round(g.advance)), lefts[i]])).done());
  view(tables.get("hhea")!).setUint16(34, glyphs.length);

  const bold = weight === 700, plain = weight === 400 || bold, slant = italic ? " Italic" : "", style = weightName(weight);
  const head = view(tables.get("head")!);
  head.setUint16(50, 1);head.setUint16(44, (bold ? 1 : 0) | (italic ? 2 : 0));
  const os2 = tables.get("OS/2");
  if (os2) {
    const d = view(os2), use = d.getUint16(62) & ~0x61;
    d.setUint16(4, weight);d.setUint16(62, use | (bold ? 32 : 0) | (italic ? 1 : 0) | (!bold && !italic ? 64 : 0));
  }
  const full = `${style}${slant}`.replace(/^Regular Italic$/, "Italic"), ps = `${family.replace(/[^A-Za-z0-9]/g, "")}-${full.replace(/ /g, "")}`;
  const own: [number, string][] = [[1, plain ? family : `${family} ${style}`], [2, plain ? full : italic ? "Italic" : "Regular"], [3, `${ps};${weight}`],
    [4, `${family} ${full}`], [6, ps], ...(plain ? [] : [[16, family], [17, full]] as [number, string][])];
  // Copyright, licence and designer lines stay; names of axes and instances go.
  const name = tables.get("name")!, n = view(name), kept: [number, string][] = [];
  for (let i = 0; i < n.getUint16(2); i++) {
    const at = 6 + i * 12, id = n.getUint16(at + 6), start = n.getUint16(4) + n.getUint16(at + 10);
    if (n.getUint16(at) === 3 && n.getUint16(at + 4) === 0x409 && [0, 5, 7, 8, 9, 10, 11, 12, 13, 14].includes(id))
      kept.push([id, Array.from({length: n.getUint16(at + 8) >> 1}, (_, k) => String.fromCharCode(n.getUint16(start + k * 2))).join("")]);
  }
  const list = [...own, ...kept].sort((a, b) => a[0] - b[0]), rows = new Bytes().u16(0, list.length, 6 + list.length * 12), text = new Bytes();
  for (const [id, value] of list) {
    rows.u16(3, 1, 0x409, id, value.length * 2, text.length);
    text.u16(...Array.from({length: value.length}, (_, k) => value.charCodeAt(k)));
  }
  tables.set("name", join(rows.done(), text.done()));
  return writeTables(0x10000, tables);
}

export function addGlyphs(source: Uint8Array, added: NewGlyph[], characters: Map<number, number>): {font: Uint8Array; family: string; truetype: boolean} {
  const {flavor, tables} = readTables(source), truetype = tables.has("glyf");
  if (!truetype && !tables.has("CFF ")) throw new Error("outlines");
  dropVariationOffsets(tables);
  for (const tag of [...VARIATION, ...STALE]) tables.delete(tag);
  const count = view(tables.get("maxp")!).getUint16(4), total = count + added.length;
  if (total > 0xFFFF) throw new Error("full");
  const names = added.map(g => `uni${g.code.toString(16).toUpperCase().padStart(4, "0")}`);
  const name = renamed(tables.get("name")!);
  tables.set("name", name.table);
  const head = view(tables.get("head")!), maxp = view(tables.get("maxp")!);

  if (truetype) {
    const loca = view(tables.get("loca")!), long = head.getUint16(50) === 1, glyf = tables.get("glyf")!;
    const offsets = Array.from({length: count + 1}, (_, i) => long ? loca.getUint32(i * 4) : loca.getUint16(i * 2) * 2);
    const records = added.map(g => glyfRecord(g.glyph));
    const old = new Uint8Array(Math.ceil(glyf.length / 4) * 4);
    old.set(glyf);
    let end = old.length;
    offsets[count] = Math.min(offsets[count], end);
    const list = new Bytes().u32(...offsets.slice(0, count), end);
    // The last old glyph runs up to the first new one; the padding between is ignored.
    for (const r of records) list.u32(end += r.bytes.length);
    tables.set("glyf", join(old, ...records.map(r => r.bytes)));
    tables.set("loca", list.done());
    head.setUint16(50, 1);
    maxp.setUint16(6, Math.max(maxp.getUint16(6), ...records.map(r => r.points)));
    maxp.setUint16(8, Math.max(maxp.getUint16(8), ...records.map(r => r.contours)));
  } else tables.set("CFF ", growCff(tables.get("CFF ")!, added.map((g, i) => ({glyph: g.glyph, name: names[i], like: g.like})), name.postscript));
  maxp.setUint16(4, total);

  for (const [metrics, header] of [["hmtx", "hhea"], ["vmtx", "vhea"]]) {
    const table = tables.get(metrics), info = tables.get(header);
    if (!table || !info) continue;
    const d = view(table), long = view(info).getUint16(34), out = new Bytes();
    const record = (i: number): [number, number] => i < long ? [d.getUint16(i * 4), d.getUint16(i * 4 + 2)] : [d.getUint16((long - 1) * 4), d.getUint16(long * 4 + (i - long) * 2)];
    for (let i = 0; i < count; i++) out.u16(...record(i));
    for (const g of added) out.u16(...(metrics === "hmtx" ? [Math.round(g.glyph.advance), Math.floor(bounds(rounded(g.glyph.contours)).left)] : record(g.like)));
    tables.set(metrics, out.done());
    view(info).setUint16(34, total);
  }

  const map = new Map(characters);
  added.forEach((g, i) => map.set(g.code, count + i));
  tables.set("cmap", growCmap(tables.get("cmap")!, map));
  if (tables.has("post")) tables.set("post", growPost(tables.get("post")!, names, truetype));
  const os2 = tables.get("OS/2");
  if (os2 && os2.length >= 68) {
    const d = view(os2);
    d.setUint32(42, d.getUint32(42) | 1 << 9); // the font now has Cyrillic
    d.setUint16(66, Math.max(d.getUint16(66), 0x4E9));
  }
  return {font: writeTables(flavor, tables), family: name.family, truetype};
}
