# Darmal — quiet electronic instruments

Дармал (Darmal) is a font library treated as a working studio instrument.
The latest visual reference is https://www.midlife.engineering/: a quiet
cool-grey page surrounding a charcoal electronic instrument, inset screens,
closely fitted controls, generous outer space and precise orange indicators.
The Rams reference at https://drams.framer.website/ remains part of the
functional hardware vocabulary. This is an independent React/CSS
interpretation; no reference assets, Framer code or audio are embedded.

## Color balance: 60 / 30 / 10

The ratio guides the overall composition, rather than an exact pixel count
on every screen:

- **60% base:** cool light grey `--bg: #EBEBEB`, including the page canvas and
  header. Empty space stays quiet.
- **30% secondary:** matte grey `--press: #DFDFDD` housings, near-white
  `--paper: #F4F4F2`, white specimen displays and dark carbon structural ink.
- **10% primary orange:** `--accent: #FF4D00` on primary actions, selected
  controls, active indicators, category counts and small hardware details. Orange is the primary action color, not the page fill.

| Role | Token | Value |
| --- | --- | --- |
| Main canvas | `--bg` | `#EBEBEB` |
| Paper faceplate | `--paper` | `#F4F4F2` |
| Font/input display | `--surface` | `#FFFFFF` |
| Housing | `--press` | `#DFDFDD` |
| Primary ink / carbon | `--ink`, `--carbon` | `#262626` |
| Secondary text | `--ink-muted` | `#626260` |
| Structural line | `--line` | `#BFBFBC` |
| Quiet divider | `--line-soft` | `#D0D0CD` |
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
uses `clamp(36px, 4.5vw, 64px)` with tighter tracking. The large decorative
home glyph display uses `clamp(64px, 12vw, 176px)` at 500 weight.

JetBrains Mono provides printed technical labels, weights, prices, license
metadata and status readouts at 13px with `.04em` tracking. Navigation,
body text and family names retain normal case. No decorative telemetry or
fabricated numbers are added; readouts use existing real catalogue values.

Actual specimens retain their own inline font family, weight, fitting,
feature settings, language, glyph case and native joining. Heading proximity
retains its existing behavior with 400–700 weights, 240px radius and a static
500 state. The title-only 112px difference cursor remains circular.

## Materials and controls

Panels use 12px corners, push keys 6px, and display insets 4px. Round actuators
and existing circular icon controls use 50%. Small highlights and a 2px
physical lower edge make controls feel seated in a faceplate. Recessed
fields and switch tracks use a shallow inset; panels only have an inner
highlight with a small ambient shadow. The homepage and tester use
charcoal instrument housings with soft grounding shadows and dark inset
displays; catalogue specimens remain white. There are no glass effects.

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

Physical treatment tokens: `--control-fill: #F7F7F5`,
`--control-edge: #B6B6B2`, `--control-highlight: #FFFFFF`,
`--control-shadow`, `--control-pressed-shadow`, `--well-shadow`, and
`--module-edge`. Switch tracks use `--switch-well: #CECBC1` and
`--switch-well-shadow` for a clearly recessed neutral rail. Press travel is
`--control-travel: 1px`. Hover and state
changes take 120ms. Reduced motion remains static. Touch targets remain at
least 44px, with accessible labels and keyboard focus.

The existing native script switch becomes a recessed track with a circular
actuator. Its callback, checkbox semantics, label text, 160px width and
derived thumb travel stay aligned. Orange indicates the checked state.
Parent-qualified selectors keep pseudo-element styling stable when its
component stylesheet loads. Its original Uiverse attribution remains.

Nested control curves are concentric: the outer radius equals the inner
radius plus the visible gap and border. The script track radius is half
its 34px height (17px), with a centered 26px thumb and equal 4px end gaps.
Its travel is derived from width minus track height. Circular 44px buttons
sit in 27px-radius trays (22px + 4px padding + 1px border); the tester rail
adds its own padding and border to that radius. The library toolbar uses
21px corners around the inset search field and 41px end caps around the
rounded controls. On phones the lower script row retains those rounded
bottom corners. Feature switches use pill tracks and circular thumbs.
The derived tokens are `--control-tray-radius`, `--control-rail-radius`,
`--library-toolbar-radius-start`, `--library-toolbar-radius-end`,
`--library-control-end-inset`,
`--script-switch-radius` and `--script-switch-inset`.

## Layout and components

A centered 1200px column uses 24px outer padding (16px on phones). Module
gaps are 24px, element gaps 12px and section gaps 80px. The header is about
80px. Public tools use the shared header and footer.

- **Header:** compact wordmark with an orange tab, existing icon/text links,
  an orange round identity light, light selected housing and an orange index line.
- **Home:** a quiet large headline and plain supporting copy. Main navigation
  owns Library and Tester entry; the hero and decorative instrument have no
  duplicate navigation actions. Signature glyphs sit in a charcoal instrument
  with a dark inset display, small printed labels and orange indicator. Project searches,
  font links and category searches retain their existing destinations.
- **Catalogue:** charcoal category headers, grey housings and three/two/one-column specimen
  cassettes. Real family/credits/style/license/support metadata appears on
  the housing; actual type appears in the white display. Existing tester
  and reversible comparison actions remain. List mode is still distinct.
  Shared subgrid rows align display and action boundaries when metadata wraps.
- **Tester:** charcoal family and sample-layout rails, original word editor,
  presets, direction and advanced feature controls form coherent faceplates.
  All word/headline/paragraph/poster/number views and independent URL drafts
  retain their behavior. No decorative nonfunctional knobs are added.
  Language and sample choices use compact standard buttons. The glyph
  inspector has one zoom slider from 50–200% with a live percentage readout,
  a recessed grey rail and orange thumb. It scales the native glyph from the
  responsive `--t-glyph` base, expands its display vertically and allows
  scrolling where needed. Zoom lives in the shared URL; 100% is the default
  and legacy `zoom=large` links open at 133%. There are no keycap controls.
- **Reference and comparison:** native samples remain neutral, with readable
  license/weight information, existing sharing and orange download actions.
- **Forms/admin:** paper panels, recessed inputs, explicit action labels,
  orange primary actions and real status indicators. Upload, review, save,
  revision and publication behavior are unchanged.
- **Footer:** matte grey rear panel, carbon halftone lettering, orange
  interaction warmth and two right-aligned circular icon controls: back to
  top, then sound at the far right. Both have accessible labels and custom
  keyboard/hover hints. License and Submit font sit at the left of that same
  row, with the two icon controls on the right. Phone layouts reduce the gaps
  and link padding to 8px to retain one row and 44px touch targets. The footer
  and action row have no divider lines. Existing contact links remain. The 560px height and 420px
  wordmark reserve stay intact.

Browser identity and static shared-link artwork keep their existing assets.
The supplied Louis Studios metaball loader retains credit, original motion,
SVG fallback, reduced-motion and visibility-pausing behavior; it follows the
orange accent on neutral backgrounds.
The original shader and deterministic 12-second bead choreography run from a
small independent module loaded by the document head, including the initial
loading shell before React mounts. The same runtime owns later region loaders,
without restarting or creating duplicate contexts during hydration. Only the
no-JavaScript/no-WebGL fallback rotates the original static SVG pose. Explicit
zero speed, reduced motion and forced colors keep it static. Hidden/offscreen
loaders pause, and removed loaders release their graphics resources.

## Implementation boundary

Visual values live in `src/styles/tokens.css`; `industrial.css` supplies the
electronic instrument treatment after existing structural CSS. This change styles
existing controls; it does not introduce new data, query logic, routes,
preview algorithms or download behavior. Public URL state and authenticated
admin boundaries remain independent of visual presentation.

Instrument tokens: `--instrument-face: #303030`,
`--instrument-screen: #181819`, `--instrument-ink: #F4F4F2`,
`--instrument-muted: #C7C7C4`, `--instrument-line: #4D4D4C`,
`--instrument-screen-shadow`, `--instrument-shadow`,
`--instrument-caption-tracking: .08em` and
`--instrument-screen-height: 240px`. These affect decorative display and
interface housings only. Native font samples retain their selected font,
weight, script shaping and neutral display surface. The approved circular
icon controls, loader, zoom slider, footer reserves and no-keycap decision
remain intact.

## Action placement

Keep one control for an action on a screen. Main destinations belong to the
header; License and Submit font navigation belong to the footer. Home project
and category links open specific filtered results, and each font's actions
carry that font's identity. The brand link is the single Home navigation,
including error and permission screens.

The library shortlist shows plain names for selections already managed by
visible card toggles. A selection hidden by search or a collapsed category
gets its removal button in the shortlist instead. Bulk removal/reset appears
only for multiple selections; a single choice uses its own toggle, checkbox
or removable filter chip. Filter-panel and collapsed-summary resets are
mutually exclusive. Forms keep one submit/save action; changing mode,
opening an editor, choosing a file and saving remain separate actions.
A font's license link is omitted when it opens the exact download/source URL.

## Phone experience — 72pt reference

At widths up to 760px, the current reference is **Fonts for Designers: 72pt**
(https://apps.apple.com/us/app/fonts-for-designers-72pt/id6759483127).
Its official screens show full-screen native type over a cream/peach/olive
canvas, small metadata, direct text/size/spacing editing, and a compact dark
font browser. The phone version adapts these patterns with Darmal's real
catalogue and comparison selection; desktop retains the instrument layout.
No app branding, proprietary assets, fake fonts, subscriptions or cloud saves
are introduced.

Home becomes one live family at a time. Vertical swipes and arrow controls
browse the available catalogue; a left swipe or the family-name link opens
its reference sheet. Double-tap and the comparison toggle change the same
existing comparison selection. The sample uses native text, actual family
weight and existing OpenType settings. Editable word (`ug`), family (`font`),
size (`size`, 24–128px, default 72) and spacing (`tracking`, −.08–.2em,
default 0) live in the URL. Continuous adjustments replace history entries;
default values are omitted. Existing glyph `zoom` remains independent.
No-match/loading/error states use the actual query and filters.

Phone navigation is a single fixed bottom row: Discover, Library, Tester,
Compare. It reuses the site's links and query context. The header's phone
wordmark is plain text to avoid a second Home link; admin entry appears once
in the header. Desktop keeps its original navigation. The bottom row reserves
space including safe-area insets; all controls retain 44px targets, visible
focus and labels. Contact/footer links remain available below the content.

Library uses a charcoal list with family/metadata on the left and native
sample on the right, plus existing per-family tester/comparison actions.
Hover, filter and form surfaces retain light text on charcoal. Native tester,
comparison and reference specimens retain white backgrounds with carbon ink.
Detailed support badges stay available in the reference and tester; the
phone list keeps filtering and script switching. Grid/list controls are
hidden on phones because this viewport has one compact list presentation.
Tester layouts, zoom, forms, reference/license data and admin flows remain.

All phone styling is scoped to `phone.css`, loaded after `industrial.css`.
`--phone-*` tokens define the dark canvas/panels/ink/lines, warm gradient,
56px header, 76px bottom navigation, 96px minimum specimen stage, and
12/11px supporting labels. Native type is never rendered as an image.

## Letter playground

`/play`, titled “Стрессээ тайлах”, is a playful break built around native
letters, with no scores or timers. Orange glyphs sit in the existing charcoal
instrument screen. Visitors drag/stretch letters, tap or use arrow keys to
nudge them, scatter the word, and restore its arrangement. Spring motion is
transient; the edited word uses shared `ug` URL state and the selected `font`
travels with the existing navigation. Default text is “АМАР” (rest). The family
comes from the real catalogue, with Inter available while it loads.

The page has one desktop header link. On phones the same destination appears
once as “Тайлах” in the top header, preserving the four bottom navigation tabs.
The stress page has no footer; its single sound control lives beside the
activity tabs and uses the existing shared sound preference. Reduced
motion keeps direct dragging, instant scattering/nudging and restoration without spring travel;
hidden pages stop animating. Every letter is a keyboard-accessible button.

`play.css` follows the phone styles and only styles the new playground and
its navigation entry. The `--relax-*` tokens define 56–128px letter targets,
a 300–560px responsive screen, the concentric inset radius, and 160px minimum
editor width; colors and other spacing use existing tokens. A compact control
row replaces the large introduction to give the game more screen space.

## Bubble wrap

The primary `/play` activity uses the owner's xevrion/ui-lab BubbleWrap code
with Motion: the same staggered hex sheet, dense swipe hit testing, quick
squash, clear-plastic highlights, rotated creases, pop ring and diagonal
spring refill. Compact “Хөөс” / “Үсэг” tabs (with full accessible labels) show exactly one
activity on both desktop and phone. Bubble wrap is the default; `activity=letters`
selects the letter playground. Invalid values fall back to bubbles and the
default stays out of the URL. Tabs support arrow/Home/End keys, and refresh,
shared links and Back restore the selection. Inactive panels remain mounted
but hidden, retaining bubble progress during a switch. The play shell fills
the dynamic viewport with flex layout: the actual header, compact activity
controls, and game. Phone navigation and safe-area padding reserve their own
space. There is no footer or artificial fixed header-height subtraction.

The bubble sheet fills the remaining width and height rather than sitting in
a small card. A ResizeObserver fits the original hex geometry into that space,
aiming for 56px bubbles on desktop and 48px on phones, always at least 44px.
The circular domes, spacing proportions and hit testing share the same scale.
Resize retains popped cells by row/column where they still fit; inactive tabs
do not reflow until shown. Pop/reset state remains transient play. Letter play
scrolls inside its active panel when long words need more room.

Labels are Mongolian. One refill action stays disabled until a bubble is
popped; popping the entire sheet announces completion. Arrow/Home/End keys
move focus and Enter/Space pop the focused bubble. Reduced motion retains
instant squash and removes the expanding ring/refill delay.

The supplied dome gradients and shadows live unchanged in `--bubble-dome`
and `--bubble-dome-edge`. Other `--bubble-*` tokens retain the original
440px standalone sheet width, 22px corners and 1.5px ring. The viewport-filling
mode uses `--bubble-target-size` and a derived minimum sheet height.
Light/dark materials
follow the desktop/phone theme. No Tailwind or replacement UI kit is added.

Each newly popped bubble plays a dedicated short plastic crack and pressure
thump through the existing sound system. Rapid swipes schedule closely spaced
individual pops; already-popped bubbles and refill are silent. First-gesture
audio unlock, shared sound preference, hidden-page suspension and voice cleanup
remain shared with the rest of the site. No external audio assets or autoplay.
