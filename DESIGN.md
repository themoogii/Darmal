# Darmal — a minimal font workspace

Darmal is a Mongolian font library for finding a family, trying real text,
checking native glyph support, and comparing fonts. The interface stays quiet
so the actual type is the focus. Short Mongolian labels, readable supporting
text, simple rows, and a clear heading make each page understandable.

The look comes from the logo: small printed square dots, neutral greys, black, and
orange. Day is the light grey and orange version of the brand, night the black one.
Everything is flat and square. Only the fonts on show may be loud.

## Logo

"Дармал" means printed, so the logo is made of printed square dots. The mark is
the first letter of the word in traditional Mongolian script, drawn from scratch.
Beside it is "darmal" in the same dots, with one orange square as the full stop.
The direction comes from examples the owner sent. They found an earlier heavy,
solid logo too bold and hard.

- There are two cuts. Fine dots from 100px high (share card, posters, app icon).
  Below that, the large-dot cut in `BrandLogo.tsx`, where letter and name share
  one 16-row grid. Only the browser tab icon uses a solid letter.
- Large-dot heights are multiples of 16 so every dot is sharp: `--brand-logo-h`
  (48px) and `--brand-logo-h-phone` (32px).
- Dots take the surrounding ink. The full stop is `--brand-dot`: orange, and white
  (`--field-stop`) on orange grounds.
- The logo works on black and on the site's grey, white, orange and blue.
- The large letter on the home page is `public/letter-dots.svg`, the fine cut, in
  the page's ink. `DotLetter.tsx` moves its dots like the footer's: they spring away from
  the pointer, turn white as they go, and a press sends a ripple. With reduced motion or
  forced colours it stays a still mask. Sizes: `--print-letter`, `--print-letter-small`.

## The orange square

The logo's full stop is the site's one ornament. It follows each page's main title
(`--stop`) and the open page's name in the menu (`--stop-nav`). It hangs in the menu
item's own padding, so the menu never moves. Slider handles, switches that are on,
and published marks are the same square.

**About a fifth of a page's first screen is orange** (owner's rule, 2027-01-02), day and
night alike. The header is orange on every page (`--field-press`), plus one area under it:
the letter's ground on home, the intro on a font page, the title band elsewhere
(`--band-top`, `--band-bottom`). `/play` has only the header. Text on orange is black
(`--field-ink`), the square is white (`--field-stop`), options are outlines and the chosen
one is black (`--field-solid`). Elsewhere main actions and chosen options are orange. The
footer's name is set in orange dots (`--foot-ink`) on the page's own ground. Specimen
sheets stay white. There are no bevels, gradients, shadows or round
corners on controls.

The second pattern is a ground of square dots (`--dot-ground`), used for the `/add`
drop area.

## Small dotted details

The owner asked for small dotted details, about 7 to 10% of a screen (2027-01-02). They
carry the logo's square dots into the parts that are signs, not words:

- **Signs** (`DotMark` in `Dots.tsx`): check, cross, unknown, the ↗ and up arrows, heart,
  sound and compare. 2px dots (`--dot-sign`).
- **Numbers** (`DotText`): counts, percentages, sizes and weights. 1.5px dots inside a line
  (`--dot-inline`), 3px beside a heading (`--dot-number`). The plain text stays for screen
  readers. Characters without a drawing fall back to ordinary text.
- **Lines**: library headings and rows, and the home page's links (`--dot-line`).
- **The edge** of an orange area: five rows of shrinking dots (`--dot-edge`), three on
  `/fix` and the desktop home page. Nothing may sit on it, so what follows starts below.

Words stay in Inter, and menu icons and the letter editor's tools stay drawn lines. A new
sign or digit is added as rows of `#` and `.` in `Dots.tsx`.

## Printed pages: home, font and add

"Дармал" means printed. Each font's word stands on a white sheet, and the sheets hang
from one line, with names above and facts below. **Cyrillic always reads horizontally**
(owner's rule); only traditional Mongolian script runs vertically. The layout follows the
owner's reference, fonts.thumblesstype.workers.dev. Its text, colours, fonts and drawings
are not used.

- Styles live in `print.css`, values in the print block of `tokens.css`. The field,
  sheet and ink tokens there point at the shared colours, so night needs no second set.
- Titles use Inter 400 in sentence case with tight spacing. The owner found a heavy
  first logo "too bold and hard", so headings stay light. Do not swap in
  a face with Bulgarian default forms: Mongolian readers misread its д, г, л.
- The nine "Фонтыг үзэх" buttons are outlines until pointed at, so the words lead.
- Home prints the first nine catalogue fonts, three to a row, and links to the rest. The word field writes `ug` and
  prints that word on every strip. Long words shrink to fit the strip.
- A font page prints one sheet with a line per style, or four words when there are fewer
  than four styles. "Туршаад үз" is a short try-out; `/try` has all the tools.
- The strips feed out once, in order. Reduced motion shows them at once.
- Phones get the same home page. The older one-font-at-a-time browser opens
  from its last link as `/?feed=on`.

- `/add` ("Фонтод Ө, Ү нэмэх") is a print page too: the file goes in at the
  top, the new letters come out on the white sheet beside their sliders. The idea
  follows ou-font.pages.dev at the owner's request; the code, text and look are our own.
  The drop area is the largest thing on the page until a font is open (owner's request), then it shrinks.
  On narrow screens the sheet comes before the sliders.

- "Гараар зурах" on `/add` opens the letter editor on that page with the opened font's own Ө/Ү, or its
  О/У when it has none (owner's rule). It never goes to `/fix`, which works on library fonts only.

**The menu sits in the same place on every page** (owner's rule): full width, `--print-edge`
from both sides, set once on `.wrap.top`. Only its colours change with the page. The
scrollbar's space is always kept, so short pages do not shift it.

**Night** is one switch for the whole site (`src/lib/night.ts`), kept in the
browser, off by default. It only replaces tokens, under `:root[data-night]`,
so a new colour needs a night value too. The letter editor's canvas stays white.

## Color and materials

Neutral greys without a blue or brown cast, black ink, and about a fifth of orange.
White surfaces must remain visibly distinct from the canvas; making every panel
transparent loses the secondary layer. Native specimens keep neutral backgrounds.
The glyph editor uses a pale-grey frame and white dotted canvas.

| Role | Token | Value |
| --- | --- | --- |
| Canvas | `--bg` | `#EBEBEB` |
| Paper | `--paper` | `#F4F4F2` |
| Native specimen/input | `--surface` | `#FFFFFF` |
| Secondary surface | `--press` | `#DFDFDD` |
| Primary ink | `--ink`, `--carbon` | `#141414` |
| Secondary text | `--ink-muted` | `#555553` |
| Structural line | `--line` | `#C4C4C1` |
| Quiet divider | `--line-soft` | `#D8D8D5` |
| Action and focus | `--accent` | `#FF4D00` |
| Action text | `--accent-ink` | `#141414` |
| Small accent text | `--accent-text` | `#A62E00` |

Night values: canvas `#0A0A0A`, paper `#141414`, surface `#1C1C1C`, ink `#F2F2F0`.

Rows use quiet dividers instead of nested cards. Every corner is square: the radius
tokens are 0. The script switch keeps its Uiverse mechanism and attribution with a
square track and thumb. Keyboard focus uses ink, so its outline remains visible on
grey and white. Small accent text uses the darker orange ink token, and primary
actions use dark text on orange.

Icon buttons (comparison, view, filtering, sound, back to top) are 44px flat squares
with a thin line; chosen ones are filled with orange. Labels and keyboard/hover hints
remain accessible. Text choices are standard compact buttons.

## Typography and spacing

Inter 400 is body text; 500 is headings and controls. Body and inputs are 16px,
controls 14px, metadata 13px, leads 18px, small headings 22px, and page headings
32px (28px on phones). Home and font pages use the larger
`--t-print-*` sizes. Technical metadata
uses JetBrains Mono. Supporting text must remain readable rather than becoming
a decorative label. Native font specimens keep their own family, real weight,
features, language, joining, and fitted sizes. `--word-fit-max` caps fitted hero
words at 320px (200px on phones); fitting subtracts the display's inner padding
so the type stays clear of its edges.

The shared content column is 1100px with 24px horizontal padding, reduced to
16px on phones. Body text is 16px with 1.6 line height (`--body-leading`).
Explanatory paragraphs use a 65ch reading width and 1.5rem bottom spacing
(`--paragraph-gap`). Font specimens, compact metadata, field hints, and game/
editor controls retain their purpose-specific text layout.

Major reading sections use 80px block padding (`--section-space`), including
home sections, the catalogue, reference, license, and submission pages.
Nested controls, the phone discovery feed, admin panes, and the viewport-filling
editor/bubble workspaces retain compact spacing so their controls stay usable.
Primary actions use `--primary-pad-y` (14px), `--primary-pad-x` (28px),
`--primary-radius` (0), `--primary-weight` (500), and 1.4 line height.
These styles apply to existing solid buttons and the `.btn-primary` utility.
The desktop header is 72px; tablet navigation uses shorter labels. Forms use a 720px reading width; sign-in uses
480px. Explanatory prose stays within 65ch. These values live in
`tokens.css`, including `--form-max-width`, `--login-max-width`, and
`--reading-width`.

Heading proximity and its title-only circular cursor retain their existing
behavior, including static/reduced-motion states. Focus stays visible and
touch targets remain at least 44px. Active state is conveyed by text and
semantics as well as color. Forced-color and reduced-motion support remain.

## Page structure

- **Home:** see "The print shop" above. Category and use-case links below
  the strips open specific filtered results.
- **Library:** search and script/filter controls precede the
  categories. Counts sit beside category names; the names are plain headings and never open or close (owner's rule).
  Empty categories are left out. A link with `cats` shows one category and a way back to all. Default list rows align family/credits,
  native specimen, and actions. Grid mode uses aligned specimen cards. Previews
  have breathing room above and below. Repeated coverage text is omitted;
  concise capability marks retain full accessible descriptions. Free fonts omit
  the repeated price label in catalogue rows; paid fonts retain their price.
  Each row's Try action has a neutral flat face at rest. Hovering anywhere
  in its row (or grid card) turns only that action orange; keyboard focus
  within the row does the same. Touch layouts retain the neutral action
  without a sticky hover state. Button dimensions and placement stay fixed.
- **Tester:** heading, a curved font option wheel, one multiline text editor,
  then the native preview. Above 760px the wheel and editor share one aligned
  row, with more room for typing; phones stack them at their usable widths.
  Panels share existing spacing and stretch to matching heights on desktop.
  People enter their own words, numbers or paragraphs
  without choosing a layout or preset. Up to 1600 characters and line breaks
  are retained in `ug`; typing replaces URL history. Short words are fitted,
  longer text wraps automatically, and long passages use the existing reading
  face and paragraph styling. The comparison mode uses the same text and editor.
  Old layout URLs still open their active saved text; editing moves it into
  the unified field and clears `sample`. Language and OpenType controls are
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

Filters, tabs, search, chosen fonts, entered text, zoom, and phone type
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
Try, and Fix Letters with safe-area space reserved. Library and Tester use
short visible labels and retain their full accessible names. Comparison counts appear in the Try mode control. Admin
and stress entry each appear once in the top header. Phone metadata is 13px,
bottom navigation 12px. Native tester/reference/comparison specimens stay
white with carbon ink; phone catalogue rows use the shared neutral theme. Grid/list
controls are hidden because phone library has one compact list presentation.

Glyph and feature status uses compact subject badges with a check, cross, or
question mark. A small green check without a circle means present, a plain
red cross means missing, and a dashed circle with a question mark means
unchecked. Shape and accessible labels distinguish all three without relying
on color. The glyph inspector has a short legend. Filters name the actual
symbol or script; repeated support sentences are omitted. The icon size is
`--support-mark-size` (20px) for unknown marks. The available check uses
`--support-check-size` (16px) and `--support-present-ink` (`#15803D`); the
missing cross uses `--support-cross-size` (16px) and `--support-missing-ink`
(`#B91C1C`). Green and red express availability; primary actions remain orange.

## Footer, loader, and stress page

The footer ends every page with "дармал" in the logo's own dot letters, in orange with a black
(at night white) full stop, drawn on a canvas that answers the pointer and clicks. Each letter cell is
3 × 3 square dots. Audio behavior and the divider-free layout are unchanged. Contact details (location, address, phone numbers and hours) are
temporarily hidden as one restorable block. Without contacts, the footer has
no minimum height and reserves only `--footer-compact-word-space`
below the action row for the width-fitted name and a small gap. Restoring contacts restores the original 560px minimum height and 420px
maximum wordmark reserve.
License/Submit font
sit left in the action row; back-to-top then sound sit right. Phone gaps keep
the row usable down to 320px. Secondary links use plain text treatment.
The footer surface and its canvas use the body's `--bg` on desktop and phone.
The shared site footer disables background grain for a seamless flat transition.

The supplied Louis Studios metaball loader retains its credit, original
12-second solver/shader, standalone startup runtime, SVG fallback, visibility
pausing, reduced-motion, and forced-color behavior. The runtime owns its root
attributes and canvas dimensions before React; hydration must tolerate those
attributes and reuse its shared registry.

`/play` stays footer-free and fills the dynamic viewport with bubble wrap only.
Stress is a direct navigation link, with one sound control and no dropdown.
The pop count, refill, and sound share a single compact toolbar directly below
navigation. The sheet fills the remaining viewport edge to edge with square
outer corners and no lower padding. `--bubble-target-size` (48px desktop) and
`--bubble-target-size-phone` (44px) make the bubbles slightly smaller while
retaining at least 44px pointer targets. The existing flex layout and measured
hex packing fill the screen without a separate sound row or fixed height math.
The owner's xevrion/ui-lab BubbleWrap keeps its original geometry, plastic
materials, swipe hit testing, keyboard play, completion announcements,
reduced motion, and cleanup. Phone bottom navigation and safe-area reserves remain.
Each pop plays one of five distinct sounds cut from the owner's uploaded
bubble-wrap recording. Tight starts, short faded tails, and balanced volume
keep the variations crisp. A shuffled set plays all five in random order and
avoids an immediate repeat between sets. The small mono WAV clips live in
project file storage and preload/decode when the bubble sheet mounts, without
unlocking audio. Playback shares gesture activation, mute, panning, rapid-swipe
scheduling, and hidden-page cleanup with the existing sound system. A failed
sample download keeps the synthesized pop as a fallback; other cues stay synthesized.

The primary navigation is Library, Try, and Fix Letters. Try (`/try`) combines
the single-font specimen and comparison as URL-backed modes (`mode=compare`,
default omitted). Both share the selected font, comparison shortlist, text,
and specimen settings. The old `/compare?f=…` links redirect to this mode and
respect an explicitly empty list. Four phone destinations remain: Discover,
Library, Try, and Fix Letters. Stress and Admin stay in the top header.

**Үсэг засах** (`/fix`) is a dedicated, footer-free glyph-outline workspace.
Font reference pages and the single-font tester link to it with their selected
family. Old Stress letter/vector links redirect here. It opens directly in
vector editing, with no physics, scatter, or mode-conversion step. The existing
font picker, source-text field, and 50–200% zoom precede the canvas. Ө/ө/Ү/ү
presets use О/о/У/у as available starting shapes, label the intended glyph, and
let the user draw the correction with the vector tools. The interface states
that SVG export saves outlines and does not change the font file. Changing the
source or family rebuilds the document; geometry is transient until exported.

The editor fills the remaining viewport using the existing spacing, typography,
surface, control, and vector tokens. Figma-style icons, accessible names,
hover/focus/touch tooltips, keyboard shortcuts, 44px targets, orange selection,
and the contextual inspector remain. The Layers/Properties inspector has a
sticky heading with a top-right × button; closing it restores focus to its
toolbar trigger and preserves the drawing. Properties starts collapsed on
phones and opens over the canvas area as a scrollable panel, using
`--vector-panel-layer` (3), so its close button and fields have usable space.
The covered canvas is inert and hidden from assistive navigation until closed.
On phones, the selection status remains available to screen readers while
its visible row is folded away when the inspector is open, leaving room for fields.
The white dotted working surface fills the viewport at every zoom independently
of document/export dimensions. Desktop tools wrap; phone tools scroll.
The Fix camera starts centered on the actual source-outline bounds, including
single-letter presets and custom text, with space to pan on either side.
Centering moves the viewBox rather than the drawing or its SVG export bounds.
Trackpad pinches over the whiteboard zoom around the pointer through the same
50–200% URL-backed control. Ctrl/Command-wheel and Safari gesture events cancel
browser page zoom only within the whiteboard, including at the zoom limits;
ordinary two-finger scrolling still pans. Zoom keeps edits and undo history.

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

The active tool (`vectorTool=nodes`, `pen`, `bend`, `width`, `builder`, `cut`,
`eraser`, or `lasso`) uses validated URL state; Move omits the parameter.
The target preset uses `fixGlyph=Ө/ө/Ү/ү`. Source text, family, and zoom also
remain in the URL. P/V/A/X/Q, Enter/Escape, Delete, arrow keys and undo/redo
work inside the editor; text fields keep normal keyboard behavior. Blank
space and Space-drag pan. Zoom never rebuilds edited geometry.

SVG import replaces the scene as one undoable edit, reset restores the source,
and up to 200 undo entries remain while mounted. SVG exports contain paths
without text/font dependencies or editor overlays. Paper.js and Clipper load
only for editing. Bubble wrap does not initialize the geometry engine.

## Curved font selection

Try uses the supplied OptionWheel geometry for real catalogue family names:
curved positions, rotation, distance blur/fade, and exponential settling.
The active family comes from the existing `font` URL parameter. Click, touch
drag, wheel scrolling, arrows, Home/End, PageUp/Down and name typeahead select
a family without changing text, comparison choices or specimen settings.
The former Previous/Next buttons are replaced by the wheel.
A slim scrollbar on its right shows list position and supports thumb
dragging, track clicks and touch dragging. It shares selection with the wheel,
snaps on release or scroll idle and creates one history entry per gesture.
Its labeled scrollbar role exposes the selected family and supports the same
keyboard navigation. URL restoration and programmatic thumb synchronization
remain silent. `--option-wheel-scrollbar-width` (6px) keeps the visible rail
compact, inside a 44px pointer target. The proportional thumb is always visible,
including on systems with hidden native scrollbars. Shared neutral track/thumb
colors retain forced-color visibility.

Wheel/drag positions are transient until release or the short scroll-idle snap;
one settled selection creates one history entry. Refresh and Back synchronize
the wheel with the URL. Empty lists and unknown selected families remain safe.
The wheel is a labeled listbox with selected options and active-descendant
focus. Reduced motion settles directly; forced colors remove blur/fading.
Animation frames stop at rest, on hidden pages, and on unmount. A short,
quiet synthesized mechanical tick sounds when a user action crosses a font
row (click, scroll, drag or keyboard), with a 35ms rate limit. It uses the
existing site-wide sound preference and gesture-unlocked audio context;
loading, Back/refresh, resizing, idle settling and boundary presses stay
silent. No remote sound file or separate sound preference is introduced.

Geometry uses `--option-wheel-*` tokens: height 224px (200px on phones),
maximum width 480px, font size 24–32px, inset 32px (24px on phones),
spacing 1.4, curve 1, tilt 3 degrees, blur .25px per row (capped at .5px),
fade .15, minimum opacity .35, smoothing 200ms. The panel and family names
are centered, with a white ruled selection band. Only complete rotated rows
are painted and clickable; offscreen choices remain in the accessible list
and can be selected by scrolling, dragging or keyboard. Font loading and
resizing remeasure row bounds. Rows retain at least 44px height. Paper and orange text emphasis
use the shared palette; the wheel is not a dark theme panel.

## CSS ownership

All visual values live in `src/styles/tokens.css`. Existing structural styles
are followed by `industrial.css`, then `phone.css`, `play.css`, and finally
`minimal.css`. The last file defines the current restrained page layout and
chrome; it preserves native specimen rendering, supplied bubble materials,
and loader animation.

## Font families

One catalogue entry is a family. `src/lib/family.ts` names and orders its styles
(Regular, Italic, Bold, Bold Italic); pages never list weights themselves. `StylePicker`
chooses a style in `/try`, comparison, `/fix`, the phone feed, and the font page. The choice
lives in the address as `face=700i`; a family without that style draws its nearest real one.
Cards say "4 загвар", and families of two to four styles link each style to the tester.
The library filter "Гэр бүл" keeps entries with two or more styles. Entries that are cuts
of one design ("Arial", "Arial Black") link to each other under "Ойролцоо гэр бүл".

## Adding one font

"Фонт нэмэх" starts with a drop area. Darmal reads the files of one family and fills in every
field (`src/lib/font-draft.ts`); a license the file doesn't state stays empty. "Нийтлэх" is the
one primary button, "Ноорогт хадгалах" the second. Name, designer, license and price are in
view; the rest sits under "Дэлгэрэнгүй", which opens when one of its fields needs a fix. If the
family is already in the catalogue, the form offers to add the new styles to it.

## Saved fonts and bulk upload

The library offers account-private favourites and named collections. All fonts,
favourites, and collection filters use the address; collection names and unsaved
forms stay private. A font's actions (save, collections, try, compare) are
one grid of equal keys, two across and `--control-h` high, with the same gap both ways,
in every view and at every width. The collection picker opens over the page, so the
keys never move; a press outside or Escape closes it. The collection manager uses the existing paper surface,
spacing, and focus styles. `--saved-name-width` sets the flexible form-field basis.

Admin bulk uploads show detected family, style, and actual weights before import.
`--bulk-file-tracks` aligns file, weight, and outcome columns; phones stack them.
Families are unpublished drafts until an administrator publishes them. A license
name is optional; without one, public pages say "Лиценз тодорхойгүй". Static and
variable faces retain their individual files and CSS weight/style descriptors.
Duplicate imports reuse the existing draft, and overlapping faces require a choice.
A folder import groups files by maker, each with one checkbox and its own file list.
Commercial makers start unticked. Long lists start closed. "Олноор засах" fills in
the designer and license of every ticked font, replaces a word in their names with
a before/after preview, and publishes them together.
The library draws 48 fonts per group, then a "Дараагийн … фонт" button; a font file
downloads only when a specimen uses it.
