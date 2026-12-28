# Darmal page structure

Darmal helps designers discover a font, verify it with Mongolian text and
symbols, compare candidates, then check its license and source.

| Page | Primary question | Actions and next steps |
| --- | --- | --- |
| Home `/` | What is Darmal and where should I start? | Project-specific library searches, catalogue previews; primary routes live in the header. |
| Library `/fonts` | Which fonts meet my requirements? | Name search, verified support filters, two Cyrillic groups, fixed specimens, shortlist. Open a font in the tester or its reference sheet. |
| Tester `/try` | Does this one font work for my text? | Edit text, change OpenType/language/direction settings, inspect glyphs, step through actual published fonts. Return to the library to browse. |
| Font `/font/<slug>` | What does this family include and how can I use it? | Family, coverage, weights, alphabet, license and source. Use the header to continue testing; toggle shortlist selection in place. |
| Compare `/compare` | Which of my candidates works best? | Display explicitly selected fonts with the same text, settings and size. Remove candidates, test one further, or return to the library to add more. Share the URL. |
| License `/license` | What usage rights should I check? | General guidance; the chosen font's source remains authoritative. |
| Add letters `/add` | My font has no Ө or Ү. Can I still use it? | Open a font file in the browser, draw the missing Ө ө Ү ү from its own letters, adjust them, download a new font file. Nothing is uploaded. |
| Submit `/submit` | How do I contribute a font? | Submit a font for review. |

## Main journeys

- Home → project search → library → tester → font reference → source.
- Library → shortlist at least two fonts → compare → test a candidate → reference.
- Home → submit a font → review by the administrator.

Discovery controls belong to the library. Editing and close-up inspection
belong to the tester. Reference content belongs to the font page. Comparison
shares editing primitives with the tester, applying them to every chosen row.
Pages share data and small components, not one screen with mode branches.

## URL and navigation contract

- Library context: `q` (name query, at most 100 characters), `needs`
  (verified capabilities), `cats` (expanded groups), `view=grid`,
  `filters=on` (expanded support-filter panel).
  `vertical=on` selects only fonts with verified traditional Mongolian
  support and uses vertical specimens; clearing it restores the Cyrillic
  view without changing the name query, explicit filters or shortlist.
- Selected font: `font=<slug>` on the tester; the path slug on font details.
  An explicit unavailable slug produces an unavailable state. Without a slug,
  the tester uses the first actual published font. Library filters never
  change which font an explicit tester link opens.
- Shortlist: `cmp=slug,slug`, retained across public pages. Comparison accepts
  `f=slug,slug` for shareable links; on that page it takes precedence over
  `cmp`, and both are synchronized after removals. No seed families are assumed.
- Tester/comparison: `ug` (up to 24 characters), `vertical`, `locl`, `tnum`,
  `smcp`, `lang`, `glyph`, `zoom`, `settings=on` (expanded advanced controls).
  `#glyphs` opens the tester at inspection. Collapsed panels preserve choices
  and show their active filters or nondefault settings.
- The header menu and contextual links carry state across pages. Library previews use a
  fixed common sample and do not overwrite the tester's text or OpenType choices.
- Name and specimen typing replace the current history entry; deliberate
  filter, category, font and shortlist changes create history entries.
- Refresh and shared links restore the same state. Unknown filter values
  are ignored. Missing shortlist entries are explained and removable.

Support filters only accept verified positive metadata. An unchecked font
is not presented as supported. The two groups remain Cyrillic with full
Ө/ө/Ү/ү support and Cyrillic without full support; traditional Mongolian
is a separate capability, not a third catalogue group.

## Content and actions

The header contains the library, tester and comparison links; the logo
returns home. License and font submission live in a compact footer navigation row.
Address, phone numbers and opening hours are available directly in the footer;
legacy `/contact` links redirect to the home footer. Each destination appears in one navigation area. Both areas
carry the current public font/editor/shortlist context. The administration
link is visible only to admins. The footer retains contact information,
back-to-top and its single speaker icon for animation sound. Body actions appear once for each
purpose; repeated record controls act on different font families. The header
comparison link uses the current shortlist. Labels and essential support/error
messages remain accessible while repeated instructional copy is omitted.

## Admin workflow

`/admin` requires the app's own admin account. The submission queue supports
status filters, font-name search, contact/file review and private notes.
Creating a catalogue draft is idempotent for each submission. A draft's
editor owns publication, credits, classification, ordering, font preview,
description, price and license information. Saving as published accepts the
linked submission; saving as draft returns it to review. Public catalogue
and reference routes only receive published fonts. Review status changes
cannot bypass publication or reject a still-published font.

Admin locations use `tab=catalogue`, `status`, `visibility`, `q`, `edit` and
`submission`; refresh preserves the open record and filters. Private notes
and contact details are never stored in URLs or public catalogue responses.

## Sharing

Initial HTML contains public sharing metadata even when JavaScript does not
run. Request middleware enriches the existing shell without server-rendering
page components. Only published, classified font metadata can appear in a
font preview; private review data is never queried. Client navigation refreshes
the matching metadata and canonical URL. The shared card is a static 1200×630
PNG, served with the app. Public workflow parameters remain in shared URLs;
unrecognized parameters and fragments are omitted from metadata URLs.
