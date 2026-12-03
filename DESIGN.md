# Darmal — Rams instrument panels

Дармал (Darmal) is a font library treated as a working studio instrument.
The visual reference is https://drams.framer.website/ and its Braun/Rams
component gallery: warm neutral housings, clear printed labels, recessed
tracks, compact push keys and a few orange actuators. This is an independent
React/CSS interpretation; Framer assets or component code are not embedded.

## Color balance: 60 / 30 / 10

The ratio guides the overall composition, rather than an exact pixel count
on every screen:

- **60% base:** warm off-white `--bg: #F3F2ED`, including the page canvas and
  header. Empty space stays quiet.
- **30% secondary:** matte grey `--press: #E6E4DD` housings, near-white
  `--paper: #F8F7F3`, white specimen displays and dark carbon structural ink.
- **10% primary orange:** `--accent: #FF4D00` on primary actions, selected
  controls, active indicators, the compact home information cap and small
  hardware details. Orange is the primary action color, not the page fill.

| Role | Token | Value |
| --- | --- | --- |
| Main canvas | `--bg` | `#F3F2ED` |
| Paper faceplate | `--paper` | `#F8F7F3` |
| Font/input display | `--surface` | `#FFFFFF` |
| Housing | `--press` | `#E6E4DD` |
| Primary ink / carbon | `--ink`, `--carbon` | `#262626` |
| Secondary text | `--ink-muted` | `#65645E` |
| Structural line | `--line` | `#BDBBB2` |
| Quiet divider | `--line-soft` | `#D0CEC5` |
| Primary action | `--accent` | `#FF4D00` |
| Action hover | `--accent-hover` | `#E84600` |

Orange controls use deep carbon `--accent-ink: #141414` labels for contrast,
including their hover state. Grey, paper and white surfaces use carbon
text with restrained secondary labels. Focus and the metaball loader use
orange again, with neutral surroundings to make the state clear.

## Typography

Inter provides readable 400-weight body text and 500-weight headings and
control labels. Body is 15px, controls 13px, inputs 16px, lead copy 18px,
small headings 22px, page headings 40px (32px on phones). The home heading
uses `clamp(36px, 4vw, 56px)`.

JetBrains Mono provides printed technical labels, weights, prices, license
metadata and status readouts at 13px with `.04em` tracking. Navigation,
body text and family names retain normal case. No decorative telemetry or
fabricated numbers are added; readouts use existing real catalogue values.

Actual specimens retain their own inline font family, weight, fitting,
feature settings, language, glyph case and native joining. Heading proximity
retains its existing behavior with 400–700 weights, 240px radius and a static
500 state. The title-only 112px difference cursor remains circular.

## Materials and controls

Panels use 6px corners, push keys 3px, and display insets 2px. Round actuators
and existing circular icon controls use 50%. Small highlights and a 2px
physical lower edge make controls feel seated in a faceplate. Recessed
fields and switch tracks use a shallow inset; panels only have an inner
highlight. Panels have no floating shadows or glass effects.

Icon-only controls adapt the circular button supplied from Uiverse.io by
Yaya12085: a dark 145-degree face, graphite rim and shallow bevel, all at the
existing 44px target size. Shared `--icon-*` tokens define the face, rim,
highlights, text, border and raised/pressed shadows. The icon uses light grey
at rest; selected, expanded and pressed controls use an orange rim and icon.
There is no repeating blink. Press travel remains 1px, keyboard focus stays
visible, and forced colors use system button/highlight colors. Comparison,
view, sample-layout, filter and footer sound controls share this treatment;
text buttons keep their existing push-key style. The small filter count sits
on the rim, preserving the centered icon. The original attribution remains
beside the adapted CSS.

Three- and four-choice text groups use mechanical keycaps adapted from
Uiverse.io by santhosh_2608. Warm grey bases, inset faces, 4px selection
travel and a steady orange LED identify the active choice. `--keycap-*`
tokens define the 56px minimum height, 112px column measure, bevel, insets,
shadows and LED. Labels retain readable JetBrains Mono with Cyrillic support.
Language and sample-text choices, catalogue visibility and submission review
states share `KeycapButton`. Groups wrap into two columns on phones. Native
button semantics, visible focus and existing URL/form state remain intact;
reduced motion removes travel, and forced colors retain a selected outline.
The circular icon controls, binary switches and long preset lists retain
their established treatments. Selection lights are steady, with no pulsing.

Physical treatment tokens: `--control-fill: #F7F6F2`,
`--control-edge: #B8B6AD`, `--control-highlight: #FFFFFF`,
`--control-shadow`, `--control-pressed-shadow`, `--well-shadow`, and
`--module-edge`. Switch tracks use `--switch-well: #CECBC1` and
`--switch-well-shadow` for a clearly recessed neutral rail. Press travel is
`--control-travel: 1px`. Hover and state
changes take 120ms. Reduced motion remains static. Touch targets remain at
least 44px, with accessible labels and keyboard focus.

The existing native script switch becomes a recessed track with a circular
actuator. Its callback, checkbox semantics, label text, 160px width and
125px thumb travel stay the same. Orange indicates the checked state.
Parent-qualified selectors keep pseudo-element styling stable when its
component stylesheet loads. Its original Uiverse attribution remains.

## Layout and components

A centered 1200px column uses 24px outer padding (16px on phones). Module
gaps are 24px, element gaps 12px and section gaps 64px. The header is about
80px. There is no new sidebar, route or navigation destination.

- **Header:** compact wordmark with an orange tab, existing icon/text links,
  light selected housing and an orange index line.
- **Home:** a calm headline and compact orange information cap. Existing
  signature glyphs sit inside a white display window in a grey housing,
  with a small 48×6px orange index strip. Project searches, font links and
  category searches retain their existing destinations.
- **Catalogue:** grey category housings and three/two/one-column specimen
  cassettes. Real family/credits/style/license/support metadata appears on
  the housing; actual type appears in the white display. Existing tester
  and reversible comparison actions remain. List mode is still distinct.
  Shared subgrid rows align display and action boundaries when metadata wraps.
- **Tester:** selected family, sample-layout keys, original word editor,
  presets, direction and advanced feature controls form coherent faceplates.
  All word/headline/paragraph/poster/number views and independent URL drafts
  retain their behavior. No decorative nonfunctional knobs are added.
- **Reference and comparison:** native samples remain neutral, with readable
  license/weight information, existing sharing and orange download actions.
- **Forms/admin:** paper panels, recessed inputs, explicit action labels,
  orange primary actions and real status indicators. Upload, review, save,
  revision and publication behavior are unchanged.
- **Footer:** matte grey rear panel, carbon halftone lettering, orange
  interaction warmth and the existing sound/back-to-top controls. Existing
  contact links and secondary navigation remain. The 560px height and 420px
  wordmark reserve stay intact.

Browser identity and static shared-link artwork keep their existing assets.
The supplied Louis Studios metaball loader retains credit, original motion,
SVG fallback, reduced-motion and visibility-pausing behavior; it follows the
orange accent on neutral backgrounds.
The initial SVG rotates in CSS before application JavaScript loads. Explicit
zero speed, reduced motion and forced colors keep it static; mounted visibility
handlers can pause and resume it.

## Implementation boundary

Visual values live in `src/styles/tokens.css`; `industrial.css` supplies the
Rams hardware treatment after existing structural CSS. This change styles
existing controls; it does not introduce new data, query logic, routes,
preview algorithms or download behavior. Public URL state and authenticated
admin boundaries remain independent of visual presentation.
