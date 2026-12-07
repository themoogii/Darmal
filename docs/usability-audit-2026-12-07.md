# Darmal usability audit — 7 December 2026

The new Library / Try / Fix Letters navigation makes the product easier to
understand. Browsing is usable, and the shared visual language is consistent.
The biggest remaining problems concern editing safely and reaching the next
step in testing/comparison. Another broad visual redesign is not the first
priority.

This is an expert walkthrough with browser measurements, not a user study.
Recommendations below distinguish observed behavior from likely confusion.
No application changes were made during this review.

## Coverage and evidence

Reviewed Home/Discover, Library, single-font Try, comparison, font reference,
Fix Letters, Stress, License, Submit, Login, and the not-found page at 1440,
390, and 320px widths with a 900px viewport height: 33 page states. None
showed horizontal document overflow or an uncaught browser error during these
checks. This does not establish that every control is usable.

Additional checks covered the editor at 390×844 and 844×390, comparison
selection, an empty library search, editing/preset/Back behavior, and empty
submission validation. Authenticated visual reviews covered the catalogue
admin list and empty font editor. Visual reviews also covered comparison,
submission, and the initial download verification panel.

Live SMS delivery, completed submissions, and saved/published admin changes
were not exercised. Download conclusions concern the visible initial panel
and the implemented next steps, not a completed live verification.

## Fix first

### 1. Phone Properties panel is too short to operate — High

At `/fix?font=pt-sans&fixGlyph=Ө` on a 390×844 viewport, the canvas was 181px
high with Properties closed. Opening Properties left a 160px canvas and a
Properties panel only 25px high. Its first section header is 44px high and
its content scrolls through roughly 1,034px. The panel is smaller than a
single normal control.

**Impact:** Phone users cannot comfortably inspect or change essential glyph
properties, even though the page has no horizontal overflow.

**Recommendation:** Give Properties a usable sheet or dedicated editing view
on phones. Let it use most of the workspace while open, with a clear return
to the canvas. Preserve the current selection and drawing when switching.

Relevant implementation: `src/styles/minimal.css` vector workspace/Properties
layout and `src/components/VectorBoard.tsx` Properties disclosure.

### 2. Changing the source silently discards vector work — High

Reproduction: open the Ө preset, select the glyph, move it with an arrow key,
select the Ү preset, then press browser Back. The Ө glyph returns with its
original geometry; the moved version is gone. The source/font/target key
remounts the workspace and its local draft/history. No warning or recovery
appeared. Changing fonts or leaving/reloading the page also discards drafts.
The page says the font file stays unchanged but does not explain these loss
triggers beside the controls.

**Impact:** A routine exploratory action can erase substantial drawing work.

**Recommendation:** Retain drafts per font/source/target while switching.
For actions that still discard work, show a clear unsaved state and offer
export/keep/discard before proceeding. Longer-term draft recovery should
restore editing history or clearly explain its limits.

Relevant implementation: `src/routes/fix.tsx` workspace key and
`src/components/FontFixWorkspace.tsx` local draft.

## Improve the main journeys

### 3. Comparison selection has a weak next step — Medium

After selecting two fonts near the top of Library at 1440×900, the comparison
action started around y=1,953, below the complete catalogue. There was no
comparison count in the visible header. The selected icons changed, but the
next action was off-screen.

**Recommendation:** Show one compact selection summary and “Compare 2 fonts”
action when fonts are selected, accessible without reaching the end of the
catalogue. Avoid adding a second independent comparison action elsewhere on
the same screen.

Relevant implementation: `src/pages/LibraryPage.tsx` shortlist placement.

### 4. Comparison samples appear before their font names — Medium

At 1440×900 with PT Sans and PT Serif selected, the first sample started at
y≈464 and its font name at y≈904. The second sample started at y≈1,005 and
its name at y≈1,446. In the initial viewport, the visitor sees an unlabeled
sample rather than an immediately readable comparison.

**Recommendation:** Put each font name and removal action above its sample.
Reduce the controls/header stack and offer a compact comparison presentation
so the relationship between the selected fonts is apparent sooner.

Relevant implementation: `src/pages/ComparePage.tsx` row order and specimen size.

### 5. Single-font Try lacks direct font selection — Medium

The selected family has only Previous and Next buttons. The browser check
found no font picker in this mode. Choosing a particular family requires
stepping through the catalogue or returning to Library, although Fix Letters
already has a direct picker.

**Recommendation:** Reuse a searchable family picker in Try. Keep the arrows
for quick browsing and retain the current text/settings when changing family.

Relevant implementation: `src/pages/TesterPage.tsx` selection row.

### 6. Fix Letters needs clearer task instructions and output naming — Medium

The preset “Ө ← О” loads an О outline labeled as Ө. It does not draw the
crossbar automatically. The top sentence correctly says the font file stays
unchanged, but there is no short explanation of what the user must draw or
how to use the saved result. The toolbar’s English tool names also switch
language from the surrounding Mongolian interface.

**Recommendation:** Explain each preset in plain language, for example:
“Start from О and draw the middle stroke to make Ө.” Label export explicitly
as saving an SVG outline and explain that the result is artwork rather than
an installable repaired font. Link a missing Ө/Ү in the glyph inspector
directly to the corresponding preset, carrying the selected font.

Relevant implementation: `src/routes/fix.tsx`, `src/lib/font-fix.ts`, and
`src/components/SpecimenTools.tsx` missing-glyph inspector.

### 7. Download expectations change after the click — Medium

A Mongolian font page’s “font name татах” action opens an English verification
panel. It requests a phone number, explains a 150 ₮ operator SMS charge, and
ultimately opens an external download source. A direct font-file download is
not guaranteed. The charge and licensing distinction are present, but the
initial action does not prepare visitors for this sequence.

**Recommendation:** Use the same interface language through the flow. Explain
before starting: verify phone → send SMS (150 ₮ operator charge) → open the
font’s source. Distinguish the SMS charge from the font’s license price and
name the next action specifically. Keep the existing no-account explanation.

Relevant implementation: `src/components/FontDownload.tsx`.

### 8. General license prices can be mistaken for universal prices — Medium

License lists 45,000 ₮ for personal use, 180,000 ₮ for commercial use, and
320,000 ₮ for a complete family. Those are fixed general amounts, while
font pages have their own price/license records. A later note says each
font’s information governs its terms.

**Recommendation:** If these are examples, label them as examples next to
the amounts. Otherwise explain exactly which fonts/offers they apply to.
Keep actual font terms authoritative and separate from the SMS charge.

Relevant implementation: `src/components/LicenseSection.tsx`.

### 9. Empty Library results offer little recovery guidance — Medium

A search for an unmatched name shows “no matching font” but no clear/reset
action in the empty state. Script filtering can also lead to an empty
catalogue. The visitor must infer which control to change. Phone Discover
already offers a filter-clear action in its own empty state.

**Recommendation:** Show the active cause and one appropriate recovery action:
clear the search, remove active filters, or return to Cyrillic. Preserve
unrelated selections and entered test text.

Relevant implementation: `src/pages/LibraryPage.tsx` empty state.

## Secondary improvements

### 10. Try repeats its heading hierarchy — Low

The global Try destination, page heading “Турших”, mode control, and section
heading “Үгээр турших” or “Харьцуулах” repeat the same context. The large
section heading consumes room before the useful content. In comparison this
contributes to font names and samples starting too far down.

**Recommendation:** Use one page title, a clearly grouped mode control, then
the selected family or comparison content. Make the text-entry label visible
instead of relying entirely on the existing screen-reader label.

Relevant implementation: `src/routes/try.tsx`, `src/pages/TesterPage.tsx`, and
`src/pages/ComparePage.tsx`.

### 11. Admin saving is far from the editor heading — Medium for staff

The empty editor has a clear heading and Close action, but identity, upload,
font metrics, source, description, license, and publication fields form one
long sequence. Save and publication controls appear near the bottom. The
code has a dirty flag, but it does not guard closing or switching records.

**Recommendation:** Group the fields by purpose, keep draft/published state
visible, and keep the single Save action reachable while editing. Protect
unsaved changes when closing or selecting another record. Do not duplicate
the Save action at several points.

Relevant implementation: `src/pages/AdminPage.tsx` FontEditor.

## What is working

- Library / Try / Fix Letters gives the main tasks distinct destinations.
- Comparison now belongs to Try, and legacy links retain a way to reach it.
- Stress has one clear activity and does not expose editing controls.
- Native font previews remain the focus; surfaces and typography are consistent.
- The checked public states had no horizontal page overflow at narrow widths.
- Support badges distinguish available, missing, and unchecked states by shape
  as well as wording; the glyph inspector includes a legend.
- Empty submission validation identified four missing/invalid requirements and
  focused the first name field. File formats and the 20 MB limit are stated.
- The reference page groups family information, weights, alphabet, and license.
- The download panel already discloses the SMS charge, no-account requirement,
  and the distinction between verification and buying a license.

## Recommended implementation order

1. Make phone Properties usable and protect vector drafts from accidental loss.
2. Make comparison selection/action visible and label samples before showing them.
3. Add direct font selection to Try and clearer preset/SVG instructions to Fix.
4. Clarify the download sequence/language and the scope of license prices.
5. Improve empty-state recovery, simplify Try headings, and refine staff editing.

Validate the changes through complete task walkthroughs, not only page-fit
checks: select two fonts and compare, find a named family in Try, draw a
correction and switch away/back safely, change Properties on a phone, and
understand the SMS charge and resulting download destination before proceeding.
