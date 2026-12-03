# Darmal — Light industrial catalogue

Дармал (Darmal) follows the supplied Teenage Engineering catalogue reference:
a near-white field, quiet thin typography, hairline divisions and straight
edges. The font specimens are the rich objects on the page. Existing
specimen families, weights, fitting, OpenType settings and joining remain
independent of interface typography.

## Palette

| Role | Token | Value |
| --- | --- | --- |
| Canvas mist | `--bg` | `#F6F8F7` |
| Specimen surface | `--surface` | `#FFFFFF` |
| Primary ink | `--ink`, `--line` | `#000000` |
| Carbon showcase / footer | `--carbon`, `--ink-soft` | `#0F0E12` |
| Steel hairline | `--line-soft`, `--press` | `#E5E5E5` |
| Graphite on dark surfaces | `--graphite` | `#B2B2B2` |
| Readable secondary text | `--ink-muted` | `#666660` |
| Primary safety orange | `--accent` | `#FF4D00` |
| Primary hover | `--accent-hover` | `#E84600` |

Orange is the primary action and selection color, replacing the reference's
blue links and amber exception. Downloads, submission actions, active
controls, selected comparison icons, focus rings and loader use orange.
Solid orange actions use black labels for contrast. The rest of the
interface stays neutral. No gradients or shadows are used.

## Type

Inter substitutes for the reference's te-20 and te-40. UI body copy uses
`--ui-weight-thin: 100`; controls, headings and metadata use
`--ui-weight-light: 300`. Reading introductions also use 300 for clarity.
Body/captions/control labels are 13px,
subheadings 19px, small headings/brand 24px and main headings 40px with
1.11 leading. Normal case and normal tracking replace uppercase monospace.
Input text remains 16px for comfortable phone editing. Supporting text on
the light canvas stays dark enough to read; graphite is reserved for the
carbon footer.

Heading proximity retains its existing interaction with visual weights
100–300 and a 240px radius. The existing title cursor remains a 112px
circular difference cursor. UI type styling never overrides actual font
specimens, glyph context, real reading weights or native vertical runs.
Glyph choices retain their case.

## Layout and shape

The content column uses `--page-max-width: 1200px`, centered with 22px outer
padding (15px on phones). Catalogue gutters use `--catalogue-gap: 22px`,
row/element gaps `--catalogue-element-gap: 15px`, section spacing
`--catalogue-section-gap: 66px`. Dark showcase padding uses
`--catalogue-band-pad: 66px`; footer top padding uses
`--catalogue-footer-pad: 33px`. The header is approximately 66px tall.

All bounded interface corners are square: `--radius`, `--radius-inset` and
`--pill` are zero. There are no filled container plates around cards and no
shadows. One-pixel steel-grey rules divide catalogue columns and sections.
White specimen cells fill their available width without inner padding.
Existing 44px touch targets, accessible labels and keyboard focus remain.
Transitions stay fast at 120ms; reduced motion remains static.

## Components

- Navigation is a quiet wordmark plus hairline 20px icons above labels.
  Existing links and comparison counts remain. Current-page icons and
  underlines use orange; links have no filled pill backgrounds.
- Home introduces the library with a 40px light headline and small body
  copy. Its existing signature glyphs occupy a full-width carbon showcase,
  replacing photographed hardware with the library's actual medium.
  Project searches and font previews remain in open ruled sections.
- Library grid uses three columns on desktop, two on intermediate screens
  and one on phones. Native specimens come first, then real family,
  designer (when available), style count, license and support information.
  List mode remains a distinct row layout. Existing tester and comparison
  actions remain, with orange primary controls.
- Search, script filtering, capability filters and tester settings sit in
  open hairline bands. Inputs are flat and square. Active selections use
  orange. Native switch semantics and URL state remain unchanged.
- Tester layouts, glyph inspector, comparisons and font reference pages
  use the same fine rules. All sample content and download destinations
  remain owned by their existing components.
- Forms and admin editors retain every existing field and explicit action
  label, using square white surfaces and light borders. Review, upload,
  save and publication behavior are unchanged.
- Footer is carbon with reversed thin text and graphite supporting details.
  The existing halftone wordmark, sound control, contact information and
  back-to-top remain. The established 560px height / 420px wordmark reserve
  remain; only colors, type and wrapper styling change.

The owner-supplied Louis Studios metaball loader retains its credit,
original motion, 160px page / 96px region sizes, SVG fallback and visibility
pausing. Its orange follows the primary token. Browser identity and static
shared-link artwork retain their existing assets. No product photography,
fake designer credits or decorative marketing content is added.

## Implementation

Values live in `src/styles/tokens.css`; the reference treatment lives in
`industrial.css`, loaded after existing structural styles. UI-only icon and
metadata wrappers preserve links and events. Public URL state, catalogue
queries, font rendering, downloads and admin data flows remain independent
of the visual treatment.
