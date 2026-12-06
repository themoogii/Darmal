export interface Point {x: number; y: number}
export interface VectorCommand {kind: "M" | "L" | "Q" | "C" | "Z"; points: Point[]}
export interface VectorGlyph {letter: string; color: string; commands: VectorCommand[]}
export interface VectorScene {width: number; height: number; glyphs: VectorGlyph[]}
export interface PointRef {command: number; point: number}
export interface EditPoint extends PointRef {position: Point; anchor: boolean; from?: Point[]}
const equal = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y) < 1e-6;
export const pointKey = (p: PointRef) => `${p.command}:${p.point}`;
const n = (value: number) => String(Math.round(value * 1e6) / 1e6);
export function pathData(commands: VectorCommand[]): string {
  return commands.map(command => `${command.kind}${command.points.map(p => `${n(p.x)} ${n(p.y)}`).join(" ")}`).join(" ");
}
export function editPoints(commands: VectorCommand[]): EditPoint[] {
  const points: EditPoint[] = [];
  let previous: Point | undefined;
  commands.forEach((command, i) => {
    if (command.kind === "Z") {previous = undefined;return;}
    const end = command.points.at(-1)!;
    command.points.forEach((position, j) => {
      const anchor = j === command.points.length - 1;
      const from = anchor ? undefined : command.kind === "Q" ? [previous!, end] : [j === 0 ? previous! : end];
      points.push({command: i, point: j, position, anchor, from: from?.filter(Boolean)});
    });
    previous = end;
  });
  return points;
}

/** Move attached handles with their anchor, welding the closed contour seam. */
export function movePoint(commands: VectorCommand[], ref: PointRef, next: Point): VectorCommand[] {
  const source = commands[ref.command], old = source.points[ref.point];
  const delta = {x: next.x - old.x, y: next.y - old.y};
  const keys = new Set([pointKey(ref)]);
  const anchors: PointRef[] = [];
  if (ref.point === source.points.length - 1) anchors.push(ref);
  if (anchors.length) {
    let start = ref.command;
    while (start > 0 && commands[start].kind !== "M") start--;
    let end = start;
    while (end + 1 < commands.length && commands[end + 1].kind !== "M" && commands[end + 1].kind !== "Z") end++;
    if (commands[end + 1]?.kind === "Z" && equal(commands[start].points[0], commands[end].points.at(-1)!)) {
      if (ref.command === start) anchors.push({command: end, point: commands[end].points.length - 1});
      else if (ref.command === end) anchors.push({command: start, point: 0});
    }
    for (const anchor of anchors) {
      keys.add(pointKey(anchor));
      const incoming = commands[anchor.command], outgoing = commands[anchor.command + 1];
      if (incoming.kind === "C" || incoming.kind === "Q") keys.add(`${anchor.command}:${incoming.points.length - 2}`);
      if (outgoing?.kind === "C" || outgoing?.kind === "Q") keys.add(`${anchor.command + 1}:0`);
    }
  }
  return commands.map((command, i) => ({...command, points: command.points.map((p, j) => keys.has(`${i}:${j}`) ? {x: p.x + delta.x, y: p.y + delta.y} : {...p})}));
}
export function glyphBounds(glyph: VectorGlyph) {
  const points = glyph.commands.flatMap(command => command.points);
  return {minX: Math.min(...points.map(p => p.x)), maxX: Math.max(...points.map(p => p.x)),
    minY: Math.min(...points.map(p => p.y)), maxY: Math.max(...points.map(p => p.y))};
}
export function translateGlyph(glyph: VectorGlyph, x: number, y: number): VectorGlyph {
  return {...glyph, commands: glyph.commands.map(command => ({...command, points: command.points.map(p => ({x: p.x + x, y: p.y + y}))}))};
}

/** Export data only: editing handles, hit targets and grid never enter the SVG. */
export function sceneSvg(scene: VectorScene, title: string): string {
  const escape = (value: string) => value.replace(/[&<>"']/g, ch => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;"})[ch]!);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${n(scene.width)}" height="${n(scene.height)}" viewBox="0 0 ${n(scene.width)} ${n(scene.height)}"><title>${escape(title)}</title>${scene.glyphs.map(glyph => `<path fill="${escape(glyph.color)}" d="${pathData(glyph.commands)}"/>`).join("")}</svg>`;
}
