import paper from "paper";

/** Ө ө Ү ү drawn from a font's own letters. Everything is in font units. */
export type Pt = [number, number];
/** A line (2 points), quadratic (3) or cubic (4) curve, start point included. */
export type Seg = Pt[];
export type Contour = Seg[];
export interface Glyph {contours: Contour[]; advance: number}

export interface Tuning {
  /** Thickness of the bar in Ө ө, as a share of the font's own crossbar. */
  bar: number;
  /** Height of the bar, −1 to 1 of the free room inside the letter. */
  barHeight: number;
  /** Length of the tail of ү, as a share of the font's own descender. */
  tail: number;
}
export const DEFAULT_TUNING: Tuning = {bar: 1, barHeight: 0, tail: 1};

export class DrawError extends Error {}

const lerp = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

function at(seg: Seg, t: number): Pt {
  let points = seg;
  while (points.length > 1) points = points.slice(1).map((p, i) => lerp(points[i], p, t));
  return points[0];
}

function split(seg: Seg, t: number): [Seg, Seg] {
  const left: Pt[] = [], right: Pt[] = [];
  let points = seg;
  while (points.length) {
    left.push(points[0]); right.unshift(points[points.length - 1]);
    points = points.slice(1).map((p, i) => lerp(points[i], p, t));
  }
  return [left, right];
}

/** Where a segment crosses a horizontal (axis 1) or vertical (axis 0) line. */
function crossings(seg: Seg, value: number, axis: 0 | 1): number[] {
  const steps = seg.length === 2 ? 1 : 24, found: number[] = [];
  for (let i = 0; i < steps; i++) {
    let a = i / steps, b = (i + 1) / steps;
    const low = at(seg, a)[axis] - value, high = at(seg, b)[axis] - value;
    if ((low < 0) === (high < 0)) continue;
    for (let n = 0; n < 40; n++) {
      const mid = (a + b) / 2;
      if ((at(seg, mid)[axis] - value < 0) === (low < 0)) a = mid; else b = mid;
    }
    found.push((a + b) / 2);
  }
  return found;
}

/** Filled stretches along a line through the letter, by the nonzero rule. */
function runs(contours: Contour[], value: number, axis: 0 | 1): Pt[] {
  const hits = contours.flat().flatMap(seg => crossings(seg, value, axis).map(t => {
    const ahead = at(seg, Math.min(1, t + 1e-4))[axis] - at(seg, Math.max(0, t - 1e-4))[axis];
    return {where: at(seg, t)[axis ? 0 : 1], turn: Math.sign(ahead)};
  })).sort((a, b) => a.where - b.where);
  const out: Pt[] = [];
  let winding = 0, start = 0;
  for (const hit of hits) {
    if (!winding) start = hit.where;
    winding += hit.turn;
    if (!winding && hit.where > start) out.push([start, hit.where]);
  }
  return out;
}

const samples = (contour: Contour) => contour.flatMap(seg => seg.length === 2 ? [seg[0]] : Array.from({length: 12}, (_, i) => at(seg, i / 12)));

export function signedArea(contour: Contour): number {
  const points = samples(contour);
  return points.reduce((sum, p, i) => {const q = points[(i + 1) % points.length];return sum + p[0] * q[1] - q[0] * p[1];}, 0) / 2;
}

/** Where a curve turns back along one axis. */
function turns(seg: Seg, axis: 0 | 1): number[] {
  const p = seg.map(q => q[axis]);
  if (p.length === 2) return [];
  if (p.length === 3) return [(p[0] - p[1]) / (p[0] - 2 * p[1] + p[2])];
  const a = p[3] - 3 * p[2] + 3 * p[1] - p[0], b = 2 * (p[2] - 2 * p[1] + p[0]), c = p[1] - p[0];
  if (Math.abs(a) < 1e-9) return [-c / b];
  const root = Math.sqrt(b * b - 4 * a * c);
  return [(-b + root) / (2 * a), (-b - root) / (2 * a)];
}

export function bounds(contours: Contour[]) {
  const points = contours.flat().flatMap(seg => [seg[0], ...([0, 1] as const).flatMap(axis => turns(seg, axis)).filter(t => t > 0 && t < 1).map(t => at(seg, t))]);
  const xs = points.map(p => p[0]), ys = points.map(p => p[1]);
  return {left: Math.min(...xs), right: Math.max(...xs), bottom: Math.min(...ys), top: Math.max(...ys)};
}

/** The part of a contour above or below a line; its cut is closed straight. */
function clip(contour: Contour, y: number, keep: "above" | "below"): Contour {
  const inside = (p: Pt) => keep === "above" ? p[1] > y : p[1] < y;
  const parts: Seg[] = [];
  for (const seg of contour) {
    let rest = seg, used = 0;
    for (const t of crossings(seg, y, 1)) {
      const [first, second] = split(rest, (t - used) / (1 - used));
      first[first.length - 1] = [first[first.length - 1][0], y];
      second[0] = [second[0][0], y];
      parts.push(first); rest = second; used = t;
    }
    parts.push(rest);
  }
  const kept = parts.filter(seg => inside(at(seg, .5)));
  return kept.flatMap((seg, i) => {
    const next = kept[(i + 1) % kept.length][0], end = seg[seg.length - 1];
    return Math.hypot(next[0] - end[0], next[1] - end[1]) > .01 ? [seg, [end, next]] : [seg];
  });
}

const move = (contour: Contour, dx: number, dy: number): Contour => contour.map(seg => seg.map(([x, y]) => [x + dx, y + dy]));
const reverse = (contour: Contour): Contour => contour.map(seg => [...seg].reverse()).reverse();

/** Thickness of the horizontal stroke through the middle of H, н or е. */
export function crossbar(glyph: Glyph | null, middleOf: "bar" | "e"): number | null {
  if (!glyph?.contours.length) return null;
  const box = bounds(glyph.contours);
  const cuts = runs(glyph.contours, (box.left + box.right) / 2, 0);
  const bar = middleOf === "bar" ? (cuts.length === 1 ? cuts[0] : undefined) : (cuts.length === 3 ? cuts[1] : undefined);
  return bar ? bar[1] - bar[0] : null;
}

/** Ө from О: the counter is cut in two, so the bar grows out of the bowl
 *  with no overlapping outlines and the curves stay exactly as drawn. */
export function barredO(o: Glyph, thickness: number, tuning: Tuning): Glyph {
  if (!o.contours.length) throw new DrawError("empty");
  try {return cutCounter(o, thickness, tuning);} catch (error) {if (!(error instanceof DrawError)) throw error;}
  // Scripts with loops or an open bowl: lay the bar between the two sides.
  const box = bounds(o.contours), height = Math.min(thickness * tuning.bar, (box.top - box.bottom) * .4);
  const middle = (box.top + box.bottom) / 2 + tuning.barHeight * (box.top - box.bottom - height) * .25;
  const sides = runs(o.contours, middle, 1);
  if (sides.length < 2) throw new DrawError("bowl");
  const centre = (run: Pt) => (run[0] + run[1]) / 2, left = centre(sides[0]), right = centre(sides[sides.length - 1]);
  const top = middle + height / 2, bottom = middle - height / 2;
  return {advance: o.advance, contours: unite(o.contours, [[
    [[left, bottom], [right, bottom]], [[right, bottom], [right, top]], [[right, top], [left, top]], [[left, top], [left, bottom]],
  ]])};
}

function cutCounter(o: Glyph, thickness: number, tuning: Tuning): Glyph {
  const byArea = [...o.contours].sort((a, b) => Math.abs(signedArea(b)) - Math.abs(signedArea(a)));
  const outer = byArea[0];
  const counter = outer && byArea.find(c => c !== outer && Math.sign(signedArea(c)) !== Math.sign(signedArea(outer)));
  if (!counter) throw new DrawError("no counter");
  const box = bounds([counter]), room = box.top - box.bottom;
  const height = Math.min(thickness * tuning.bar, room * .6);
  const middle = (box.top + box.bottom) / 2 + tuning.barHeight * (room - height) / 2 * .6;
  const top = Math.round(middle + height / 2), bottom = Math.round(middle - height / 2);
  if (top - bottom < 1 || [top, bottom].some(y => counter.flatMap(seg => crossings(seg, y, 1)).length !== 2)) throw new DrawError("counter shape");
  return {advance: o.advance, contours: o.contours.flatMap(c => c === counter ? [clip(c, top, "above"), clip(c, bottom, "below")] : [c])};
}

const scope = new paper.PaperScope();
scope.setup(new scope.Size(1, 1));

function toPaper(contours: Contour[]): paper.PathItem {
  scope.activate();
  const compound = new scope.CompoundPath({insert: false, fillRule: "nonzero"});
  for (const contour of contours) {
    if (!contour.length) continue;
    const path = new scope.Path({insert: false});
    path.moveTo(new scope.Point(contour[0][0]));
    for (const seg of contour) {
      const p = seg.slice(1).map(q => new scope.Point(q));
      if (p.length === 1) path.lineTo(p[0]);
      else if (p.length === 2) path.quadraticCurveTo(p[0], p[1]);
      else path.cubicCurveTo(p[0], p[1], p[2]);
    }
    path.closePath();
    compound.addChild(path);
  }
  return compound;
}

function fromPaper(item: paper.PathItem): Contour[] {
  const paths = item instanceof scope.CompoundPath ? item.children as paper.Path[] : [item as paper.Path];
  return paths.map(path => path.curves.filter(c => c.length > .01).map(c => c.hasHandles()
    ? [c.point1, c.point1.add(c.handle1), c.point2.add(c.handle2), c.point2].map(p => [p.x, p.y] as Pt)
    : [c.point1, c.point2].map(p => [p.x, p.y] as Pt))).filter(c => c.length > 1);
}

const direction = (contours: Contour[]) => Math.sign(contours.map(signedArea).sort((x, y) => Math.abs(y) - Math.abs(x))[0]);

/** The same filled shape with no contour crossing itself or another. */
export const resolved = (contours: Contour[]): Contour[] =>
  fromPaper(toPaper(contours).unite(undefined as unknown as paper.PathItem, {insert: false}));

/** One shape out of many, with its outlines running the way `like` does. */
export function uniteAll(parts: Contour[][], like: Contour[]): Contour[] {
  const joined = parts.slice(1).reduce((a, b) => fromPaper(toPaper(a).unite(toPaper(b), {insert: false})), parts[0]);
  return direction(joined) === direction(like) ? joined : joined.map(reverse);
}

function unite(a: Contour[], b: Contour[]): Contour[] {
  const joined = fromPaper(toPaper(a).unite(toPaper(b), {insert: false}));
  if (!joined.length) throw new DrawError("union");
  return direction(joined) === direction(a) ? joined : joined.map(reverse);
}

/** ү from v and the descender of р, so the stem and any serif are the font's. */
export function straightU(v: Glyph, p: Glyph, italicAngle: number, tuning: Tuning): Glyph {
  const vBox = bounds(v.contours), pBox = bounds(p.contours);
  const height = vBox.top - vBox.bottom, base = vBox.bottom, drop = base - pBox.bottom;
  const tip = runs(v.contours, vBox.bottom + height * .02, 1);
  if (drop < height * .08 || !tip.length) throw new DrawError("descender");
  const tipX = (tip[0][0] + tip[tip.length - 1][1]) / 2, tipY = vBox.bottom + height * .02;

  // Cut р just below the line, where only its stem is left.
  const cut = Math.round(base - drop * .4);
  const stems = runs(p.contours, cut, 1);
  if (stems.length !== 1) throw new DrawError("descender");
  const [left, right] = stems[0], stemX = (left + right) / 2;
  // Follow the stem's own slant; many scripts lean without declaring an angle.
  const lower = Math.round(base - drop * .6), under = runs(p.contours, lower, 1);
  const straight = under.length === 1 && Math.abs(under[0][1] - under[0][0] - right + left) < (right - left) * .1;
  const slope = straight ? (stemX - (under[0][0] + under[0][1]) / 2) / (cut - lower) : Math.tan(-italicAngle * Math.PI / 180);
  const foot = p.contours.map(c => clip(c, cut, "below")).filter(c => c.length > 1);

  // How far the tail moves up when it is shortened, and where it meets the v.
  const lift = Math.min(base - cut - 1, drop * (1 - tuning.tail));
  const crotch = runs(v.contours, tipX, 0)[0];
  const joinY = crotch ? crotch[0] + Math.min(crotch[1] - crotch[0], height * .5) * .85 : base + height * .15;
  const dx = tipX + slope * (cut + lift - tipY) - stemX;
  const y0 = cut + lift;
  const stem = (x: number, y: number): Pt => [x + dx + slope * (y - y0), y];
  const tail = foot.map(c => move(c, dx, lift));
  const post: Contour = [
    [stem(left, y0 - 1), stem(right, y0 - 1)], [stem(right, y0 - 1), stem(right, joinY)],
    [stem(right, joinY), stem(left, joinY)], [stem(left, joinY), stem(left, y0 - 1)],
  ];
  return {advance: v.advance, contours: unite(unite(v.contours, tail), [post])};
}

/** A cubic as quadratics, within half a unit of the original. */
export function toQuadratics(seg: Seg): Seg[] {
  if (seg.length !== 4) return [seg];
  const [a, b, c, d] = seg;
  const miss = Math.hypot(d[0] - 3 * c[0] + 3 * b[0] - a[0], d[1] - 3 * c[1] + 3 * b[1] - a[1]) * Math.sqrt(3) / 36;
  if (miss > .5) return split(seg, .5).flatMap(toQuadratics);
  return [[a, [(3 * (b[0] + c[0]) - a[0] - d[0]) / 4, (3 * (b[1] + c[1]) - a[1] - d[1]) / 4], d]];
}

export function rounded(contours: Contour[]): Contour[] {
  return contours.map(contour => {
    const segs = contour.map(seg => seg.map(([x, y]) => [Math.round(x), Math.round(y)] as Pt))
      .filter(seg => seg.some(p => p[0] !== seg[0][0] || p[1] !== seg[0][1]));
    return segs;
  }).filter(contour => contour.length > 1);
}

export function svgPath(contours: Contour[]): string {
  return contours.map(contour => `M${contour[0][0].join(" ")}` + contour.map(seg =>
    "LQC"[seg.length - 2] + seg.slice(1).map(p => p.join(" ")).join(" ")).join("") + "Z").join("");
}
