# Darmal — a minimal font workspace

Darmal is a Mongolian font library for finding a family, trying real text,
checking native glyph support, and comparing fonts. The interface stays quiet
so the actual type is the focus. Short Mongolian labels, readable supporting
text, simple rows, and a clear heading make each page understandable.

The earlier midlife.engineering and Rams hardware references remain in the
script switch and circular icon controls. Large housings use light materials;
the selected family receives an orange band.
Large decorative instrument panels and the decorative home glyph display
have been removed. The materials are independently implemented in React/CSS;
no reference assets or external audio are embedded.

## Color and materials

The palette uses one 60/30/10 hierarchy on desktop and phone: about 60% cool-grey
canvas, 30% white and pale-grey working surfaces, and 10% orange emphasis.
These are composition targets rather than a pixel quota for every state.
White surfaces must remain visibly distinct from the canvas; making every
panel transparent loses the secondary layer. Orange belongs to category
destinations, expanded library headings, the selected font, active navigation,
and primary actions. Native specimens retain neutral backgrounds.

Desktop home has white font panels, a neutral secondary category, and orange
for the primary Ө/Ү category and filtered-search actions. Phone
discovery uses an orange selected-family header, a white native specimen and
editor, and grey surrounding space. Library previews and the toolbar supply
the secondary surfaces; expanded category headings carry orange. Tester uses
the same orange family band and white preview. The letter playground uses a
pale-grey frame and white screen with orange letters. Dark backgrounds are
limited to small hardware controls and ink. The former black phone theme and
peach/olive gradient are removed.

| Role | Token | Value |
| --- | --- | --- |
| Canvas | `--bg` | `#EBEBEB` |
| Paper | `--paper` | `#F4F4F2` |
| Native specimen/input | `--surface` | `#FFFFFF` |
| Secondary surface | `--press` | `#DFDFDD` |
| Primary ink | `--ink`, `--carbon` | `#262626` |
| Secondary text | `--ink-muted` | `#626260` |
| Structural line | `--line` | `#BFBFBC` |
| Quiet divider | `--line-soft` | `#D0D0CD` |
| Action and focus | `--accent` | `#FF4D00` |
| Action text | `--accent-ink` | `#141414` |
| Small accent text | `--accent-text` | `#A62E00` |

Page chrome is flat: no module, field, or text-button shadows. Rows use quiet
dividers instead of nested cards. Panels retain 12px corners, compact text
buttons 6px, and inset displays 4px. Nested control curves remain concentric:
outer radius equals inner radius plus the gap and border. The script switch
retains a 17px track radius, a 26px thumb, equal 4px end gaps, and derived travel.
The switch's original Uiverse attribution remains in its component stylesheet.
Keyboard focus uses carbon ink so its outline remains visible on grey, white,
and orange surfaces. Small accent text uses the darker orange ink token.

Circular icon controls retain the supplied Uiverse Yaya12085 treatment and
credit in `industrial.css`: 44px targets, charcoal beveled faces, and orange
selected rims/icons. They are used for recognizable secondary actions such as
comparison, view, filtering, sound, and back-to-top. Labels and keyboard/hover
hints remain accessible. Sample-layout choices use visible words instead of
icons. Text choices are standard compact buttons; there are no keycaps.

## Typography and spacing

Inter 400 is body text; 500 is headings and controls. Body and inputs are 16px,
controls 14px, metadata 13px, leads 18px, small headings 22px, and page headings
32px (28px on phones). The home title scales from 32–40px. Technical metadata
uses JetBrains Mono. Supporting text must remain readable rather than becoming
a decorative label. Native font specimens keep their own family, real weight,
features, language, joining, and fitted sizes. `--word-fit-max` caps fitted hero
words at 320px (200px on phones); fitting subtracts the display's inner padding
so the type stays clear of its edges.

The shared content column is 1200px with 24px horizontal padding, reduced to
16px on phones. Section spacing is 48px. The desktop header is 72px; tablet
navigation uses shorter labels. Forms use a 720px reading width; sign-in uses
480px. Explanatory prose stays within 66ch. These values live in
`tokens.css`, including `--form-max-width`, `--login-max-width`, and
`--reading-width`.

Heading proximity and its title-only circular cursor retain their existing
behavior, including static/reduced-motion states. Focus stays visible and
touch targets remain at least 44px. Active state is conveyed by text and
semantics as well as color. Forced-color and reduced-motion support remain.

## Page structure

- **Home:** a compact purpose statement followed immediately by real catalogue
  examples. Family links open their reference pages. Category links and the
  later use-case rows open specific filtered results. No decorative hero panel.
- **Library:** search and script/filter controls precede compact collapsible
  categories. Counts sit beside category names; plus/minus shows expansion.
  Empty categories start collapsed. Default list rows align family/credits,
  native specimen, and actions. Grid mode uses aligned specimen cards. Previews
  have breathing room above and below. Repeated coverage text is omitted;
  concise capability marks retain full accessible descriptions.
- **Tester:** heading, selected family, named layout choices, text editor,
  then the native preview. Word, headline, paragraph, poster, and number layouts
  retain their independent editable text. Language and OpenType controls are
  disclosed below the preview. Glyph support has a 50–200% zoom slider with a
  live percentage. Unknown support remains distinct from missing support.
- **Reference:** family heading, native sample, real credits/description,
  concise facts, license terms, download, available weights, and alphabet.
  Download opens an inline phone verification panel (`download=on`), using
  the same paper surface and orange primary action. English verification
  labels explain sender, recipient, message, expiry, and the 150 ₮ operator
  charge before sending. Recipient/message have copy actions; phones open the
  SMS app, desktops also show a locally generated QR. `--download-qr-size`
  (176px) and `--download-sms-size` (24px) keep the message readable. Verified
  users get the font's existing source link for ten minutes; a font license
  or purchase remains governed by its source. No sign-in is required.
- **Comparison:** one shared editor and settings group, then neutral specimen
  rows with family, category, price, and removal action. One share action.
- **License:** compact license/price rows distinguish free open fonts from
  author licenses. Each font's own information remains the authority for terms.
- **Submission:** short heading and instructions lead directly to the form.
  No large introductory photograph. File or link submission, optional labels,
  field-specific validation, and confirmation remain intact.
- **Sign-in:** a short introduction and compact labeled form. Registration
  and sign-in retain their existing account behavior.
- **Admin:** text tabs are underlined and visually distinct from status filters.
  Search, records, and the selected editor form one workspace. Rows share column
  tracks; narrow layouts stack the editor and list. One save action per form.
- **Recovery:** a clear page heading and concise explanation; the shared
  navigation provides the way onward.

## Action placement and state

Keep one control for an action on a screen. Main destinations belong to the
header (phone navigation is described below); License and Submit font belong
to the footer. Home links to a specific category, project filter, or family
retain their distinct context. The brand is the single desktop Home link.

A library shortlist uses plain names where a visible card already has its
comparison toggle. Hidden/collapsed/missing choices receive a removal action.
Bulk removal/reset appears only for multiple choices. Filter-panel and
collapsed-summary resets are mutually exclusive. A license link is omitted
when its destination equals the download/source URL.

Filters, tabs, search, chosen fonts, sample layout/text, zoom, and phone type
settings retain their existing validated URL state. Defaults are omitted.
The zoom default is 100%; legacy `zoom=large` resolves to 133%. Authenticated
admin boundaries, data queries, uploads, and download behavior are unchanged.

## Phone experience

Up to 760px, the established 72pt-inspired interaction remains: one real family
at a time, direct text/size/tracking editing, and a compact library. It shares
the desktop grey/white/orange palette. Size is 24–128px (default 72); tracking
is −.08–.2em (default 0).
Vertical swipes/arrow controls browse families, left swipe/name opens the
reference, and double-tap/comparison toggle update the existing selection.

The phone header is 56px. A fixed 76px bottom row holds Discover, Library,
Tester, and Compare with safe-area space reserved. Library and Tester use
short visible labels and retain their full accessible names. The comparison
count sits above its label rather than extending the navigation text. Admin
and stress entry each appear once in the top header. Phone metadata is 13px,
bottom navigation 12px. Native tester/reference/comparison specimens stay
white with carbon ink; phone catalogue rows use the shared neutral theme. Grid/list
controls are hidden because phone library has one compact list presentation.

Glyph and feature status uses compact subject badges with a check, cross, or
question mark. A dark circle with a check means present, an outlined circle
with a cross means missing, and a dashed circle with a question mark means
unchecked. Shape and accessible labels distinguish all three without relying
on color. The glyph inspector has a short legend. Filters name the actual
symbol or script; repeated support sentences are omitted. The icon size is
`--support-mark-size` (20px).

## Footer, loader, and stress page

The footer retains its halftone lettering, 560px height, 420px wordmark reserve,
contact details, audio behavior, and divider-free layout. License/Submit font
sit left in the action row; back-to-top then sound sit right. Phone gaps keep
the row usable down to 320px. Secondary links use plain text treatment.

The supplied Louis Studios metaball loader retains its credit, original
12-second solver/shader, standalone startup runtime, SVG fallback, visibility
pausing, reduced-motion, and forced-color behavior. The runtime owns its root
attributes and canvas dimensions before React; hydration must tolerate those
attributes and reuse its shared registry.

`/play` stays footer-free and fills the dynamic viewport. Хөөс/Үсэг selection
lives in a dropdown on the Stress navigation button, available from every
page. It opens on mouse hover or button activation; touch uses a tap. Arrow
keys and Home/End navigate its links, Escape dismisses it and restores trigger
focus, and outside clicks or leaving the disclosure dismiss it. The popup's
160px width, stacking level, and concentric radius use `--nav-dropdown-*`
tokens. Activity selection stays in the URL; there are no in-page activity
tabs. Hidden game panels remain mounted so bubble progress survives a switch.
The single sound control, phone bottom navigation, and safe-area reserves remain.

The owner's xevrion/ui-lab BubbleWrap keeps its original hex geometry, clear
plastic materials, swipe hit testing, squash, ring, creases, and diagonal
refill. ResizeObserver adds rows/columns at a uniform scale, targeting 56px
desktop/48px phone bubbles with a 44px minimum and preserving popped cells by
row/column. Hidden sheets ignore zero-sized geometry. Each new pop uses the
existing dedicated cue; repeat pops and refill are silent. Shared sound,
keyboard play, completion announcements, reduced motion, and cleanup remain.

Letter play keeps native draggable/stretchable letters, tap animation,
keyboard nudges, scatter/reset, custom `ug` text, selected catalogue font, and
transient physics. The family name is now a labeled font picker with real
catalogue options, touch selection, keyboard arrows/Home/End, and Escape.
The adjacent zoom slider uses shared `zoom` URL state from 50–200%, default
100%, with continuous changes replacing history. Native letter type scales
while touch targets stay at least 44px; the canvas relayouts as it grows.
The canvas fits the actual letter rows with a small dragging margin instead of
stretching to fill unused viewport space. Taller arrangements scroll within the
instrument so SVG/scatter/reset actions stay available. Hidden pages stop
animating. Dragging places a letter at its new resting position, and arrow
nudges and scatter also retain their placement until reset. Resize and zoom
adapt those offsets to the new layout. These positions are transient.

“Вектор засах” opens a full vector workspace inside the existing instrument.
The ordinary letter playground remains compact; vector mode fills the remaining
instrument space with a scrollable SVG canvas, a horizontal tool strip, and a
contextual inspector. The inspector is collapsed initially on phones and can
be toggled with Properties. Selected layers and tools use orange; control
names remain accessible, focus uses carbon, and touch targets stay at least 44px.
Vector controls use original SVG icons in the familiar Figma-style vocabulary:
an arrow, node pointer, pen nib, bend curve, variable-width stroke, region
builder, scissors, eraser, and lasso. The main tools/history/inspector buttons,
Boolean operations, node types, alignment and stroke choices use compact icon
buttons. Longer path and cleanup actions retain words beside their icons.
Every icon button keeps its accessible name and a custom hover/focus/touch
tooltip; tool hints also show keyboard shortcuts. Tooltips render above the
scrolling panels and stay inside the viewport. `--vector-icon-size` is 20px;
tooltip gap/inset are 8px and their stacking level is 200. The existing orange
selected treatment, flat controls and 44px targets remain shared across devices.
The desktop tool strip wraps when needed; phones scroll it horizontally. The
canvas fits beside the inspector at 100%. Its white dotted working surface
always covers the full canvas viewport, including at 50% zoom and when the
inspector opens or closes. The visible SVG viewBox can extend beyond the
document; zoom changes artwork scale without shrinking the working surface or
changing export dimensions. Converted letter documents have at least 400 units of drawing height;
the native playground and its original SVG canvas remain content-sized.

Pen, Move, Nodes, Bend, Width, Shape builder, Cut, Eraser, and Lasso all operate
on the same editable anchor/handle model. Shift selects multiple objects or
anchors. Shape builder drags merge regions; Alt removes them. Selected anchors
support type conversion, independent/broken handles, cut/delete, numeric
coordinates, alignment and distribution. Path controls include joining,
closing/reopening, reversal, intersection splitting, Booleans, stroke outlines,
offsets, and straight-corner rounding. Simplification has an adjustable error
tolerance and a non-destructive preview with original/resulting node counts.

The inspector includes layer order, multiple fills, stroke width/opacity,
alignment, caps/joins, dash patterns, variable width samples, opacity,
position/dimensions, rotation, canvas size, and custom guides. Fill colors use
text entry and shared-palette swatches. No native color dialog is introduced.
The inspector omits Blend controls to keep the property list focused.
The canvas uses a shared grid and lightweight anchor/handle overlays; neither
is included in the exported SVG. Editor layout tokens are
`--vector-panel-width` (304px), `--vector-panel-phone-height` (224px),
`--vector-canvas-min-height` (160px), `--vector-field-min-width` (88px), and
`--vector-overlay-opacity` (.2). Anchor radius remains 4px.

Vector mode (`vector=on`) and the active tool (`vectorTool=nodes`, `pen`,
`bend`, `width`, `builder`, `cut`, `eraser`, or `lasso`) use validated URL state.
The default Move tool omits its parameter. P/V/A/X/Q, Enter/Escape, Delete,
arrow keys, and Command/Control Z/Shift Z work within the editor; text fields
keep their normal keyboard behavior. Space-drag and dragging blank board
space pan. Zoom changes the view without rebuilding edited geometry.

New text or a different font rebuilds the outlines. SVG import replaces the
current scene as one undoable edit, and reset restores the original letters.
Shape edits, selection, guides, and up to 200 undo entries are transient and
survive mounted activity switches. Download SVG to keep the artwork. Paper.js
provides curve geometry and Booleans; Clipper provides sampled stroke envelopes
and polygon offsets. Engine code loads on demand so the native playground and
bubble activity do not initialize the geometry engine.

“SVG татах” downloads the current playground letters as editable SVG outline
paths on a transparent stage-sized canvas. It captures the current positions,
rotation, stretch, size, and color before retrieving outlines from the chosen
catalogue font. In vector mode it exports the edited geometry directly. The
export contains no live text or font dependency. Unavailable
glyphs produce a clear error instead of a fallback outline. Font and zoom
remain editable after export. `--relax-font-width` (200px) and
`--relax-font-list-height` (288px) define the compact picker; on phones the text
editor occupies one row with the picker and zoom below it.

## CSS ownership

All visual values live in `src/styles/tokens.css`. Existing structural styles
are followed by `industrial.css`, then `phone.css`, `play.css`, and finally
`minimal.css`. The last file defines the current restrained page layout and
chrome; it preserves native specimen rendering, supplied bubble materials,
and loader animation.
