import {Bytes, join, view} from "./bytes";
import {rounded, type Glyph, type Pt} from "./shapes";

// Adds glyphs to a CFF (PostScript) font. The old data keeps its bytes; the
// indexes that must grow are written again and the offsets to them corrected.

type Dict = Map<number, number[]>;
interface Index {items: Uint8Array[]; end: number}

function readIndex(data: Uint8Array, at: number): Index {
  const d = view(data), count = d.getUint16(at);
  if (!count) return {items: [], end: at + 2};
  const size = data[at + 2], base = at + 3 + (count + 1) * size - 1;
  const offset = (i: number) => {let v = 0;for (let n = 0; n < size; n++) v = v * 256 + data[at + 3 + i * size + n];return v;};
  return {items: Array.from({length: count}, (_, i) => data.subarray(base + offset(i), base + offset(i + 1))), end: base + offset(count)};
}

function writeIndex(items: Uint8Array[]): Uint8Array {
  const head = new Bytes().u16(items.length);
  if (!items.length) return head.done();
  head.u8(4);
  let at = 1;
  head.u32(at);
  for (const item of items) head.u32(at += item.length);
  return join(head.done(), ...items);
}

/** Operands as numbers; reals only matter as "present", so their raw bytes are kept apart. */
function readDict(data: Uint8Array): {values: Dict; raw: Map<number, Uint8Array>} {
  const values: Dict = new Map(), raw = new Map<number, Uint8Array>();
  let stack: number[] = [], start = 0;
  for (let i = 0; i < data.length;) {
    const b = data[i++];
    if (b <= 21) {
      const end = i - 1, op = b === 12 ? 1200 + data[i++] : b;
      values.set(op, stack); raw.set(op, data.subarray(start, end));
      stack = []; start = i;
    } else if (b === 28) {stack.push((data[i] << 8 | data[i + 1]) << 16 >> 16);i += 2;}
    else if (b === 29) {stack.push(data[i] << 24 | data[i + 1] << 16 | data[i + 2] << 8 | data[i + 3]);i += 4;}
    else if (b === 30) {
      let text = "";
      for (let done = false; !done;) for (const n of [data[i] >> 4, data[i++] & 15]) {
        if (n === 15) {done = true;break;}
        text += "0123456789.EE -"[n] === " " ? "" : n === 12 ? "E-" : "0123456789.E?? -"[n] ?? "-";
      }
      stack.push(Number(text) || 0);
    } else if (b <= 246) stack.push(b - 139);
    else if (b <= 250) stack.push((b - 247) * 256 + data[i++] + 108);
    else stack.push(-(b - 251) * 256 - data[i++] - 108);
  }
  return {values, raw};
}

function writeDict(raw: Map<number, Uint8Array>, changed: Dict): Uint8Array {
  const out = new Bytes();
  for (const [op, bytes] of raw) {
    const values = changed.get(op);
    if (values) for (const v of values) out.u8(29).u32(v);
    else out.add(bytes);
    if (op >= 1200) out.u8(12, op - 1200); else out.u8(op);
  }
  return out.done();
}

function charstring(glyph: Glyph, nominal: number, standard: number): Uint8Array {
  const out = new Bytes();
  const num = (v: number) => {
    if (v >= -107 && v <= 107) out.u8(v + 139);
    else out.u8(28).u16(v);
  };
  if (glyph.advance !== standard) num(glyph.advance - nominal);
  let pen: Pt = [0, 0];
  const to = (p: Pt) => {num(p[0] - pen[0]);num(p[1] - pen[1]);pen = p;};
  for (const contour of rounded(glyph.contours)) {
    to(contour[0][0]);out.u8(21); // rmoveto
    contour.forEach((seg, i) => {
      if (seg.length === 2) {if (i < contour.length - 1) {to(seg[1]);out.u8(5);}} // rlineto; the last line closes by itself
      else {
        const [, b, c, d] = seg.length === 4 ? seg : [seg[0],
          [0, 1].map(k => Math.round(seg[0][k] + (seg[1][k] - seg[0][k]) * 2 / 3)) as Pt,
          [0, 1].map(k => Math.round(seg[2][k] + (seg[1][k] - seg[2][k]) * 2 / 3)) as Pt, seg[2]];
        to(b);to(c);to(d);out.u8(8); // rrcurveto
      }
    });
  }
  return out.u8(14).done();
}

function readCharset(data: Uint8Array, at: number, count: number): number[] {
  if (at === 0) return Array.from({length: count}, (_, i) => i);
  if (at < 3) throw new Error("charset");
  const d = view(data), format = data[at++], out = [0];
  while (out.length < count) {
    let id = d.getUint16(at);at += 2;
    if (format === 0) {out.push(id);continue;}
    let left = format === 1 ? data[at] : d.getUint16(at);
    at += format === 1 ? 1 : 2;
    for (; left >= 0; left--) out.push(id++);
  }
  return out;
}

function readSelect(data: Uint8Array, at: number, count: number): number[] {
  if (data[at] === 0) return [...data.subarray(at + 1, at + 1 + count)];
  const d = view(data), ranges = d.getUint16(at + 1), out: number[] = [];
  for (let i = 0; i < ranges; i++) {
    const from = at + 3 + i * 3, next = d.getUint16(from + 3);
    while (out.length < next) out.push(data[from + 2]);
  }
  return out;
}

const STANDARD_STRINGS = 391;

export function growCff(data: Uint8Array, glyphs: {glyph: Glyph; name: string; like: number}[], postscriptName: string): Uint8Array {
  if (data[0] !== 1) throw new Error("CFF2");
  const names = readIndex(data, data[2]), tops = readIndex(data, names.end), strings = readIndex(data, tops.end), subrs = readIndex(data, strings.end);
  const top = readDict(tops.items[0]);
  const [charsetAt] = top.values.get(15) ?? [0], [charstringsAt] = top.values.get(17)!;
  const cid = top.values.has(1230);
  const charstrings = readIndex(data, charstringsAt).items, count = charstrings.length;
  const charset = readCharset(data, charsetAt, count);

  const privateOf = (dict: Dict) => {
    const [size, at] = dict.get(18) ?? [0, 0], found = readDict(data.subarray(at, at + size)).values;
    return {standard: found.get(20)?.[0] ?? 0, nominal: found.get(21)?.[0] ?? 0};
  };
  const fonts = cid ? readIndex(data, top.values.get(1236)![0]).items.map(readDict) : [];
  const select = cid ? readSelect(data, top.values.get(1237)![0], count) : [];

  const newStrings = [...strings.items];
  let nextCid = Math.max(...charset) + 1;
  for (const {glyph, name, like} of glyphs) {
    const {standard, nominal} = privateOf(cid ? fonts[select[like]].values : top.values);
    charstrings.push(charstring(glyph, nominal, standard));
    if (cid) {charset.push(nextCid++);select.push(select[like]);}
    else {charset.push(STANDARD_STRINGS + newStrings.length);newStrings.push(new Bytes().text(name).done());}
  }

  // Four indexes sit in front of the old data; each offset moves by how much they grew.
  const raw = new Map(top.raw);
  if (!raw.has(15)) raw.set(15, new Uint8Array());
  const changed: Dict = new Map();
  const front = () => join(data.subarray(0, data[2]), writeIndex([new Bytes().text(postscriptName).done()]),
    writeIndex([writeDict(raw, changed)]), writeIndex(newStrings), writeIndex(subrs.items));
  const encoding = top.values.get(16)?.[0] ?? 0, priv = top.values.get(18);
  const place = (shift: number, at: number[]) => {
    changed.set(15, [at[0]]);changed.set(17, [at[1]]);
    if (encoding > 1) changed.set(16, [encoding + shift]);
    if (priv) changed.set(18, [priv[0], priv[1] + shift]);
    if (cid) {changed.set(1236, [at[2]]);changed.set(1237, [at[3]]);}
  };
  place(0, [0, 0, 0, 0]); // every changed number is five bytes, so the size is now final
  const size = front().length, shift = size - subrs.end, rest = data.subarray(subrs.end);
  const tail = [new Bytes().u8(0).u16(...charset.slice(1)).done(), writeIndex(charstrings)];
  if (cid) {
    tail.push(writeIndex(fonts.map(f => {const own = f.values.get(18);return writeDict(f.raw, own ? new Map([[18, [own[0], own[1] + shift]]]) : new Map());})));
    tail.push(new Bytes().u8(0, ...select).done());
  }
  const at: number[] = [];
  let end = size + rest.length;
  for (const part of tail) {at.push(end);end += part.length;}
  place(shift, at);
  return join(front(), rest, ...tail);
}
