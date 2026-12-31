import {outlineObject, renderParts} from "../vector-engine";
import type {Point, VectorCommand, VectorScene} from "../vector-editor";
import {bounds, resolved, rounded, uniteAll, type Contour, type Glyph, type Pt, type Seg} from "./shapes";

// Between a font's glyph and the letter editor's scene: same shape, flipped and scaled.
const EM = 360, SIDE = 520;

function place(glyph: Glyph, unitsPerEm: number) {
  const box = bounds(glyph.contours), scale = EM / unitsPerEm;
  return {scale, x: SIDE / 2 - (box.left + box.right) / 2 * scale, y: SIDE / 2 + (box.top + box.bottom) / 2 * scale};
}

export function sceneOf(glyph: Glyph, unitsPerEm: number, letter: string): VectorScene {
  const {scale, x, y} = place(glyph, unitsPerEm), point = (p: Pt): Point => ({x: x + p[0] * scale, y: y - p[1] * scale});
  const commands = glyph.contours.flatMap((contour): VectorCommand[] => [
    {kind: "M", points: [point(contour[0][0])]},
    ...contour.map((seg): VectorCommand => ({kind: (["L", "Q", "C"] as const)[seg.length - 2], points: seg.slice(1).map(point)})),
    {kind: "Z", points: []},
  ]);
  return {width: SIDE, height: SIDE, glyphs: [{letter, color: "black", commands}], guides: [{axis: "y", position: y}]};
}

function contoursOf(commands: VectorCommand[], unplace: (p: Point) => Pt): Contour[] {
  const out: Contour[] = [];
  let contour: Contour = [], pen: Pt = [0, 0], start: Pt = [0, 0];
  const close = () => {
    if (contour.length && Math.hypot(pen[0] - start[0], pen[1] - start[1]) > .01) contour.push([pen, start]);
    if (contour.length) out.push(contour);
    contour = [];
  };
  for (const {kind, points} of commands) {
    const p = points.map(unplace);
    if (kind === "M") {close();start = pen = p[0];}
    else if (kind === "Z") {close();pen = start;}
    else {contour.push([pen, ...p] as Seg);pen = p[p.length - 1];}
  }
  close(); // a fill closes an open path, and so does the font
  return out;
}

/** The drawing as one glyph; null when nothing is left to fill. `from` is the glyph the drawing started as. */
export function glyphOfScene(scene: VectorScene, from: Glyph, unitsPerEm: number): Glyph | null {
  const {scale, x, y} = place(from, unitsPerEm), unplace = (p: Point): Pt => [(p.x - x) / scale, (y - p.y) / scale];
  const parts = scene.glyphs.filter(glyph => glyph.commands.length)
    .map(glyph => renderParts(glyph).some(part => part.style.stroke) ? outlineObject(glyph) : glyph)
    .flatMap(glyph => renderParts(glyph)).filter(part => part.style.fills.length)
    .map(part => resolved(contoursOf(part.commands, unplace))).filter(part => part.length);
  if (!parts.length) return null;
  const contours = rounded(uniteAll(parts, from.contours));
  if (!contours.length) return null;
  // The right side keeps its own space when the letter grows or shrinks.
  return {contours, advance: Math.max(1, Math.round(from.advance + bounds(contours).right - bounds(from.contours).right))};
}
