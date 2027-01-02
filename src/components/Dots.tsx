import type {CSSProperties} from "react";

/* Seven rows from cap height to baseline, two more below it. Each # is one square dot. */
const GLYPHS: Record<string, string> = {
  "0": ".###. #...# #...# #...# #...# #...# .###.",
  "1": "..#.. .##.. ..#.. ..#.. ..#.. ..#.. .###.",
  "2": ".###. #...# ....# ...#. ..#.. .#... #####",
  "3": ".###. #...# ....# ..##. ....# #...# .###.",
  "4": "...#. ..##. .#.#. #..#. ##### ...#. ...#.",
  "5": "##### #.... ####. ....# ....# #...# .###.",
  "6": "..##. .#... #.... ####. #...# #...# .###.",
  "7": "##### ....# ...#. ..#.. ..#.. ..#.. ..#..",
  "8": ".###. #...# #...# .###. #...# #...# .###.",
  "9": ".###. #...# #...# .#### ....# ...#. .##..",
  "%": "##..# ##..# ...#. ..#.. .#... #..## #..##",
  "/": "....# ....# ...#. ..#.. .#... #.... #....",
  "-": "..... ..... ..... ##### ..... ..... .....",
  "О": ".###. #...# #...# #...# #...# #...# .###.",
  "о": "..... ..... .###. #...# #...# #...# .###.",
  "У": "#...# #...# #...# .#### ....# ....# .###.",
  "у": "..... ..... #...# #...# #...# .#### ....# ....# .###.",
  "Ө": ".###. #...# #...# ##### #...# #...# .###.",
  "ө": "..... ..... .###. #...# ##### #...# .###.",
  "Ү": "#...# #...# #...# .#.#. ..#.. ..#.. ..#..",
  "ү": "..... ..... #...# #...# .#.#. .#.#. ..#.. ..#.. ..#..",
  "₮": "####### ...#... ...###. .###... ...###. .###... ...#...",
  "№": "#...#..... ##..#..##. #.#.#.#..# #.#.#.#..# #..##..##. #...#..... #...#.####",
  "«": "...... ..#..# .#..#. #..#.. .#..#. ..#..# ......",
  "»": "...... #..#.. .#..#. ..#..# .#..#. #..#.. ......",
};
const MARKS = {
  check: "....... ......# .....## #...##. ##.##.. .###... ..#....",
  cross: "#.....# .#...#. ..#.#.. ...#... ..#.#.. .#...#. #.....#",
  unknown: ".###. #...# ....# ..##. ..#.. ..... ..#..",
  out: ".#### ...## ..#.# .#..# #....",
  up: "...#... ..###.. .#.#.#. #..#..# ...#... ...#... ...#...",
  heart: ".##.##. #..#..# #.....# .#...#. ..#.#.. ...#...",
  hearted: ".##.##. ####### ####### .#####. ..###.. ...#...",
  sound: "...#..#.. ..##...#. ####.#..# ####..#.# ####.#..# ..##...#. ...#..#..",
  silent: "...#..... ..##..... ####.#.#. ####..#.. ####.#.#. ..##..... ...#.....",
  compare: "####.#### #..#.#..# #..#.#..# #..#.#... #..#...#. #..#..### ####...#.",
} as const;
export type DotMarkName = keyof typeof MARKS;

const rowsOf = (glyph: string) => glyph.split(" ");

/** The dots of a text as rows of marks, one empty column between characters. Null if a character has no dots. */
export function dotRows(text: string) {
  const glyphs = [...text].map(character => character === " " ? Array<string>(7).fill("..") : GLYPHS[character] && rowsOf(GLYPHS[character]));
  if (!glyphs.length || glyphs.some(glyph => !glyph)) return null;
  const drawn = glyphs as string[][], height = Math.max(...drawn.map(glyph => glyph.length));
  return Array.from({length: height}, (_, y) => drawn.map(glyph => glyph[y] ?? ".".repeat(glyph[0].length)).join("."));
}

function Drawing({rows, className}: {rows: string[]; className: string}) {
  const path = rows.flatMap((row, y) => [...row].map((dot, x) => dot === "#" ? `M${x + .07} ${y + .07}h.86v.86h-.86z` : "")).join("");
  return <svg className={className} viewBox={`0 0 ${rows[0].length} ${rows.length}`} aria-hidden="true"
    style={{"--cols": rows[0].length, "--rows": rows.length} as CSSProperties}><path fill="currentColor" d={path} /></svg>;
}

/** A small sign in square dots. It is decoration: the control around it carries the name. */
export function DotMark({name}: {name: DotMarkName}) {
  return <Drawing rows={rowsOf(MARKS[name])} className="dots" />;
}

/** Numbers and a few letters in square dots, read aloud and copied as ordinary text. */
export function DotText({children, large = false}: {children: string | number; large?: boolean}) {
  const text = String(children), rows = dotRows(text);
  if (!rows) return <>{text}</>;
  return <span className="dot-text"><span className="sr">{text}</span><Drawing rows={rows} className={large ? "dots dots-large" : "dots"} /></span>;
}
