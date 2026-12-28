# Adding Ө ө Ү ү to a font

`/add` gives a font its missing Ө ө Ү ү. Everything runs in the browser; the
file is never uploaded. Code: `src/lib/mongol-letters/`, page: `src/pages/AddLettersPage.tsx`.

- `shapes.ts` draws. Ө/ө cut the counter of О/о in two, with a bar as thick as the
  one in Н/н. Ү is Y. ү is v with the descender of р, so stems, serifs and slant are
  the font's own. In fonts with capitals for lowercase, ү is Ү.
- `sfnt.ts` and `cff.ts` write the letters into the TrueType or PostScript font.
  Old glyphs, kerning and features keep their bytes. The family gets " MN" at the end.
- A variable font is saved as one chosen weight (`freeze`), without its hinting.
- WOFF and WOFF2 come out as TTF or OTF.

Drawing by hand (`LetterEditor.tsx`, `hand.ts`) uses the same `VectorBoard` as `/fix`. It starts
from the font's own letter; without one, from its О or У, with the automatic letter one click
away. "Фонтод нэмэх" puts the drawing into the preview and the saved file in place of the font's or the
automatic letter; until then it is a draft.
Drawings are kept per weight until another font is opened.

Limits: the new letters have no kerning pairs. Only these four letters are drawn; a font without
the rest of the Cyrillic alphabet gets a warning. TTC collections and CFF2 fonts that
are not variable are refused.

Tests: `pnpm test` (`tests/mongol-letters.test.ts`) uses `tests/fixtures/plain-font.json`, a
box-letter font made for this test.
