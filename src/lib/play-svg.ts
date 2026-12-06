import type {outlineLetters} from "../server/outline-data";
import {sceneSvg, type VectorScene, type VectorCommand} from "./vector-editor";

export interface LetterSnapshot {
  letter: string; width: number; height: number; size: number; color: string;
  matrix: number[]; origin: number[]; advance: number; ascent: number; descent: number;
}
export interface PlaygroundSnapshot {width: number; height: number; letters: LetterSnapshot[]}

/** Snapshot before the asynchronous font request, including current spring transforms. */
export function snapshotLetters(stage: HTMLElement): PlaygroundSnapshot {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Вектор үүсгэж чадсангүй.");
  return {width: stage.clientWidth, height: stage.clientHeight,
    letters: Array.from(stage.querySelectorAll<HTMLButtonElement>(".relax-letter"), button => {
      const style = getComputedStyle(button), size = parseFloat(style.fontSize);
      context.font = `${style.fontWeight} ${size}px ${style.fontFamily}`;
      const metrics = context.measureText(button.textContent ?? "");
      const transform = new DOMMatrix(style.transform === "none" ? undefined : style.transform);
      return {letter: button.textContent ?? "", width: button.offsetWidth, height: button.offsetHeight,
        size, color: style.color, matrix: [transform.a, transform.b, transform.c, transform.d, transform.e, transform.f],
        origin: style.transformOrigin.split(" ").slice(0, 2).map(parseFloat), advance: metrics.width,
        ascent: metrics.fontBoundingBoxAscent, descent: metrics.fontBoundingBoxDescent};
    }),
  };
}

export function vectorScene(snapshot: PlaygroundSnapshot, outlines: ReturnType<typeof outlineLetters>): VectorScene {
  return {width: snapshot.width, height: snapshot.height, glyphs: snapshot.letters.map((letter, index) => {
    const outline = outlines.letters[index];
    if (!outline) throw new Error("Үсгийн вектор үүсгэж чадсангүй.");
    const [ox, oy] = letter.origin, scale = letter.size / outlines.unitsPerEm;
    const [a, b, c, d, e, f] = letter.matrix;
    const baseline = letter.height / 2 + ((letter.ascent ?? outlines.ascent * scale) - (letter.descent ?? -outlines.descent * scale)) / 2;
    const kinds = {moveTo: "M", lineTo: "L", quadraticCurveTo: "Q", bezierCurveTo: "C", closePath: "Z"} as const;
    const commands: VectorCommand[] = outline.paths.flatMap(path => path.commands.map(command => {
      const points = [];
      for (let i = 0; i < command.args.length; i += 2) {
        const x = (letter.width - letter.advance) / 2 + (command.args[i] + path.x) * scale - ox;
        const y = baseline - (command.args[i + 1] + path.y) * scale - oy;
        points.push({x: a * x + c * y + e + ox, y: b * x + d * y + f + oy});
      }
      return {kind: kinds[command.command], points};
    }));
    return {letter: letter.letter, color: letter.color, commands};
  }).filter(glyph => glyph.commands.some(command => command.kind !== "M" && command.kind !== "Z"))};
}
export function outlineSvg(snapshot: PlaygroundSnapshot, outlines: ReturnType<typeof outlineLetters>, title: string): string {
  return sceneSvg(vectorScene(snapshot, outlines), title);
}
