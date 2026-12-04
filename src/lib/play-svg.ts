import type {outlineLetters} from "../server/outline-data";

export interface LetterSnapshot {
  letter: string; width: number; height: number; size: number; color: string;
  matrix: number[]; origin: number[]; advance: number; ascent: number; descent: number;
}
export interface PlaygroundSnapshot {width: number; height: number; letters: LetterSnapshot[]}
const NS = "http://www.w3.org/2000/svg";
const number = (value: number) => String(Math.round(value * 1e6) / 1e6);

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

export function outlineSvg(snapshot: PlaygroundSnapshot, outlines: ReturnType<typeof outlineLetters>, title: string): string {
  const doc = document.implementation.createDocument(NS, "svg", null);
  const svg = doc.documentElement;
  svg.setAttribute("width", number(snapshot.width));svg.setAttribute("height", number(snapshot.height));
  svg.setAttribute("viewBox", `0 0 ${number(snapshot.width)} ${number(snapshot.height)}`);
  const heading = doc.createElementNS(NS, "title");heading.textContent = title;svg.append(heading);
  snapshot.letters.forEach((letter, index) => {
    const outline = outlines.letters[index];
    if (!outline) throw new Error("Үсгийн вектор үүсгэж чадсангүй.");
    const group = doc.createElementNS(NS, "g");
    const [ox, oy] = letter.origin, scale = letter.size / outlines.unitsPerEm;
    group.setAttribute("transform", `translate(${number(ox)} ${number(oy)}) matrix(${letter.matrix.map(number).join(" ")}) translate(${number(-ox)} ${number(-oy)})`);
    group.setAttribute("fill", letter.color);
    const baseline = letter.height / 2 + ((letter.ascent ?? outlines.ascent * scale) - (letter.descent ?? -outlines.descent * scale)) / 2;
    const glyph = doc.createElementNS(NS, "g");
    glyph.setAttribute("transform", `translate(${number((letter.width - letter.advance) / 2)} ${number(baseline)}) scale(${number(scale)} ${number(-scale)})`);
    outline.paths.forEach(path => {
      if (!path.d) return;
      const element = doc.createElementNS(NS, "path");element.setAttribute("d", path.d);
      element.setAttribute("transform", `translate(${number(path.x)} ${number(path.y)})`);glyph.append(element);
    });
    group.append(glyph);svg.append(group);
  });
  return new XMLSerializer().serializeToString(doc);
}
