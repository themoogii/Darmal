import paper from "paper";
import Clipper from "clipper-lib";
import {pathData} from "./vector-editor";
import type {NodeType, Point, VectorCommand, VectorGlyph, VectorGroup, VectorScene, VectorStyle, VectorStroke} from "./vector-editor";

// Geometry only: nothing in this module depends on SVG DOM or canvas rendering.
const scope = new paper.PaperScope();
scope.setup(new scope.Size(1, 1));
scope.settings.insertItems = false;
const EPS = 1e-7, SCALE = 10_000;
export interface Anchor {p: Point; incoming: Point; outgoing: Point; type: NodeType}
export interface Contour {nodes: Anchor[]; closed: boolean; group?: number; paint?: VectorStyle; ancestors?: {key: string; style: VectorGroup["style"]}[]}
export interface NodeRef {glyph: number; contour: number; node: number; handle?: "incoming" | "outgoing"}
export type VectorTool = "move" | "nodes" | "pen" | "bend" | "width" | "builder" | "cut" | "eraser" | "lasso";
export const VECTOR_TOOLS: {id: VectorTool; label: string; key?: string}[] = [
  {id: "move", label: "Move", key: "V"}, {id: "nodes", label: "Nodes", key: "A"},
  {id: "pen", label: "Pen", key: "P"}, {id: "bend", label: "Bend"}, {id: "width", label: "Width"},
  {id: "builder", label: "Shape builder"}, {id: "cut", label: "Cut", key: "X"},
  {id: "eraser", label: "Eraser"}, {id: "lasso", label: "Lasso", key: "Q"},
];
export const nodeKey = (ref: NodeRef) => `${ref.glyph}/${ref.contour}/${ref.node}/${ref.handle ?? "anchor"}`;
const pt = (p: {x: number; y: number}): Point => ({x: p.x, y: p.y});
const add = (a: Point, b: Point): Point => ({x: a.x + b.x, y: a.y + b.y});
const sub = (a: Point, b: Point): Point => ({x: a.x - b.x, y: a.y - b.y});
const mul = (a: Point, t: number): Point => ({x: a.x * t, y: a.y * t});
const len = (a: Point) => Math.hypot(a.x, a.y);
const dist = (a: Point, b: Point) => len(sub(a, b));
const zero = (): Point => ({x: 0, y: 0});
const anchor = (p: Point, type: NodeType = "corner"): Anchor => ({p: {...p}, incoming: zero(), outgoing: zero(), type});
export const defaultStyle = (color = "black"): VectorStyle => ({fills: [{color, opacity: 1}], opacity: 1, blend: "normal"});
export const styleFor = (glyph: VectorGlyph): VectorStyle => glyph.style ?? defaultStyle(glyph.color);
export const defaultStroke = (color: string): VectorStroke => ({color, width: 4, alignment: "center", cap: "round", join: "round", dash: []});

/** Q curves convert exactly to cubics. A duplicated closed seam becomes one node. */
export function contours(glyph: VectorGlyph): Contour[] {
  const result: Contour[] = [];
  let contour: Contour | undefined;
  glyph.commands.forEach((command, i) => {
    if (command.kind === "M") {
      const group = glyph.runs?.findIndex(run => i >= run.start && i < run.start + run.count);
      contour = {nodes: [anchor(command.points[0], command.nodeType)], closed: false,
        ...(group !== undefined && group >= 0 ? {group, paint: glyph.runs![group].style} : {})};
      result.push(contour);
      const ancestors: NonNullable<Contour["ancestors"]> = [];
      const visit = (groups: VectorGroup[], key = "") => groups.forEach((g, gi) => {if (i >= g.start && i < g.start + g.count) {const k = `${key}/${gi}`;ancestors.push({key: k, style: g.style});visit(g.children ?? [], k);}});
      visit(glyph.groups ?? []);contour.ancestors = ancestors;
      if (command.handles) Object.assign(contour.nodes[0], structuredClone(command.handles));
    } else if (contour && command.kind === "Z") {
      contour.closed = true;
      const first = contour.nodes[0], last = contour.nodes.at(-1)!;
      if (contour.nodes.length > 1 && dist(first.p, last.p) < EPS) {first.incoming = last.incoming;contour.nodes.pop();}
    } else if (contour && command.points.length) {
      const last = contour.nodes.at(-1)!, end = anchor(command.points.at(-1)!, command.nodeType);
      if (command.handles) Object.assign(end, structuredClone(command.handles));
      if (command.kind === "C") {
        last.outgoing = sub(command.points[0], last.p);end.incoming = sub(command.points[1], end.p);
      } else if (command.kind === "Q") {
        last.outgoing = mul(sub(command.points[0], last.p), 2 / 3);end.incoming = mul(sub(command.points[0], end.p), 2 / 3);
      }
      contour.nodes.push(end);
    }
  });
  return result;
}
export function fromContours(glyph: VectorGlyph, paths: Contour[]): VectorGlyph {
  const commands: VectorCommand[] = [], runs: NonNullable<VectorGlyph["runs"]> = [];
  const groupMap = new Map<string, VectorGroup>(), painted = paths.some(c => c.paint);
  paths.filter(c => c.nodes.length).forEach(contour => {
    const start = commands.length, first = contour.nodes[0];
    commands.push({kind: "M", points: [{...first.p}], nodeType: first.type, handles: {incoming: {...first.incoming}, outgoing: {...first.outgoing}}});
    const count = contour.nodes.length - 1 + Number(contour.closed && contour.nodes.length > 1);
    for (let i = 0; i < count; i++) {
      const a = contour.nodes[i], b = contour.nodes[(i + 1) % contour.nodes.length];
      commands.push(len(a.outgoing) + len(b.incoming) > EPS ? {kind: "C", points: [add(a.p, a.outgoing), add(b.p, b.incoming), {...b.p}], nodeType: b.type, handles: {incoming: {...b.incoming}, outgoing: {...b.outgoing}}}
        : {kind: "L", points: [{...b.p}], nodeType: b.type, handles: {incoming: {...b.incoming}, outgoing: {...b.outgoing}}});
    }
    if (contour.closed) commands.push({kind: "Z", points: []});
    for (const ancestor of contour.ancestors ?? []) {
      const group = groupMap.get(ancestor.key);
      if (group) group.count = commands.length - group.start;
      else groupMap.set(ancestor.key, {start, count: commands.length - start, style: {...ancestor.style}});
    }
    if (painted) {
      const last = runs.at(-1);
      if (last && (last as typeof last & {group?: number}).group === contour.group) last.count += commands.length - start;
      else runs.push(Object.assign({start, count: commands.length - start, style: structuredClone(contour.paint ?? styleFor(glyph))}, {group: contour.group}));
    }
  });
  const groups: VectorGroup[] = [];
  groupMap.forEach((group, key) => {const parent = groupMap.get(key.slice(0, key.lastIndexOf("/")));if (parent) (parent.children ??= []).push(group);else groups.push(group);});
  return {...glyph, commands, runs: runs.length ? runs.map(({start, count, style}) => ({start, count, style})) : undefined, groups: groups.length ? groups : undefined};
}
function paperPath(contour: Contour): paper.Path {
  return new scope.Path({insert: false, closed: contour.closed, segments: contour.nodes.map(n => new scope.Segment(n.p, n.incoming, n.outgoing))});
}
function paperItem(glyph: VectorGlyph, closedOnly = false): paper.PathItem {
  const paths = contours(glyph).filter(c => !closedOnly || c.closed).map(paperPath);
  return new scope.CompoundPath({children: paths, insert: false});
}
function readPaper(item: paper.PathItem): Contour[] {
  const paths = item instanceof scope.Path ? [item] : item.children as paper.Path[];
  return paths.map(path => ({closed: path.closed, nodes: path.segments.map(s => ({p: pt(s.point), incoming: pt(s.handleIn), outgoing: pt(s.handleOut),
    type: (s.isSmooth() ? "smooth" : "corner") as NodeType}))}));
}
const resolve = (item: paper.PathItem): paper.PathItem => (item as paper.PathItem & {resolveCrossings: () => paper.PathItem}).resolveCrossings();
export function geometryArea(glyph: VectorGlyph): number {const item = paperItem(glyph);const area = Math.abs((item as paper.Path | paper.CompoundPath).area);item.remove();return area;}
export function geometryBounds(glyph: VectorGlyph) {
  const item = paperItem(glyph), b = item.bounds;
  const result = {x: b.x, y: b.y, width: b.width, height: b.height};item.remove();return result;
}
export function boundsOf(glyphs: VectorGlyph[]) {
  const boxes = glyphs.map(geometryBounds);if (!boxes.length) return {x: 0, y: 0, width: 0, height: 0};
  const x = Math.min(...boxes.map(b => b.x)), y = Math.min(...boxes.map(b => b.y));
  return {x, y, width: Math.max(...boxes.map(b => b.x + b.width)) - x, height: Math.max(...boxes.map(b => b.y + b.height)) - y};
}
export const nodeCount = (glyph: VectorGlyph) => contours(glyph).reduce((n, c) => n + c.nodes.length, 0);
export function transformGlyph(glyph: VectorGlyph, matrix: [number, number, number, number, number, number]): VectorGlyph {
  const [a, b, c, d, e, f] = matrix;
  const vector = (p: Point) => ({x: a * p.x + c * p.y, y: b * p.x + d * p.y});
  return {...glyph, commands: glyph.commands.map(command => ({...command, points: command.points.map(p => ({x: a * p.x + c * p.y + e, y: b * p.x + d * p.y + f})),
    handles: command.handles ? {incoming: vector(command.handles.incoming), outgoing: vector(command.handles.outgoing)} : undefined}))};
}
export function resizeGlyph(glyph: VectorGlyph, box: {x: number; y: number; width: number; height: number}): VectorGlyph {
  const old = geometryBounds(glyph), sx = old.width > EPS ? box.width / old.width : 1, sy = old.height > EPS ? box.height / old.height : 1;
  if (![box.x, box.y, box.width, box.height].every(Number.isFinite) || box.width < 0 || box.height < 0) throw new Error("Enter valid positive dimensions.");
  return transformGlyph(glyph, [sx, 0, 0, sy, box.x - old.x * sx, box.y - old.y * sy]);
}
export function rotateGlyph(glyph: VectorGlyph, degrees: number): VectorGlyph {
  const b = geometryBounds(glyph), center = {x: b.x + b.width / 2, y: b.y + b.height / 2};
  const radians = (degrees - (glyph.rotation ?? 0)) * Math.PI / 180, a = Math.cos(radians), s = Math.sin(radians);
  return {...transformGlyph(glyph, [a, s, -s, a, center.x - a * center.x + s * center.y, center.y - s * center.x - a * center.y]), rotation: degrees};
}
export function moveNodes(glyph: VectorGlyph, refs: NodeRef[], delta: Point): VectorGlyph {
  const paths = contours(glyph);
  for (const ref of refs) {
    const node = paths[ref.contour]?.nodes[ref.node];if (!node) continue;
    if (!ref.handle) node.p = add(node.p, delta);
    else {
      node[ref.handle] = add(node[ref.handle], delta);
      const other = ref.handle === "incoming" ? "outgoing" : "incoming";
      if (node.type === "symmetric") node[other] = mul(node[ref.handle], -1);
      else if (node.type === "smooth" && len(node[ref.handle]) > EPS) node[other] = mul(node[ref.handle], -len(node[other]) / len(node[ref.handle]));
    }
  }
  return fromContours(glyph, paths);
}
export function setNodeType(glyph: VectorGlyph, refs: NodeRef[], type: NodeType, breakOnly = false): VectorGlyph {
  const paths = contours(glyph);
  refs.forEach(ref => {
    const c = paths[ref.contour], n = c?.nodes[ref.node];if (!n) return;n.type = type;
    if (type === "corner") {if (!breakOnly) n.incoming = n.outgoing = zero();return;}
    const prev = c.nodes[(ref.node - 1 + c.nodes.length) % c.nodes.length], next = c.nodes[(ref.node + 1) % c.nodes.length];
    let axis = len(n.outgoing) > EPS ? n.outgoing : len(n.incoming) > EPS ? mul(n.incoming, -1) : sub(next.p, prev.p);
    if (len(axis) < EPS) axis = {x: 1, y: 0};axis = mul(axis, 1 / len(axis));
    const before = len(n.incoming) || dist(n.p, prev.p) / 3, after = len(n.outgoing) || dist(n.p, next.p) / 3;
    n.incoming = mul(axis, -(type === "symmetric" ? (before + after) / 2 : before));
    n.outgoing = mul(axis, type === "symmetric" ? (before + after) / 2 : after);
  });
  return fromContours(glyph, paths);
}
export function deleteNodes(glyph: VectorGlyph, refs: NodeRef[]): VectorGlyph {
  const paths = contours(glyph);
  paths.forEach((c, ci) => {c.nodes = c.nodes.filter((_, ni) => !refs.some(r => r.contour === ci && r.node === ni && !r.handle));if (c.nodes.length < 3) c.closed = false;});
  return fromContours(glyph, paths.filter(c => c.nodes.length >= 2));
}
export interface SegmentHit {contour: number; segment: number; t: number; point: Point; distance: number; offset: number}
export function nearestSegment(glyph: VectorGlyph, point: Point): SegmentHit | null {
  let best: SegmentHit | null = null;
  contours(glyph).forEach((c, ci) => {
    const path = paperPath(c), loc = path.getNearestLocation(new scope.Point(point));
    if (loc && (!best || loc.distance < best.distance)) best = {contour: ci, segment: loc.index, t: loc.time, point: pt(loc.point), distance: loc.distance, offset: path.length ? loc.offset / path.length : 0};
    path.remove();
  });
  return best;
}
export function addNode(glyph: VectorGlyph, hit: SegmentHit): VectorGlyph {
  const paths = contours(glyph), c = paths[hit.contour], path = paperPath(c);
  path.curves[hit.segment]?.divideAtTime(Math.max(.00001, Math.min(.99999, hit.t)));
  paths[hit.contour] = {...c, ...readPaper(path)[0]};path.remove();return fromContours(glyph, paths);
}
export function bendSegment(glyph: VectorGlyph, hit: SegmentHit, delta: Point): VectorGlyph {
  const paths = contours(glyph), c = paths[hit.contour], a = c.nodes[hit.segment], b = c.nodes[(hit.segment + 1) % c.nodes.length];
  if (!a || !b) return glyph;
  if (len(a.outgoing) + len(b.incoming) < EPS) {a.outgoing = mul(sub(b.p, a.p), 1 / 3);b.incoming = mul(sub(a.p, b.p), 1 / 3);}
  const t = Math.max(.05, Math.min(.95, hit.t)), influence = 3 * t * (1 - t);
  a.outgoing = add(a.outgoing, mul(delta, 1 / influence));b.incoming = add(b.incoming, mul(delta, 1 / influence));
  a.type = b.type = "corner";return fromContours(glyph, paths);
}
export function reverseGlyph(glyph: VectorGlyph): VectorGlyph {
  const reverseStyle = (style: VectorStyle): VectorStyle => style.stroke?.widths ? {...style, stroke: {...style.stroke, widths: style.stroke.widths.map(w => ({...w, t: 1 - w.t})).sort((a, b) => a.t - b.t)}} : style;
  return fromContours({...glyph, style: glyph.style ? reverseStyle(glyph.style) : undefined}, contours(glyph).map(c => ({...c, paint: c.paint ? reverseStyle(c.paint) : undefined,
    nodes: [...c.nodes].reverse().map(n => ({...n, incoming: n.outgoing, outgoing: n.incoming}))})));
}
export function toggleClosed(glyph: VectorGlyph, ci: number, closed: boolean): VectorGlyph {
  const paths = contours(glyph);if (paths[ci]) paths[ci].closed = closed;return fromContours(glyph, paths);
}
export function cutAt(glyph: VectorGlyph, hit: SegmentHit): VectorGlyph {
  const paths = contours(glyph), original = paths[hit.contour], path = paperPath(original);
  const location = path.curves[hit.segment]?.getLocationAtTime(Math.max(.00001, Math.min(.99999, hit.t)));
  if (!location) {path.remove();return glyph;}
  const tail = path.splitAt(location);
  const paint = original.paint ?? styleFor(glyph), nextGroup = Math.max(-1, ...paths.map(c => c.group ?? -1)) + 1;
  const pieces = [path, ...(tail && tail !== path ? [tail] : [])].flatMap(readPaper).filter(c => c.nodes.length > 1).map((c, i) => ({...original, ...c,
    ...(paint.stroke?.widths?.length ? {group: nextGroup + i, paint: sliceStroke(paint, original.closed ? hit.offset : i === 0 ? 0 : hit.offset, original.closed ? 1 + hit.offset : i === 0 ? hit.offset : 1)} : {})}));
  paths.splice(hit.contour, 1, ...pieces);path.remove();tail?.remove();return fromContours(glyph, paths);
}
export function cutNodes(glyph: VectorGlyph, refs: NodeRef[]): VectorGlyph {
  const paths = contours(glyph);let group = Math.max(-1, ...paths.map(c => c.group ?? -1)) + 1;
  return fromContours(glyph, paths.flatMap((c, ci) => {
    const indices = [...new Set(refs.filter(r => r.contour === ci && !r.handle).map(r => r.node))].sort((a, b) => a - b);
    if (!indices.length) return [c];
    const stops = c.closed ? indices : [...new Set([0, ...indices, c.nodes.length - 1])].sort((a, b) => a - b);
    const pieces: Contour[] = [];
    const source = paperPath(c), offsets = [0], paint = c.paint ?? styleFor(glyph);
    source.curves.forEach(curve => offsets.push(offsets.at(-1)! + curve.length));
    for (let i = 0; i < stops.length - 1 + Number(c.closed); i++) {
      const start = stops[i], end = stops[(i + 1) % stops.length];
      const nodes = structuredClone(end > start ? c.nodes.slice(start, end + 1) : [...c.nodes.slice(start), ...c.nodes.slice(0, end + 1)]);
      if (nodes.length < 2) continue;nodes[0].incoming = zero();nodes.at(-1)!.outgoing = zero();
      const from = offsets[start] / (source.length || 1), to = offsets[end] / (source.length || 1) + Number(c.closed && end <= start);
      pieces.push({...c, closed: false, nodes, ...(paint.stroke?.widths?.length ? {paint: sliceStroke(paint, from, to), group: group++} : {})});
    }
    source.remove();return pieces;
  }));
}
export function eraseGlyph(glyph: VectorGlyph, points: Point[], radius: number): VectorGlyph {
  if (!points.length || radius <= 0) return glyph;
  const brushPaths = points.length > 1 ? offsetPaths([{points, closed: false}], radius * 2, defaultStroke("black"))
    : [clipPath(Array.from({length: 48}, (_, i) => ({x: points[0].x + Math.cos(i * Math.PI / 24) * radius, y: points[0].y + Math.sin(i * Math.PI / 24) * radius})))];
  const brush = fromClipper({letter: "Eraser", color: "black", commands: []}, clipUnion(brushPaths));
  const brushItem = paperItem(brush), result: Contour[] = [];
  const all = contours(glyph), closed = all.filter(c => c.closed);
  if (closed.length) result.push(...contours(booleanGlyph([fromContours({...glyph, runs: undefined}, closed), brush], "subtract")));
  for (const c of all.filter(p => !p.closed)) {
    const path = paperPath(c), offsets = path.getIntersections(brushItem).map(l => l.offset).sort((a, b) => b - a);
    const pieces: paper.Path[] = [];
    for (const offset of offsets) {const tail = path.splitAt(offset);if (tail && tail !== path) pieces.push(tail);}
    pieces.push(path);
    pieces.forEach(piece => {const middle = piece.getPointAt(piece.length / 2);if (middle && !brushItem.contains(middle)) result.push({...c, ...readPaper(piece)[0]});piece.remove();});
  }
  brushItem.remove();return fromContours({...glyph, runs: undefined}, result);
}
export function regionAt(glyphs: VectorGlyph[], point: Point): VectorGlyph | null {
  const membership = glyphs.map(g => containsPoint(g, point));
  const first = membership.indexOf(true);if (first < 0) return null;
  let region = glyphs[first];
  glyphs.forEach((g, i) => {if (i !== first) region = booleanGlyph([region, g], membership[i] ? "intersect" : "subtract");});
  // Equal membership can describe disconnected islands. Select only the
  // connected filled component under the pointer, retaining its direct holes.
  const paths = contours(region), items = paths.map(paperPath);
  const candidates = items.map((p, i) => ({i, area: Math.abs(p.area)})).filter(({i}) => items[i].contains(new scope.Point(point))).sort((a, b) => a.area - b.area);
  if (!candidates.length) {items.forEach(p => p.remove());return null;}
  const root = candidates[0].i;
  const retained = paths.filter((_, i) => {
    if (i === root) return true;
    const parent = items.map((p, j) => ({j, area: Math.abs(p.area)})).filter(({j, area}) => j !== i && area > Math.abs(items[i].area) + EPS && items[j].contains(items[i].firstSegment.point)).sort((a, b) => a.area - b.area)[0];
    return parent?.j === root;
  });
  items.forEach(p => p.remove());return fromContours(region, retained);
}
export function buildRegions(glyphs: VectorGlyph[], points: Point[], remove: boolean): VectorGlyph[] {
  if (glyphs.length < 2 || glyphs.some(g => contours(g).some(c => !c.closed))) throw new Error("Select at least two closed shapes for Shape builder.");
  const chosen: paper.PathItem[] = [], regions: VectorGlyph[] = [];
  for (const point of points) {
    if (chosen.some(item => item.contains(new scope.Point(point)))) continue;
    const region = regionAt(glyphs, point);
    if (region?.commands.length) {regions.push(region);chosen.push(paperItem(region));}
  }
  chosen.forEach(item => item.remove());
  if (!regions.length) return glyphs;
  const joined = regions.length === 1 ? regions[0] : booleanGlyph(regions, "union");
  const remaining = glyphs.map(g => booleanGlyph([g, joined], "subtract")).filter(g => g.commands.length);
  return remove ? remaining : [...remaining, {...joined, letter: "Built region", style: styleFor(glyphs[0])}];
}
export function removeSegment(glyph: VectorGlyph, hit: SegmentHit): VectorGlyph {
  const paths = contours(glyph), c = paths[hit.contour], next = (hit.segment + 1) % c.nodes.length;
  if (c.closed) {
    c.nodes = [...c.nodes.slice(next), ...c.nodes.slice(0, next)];c.closed = false;
    c.nodes[0].incoming = zero();c.nodes.at(-1)!.outgoing = zero();
  } else {
    const left = c.nodes.slice(0, hit.segment + 1), right = c.nodes.slice(next);
    if (left.length) left.at(-1)!.outgoing = zero();if (right.length) right[0].incoming = zero();
    paths.splice(hit.contour, 1, ...[left, right].filter(nodes => nodes.length > 1).map(nodes => ({...c, nodes})));
  }
  return fromContours(glyph, paths.filter(p => p.nodes.length > 1));
}
export function joinPaths(glyphs: VectorGlyph[], refs?: NodeRef[]): VectorGlyph {
  const paths = glyphs.flatMap(contours);
  if (refs?.length === 2 && glyphs.length === 1) {
    if (refs.some(r => paths[r.contour]?.closed || ![0, paths[r.contour]?.nodes.length - 1].includes(r.node))) throw new Error("Join requires two endpoint anchors.");
    if (refs[0].contour === refs[1].contour) return toggleClosed(glyphs[0], refs[0].contour, true);
  }
  const opens = paths.map((c, i) => ({c, i})).filter(({c}) => !c.closed && c.nodes.length > 0);
  if (opens.length < 2) throw new Error("Select at least two open paths to join.");
  let a = opens[0], b = opens[1];
  if (refs?.length === 2 && glyphs.length === 1) {
    a = {c: paths[refs[0].contour], i: refs[0].contour};b = {c: paths[refs[1].contour], i: refs[1].contour};
    if (a.i === b.i) return toggleClosed(glyphs[0], a.i, true);
    if (refs[0].node === 0) a.c.nodes = a.c.nodes.reverse().map(n => ({...n, incoming: n.outgoing, outgoing: n.incoming}));
    if (refs[1].node !== 0) b.c.nodes = b.c.nodes.reverse().map(n => ({...n, incoming: n.outgoing, outgoing: n.incoming}));
  } else {
    const options = [false, true].flatMap(ar => [false, true].map(br => ({ar, br,
      distance: dist(a.c.nodes[ar ? 0 : a.c.nodes.length - 1].p, b.c.nodes[br ? b.c.nodes.length - 1 : 0].p)}))).sort((x, y) => x.distance - y.distance);
    if (options[0].ar) a.c.nodes = a.c.nodes.reverse().map(n => ({...n, incoming: n.outgoing, outgoing: n.incoming}));
    if (options[0].br) b.c.nodes = b.c.nodes.reverse().map(n => ({...n, incoming: n.outgoing, outgoing: n.incoming}));
  }
  a.c.nodes.at(-1)!.outgoing = zero();b.c.nodes[0].incoming = zero();
  if (dist(a.c.nodes.at(-1)!.p, b.c.nodes[0].p) < EPS) {a.c.nodes.at(-1)!.outgoing = b.c.nodes[0].outgoing;b.c.nodes.shift();}
  a.c.nodes.push(...b.c.nodes);paths.splice(b.i, 1);
  return fromContours({...glyphs[0], letter: "Joined", runs: undefined}, paths.map(c => ({...c, paint: undefined, group: undefined})));
}
export function booleanGlyph(glyphs: VectorGlyph[], operation: "union" | "subtract" | "intersect" | "exclude"): VectorGlyph {
  if (glyphs.length < 2) throw new Error("Select two or more closed vector objects.");
  if (glyphs.some(g => contours(g).some(c => !c.closed))) throw new Error("Close open paths before applying a Boolean operation.");
  let result = resolve(paperItem(glyphs[0], true));
  for (const glyph of glyphs.slice(1)) {
    const other = resolve(paperItem(glyph, true)), previous = result;
    result = operation === "union" ? previous.unite(other, {insert: false}) : operation === "subtract" ? previous.subtract(other, {insert: false})
      : operation === "intersect" ? previous.intersect(other, {insert: false}) : previous.exclude(other, {insert: false});
    previous.remove();other.remove();
  }
  const output = fromContours({...glyphs[0], letter: operation, runs: undefined}, readPaper(result));result.remove();return output;
}
export function flattenGlyphs(glyphs: VectorGlyph[]): VectorGlyph {
  if (!glyphs.length) throw new Error("Select at least one vector.");
  const commands: VectorCommand[] = [], runs: NonNullable<VectorGlyph["runs"]> = [], groups: VectorGroup[] = [];
  const shifted = (g: VectorGroup, offset: number): VectorGroup => ({...g, start: g.start + offset, style: {...g.style}, children: g.children?.map(c => shifted(c, offset))});
  glyphs.forEach(glyph => {
    const start = commands.length;commands.push(...structuredClone(glyph.commands));
    if (glyph.runs?.length) {
      runs.push(...glyph.runs.map(r => ({...structuredClone(r), start: start + r.start})));
      const children = glyph.groups?.map(g => shifted(g, start));
      groups.push({start, count: glyph.commands.length, style: {opacity: styleFor(glyph).opacity, blend: styleFor(glyph).blend}, children});
    } else runs.push({start, count: glyph.commands.length, style: structuredClone(styleFor(glyph))});
  });
  return {...glyphs[0], letter: "Flattened", style: defaultStyle(glyphs[0].color), commands, runs, groups};
}
export function sampledContours(glyph: VectorGlyph, tolerance = .15): {points: Point[]; closed: boolean}[] {
  return contours(glyph).map(c => {
    const path = paperPath(c);path.flatten(tolerance);
    const points = path.segments.map(s => pt(s.point));path.remove();return {points, closed: c.closed};
  });
}
const clipPath = (points: Point[]) => points.map(p => ({X: Math.round(p.x * SCALE), Y: Math.round(p.y * SCALE)}));
function fromClipper(glyph: VectorGlyph, paths: Clipper.Paths): VectorGlyph {
  return fromContours({...glyph, runs: undefined}, paths.filter(p => p.length > 2).map(p => ({closed: true, nodes: p.map(v => anchor({x: v.X / SCALE, y: v.Y / SCALE}))})));
}
function clipUnion(paths: Clipper.Paths): Clipper.Paths {
  if (!paths.length) return [];
  const clipper = new Clipper.Clipper();clipper.AddPaths(paths, Clipper.PolyType.ptSubject, true);
  const result: Clipper.Paths = [];clipper.Execute(Clipper.ClipType.ctUnion, result, Clipper.PolyFillType.pftNonZero, Clipper.PolyFillType.pftNonZero);return result;
}
function offsetPaths(paths: {points: Point[]; closed: boolean}[], width: number, stroke: VectorStroke): Clipper.Paths {
  const offset = new Clipper.ClipperOffset(4, .08 * SCALE);
  const join = stroke.join === "round" ? Clipper.JoinType.jtRound : stroke.join === "bevel" ? Clipper.JoinType.jtSquare : Clipper.JoinType.jtMiter;
  paths.forEach(p => {if (p.points.length > 1) offset.AddPath(clipPath(p.points), join, p.closed ? Clipper.EndType.etClosedLine
    : stroke.cap === "round" ? Clipper.EndType.etOpenRound : stroke.cap === "square" ? Clipper.EndType.etOpenSquare : Clipper.EndType.etOpenButt);});
  const result: Clipper.Paths = [];offset.Execute(result, width / 2 * SCALE);return result;
}
function dashed(points: Point[], closed: boolean, pattern: number[]): {points: Point[]; closed: boolean}[] {
  if (!pattern.length || !pattern.some(n => n > 0)) return [{points, closed}];
  const dash = pattern.length % 2 ? [...pattern, ...pattern] : pattern;
  if (dash.some(n => !Number.isFinite(n) || n < 0)) throw new Error("Dash lengths must be non-negative.");
  let at = 0, remaining = Math.max(EPS, dash[0]), segment: Point[] = [];
  const result: {points: Point[]; closed: boolean}[] = [];
  for (let i = 0; i < points.length - 1 + Number(closed); i++) {
    let a = points[i], b = points[(i + 1) % points.length], length = dist(a, b);
    while (length > EPS) {
      const step = Math.min(length, remaining), end = add(a, mul(sub(b, a), step / length));
      if (at % 2 === 0) {if (!segment.length) segment.push(a);segment.push(end);}
      a = end;length -= step;remaining -= step;
      if (remaining < EPS) {if (segment.length > 1) result.push({points: segment, closed: false});segment = [];at = (at + 1) % dash.length;remaining = Math.max(EPS, dash[at]);}
    }
  }
  if (segment.length > 1) result.push({points: segment, closed: false});return result;
}
function widthAt(stroke: VectorStroke, t: number): number {
  const samples = [{t: 0, width: stroke.width}, ...(stroke.widths ?? []), {t: 1, width: stroke.width}].sort((a, b) => a.t - b.t);
  for (let i = 1; i < samples.length; i++) if (t <= samples[i].t) {
    const a = samples[i - 1], b = samples[i], f = b.t === a.t ? 1 : (t - a.t) / (b.t - a.t);return Math.max(0, a.width + (b.width - a.width) * f);
  }
  return stroke.width;
}
function sliceStroke(style: VectorStyle, from: number, to: number): VectorStyle {
  const stroke = style.stroke!;
  const position = (t: number) => t > 1 ? t % 1 : t;
  const source = (stroke.widths ?? []).flatMap(w => [w.t, w.t + 1]).filter(t => t > from && t < to);
  const widths = [from, ...source, to].map(t => ({t: (t - from) / Math.max(EPS, to - from), width: widthAt(stroke, position(t))}));
  return {...style, stroke: {...stroke, width: widths[0].width, widths}};
}
export function setVariableWidth(glyph: VectorGlyph, hit: SegmentHit, width: number): VectorGlyph {
  const paths = contours(glyph), c = paths[hit.contour], style = c.paint ?? styleFor(glyph), stroke = style.stroke ?? defaultStroke(glyph.color === "none" ? "black" : glyph.color);
  const widths = [...(stroke.widths ?? []).filter(w => Math.abs(w.t - hit.offset) > .01), {t: hit.offset, width}].sort((a, b) => a.t - b.t);
  const next = {...style, stroke: {...stroke, widths}};
  if (paths.length === 1 && !glyph.runs) return {...glyph, style: next};
  c.paint = next;c.group = Math.max(-1, ...paths.map(p => p.group ?? -1)) + 1;
  return fromContours(glyph, paths);
}
/** Stroke envelopes are quantized to 1e-4 units after adaptive curve sampling. */
export function outlineStroke(glyph: VectorGlyph): VectorGlyph {
  if (glyph.runs?.length) {
    if (!renderParts(glyph).some(p => p.style.stroke)) throw new Error("Select an object with a stroke.");
    return transformPaints(glyph, part => part.style?.stroke ? outlineStroke(part) : {...part, commands: []});
  }
  const style = styleFor(glyph), stroke = style.stroke;
  if (!stroke || stroke.width < 0) throw new Error("Select an object with a stroke.");
  let outlines: Clipper.Paths = [];
  const sampled = sampledContours(glyph);
  for (const c of sampled) {
    if (!stroke.widths?.length && stroke.join !== "bevel") outlines.push(...offsetPaths(dashed(c.points, c.closed, stroke.dash), stroke.width, stroke));
    else {
      const path = paperPath(contours(glyph)[sampled.indexOf(c)]), steps = Math.min(5000, Math.max(16, Math.ceil(path.length / 2)));
      const offsets = Array.from({length: steps + 1}, (_, i) => path.length * i / steps);
      path.segments.forEach(s => {const at = path.getOffsetOf(s.point);if (at !== null) offsets.push(at);});
      const dash = stroke.dash.length % 2 ? [...stroke.dash, ...stroke.dash] : stroke.dash;
      const cycle = dash.reduce((n, v) => n + v, 0);
      if (cycle > EPS) {
        let at = 0, di = 0;
        while (at < path.length && offsets.length < 20000) {at += Math.max(EPS, dash[di++ % dash.length]);offsets.push(Math.min(at, path.length));}
      }
      const sorted = [...new Set(offsets.map(v => Math.round(v * 1e8) / 1e8))].sort((a, b) => a - b);
      const on = (at: number) => {
        if (cycle <= EPS) return true;
        let phase = at % cycle;
        for (let i = 0; i < dash.length; i++) {if (phase < dash[i]) return i % 2 === 0;phase -= dash[i];}return true;
      };
      type WidthPoint = {p: Point; width: number};
      const pieces: WidthPoint[][] = [];let piece: WidthPoint[] = [];
      for (let i = 0; i < sorted.length - 1; i++) {
        const a = sorted[i], b = sorted[i + 1];
        if (b - a < EPS) continue;
        if (!on((a + b) / 2)) {if (piece.length > 1) pieces.push(piece);piece = [];continue;}
        if (!piece.length) piece.push({p: pt(path.getPointAt(Math.min(a, path.length)) ?? path.firstSegment.point), width: widthAt(stroke, a / path.length)});
        piece.push({p: pt(path.getPointAt(Math.min(b, path.length)) ?? path.lastSegment.point), width: widthAt(stroke, b / path.length)});
      }
      if (piece.length > 1) pieces.push(piece);
      const solid = (points: Point[]) => {const p = clipPath(points);if (!Clipper.Clipper.Orientation(p)) p.reverse();outlines.push(p);};
      const disk = (v: WidthPoint) => solid(Array.from({length: 32}, (_, j) => add(v.p, {x: Math.cos(j * Math.PI / 16) * v.width / 2, y: Math.sin(j * Math.PI / 16) * v.width / 2})));
      const normal = (a: Point, b: Point) => {const t = sub(b, a), l = len(t) || 1;return {x: -t.y / l, y: t.x / l};};
      for (const points of pieces) {
        for (let i = 0; i < points.length - 1; i++) {
          const a = points[i], b = points[i + 1], n = normal(a.p, b.p);
          solid([add(a.p, mul(n, a.width / 2)), add(b.p, mul(n, b.width / 2)), sub(b.p, mul(n, b.width / 2)), sub(a.p, mul(n, a.width / 2))]);
        }
        const closed = c.closed && cycle <= EPS;
        for (let i = 0; i < points.length - Number(closed); i++) {
          const v = points[i], endpoint = !closed && (i === 0 || i === points.length - 1);
          if (endpoint) {
            if (stroke.cap === "round") disk(v);
            else if (stroke.cap === "square") {
              const other = points[i === 0 ? 1 : i - 1], tangent = mul(sub(v.p, other.p), v.width / 2 / (dist(v.p, other.p) || 1)), n = normal(other.p, v.p);
              solid([add(v.p, mul(n, v.width / 2)), sub(v.p, mul(n, v.width / 2)), add(sub(v.p, mul(n, v.width / 2)), tangent), add(add(v.p, mul(n, v.width / 2)), tangent)]);
            }
            continue;
          }
          const prev = points[i === 0 ? points.length - 2 : i - 1], next = points[i + 1];
          const before = sub(v.p, prev.p), after = sub(next.p, v.p), n1 = normal(prev.p, v.p), n2 = normal(v.p, next.p);
          for (const sign of [-1, 1]) {
            const a = add(v.p, mul(n1, sign * v.width / 2)), b = add(v.p, mul(n2, sign * v.width / 2));solid([v.p, a, b]);
            if (stroke.join === "round") {
              const start = Math.atan2(a.y - v.p.y, a.x - v.p.x);let sweep = Math.atan2(b.y - v.p.y, b.x - v.p.x) - start;
              if (sweep > Math.PI) sweep -= Math.PI * 2;if (sweep < -Math.PI) sweep += Math.PI * 2;
              const steps = Math.max(1, Math.ceil(Math.abs(sweep) / .15));
              solid([v.p, ...Array.from({length: steps + 1}, (_, j) => ({x: v.p.x + Math.cos(start + sweep * j / steps) * v.width / 2, y: v.p.y + Math.sin(start + sweep * j / steps) * v.width / 2}))]);
            }
            const cross = before.x * after.y - before.y * after.x;
            if (stroke.join === "miter" && Math.abs(cross) > EPS) {
              const delta = sub(b, a), t = (delta.x * after.y - delta.y * after.x) / cross, miter = add(a, mul(before, t));
              if (dist(v.p, miter) <= v.width * 2) solid([a, miter, b]);
            }
          }
        }
      }
      path.remove();
    }
  }
  outlines = clipUnion(outlines);
  let output = fromClipper({...glyph, style: {...style, fills: [{color: stroke.color, opacity: stroke.opacity ?? 1}], stroke: undefined}}, outlines);
  if (stroke.alignment !== "center") {
    if (contours(glyph).some(c => !c.closed)) throw new Error("Inside/outside stroke alignment requires closed paths.");
    const doubled = outlineStroke({...glyph, style: {...style, stroke: {...stroke, width: stroke.width * 2, widths: stroke.widths?.map(w => ({...w, width: w.width * 2})), alignment: "center"}}});
    output = booleanGlyph([doubled, {...glyph, style: output.style}], stroke.alignment === "inside" ? "intersect" : "subtract");
    output.style = {...style, fills: [{color: stroke.color, opacity: stroke.opacity ?? 1}], stroke: undefined};
  }
  return output;
}
export function offsetGlyph(glyph: VectorGlyph, distance: number, join: VectorStroke["join"]): VectorGlyph {
  if (glyph.runs?.length) {
    return transformPaints(glyph, part => offsetGlyph(part, distance, join));
  }
  if (!Number.isFinite(distance)) throw new Error("Enter a finite offset distance.");
  const closed = sampledContours(glyph).filter(c => c.closed), open = contours(glyph).filter(c => !c.closed);
  const offset = new Clipper.ClipperOffset(4, .08 * SCALE);
  offset.AddPaths(closed.map(c => clipPath(c.points)), join === "round" ? Clipper.JoinType.jtRound : join === "miter" ? Clipper.JoinType.jtMiter : Clipper.JoinType.jtSquare, Clipper.EndType.etClosedPolygon);
  const paths: Clipper.Paths = [];offset.Execute(paths, distance * SCALE);
  const result = contours(fromClipper(glyph, paths));
  for (const c of open) {
    const path = paperPath(c), count = Math.min(5000, Math.max(8, Math.ceil(path.length / 2)));
    const points = Array.from({length: count + 1}, (_, i) => {
      const at = path.length * i / count, p = path.getPointAt(at), normal = path.getNormalAt(at);
      return anchor(p && normal ? {x: p.x + normal.x * distance, y: p.y + normal.y * distance} : c.nodes[0].p);
    });
    const shifted = paperPath({nodes: points, closed: false});shifted.simplify(.1);result.push(...readPaper(shifted));path.remove();shifted.remove();
  }
  return fromContours({...glyph, runs: undefined}, result);
}
export function simplifyGlyph(glyph: VectorGlyph, tolerance: number): VectorGlyph {
  if (!Number.isFinite(tolerance) || tolerance <= 0) return glyph;
  const result = contours(glyph).map(c => {
    if (c.nodes.length < 4) return c;
    const original = paperPath(c), originalCrossings = original.getIntersections(original).length;
    const corners = c.nodes.map((n, i) => {
      const prev = c.nodes[(i - 1 + c.nodes.length) % c.nodes.length], next = c.nodes[(i + 1) % c.nodes.length];
      const incoming = len(n.incoming) > EPS ? mul(n.incoming, -1) : sub(n.p, prev.p), outgoing = len(n.outgoing) > EPS ? n.outgoing : sub(next.p, n.p);
      const cosine = (incoming.x * outgoing.x + incoming.y * outgoing.y) / (len(incoming) * len(outgoing) || 1);
      return n.type === "corner" && cosine < .85 ? i : -1;
    }).filter(i => i >= 0);
    for (let attempt = 0; attempt < 5; attempt++) {
      const error = tolerance / 2 ** attempt;
      let candidate: paper.Path;
      if (corners.length) {
        const stops = [...new Set(c.closed ? corners : [0, ...corners, c.nodes.length - 1])].sort((a, b) => a - b);
        const joined: Anchor[] = [];
        for (let i = 0; i < stops.length - 1 + Number(c.closed); i++) {
          const start = stops[i], end = stops[(i + 1) % stops.length];
          const nodes = end > start ? c.nodes.slice(start, end + 1) : [...c.nodes.slice(start), ...c.nodes.slice(0, end + 1)];
          const piece = paperPath({nodes, closed: false});piece.simplify(error);
          const fitted = readPaper(piece)[0].nodes;piece.remove();
          if (joined.length) {joined.at(-1)!.outgoing = fitted[0].outgoing;fitted.shift();}joined.push(...fitted);
        }
        if (c.closed && joined.length > 1) {joined[0].incoming = joined.at(-1)!.incoming;joined.pop();}
        candidate = paperPath({nodes: joined, closed: c.closed});
      } else {candidate = original.clone({insert: false});candidate.simplify(error);}
      let valid = candidate.segments.length <= original.segments.length && candidate.getIntersections(candidate).length <= originalCrossings;
      const samples = Math.min(3000, Math.max(32, Math.ceil(original.length / Math.max(.25, tolerance / 2))));
      for (let i = 0; valid && i <= samples; i++) {
        const a = original.getPointAt(Math.min(original.length, original.length * i / samples)), b = candidate.getPointAt(Math.min(candidate.length, candidate.length * i / samples));
        if (!a || !b || candidate.getNearestPoint(a).getDistance(a) > tolerance || original.getNearestPoint(b).getDistance(b) > tolerance) valid = false;
      }
      if (valid && (!c.closed || Math.sign(candidate.area) === Math.sign(original.area))) {
        const output = {...c, ...readPaper(candidate)[0]};candidate.remove();original.remove();return output;
      }
      candidate.remove();
    }
    original.remove();return c;
  });
  // Guard against a contour crossing another boundary or hole after fitting.
  const before = paperItem(glyph), next = fromContours(glyph, result), after = paperItem(next);
  const valid = after.getIntersections(after).length <= before.getIntersections(before).length;
  before.remove();after.remove();return valid ? next : glyph;
}
export function roundCorners(glyph: VectorGlyph, radius: number): VectorGlyph {
  if (!Number.isFinite(radius) || radius < 0) throw new Error("Enter a positive corner radius.");
  if (!radius) return glyph;
  return fromContours(glyph, contours(glyph).map(c => ({...c, nodes: c.nodes.flatMap((n, i) => {
    if ((!c.closed && (i === 0 || i === c.nodes.length - 1)) || len(n.incoming) + len(n.outgoing) > EPS) return [n];
    const prev = c.nodes[(i - 1 + c.nodes.length) % c.nodes.length], next = c.nodes[(i + 1) % c.nodes.length];
    const u = mul(sub(prev.p, n.p), 1 / (dist(n.p, prev.p) || 1)), v = mul(sub(next.p, n.p), 1 / (dist(n.p, next.p) || 1));
    const angle = Math.acos(Math.max(-1, Math.min(1, u.x * v.x + u.y * v.y)));
    if (angle < .001 || Math.PI - angle < .001) return [n];
    const d = Math.min(radius / Math.tan(angle / 2), dist(n.p, prev.p) / 2, dist(n.p, next.p) / 2);
    if (d < EPS) return [n];
    const a = add(n.p, mul(sub(prev.p, n.p), d / dist(prev.p, n.p))), b = add(n.p, mul(sub(next.p, n.p), d / dist(next.p, n.p)));
    const first = anchor(a, "smooth"), last = anchor(b, "smooth");
    const handle = 4 / 3 * Math.tan((Math.PI - angle) / 4) * d * Math.tan(angle / 2);
    first.outgoing = mul(u, -handle);last.incoming = mul(v, -handle);return [first, last];
  })})));
}
export function splitIntersections(glyphs: VectorGlyph[]): VectorGlyph[] {
  const items = glyphs.map(g => paperItem(g)), locations = items.map(item => [...item.getIntersections(item)]);
  for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
    const hits = items[i].getIntersections(items[j]);locations[i].push(...hits);locations[j].push(...hits.map(h => h.intersection));
  }
  items.forEach((item, i) => {
    const paths = item instanceof scope.Path ? [item] : item.children as paper.Path[];
    for (const path of [...paths]) {
      const offsets = locations[i].filter(l => l.path === path).map(l => l.offset).sort((a, b) => b - a);
      let previous = Infinity;
      offsets.forEach(offset => {if (Math.abs(previous - offset) < EPS) return;previous = offset;const tail = path.splitAt(offset);if (tail && tail !== path && item instanceof scope.CompoundPath) item.addChild(tail);});
    }
  });
  return items.map((item, i) => {const output = fromContours({...glyphs[i], runs: undefined}, readPaper(item));item.remove();return output;});
}
export function containsPoint(glyph: VectorGlyph, point: Point): boolean {
  const item = paperItem(glyph);const result = item.contains(new scope.Point(point));item.remove();return result;
}
export function pointInPolygon(point: Point, polygon: Point[]): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i], b = polygon[j];
    if ((a.y > point.y) !== (b.y > point.y) && point.x < (b.x - a.x) * (point.y - a.y) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}
export function snapPoint(point: Point, scene: VectorScene, exclude: NodeRef[], grid: number, threshold: number, guides: Point[] = []): {point: Point; guides: Point[]} {
  const candidates = scene.glyphs.flatMap((g, gi) => contours(g).flatMap((c, ci) => c.nodes.flatMap((n, ni) => exclude.some(r => r.glyph === gi && r.contour === ci && r.node === ni) ? [] : [n.p]))).concat(guides);
  let x = point.x, y = point.y, dx = threshold, dy = threshold;
  const found: Point[] = [];
  if (grid > 0) {const gx = Math.round(x / grid) * grid, gy = Math.round(y / grid) * grid;if (Math.abs(x - gx) < dx) {dx = Math.abs(x - gx);x = gx;}if (Math.abs(y - gy) < dy) {dy = Math.abs(y - gy);y = gy;}}
  candidates.forEach(p => {if (Math.abs(point.x - p.x) < dx) {dx = Math.abs(point.x - p.x);x = p.x;found.push(p);}if (Math.abs(point.y - p.y) < dy) {dy = Math.abs(point.y - p.y);y = p.y;found.push(p);}});
  return {point: {x, y}, guides: found};
}
export function alignNodes(scene: VectorScene, refs: NodeRef[], axis: "x" | "y", mode: "min" | "center" | "max" | "distribute"): VectorScene {
  const nodes = refs.filter(r => !r.handle).map(ref => ({ref, node: contours(scene.glyphs[ref.glyph])[ref.contour]?.nodes[ref.node]})).filter(x => x.node);
  if (nodes.length < (mode === "distribute" ? 3 : 2)) throw new Error(mode === "distribute" ? "Select at least three anchors." : "Select at least two anchors.");
  nodes.sort((a, b) => a.node.p[axis] - b.node.p[axis]);
  const min = nodes[0].node.p[axis], max = nodes.at(-1)!.node.p[axis];
  const glyphs = [...scene.glyphs];
  nodes.forEach(({ref, node}, i) => {
    const value = mode === "min" ? min : mode === "max" ? max : mode === "center" ? (min + max) / 2 : min + (max - min) * i / (nodes.length - 1);
    glyphs[ref.glyph] = moveNodes(glyphs[ref.glyph], [ref], axis === "x" ? {x: value - node.p.x, y: 0} : {x: 0, y: value - node.p.y});
  });return {...scene, glyphs};
}
export interface RenderPart {commands: VectorCommand[]; style: VectorStyle}
/** Rebuild command ranges after geometry changes without flattening compositing. */
function transformPaints(glyph: VectorGlyph, transform: (part: VectorGlyph) => VectorGlyph): VectorGlyph {
  const source = contours(glyph), output: Contour[] = [];let nextGroup = 0;
  renderParts(glyph).forEach((part, i) => {
    const ancestors = (glyph.runs ? source.find(c => c.group === i) : source[0])?.ancestors ?? [];
    const prefix = `${ancestors.at(-1)?.key ?? ""}/paint-${i}`;
    const changed = transform({...glyph, commands: part.commands, style: {...part.style, opacity: 1, blend: "normal"}, runs: undefined, groups: undefined});
    const groups = new Map<number | undefined, number>();
    contours(changed).forEach(c => {
      if (!groups.has(c.group)) groups.set(c.group, nextGroup++);
      output.push({...c, paint: c.paint ?? styleFor(changed), group: groups.get(c.group), ancestors: [
        ...ancestors, {key: prefix, style: glyph.runs ? {opacity: part.style.opacity, blend: part.style.blend} : {opacity: 1, blend: "normal"}},
        ...(c.ancestors ?? []).map(a => ({...a, key: prefix + a.key})),
      ]});
    });
  });
  return fromContours({...glyph, style: styleFor(glyph), runs: undefined, groups: undefined}, output);
}
export function outlineObject(glyph: VectorGlyph): VectorGlyph {
  if (!renderParts(glyph).some(p => p.style.stroke)) throw new Error("Select an object with a stroke.");
  const result = transformPaints(glyph, part => {
    const style = styleFor(part), pieces = [...(style.fills.length ? [{...part, style: {...style, stroke: undefined}}] : []), ...(style.stroke ? [outlineStroke(part)] : [])];
    return pieces.length ? flattenGlyphs(pieces) : {...part, commands: []};
  });return {...result, style: {...styleFor(result), stroke: undefined}};
}
export type RenderNode = {part: RenderPart} | {style: VectorGroup["style"]; children: RenderNode[]};
export function renderTree(glyph: VectorGlyph): RenderNode[] {
  const parts = renderParts(glyph), runs = glyph.runs ?? [{start: 0, count: glyph.commands.length}];
  function groupTree(groups: VectorGroup[], begin: number, end: number): RenderNode[] {
    const result: RenderNode[] = [];let at = begin;
    const append = (from: number, to: number) => runs.forEach((run, i) => {if (run.start >= from && run.start < to) result.push({part: parts[i]});});
    groups.forEach(g => {append(at, g.start);result.push({style: g.style, children: groupTree(g.children ?? [], g.start, g.start + g.count)});at = g.start + g.count;});
    append(at, end);return result;
  }
  return groupTree(glyph.groups ?? [], 0, glyph.commands.length);
}
export function strokeHandles(glyph: VectorGlyph) {
  return contours(glyph).flatMap(c => {
  const stroke = (c.paint ?? styleFor(glyph)).stroke;if (!stroke?.widths?.length) return [];
  const path = paperPath(c), handles = stroke.widths.flatMap(w => {
    const p = path.getPointAt(path.length * w.t), normal = path.getNormalAt(path.length * w.t);
    return p && normal ? [{p: pt(p), a: {x: p.x + normal.x * w.width / 2, y: p.y + normal.y * w.width / 2}, b: {x: p.x - normal.x * w.width / 2, y: p.y - normal.y * w.width / 2}, t: w.t}] : [];
  });path.remove();return handles;});
}
export function renderParts(glyph: VectorGlyph): RenderPart[] {
  return glyph.runs?.length ? glyph.runs.map(run => ({commands: glyph.commands.slice(run.start, run.start + run.count), style: run.style}))
    : [{commands: glyph.commands, style: styleFor(glyph)}];
}
export function exportVectorSvg(scene: VectorScene, title: string): string {
  const escape = (s: string) => s.replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;"})[c]!);
  const attrs = (style: VectorStyle) => `opacity="${style.opacity}" style="mix-blend-mode:${escape(style.blend)}"`;
  const body = scene.glyphs.map(glyph => {
    const draw = (node: RenderNode): string => {
      if (!("part" in node)) return `<g ${attrs(node.style as VectorStyle)}>${node.children.map(draw).join("")}</g>`;
      const part = node.part;
    const d = escape(pathData(part.commands)), style = part.style;
    const fills = style.fills.map(fill => `<path fill="${escape(fill.color)}" fill-opacity="${fill.opacity}" d="${d}"/>`).join("");
    let stroke = "";
    if (style.stroke) {
      const s = style.stroke;
      if (s.alignment !== "center" || s.widths?.length) stroke = `<path fill="${escape(s.color)}" fill-opacity="${s.opacity ?? 1}" d="${pathData(outlineStroke({...glyph, commands: part.commands, style, runs: undefined}).commands)}"/>`;
      else stroke = `<path fill="none" stroke="${escape(s.color)}" stroke-opacity="${s.opacity ?? 1}" stroke-width="${s.width}" stroke-linecap="${s.cap}" stroke-linejoin="${s.join}" stroke-miterlimit="4"${s.dash.length ? ` stroke-dasharray="${s.dash.join(" ")}"` : ""} d="${d}"/>`;
    }
    return `<g ${attrs(style)}>${fills}${stroke}</g>`;
    };const content = renderTree(glyph).map(draw).join("");return glyph.runs?.length ? `<g ${attrs(styleFor(glyph))}>${content}</g>` : content;
  }).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${scene.width}" height="${scene.height}" viewBox="0 0 ${scene.width} ${scene.height}"><title>${escape(title)}</title>${body}</svg>`;
}

/** Browser import accepts geometry and paint only. No scripts, images, URLs, or foreign content. */
export function importVectorSvg(source: string): VectorScene {
  if (source.length > 2_000_000) throw new Error("SVG must be smaller than 2 MB.");
  const doc = new DOMParser().parseFromString(source, "image/svg+xml");
  if (doc.querySelector("parsererror") || doc.documentElement.localName !== "svg") throw new Error("Choose a valid SVG document.");
  const root = doc.documentElement;
  const box = (root.getAttribute("viewBox") ?? "").trim().split(/[\s,]+/).map(Number);
  const width = box.length === 4 ? box[2] : parseFloat(root.getAttribute("width") ?? "800"), height = box.length === 4 ? box[3] : parseFloat(root.getAttribute("height") ?? "600");
  if (![width, height].every(v => Number.isFinite(v) && v > 0 && v <= 100_000)) throw new Error("SVG dimensions must be between 0 and 100000.");
  const glyphs: VectorGlyph[] = [];
  const numeric = (el: Element, key: string, fallback = 0) => {const v = Number(el.getAttribute(key) ?? fallback);if (!Number.isFinite(v)) throw new Error("Invalid SVG geometry.");return v;};
  const color = (value: string) => {if (/url\s*\(|var\s*\(|currentColor|context-(fill|stroke)|[<>;]/i.test(value) || !CSS.supports("color", value)) throw new Error("Convert gradients, patterns, and inherited color references to solid fills before importing.");return value;};
  function walk(el: Element, parent: DOMMatrix, inherited: VectorStyle) {
    const allowed = ["svg", "g", "path", "rect", "circle", "ellipse", "line", "polygon", "polyline", "title", "desc", "metadata"];
    if (!allowed.includes(el.localName)) throw new Error(`Unsupported SVG element: ${el.localName}. Import paths and basic shapes.`);
    if (["title", "desc", "metadata"].includes(el.localName)) return;
    const inline = Object.fromEntries((el.getAttribute("style") ?? "").split(";").filter(Boolean).map(s => s.split(":").map(v => v.trim())));
    const prop = (key: string) => el.getAttribute(key) ?? inline[key];
    if (["clip-path", "mask", "filter"].some(key => prop(key) && prop(key) !== "none") || inline.transform)
      throw new Error("Expand clipping, filters, masks, and CSS transforms to SVG paths before importing.");
    const style = structuredClone(inherited);
    const fill = prop("fill");if (fill) style.fills = fill === "none" ? [] : [{color: color(fill), opacity: inherited.fills[0]?.opacity ?? 1}];
    if (prop("fill-opacity")) style.fills = style.fills.map(f => ({...f, opacity: Number(prop("fill-opacity"))}));
    style.opacity = Number(prop("opacity") ?? 1);style.blend = prop("mix-blend-mode") ?? "normal";
    const stroke = prop("stroke");if (stroke === "none") style.stroke = undefined;
    else if (stroke || style.stroke) style.stroke = {...(style.stroke ?? defaultStroke(color(stroke!))),
      color: color(stroke ?? style.stroke!.color), width: Number(prop("stroke-width") ?? style.stroke?.width ?? 1),
      opacity: Number(prop("stroke-opacity") ?? style.stroke?.opacity ?? 1),
      cap: (prop("stroke-linecap") ?? style.stroke?.cap ?? "butt") as VectorStroke["cap"],
      join: (prop("stroke-linejoin") ?? style.stroke?.join ?? "miter") as VectorStroke["join"],
      dash: prop("stroke-dasharray") && prop("stroke-dasharray") !== "none" ? prop("stroke-dasharray")!.split(/[ ,]+/).map(Number) : style.stroke?.dash ?? []};
    if (!Number.isFinite(style.opacity) || !style.fills.every(f => Number.isFinite(f.opacity)) || (style.stroke && (!Number.isFinite(style.stroke.width) || style.stroke.width < 0 || !Number.isFinite(style.stroke.opacity) || style.stroke.dash.some(n => !Number.isFinite(n) || n < 0)))) throw new Error("Invalid SVG paint.");
    if (!["normal", "multiply", "screen", "overlay", "darken", "lighten", "color-dodge", "color-burn", "hard-light", "soft-light", "difference", "exclusion", "hue", "saturation", "color", "luminosity"].includes(style.blend)) throw new Error("Unsupported SVG blend mode.");
    let matrix = parent;
    if (el.hasAttribute("transform")) {
      // SVG transforms are parsed by an inert detached SVG transform list.
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"), group = document.createElementNS(svg.namespaceURI, "g") as SVGGElement;
      svg.append(group);group.setAttribute("transform", el.getAttribute("transform")!);
      const transform = group.transform.baseVal.consolidate()?.matrix;
      if (transform) matrix = parent.multiply(new DOMMatrix([transform.a, transform.b, transform.c, transform.d, transform.e, transform.f]));
    }
    let path: paper.PathItem | undefined;
    if (el.localName === "path") path = new scope.CompoundPath({pathData: el.getAttribute("d") ?? "", insert: false});
    if (el.localName === "rect") path = new scope.Path.Rectangle({rectangle: new scope.Rectangle(numeric(el, "x"), numeric(el, "y"), numeric(el, "width"), numeric(el, "height")), radius: numeric(el, "rx"), insert: false});
    if (el.localName === "circle" || el.localName === "ellipse") {const rx = numeric(el, el.localName === "circle" ? "r" : "rx"), ry = numeric(el, el.localName === "circle" ? "r" : "ry");path = new scope.Path.Ellipse({center: [numeric(el, "cx"), numeric(el, "cy")], radius: [rx, ry], insert: false});}
    if (el.localName === "line") path = new scope.Path({segments: [[numeric(el, "x1"), numeric(el, "y1")], [numeric(el, "x2"), numeric(el, "y2")]], insert: false});
    if (["polygon", "polyline"].includes(el.localName)) {
      const coords = (el.getAttribute("points") ?? "").trim().split(/[\s,]+/).map(Number);
      if (coords.length % 2 || coords.some(v => !Number.isFinite(v))) throw new Error("Invalid SVG polygon.");
      path = new scope.Path({segments: Array.from({length: coords.length / 2}, (_, i) => [coords[i * 2], coords[i * 2 + 1]]), closed: el.localName === "polygon", insert: false});
    }
    if (path) {
      if (prop("fill-rule") === "evenodd") path = resolve(path).reorient(false, true);
      const original = fromContours({letter: el.getAttribute("id") ?? `Path ${glyphs.length + 1}`, color: style.fills[0]?.color ?? "none", commands: [], style}, readPaper(path));
      const sx = Math.hypot(matrix.a, matrix.b), sy = Math.hypot(matrix.c, matrix.d);
      const uniform = Math.abs(sx - sy) < 1e-8 && Math.abs(matrix.a * matrix.c + matrix.b * matrix.d) < 1e-8;
      const transform: [number, number, number, number, number, number] = [matrix.a, matrix.b, matrix.c, matrix.d, matrix.e, matrix.f];
      let glyph: VectorGlyph;
      const nonScaling = prop("vector-effect") === "non-scaling-stroke";
      if (style.stroke && !uniform && !nonScaling) {
        const local = {...original, style: {...style, opacity: 1, blend: "normal"}};
        const layers = [...(style.fills.length ? [{...local, style: {...local.style, stroke: undefined}}] : []), outlineStroke(local)].map(g => transformGlyph(g, transform));
        glyph = {...flattenGlyphs(layers), letter: original.letter, style: {...defaultStyle(original.color), opacity: style.opacity, blend: style.blend}};
      } else {
        glyph = transformGlyph(original, transform);
        if (glyph.style?.stroke && !nonScaling) glyph.style = {...glyph.style, stroke: {...glyph.style.stroke, width: glyph.style.stroke.width * sx, dash: glyph.style.stroke.dash.map(d => d * sx)}};
      }
      if (box.length === 4) glyph = transformGlyph(glyph, [1, 0, 0, 1, -box[0], -box[1]]);
      glyphs.push(glyph);path.remove();
    } else {
      const start = glyphs.length;
      for (const child of el.children) walk(child, matrix, style);
      if (glyphs.length > start && (style.opacity !== 1 || style.blend !== "normal")) {
        const combined = flattenGlyphs(glyphs.splice(start));
        glyphs.push({...combined, letter: el.getAttribute("id") ?? "SVG group", style: {...styleFor(combined), opacity: style.opacity, blend: style.blend}});
      }
    }
  }
  walk(root, new DOMMatrix(), defaultStyle("black"));
  if (!glyphs.length || glyphs.reduce((n, g) => n + nodeCount(g), 0) > 20_000) throw new Error("Import 1–20000 editable anchors.");
  if (glyphs.some(g => g.commands.some(c => c.points.some(p => !Number.isFinite(p.x) || !Number.isFinite(p.y))))) throw new Error("Invalid SVG coordinates.");
  return {width, height, glyphs};
}
