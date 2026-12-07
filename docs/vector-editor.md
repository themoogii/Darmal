# Vector workspace

Open **Үсэг засах** (`/fix`), also linked from each font reference and the
single-font tester. This is a dedicated glyph-outline editor; Stress (`/play`)
contains bubbles only. Old `/play?activity=letters` and vector links redirect
here, preserving font, source text, zoom and tool.

Ө/ө/Ү/ү presets load actual О/о/У/у outlines as starting shapes, so a missing
target glyph does not prevent editing. The layer is labeled with the intended
target, but its geometry is still the source: use nodes/Pen to draw the correction.
Custom source text loads up to 24 non-whitespace characters. Missing source
glyphs report an error; fallback font shapes are never used. Rectangle, Ellipse,
Pen and SVG import can add or replace artwork. Exports are SVG paths, not an
installable font or a change to the catalogue font. License terms still apply.

## Representation and history

`src/lib/vector-editor.ts` retains the original scene/glyph/command interfaces
and adds paint, node type, terminal handles, paint runs, and compositing groups.
`vector-engine.ts` converts M/L/Q/C/Z commands to contours of anchors with
relative incoming/outgoing handles. Quadratic curves convert exactly to cubics;
closed seams have one logical anchor. Terminal handles are retained even before
a Pen segment exists. All returned geometry is immutable.

Paper.js supplies curve intersection, nearest-point evaluation, exact curve
subdivision, fitting, and Boolean operations. Clipper performs polygon offsets
and stroke envelopes. The geometry engine loads on demand, separately from the
bubble page. `font-fix.ts` creates static glyph documents using
`play-vector-scene.ts` for outline placement;
`play-svg.ts` retains the compatible export API.

`VectorBoard` uses the existing parent-owned transient scene and snapshot history.
A pointer gesture is one history entry; properties commit on blur/Enter. Undo
and redo keep up to 200 scene snapshots while the workspace remains mounted.
Reset is undoable and restores the original converted letters, including after
an SVG import. New text/font
rebuilds the scene. Download SVG to save work; reloading discards transient edits.

Pointer moves coalesce to animation frames. Per-layer paint rendering is memoized.
The canvas fits its available width at 100%; user zoom and panning affect the
view matrix, never the stored coordinates. Anchor hit areas expand for touch.
The white dotted SVG working surface is at least as large as the visible
viewport at every zoom level. Its viewBox expands to cover available space
without changing the document's stored/exported dimensions. Opening the
inspector or resizing the window remeasures this surface automatically.
Converted letter documents start with at least 400 units of drawing height;
document width/height remain independent of the visible working surface.

## Tools and editing

- **P — Pen:** click for anchors, drag for symmetric handles, click the first
  anchor to close. Enter finishes an open path. Escape finishes and returns to
  Move. Unused terminal handles stay available for the next segment.
- **V — Move:** move selected layers; Shift adds layers. Selected nodes also
  remain movable with V. **A / Enter** exposes anchors and handles.
- **Bend:** drag a segment to bend it while keeping its endpoints fixed.
- **Width:** drag from a path to change its local stroke width. Existing width
  handles can be dragged; the inspector offers numeric samples for single paths.
  Multi-contour objects retain separate contour paint profiles.
- **Shape builder:** select two or more closed layers, then drag regions to
  merge them. Alt-drag removes regions. Fast drags sample intervening regions;
  membership regions are de-duplicated before merging.
- **X — Cut:** click a segment for an exact split. Selected anchors can be cut
  explicitly; Split intersections handles self and inter-object crossings.
- **Eraser:** brush away filled geometry or portions of open paths. If layers
  are selected, only those layers are affected; otherwise all are eligible.
- **Q — Lasso:** drag a free polygon to select anchors across layers.

Shift-click adds/removes node selection. Double-click a segment in Nodes mode
adds an anchor by exact subdivision. Corner removes handles; Smooth keeps them
collinear at independent lengths; Symmetric mirrors lengths. Break handles (or
Alt-drag) allows independent control. Join uses selected endpoints or the closest
endpoints of two open contours. Close/reopen, reverse, delete segments, numeric
anchor/handle coordinates, align and distribute operate on the same geometry.
Arrow keys nudge 1 unit; Shift nudges 10. Home/End and Alt-left/right navigate
anchors. Control/Command A selects all layers or anchors for the current mode.
Delete/Backspace removes the current selection. Control/Command Z and Shift Z
undo/redo. Inputs keep their normal keyboard behavior. Space-drag or blank-board
drag pans. Tool selection is validated in the `vectorTool` URL parameter.

## Geometry operations

Union, subtract, intersect and exclude operate on selected **closed** vectors
in layer order, returning editable curves. Open paths must first be closed.
Subtract removes subsequent/top layers from the first/bottom layer. Booleans
use the first layer's paint, as a single resulting shape.

Flatten concatenates editable geometry into one logical layer and retains paint
runs and nested opacity/blend groups. It does not union overlapping fills or
rasterize artwork. Multi-fill objects and different layer colors remain editable.

Outline stroke creates filled geometry and retains the original fills. It
supports dash patterns, butt/round/square caps, bevel/round/miter joins, opacity,
inside/outside alignment for closed paths, and local width profiles. Open paths
use centered strokes. Offset supports positive/negative closed-polygon offsets
with Rounded/Square/Sharp joins; open paths produce parallel open curves.
Corner radius rounds straight corners with cubic circular-arc approximations;
already curved corners retain their handles.

Stroke envelopes sample curves at 0.15 document-unit tolerance and use integer
coordinates at 1/10000 unit precision. Offsets therefore produce editable sampled
geometry rather than the original curve topology. Geometry is independent of
zoom. Miter limits are 4. Variable-width strokes interpolate samples by path length.

Simplify uses curve fitting, preserves important corners, checks bidirectional
sampled error against the tolerance, and rejects new self/boundary intersections
or winding flips. Unsafe candidates retry with smaller fitting tolerances and
then retain the original. Preview draws the original boundary dashed and displays
both anchor counts. Apply makes one undoable change; cancel leaves the scene intact.

## Properties, import and export

The inspector contains layer selection/order, geometry, rotation, opacity,
multiple solid fills, stroke color/width/opacity, alignment, caps,
joins, dashes, width samples, node operations, cleanup and canvas/guides. Multi-
layer resizing/rotation uses the selection bounds. Colors use text and palette
swatches. Its sticky header has a top-right × close button and restores
focus to the toolbar Properties button. On phones it opens over the available
canvas area rather than sharing a short vertical pane; the covered canvas is
inert. Closing/reopening preserves geometry and undo history.
Blend controls are omitted from the inspector; imported SVG compositing is
still represented and preserved by the renderer and exporter.

SVG import replaces the scene as one undoable action. Paths, relative commands,
arcs, basic shapes, transform attributes, solid fills, strokes, opacity/blend
groups and even-odd holes are normalized to editable curves. Uniform transforms
scale strokes; nonuniform transforms outline them to preserve their appearance.
Non-scaling strokes retain their width. Files are limited to 2 MB / 20,000 anchors.

Text, images, use/defs references, gradients/patterns, clipping, filters, masks,
foreign content and CSS transforms must be expanded to plain vector paths first.
Unsupported content produces a clear error rather than a partial import; external
resources are never fetched. Import is entirely local to the browser.

SVG export contains only geometry/paint groups and a title. Guides, selection,
editor nodes and grids are excluded. Variable/inside/outside strokes export as
filled outlines; normal strokes preserve SVG stroke attributes. Group opacity
and paint order are preserved. The exported SVG contains no font dependency.

## Validation

- `pnpm test`: real geometry tests for Boolean areas and holes, Bézier
  subdivision/modes, cuts/joins, intersections, stroke caps/dashes/widths,
  offsets, simplification, snapping/alignment, erasing and Shape builder.
- `pnpm exec tsx --test tests/vector-workspace.browser.ts`: actual tool workflows,
  undo/redo, SVG round-trips and pixel comparisons, cleanup preview/apply,
  keyboard behavior, zoom, 320/390px layouts and real touch pointer dragging.
- `pnpm exec tsx --test tests/font-workflow.browser.ts`: dedicated editor and
  bubble-only navigation, glyph presets and SVG export, old-link redirects,
  combined testing/comparison state, reload and Back.
- `pnpm typecheck` and `pnpm build` validate the one-app integration.
