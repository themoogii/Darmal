# Darmal — Studio instrument

Дармал (Darmal) is a Mongolian font library. Its visual direction combines
Dieter Rams' clear organization, Teenage Engineering's modular hardware and
CMF safety orange. The interface is a studio instrument: warm neutral canvas,
white specimen modules, precise dividers and purposeful controls. Typography
remains the subject; there are no gradients, glass effects or decorative shadows.

## Palette

| Token | Value | Use |
| --- | --- | --- |
| `--bg` | `#F4F4F0` | Warm off-white canvas |
| `--surface` | `#FFFFFF` | Matte white modules and input surfaces |
| `--press` | `#EAEAE4` | Technical grey control decks and footer |
| `--ink`, `--line` | `#141414` | Carbon text and structural borders |
| `--ink-muted` | `#666660` | Secondary copy and technical metadata |
| `--line-soft`, `--inspection-line` | `#D0D0C8` | Internal module dividers |
| `--accent` | `#FF4D00` | Safety orange actions, focus and status |
| `--accent-hover` | `#E84600` | Primary action hover |
| `--accent-ink` | `--ink` | Carbon labels on orange for readable contrast |
| `--on-ink` | `#FFFFFF` | White labels on selected carbon controls |

Orange is a functional signal. Main actions use solid orange and carbon
labels; selected filters use carbon with white labels, with orange for their
check indicator. Specimens retain neutral ink. Supporting hardware panels
use white and technical grey rather than additional accent colors.

## Typography

UI body and headings use Inter. Labels, navigation, buttons, metadata,
weights, prices and license tags use JetBrains Mono with uppercase styling
and `--label-tracking: .05em`. `--t-control` is 12px, UI body 16px, input
18px, family names 24px (22px on phones), section titles 48px (32px on phones).
The home title uses `clamp(40px, 5.7vw, 88px)`.

Actual font specimens keep their existing inline family, weight, OpenType
features, language, native text runs, fitting and writing direction. Glyph
choice labels preserve case so lowercase letters remain distinguishable.
Traditional-script reference samples keep Noto Sans Mongolian. Font families
and designer credits retain their actual spelling and capitalization.

## Shapes, spacing and motion

`--radius` is 6px for panels, `--pill` 4px for controls and `--radius-inset`
2px for inner details. Circular cursor artwork retains `--radius-round: 50%`.
All controls retain 44px minimum targets. Borders use `--line-w: 1px`.
Spacing retains the 4/8/12/16/24/32/48/64/96/128 scale, with 24px outer
padding and 14px on phones. There are no drop shadows.

`--interaction-duration` is 120ms for hover, focus, switch and navigation
states. Navigation uses immediate flat color changes; the title ink mark has
a quick fade. Reduced motion stays static. Existing title proximity, cursor,
sound and footer interactions retain their behavior. The 240px title weight
radius and title-only 112px difference cursor remain.

## Modules

- Header: carbon bottom rule, Inter wordmark with a small orange square,
  technical navigation buttons, carbon current-page state and orange hover.
- Home: editorial title and introduction share a desktop grid. Existing
  signature specimens, project searches, font links and categories occupy
  white/grey modules with fine borders. Phone layouts stack naturally.
- Library: search, support disclosure and script switch share one divided
  control deck. Categories retain their existing disclosure and counts.
  Font modules show a header with real family name, available designer,
  style count, license and existing support badges; native specimen area;
  existing tester and comparison actions. List and grid views retain their
  independent responsive layouts. `--module-preview-height` is 176px.
- Tester: selected family, sample layouts, original word editor, presets,
  direction, advanced settings and glyph inspector are separate faceplates.
  Word, headline, paragraph, poster and number samples retain their behavior.
- Reference/comparison: native samples remain untouched; metadata, weight
  rows, license panels, sharing and existing download actions use the same
  technical system. Download buttons are orange.
- Forms/admin: white bounded panels, flat inputs, technical labels, explicit
  action words, orange primary actions and a small status marker. Upload,
  validation, review and publication flows retain their existing controls.
- Footer: technical grey panel, fine top rule, mono contact information,
  secondary navigation and existing sound/back-to-top controls. The canvas
  halftone wordmark remains. Established `--footer-height: 560px` and
  `--footer-word-space: 420px` reserves remain.

The existing script switch keeps its native accessible switch and callback.
Its label now uses JetBrains Mono, a square thumb and 120ms motion;
`--script-switch-width` is 160px and travel is 125px. Its original Uiverse
attribution remains in source. Range styling uses `--range-track-height: 4px`
and `--range-thumb-size: 18px`, with orange thumbs and crisp borders.

## Retained visual and interaction assets

The six-spoke ink mark remains on headings and the existing favicon assets.
Shared-link cards retain their existing static artwork and public metadata.
The Louis Studios metaball loader retains its credit, original motion,
160px page/96px regional sizes, SVG fallback, visibility pausing and reduced
motion behavior. Loader and footer interaction colors follow the new accent.

Tester text, layouts, filters, comparison picks and expanded controls retain
existing URL state. Real reading weights, missing-glyph notices, verified
traditional-script filtering, public license information and stored font
files are independent of the interface styling. Catalogue authoring, review
notes and publication retain their existing admin presentation boundaries.

## Style implementation

`src/styles/tokens.css` supplies values; `app.css` and `forms.css` supply the
existing layout structure. `industrial.css`, loaded last, supplies this
interface treatment. New component wrappers add only real metadata and
layout structure; specimen rendering remains in the existing components.
