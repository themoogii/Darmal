import {create} from "fontkit";

/** Each playground tile is shaped independently, exactly like its native button. */
export function outlineLetters(bytes: Buffer, letters: string[], weight: number) {
  const source = create(bytes);
  if (!("characterSet" in source)) throw new Error("Нэг фонтын файл шаардлагатай.");
  const axis = source.variationAxes?.wght;
  const font = axis ? source.getVariation({wght: Math.max(axis.min, Math.min(axis.max, weight))}) : source;
  const missing = [...new Set(letters.filter(letter => Array.from(letter).some(ch => !font.hasGlyphForCodePoint(ch.codePointAt(0)!))))];
  if (missing.length) throw new Error(`Вектор болгох үсэг энэ фонтод алга: ${missing.join(" ")}. Өөр фонт сонгоно уу.`);
  return {
    unitsPerEm: font.unitsPerEm, ascent: font.ascent, descent: font.descent,
    letters: letters.map(letter => {
      const run = font.layout(letter);
      let x = 0, y = 0;
      const paths = run.glyphs.map((glyph, index) => {
        const position = run.positions[index];
        const path = {d: glyph.path.toSVG(), commands: glyph.path.commands.map(command => ({command: command.command, args: [...command.args]})), x: x + position.xOffset, y: y + position.yOffset};
        x += position.xAdvance; y += position.yAdvance;
        return path;
      });
      return {advanceWidth: run.advanceWidth, paths};
    }),
  };
}
