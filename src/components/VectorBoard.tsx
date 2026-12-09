import {memo, useEffect, useId, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode, type Ref} from "react";
import {pathData, translateGlyph, type Point, type VectorGlyph, type VectorScene, type VectorStyle} from "../lib/vector-editor";
import {addNode, alignNodes, bendSegment, booleanGlyph, boundsOf, buildRegions, contours, containsPoint, cutAt, cutNodes, defaultStroke, defaultStyle, deleteNodes, eraseGlyph,
  flattenGlyphs, fromContours, geometryBounds, importVectorSvg, joinPaths, moveNodes, nearestSegment, nodeCount, nodeKey, offsetGlyph, outlineObject, outlineStroke, pointInPolygon, regionAt,
  removeSegment, renderParts, renderTree, resizeGlyph, reverseGlyph, rotateGlyph, roundCorners, setNodeType, setVariableWidth, simplifyGlyph, snapPoint, splitIntersections, strokeHandles, styleFor, toggleClosed,
  transformGlyph, VECTOR_TOOLS, type NodeRef, type RenderNode, type SegmentHit, type VectorTool} from "../lib/vector-engine";
import {VectorAction} from "./VectorAction";
import {usePhoneLayout} from "../lib/phone-layout";
import {VectorChoices, VectorNumber, VectorProperties} from "./VectorProperties";
import {GLYPH_ZOOM} from "../lib/specimen";

export interface VectorActions {reset: () => void; scatter: () => void}
type Drag = {pointer: number; start: Point; scene: VectorScene; kind: "move" | "node" | "pen" | "bend" | "width" | "pan" | "lasso" | "eraser" | "builder";
  indices: number[]; nodes: NodeRef[]; glyph?: number; contour?: number; hit?: SegmentHit; points: Point[]; moved: boolean; remove?: boolean;
  pan?: {left: number; top: number; x: number; y: number}};
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
type PointerMove = Pick<PointerEvent<SVGSVGElement>, "clientX" | "clientY" | "pointerId" | "altKey" | "shiftKey">;
const clean = (s: VectorScene): VectorScene => ({...s, glyphs: s.glyphs.filter(g => g.commands.length).map(g => {
  const stroke = styleFor(g).stroke;
  if (stroke && stroke.alignment !== "center" && contours(g).some(c => !c.closed)) return {...g, style: {...styleFor(g), stroke: {...stroke, alignment: "center"}}};return g;
})});

const Shape = memo(function Shape({glyph, index, selected, scale}: {glyph: VectorGlyph; index: number; selected: boolean; scale: number}) {
  const painting = useMemo(() => {
    const draw = (node: RenderNode, index: number): ReactNode => {
      if (!("part" in node)) return <g key={index} opacity={node.style.opacity} style={{mixBlendMode: node.style.blend as CSSProperties["mixBlendMode"]}}>{node.children.map(draw)}</g>;
      const part = node.part;
    const stroke = part.style.stroke;
    const outlined = stroke && (stroke.widths?.length || stroke.alignment !== "center")
      ? pathData(outlineStroke({...glyph, commands: part.commands, style: part.style, runs: undefined}).commands) : null;
      const d = pathData(part.commands);
      return <g key={index} opacity={part.style.opacity} style={{mixBlendMode: part.style.blend as CSSProperties["mixBlendMode"]}}>
        {part.style.fills.map((fill, j) => <path key={j} d={d} fill={fill.color} fillOpacity={fill.opacity} />)}
        {stroke && (outlined ? <path d={outlined} fill={stroke.color} fillOpacity={stroke.opacity} /> : <path d={d} fill="none" stroke={stroke.color} strokeOpacity={stroke.opacity}
          strokeWidth={stroke.width} strokeLinecap={stroke.cap} strokeLinejoin={stroke.join} strokeMiterlimit={4} strokeDasharray={stroke.dash.join(" ")} />)}
      </g>;
    };return renderTree(glyph).map(draw);
  }, [glyph]);
  return <g data-glyph={index} className="vector-layer" data-selected={selected} tabIndex={0} role="button" aria-label={`${glyph.letter} vector ${index + 1}`}
    opacity={glyph.runs ? styleFor(glyph).opacity : 1} style={{mixBlendMode: (glyph.runs ? styleFor(glyph).blend : "normal") as CSSProperties["mixBlendMode"]}}>
    {painting}
    <path d={pathData(glyph.commands)} className="vector-hit" fill="transparent" stroke="transparent" strokeWidth={12 / scale} pointerEvents="all" />
    <path d={pathData(glyph.commands)} className="vector-outline-hover" fill="none" vectorEffect="non-scaling-stroke" pointerEvents="none" />
  </g>;
});

export function VectorBoard({scene, initial, scale: zoomScale, centerInitial = false, onZoom, tool, onTool, onChange, ref}: {
  scene: VectorScene; initial: VectorScene; scale: number; tool: VectorTool;
  centerInitial?: boolean; onZoom?: (zoom: number) => void;
  onTool: (tool: VectorTool) => void; onChange: (scene: VectorScene) => void; ref?: Ref<VectorActions>;
}) {
  const svg = useRef<SVGSVGElement>(null), scroll = useRef<HTMLDivElement>(null), live = useRef(scene);live.current = scene;
  const drag = useRef<Drag | null>(null), pen = useRef<{glyph: number; contour: number} | null>(null), space = useRef(false);
  const pendingMove = useRef<PointerMove | null>(null), pointerFrame = useRef(0);
  useEffect(() => () => cancelAnimationFrame(pointerFrame.current), []);
  const past = useRef<VectorScene[]>([]), future = useRef<VectorScene[]>([]);
  const [, renderHistory] = useState(0);
  const [selection, setSelection] = useState<number[]>(scene.glyphs.length ? [0] : []), [nodes, setNodes] = useState<NodeRef[]>([]);
  const [segment, setSegment] = useState<{glyph: number; hit: SegmentHit} | null>(null);
  const [gesture, setGesture] = useState<Point[]>([]), [hover, setHover] = useState<Point | null>(null);
  const [snap, setSnap] = useState(true), [grid, setGrid] = useState(8), [snapGuides, setSnapGuides] = useState<Point[]>([]);
  const phone = usePhoneLayout();
  const [inspector, setInspector] = useState(() => typeof window === "undefined" || window.innerWidth > 760);
  const [notice, setNotice] = useState(""), [offset, setOffset] = useState(8), [join, setJoin] = useState<"round" | "bevel" | "miter">("round");
  const [strength, setStrength] = useState(1), [preview, setPreview] = useState(false), [radius, setRadius] = useState(8), [eraser, setEraser] = useState(16);
  const [guidePosition, setGuidePosition] = useState(100);
  const [fit, setFit] = useState(1);
  const [viewport, setViewport] = useState({width: 0, height: 0});
  const scale = zoomScale * fit;
  const initialCenter = useMemo(() => {
    const box = initial.glyphs.length ? boundsOf(initial.glyphs) : {x: 0, y: 0, width: initial.width, height: initial.height};
    return {x: box.x + box.width / 2, y: box.y + box.height / 2};
  }, [initial]);
  const [cameraCenter, setCameraCenter] = useState(initialCenter);
  // Zoom changes the artwork scale, not how much of the workspace is usable.
  // Center the camera on the source outlines, with room to pan on either side.
  // The viewBox moves; drawing coordinates and exported bounds stay unchanged.
  const surface = {width: Math.max(scene.width, viewport.width / scale) + (centerInitial ? viewport.width / scale : 0),
    height: Math.max(scene.height, viewport.height / scale) + (centerInitial ? viewport.height / scale : 0)};
  const origin = centerInitial ? {x: cameraCenter.x - surface.width / 2, y: cameraCenter.y - surface.height / 2} : {x: 0, y: 0};
  const zoomAnchor = useRef<{world: Point; offset: Point} | null>(null);
  const zoomInput = useRef({value: zoomScale * 100, onZoom});zoomInput.current.onZoom = onZoom;
  useLayoutEffect(() => {
    // Keep fractional input when acknowledging our rounded URL update.
    if (Math.round(zoomInput.current.value) !== zoomScale * 100) zoomInput.current.value = zoomScale * 100;
  }, [zoomScale]);
  useLayoutEffect(() => {
    const el = scroll.current;if (!el) return;
    const update = () => {
      if (!el.clientWidth || !el.clientHeight) return;
      setFit(Math.min(1, el.clientWidth / scene.width));
      setViewport(previous => previous.width === el.clientWidth && previous.height === el.clientHeight ? previous : {width: el.clientWidth, height: el.clientHeight});
    };
    const observer = new ResizeObserver(update);observer.observe(el);update();return () => observer.disconnect();
  }, [scene.width]);
  const importInput = useRef<HTMLInputElement>(null);
  const id = useId();
  const indices = selection.filter(i => Boolean(scene.glyphs[i]));
  const selectedNodes = nodes.filter(r => Boolean(contours(scene.glyphs[r.glyph] ?? {letter: "", color: "none", commands: []})[r.contour]?.nodes[r.node]));
  const graphs = useMemo(() => scene.glyphs.map(contours), [scene]);
  const previewScene = useMemo(() => preview ? {...scene, glyphs: scene.glyphs.map((g, i) => indices.includes(i) ? simplifyGlyph(g, strength) : g)} : null, [scene, preview, strength, selection]);
  const total = indices.reduce((n, i) => n + nodeCount(scene.glyphs[i]), 0), reduced = previewScene ? indices.reduce((n, i) => n + nodeCount(previewScene.glyphs[i]), 0) : total;
  const view = useRef({scale, width: 0, height: 0, origin});
  useLayoutEffect(() => {
    if (!scroll.current || !viewport.width || !viewport.height) return;
    const element = scroll.current, old = view.current;
    const anchor = zoomAnchor.current;
    if (anchor) {
      element.scrollLeft = (anchor.world.x - origin.x) * scale - anchor.offset.x;
      element.scrollTop = (anchor.world.y - origin.y) * scale - anchor.offset.y;
      zoomAnchor.current = null;
    } else if (old.width) {
      element.scrollLeft = (old.origin.x + (element.scrollLeft + old.width / 2) / old.scale - origin.x) * scale - element.clientWidth / 2;
      element.scrollTop = (old.origin.y + (element.scrollTop + old.height / 2) / old.scale - origin.y) * scale - element.clientHeight / 2;
    } else if (centerInitial) {
      element.scrollLeft = (cameraCenter.x - origin.x) * scale - element.clientWidth / 2;
      element.scrollTop = (cameraCenter.y - origin.y) * scale - element.clientHeight / 2;
    }
    view.current = {scale, width: element.clientWidth, height: element.clientHeight, origin};
  }, [scale, viewport.width, viewport.height, origin.x, origin.y, centerInitial, cameraCenter]);
  const canZoom = Boolean(onZoom);
  useEffect(() => {
    const element = scroll.current;if (!element || !canZoom) return;
    let gestureZoom: number | null = null;
    const zoomTo = (value: number, event: {clientX: number; clientY: number}) => {
      if (element.inert || !svg.current || !Number.isFinite(value)) return;
      const clamped = Math.max(GLYPH_ZOOM.min, Math.min(GLYPH_ZOOM.max, value)), next = Math.round(clamped);
      const previous = Math.round(zoomInput.current.value);
      // Fine trackpad deltas must accumulate even before the next whole percent.
      zoomInput.current.value = clamped;
      if (next === previous) return;
      const matrix = svg.current.getScreenCTM();if (!matrix) return;
      const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse()), rect = element.getBoundingClientRect();
      zoomAnchor.current = {world: {x: point.x, y: point.y}, offset: {x: event.clientX - rect.left, y: event.clientY - rect.top}};
      zoomInput.current.onZoom?.(next);
    };
    const wheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      if (gestureZoom !== null) return;
      const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? element.clientHeight : 1);
      zoomTo(zoomInput.current.value * Math.exp(-delta * .01), event);
    };
    // Safari sends GestureEvents; Chromium/Firefox send Ctrl+wheel for pinches.
    const gestureStart = (event: Event) => {event.preventDefault();gestureZoom = zoomInput.current.value;};
    const gestureChange = (event: Event) => {
      event.preventDefault();const gesture = event as Event & {scale: number; clientX: number; clientY: number};
      if (gestureZoom !== null && Number.isFinite(gesture.scale)) zoomTo(gestureZoom * gesture.scale, gesture);
    };
    const gestureEnd = (event: Event) => {event.preventDefault();gestureZoom = null;};
    element.addEventListener("wheel", wheel, {passive: false});
    element.addEventListener("gesturestart", gestureStart, {passive: false});
    element.addEventListener("gesturechange", gestureChange, {passive: false});
    element.addEventListener("gestureend", gestureEnd, {passive: false});
    return () => {
      element.removeEventListener("wheel", wheel);element.removeEventListener("gesturestart", gestureStart);
      element.removeEventListener("gesturechange", gestureChange);element.removeEventListener("gestureend", gestureEnd);
    };
  }, [canZoom]);
  const centerCamera = (next: VectorScene) => {
    if (!centerInitial) return;
    const box = next.glyphs.length ? boundsOf(next.glyphs) : {x: 0, y: 0, width: next.width, height: next.height};
    view.current.width = 0;zoomAnchor.current = null;
    setCameraCenter({x: box.x + box.width / 2, y: box.y + box.height / 2});
  };
  const change = (next: VectorScene) => {live.current = next;onChange(next);};
  const record = (before: VectorScene) => {past.current = [...past.current.slice(-199), before];future.current = [];renderHistory(v => v + 1);};
  const commit = (next: VectorScene, preserve = false) => {
    const valid = clean(next);
    if (valid.glyphs.some(g => g.commands.some(c => c.points.some(p => !Number.isFinite(p.x) || !Number.isFinite(p.y))))) throw new Error("The operation produced invalid coordinates.");
    record(live.current);change(valid);setPreview(false);setSegment(null);if (!preserve) setNodes([]);setNotice("");
  };
  const safe = (fn: () => void) => {try {fn();} catch (e) {setNotice(e instanceof Error ? e.message : "Could not apply this operation.");}};
  const undo = () => {const previous = past.current.pop();if (!previous) return;future.current.push(live.current);change(previous);setNodes([]);setSegment(null);pen.current = null;setPreview(false);renderHistory(v => v + 1);};
  const redo = () => {const next = future.current.pop();if (!next) return;past.current.push(live.current);change(next);setNodes([]);setSegment(null);pen.current = null;setPreview(false);renderHistory(v => v + 1);};
  const setTool = (next: VectorTool) => {pen.current = null;setPreview(false);setSegment(null);onTool(next);svg.current?.focus();};
  useImperativeHandle(ref, () => ({reset: () => {commit(initial);centerCamera(initial);setSelection(initial.glyphs.length ? [0] : []);pen.current = null;},
    scatter: () => commit({...live.current, glyphs: live.current.glyphs.map(g => {
      const box = geometryBounds(g);return translateGlyph(g, Math.random() * Math.max(0, scene.width - box.width) - box.x, Math.random() * Math.max(0, scene.height - box.height) - box.y);
    })}),
  }));
  const local = (event: {clientX: number; clientY: number}) => {
    const matrix = svg.current!.getScreenCTM()!;
    const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());return {x: p.x, y: p.y};
  };
  const snapped = (p: Point, exclude: NodeRef[] = []) => {
    if (!snap) {setSnapGuides([]);return p;}
    const guides = scene.guides?.map(g => g.axis === "x" ? {x: g.position, y: p.y} : {x: p.x, y: g.position}) ?? [];
    const result = snapPoint(p, live.current, exclude, grid, 5 / scale, guides);setSnapGuides(result.guides);return result.point;
  };
  const hitSegment = (point: Point): {glyph: number; hit: SegmentHit} | null => {
    let best: {glyph: number; hit: SegmentHit} | null = null;
    live.current.glyphs.forEach((g, i) => {const hit = nearestSegment(g, point);if (hit && hit.distance < 16 / scale && (!best || hit.distance < best.hit.distance)) best = {glyph: i, hit};});return best as {glyph: number; hit: SegmentHit} | null;
  };
  const hitNode = (point: Point, radius = 14): NodeRef | null => {
    let best: {ref: NodeRef; distance: number} | null = null;
    indices.forEach(gi => graphs[gi].forEach((c, ci) => c.nodes.forEach((n, ni) => {
      const base = {glyph: gi, contour: ci, node: ni};
      const candidates: {ref: NodeRef; p: Point}[] = [{ref: base, p: n.p}];
      if (Math.hypot(n.incoming.x, n.incoming.y) > .00001) candidates.push({ref: {...base, handle: "incoming"}, p: {x: n.p.x + n.incoming.x, y: n.p.y + n.incoming.y}});
      if (Math.hypot(n.outgoing.x, n.outgoing.y) > .00001) candidates.push({ref: {...base, handle: "outgoing"}, p: {x: n.p.x + n.outgoing.x, y: n.p.y + n.outgoing.y}});
      candidates.forEach(({ref, p}) => {const d = distance(p, point);if (d <= radius / scale && (!best || d < best.distance)) best = {ref, distance: d};});
    })));
    return best ? (best as {ref: NodeRef}).ref : null;
  };
  const patchNodes = (before: VectorScene, refs: NodeRef[], delta: Point) => ({...before, glyphs: before.glyphs.map((g, i) => moveNodes(g, refs.filter(r => r.glyph === i), delta))});
  const patchSelected = (fn: (g: VectorGlyph, index: number) => VectorGlyph, preserve = false) => commit({...live.current, glyphs: live.current.glyphs.map((g, i) => indices.includes(i) ? fn(g, i) : g)}, preserve);
  const replaceSelected = (glyphs: VectorGlyph[]) => {
    const first = Math.min(...indices), next = live.current.glyphs.flatMap((g, i) => i === first ? glyphs : indices.includes(i) ? [] : [g]);
    commit({...live.current, glyphs: next});setSelection(Array.from({length: glyphs.length}, (_, i) => first + i));
  };
  const patchStyle = (update: (s: VectorStyle) => VectorStyle, global = false) => safe(() => {
    patchSelected(g => {
      const style = update(structuredClone(styleFor(g)));
      if (style.stroke?.alignment !== "center" && style.stroke && contours(g).some(c => !c.closed)) throw new Error("Inside and outside strokes require closed paths.");
      return {...g, style, runs: global ? g.runs : g.runs?.map(run => ({...run, style: update(structuredClone(run.style))}))};
    }, true);
  });
  const operation = (name: string) => safe(() => {
    if (!indices.length && !["Select all", "Rectangle", "Ellipse"].includes(name)) throw new Error("Select a vector first.");
    const glyphs = indices.map(i => live.current.glyphs[i]);
    if (["Union", "Subtract", "Intersect", "Exclude"].includes(name)) replaceSelected([booleanGlyph(glyphs, name.toLowerCase() as "union")]);
    else if (name === "Flatten") replaceSelected([flattenGlyphs(glyphs)]);
    else if (name === "Reverse") patchSelected(reverseGlyph);
    else if (name === "Join") replaceSelected([joinPaths(glyphs, glyphs.length === 1 ? selectedNodes : undefined)]);
    else if (name === "Split intersections") replaceSelected(splitIntersections(glyphs));
    else if (name === "Close path" || name === "Reopen path") patchSelected((g, i) => {
      let result = g;const selectedContours = selectedNodes.filter(r => r.glyph === i).map(r => r.contour);
      contours(g).forEach((_, ci) => {if (!selectedContours.length || selectedContours.includes(ci)) result = toggleClosed(result, ci, name === "Close path");});return result;
    });
    else if (["Corner", "Smooth", "Symmetric", "Break handles"].includes(name)) {
      if (!selectedNodes.length) throw new Error("Select anchors first.");
      patchSelected((g, i) => setNodeType(g, selectedNodes.filter(r => r.glyph === i), name === "Break handles" ? "corner" : name.toLowerCase() as "corner", name === "Break handles"), true);
    } else if (name === "Delete nodes") {
      if (!selectedNodes.length) throw new Error("Select anchors first.");patchSelected((g, i) => deleteNodes(g, selectedNodes.filter(r => r.glyph === i)));
    } else if (name === "Cut nodes") {
      if (!selectedNodes.length) throw new Error("Select anchors first.");patchSelected((g, i) => cutNodes(g, selectedNodes.filter(r => r.glyph === i)));
    } else if (name.startsWith("Align") || name.startsWith("Distribute")) {
      const axis = ["Align top", "Align center Y", "Align bottom", "Distribute Y"].includes(name) ? "y" : "x";
      commit(alignNodes(live.current, selectedNodes, axis, name.startsWith("Distribute") ? "distribute" : name.includes("center") ? "center" : ["Align right", "Align bottom"].includes(name) ? "max" : "min"), true);
    } else if (name === "Outline stroke") patchSelected(outlineObject);
    else if (name === "Apply offset") patchSelected(g => offsetGlyph(g, offset, join));
    else if (name === "Apply corners") patchSelected(g => roundCorners(g, radius));
    else if (name === "Apply simplify" && previewScene) {commit(previewScene);setPreview(false);}
    else if (name === "Add anchor") {
      if (!segment) throw new Error("Select a segment, or double-click a path to add an anchor.");
      patchSelected((g, i) => i === segment.glyph ? addNode(g, segment.hit) : g);
    } else if (name === "Delete segment") {
      if (!segment) throw new Error("Select a segment first.");patchSelected((g, i) => i === segment.glyph ? removeSegment(g, segment.hit) : g);
    } else if (name === "Select all") {setSelection(live.current.glyphs.map((_, i) => i));setNodes([]);}
    else if (name === "Delete layers") {commit({...live.current, glyphs: live.current.glyphs.filter((_, i) => !indices.includes(i))});setSelection([]);}
    else if (name === "Duplicate") {const copies = glyphs.map(g => translateGlyph(structuredClone(g), 16, 16)), start = live.current.glyphs.length;commit({...live.current, glyphs: [...live.current.glyphs, ...copies]});setSelection(copies.map((_, i) => start + i));}
    else if (name === "Raise" || name === "Lower") {const others = live.current.glyphs.filter((_, i) => !indices.includes(i));commit({...live.current, glyphs: name === "Raise" ? [...others, ...glyphs] : [...glyphs, ...others]});setSelection(glyphs.map((_, i) => name === "Raise" ? others.length + i : i));}
    else if (name === "Rectangle" || name === "Ellipse") {
      const x = Math.min(scene.width / 4, 100), y = Math.min(scene.height / 4, 60), w = Math.min(120, scene.width / 2), h = Math.min(100, scene.height / 2);
      const color = getComputedStyle(svg.current!).getPropertyValue("--accent").trim(), base: VectorGlyph = {letter: name, color, commands: [], style: defaultStyle(color)};
      const points = name === "Rectangle" ? [{x, y}, {x: x + w, y}, {x: x + w, y: y + h}, {x, y: y + h}].map(p => ({p, incoming: {x: 0, y: 0}, outgoing: {x: 0, y: 0}, type: "corner" as const}))
        : [{p: {x: x + w / 2, y}, incoming: {x: -w * .276142375, y: 0}, outgoing: {x: w * .276142375, y: 0}},
          {p: {x: x + w, y: y + h / 2}, incoming: {x: 0, y: -h * .276142375}, outgoing: {x: 0, y: h * .276142375}},
          {p: {x: x + w / 2, y: y + h}, incoming: {x: w * .276142375, y: 0}, outgoing: {x: -w * .276142375, y: 0}},
          {p: {x, y: y + h / 2}, incoming: {x: 0, y: h * .276142375}, outgoing: {x: 0, y: -h * .276142375}}].map(n => ({...n, type: "symmetric" as const}));
      commit({...live.current, glyphs: [...live.current.glyphs, fromContours(base, [{closed: true, nodes: points}])]});setSelection([live.current.glyphs.length - 1]);
    }
  });
  const down = (event: PointerEvent<SVGSVGElement>) => safe(() => {
    if (![0, 1].includes(event.button) || drag.current || preview) return;
    const p = local(event), target = event.target as Element;
    event.preventDefault();svg.current!.focus();svg.current!.setPointerCapture(event.pointerId);
    const base: Drag = {pointer: event.pointerId, start: p, scene: live.current, indices, nodes: selectedNodes, points: [p], moved: false, kind: "move"};
    if (event.button === 1 || space.current) {base.kind = "pan";base.pan = {left: scroll.current!.scrollLeft, top: scroll.current!.scrollTop, x: event.clientX, y: event.clientY};drag.current = base;return;}
    if (tool === "pen") {
      const at = snapped(p), current = pen.current;
      let glyph: number, ci = 0, next = live.current;
      if (current && next.glyphs[current.glyph]) {
        glyph = current.glyph;ci = current.contour;
        const paths = contours(next.glyphs[glyph]), c = paths[ci];
        if (c.nodes.length > 2 && distance(c.nodes[0].p, p) < 14 / scale) {commit({...next, glyphs: next.glyphs.map((g, i) => i === glyph ? toggleClosed(g, ci, true) : g)});pen.current = null;return;}
        c.nodes.push({p: at, incoming: {x: 0, y: 0}, outgoing: {x: 0, y: 0}, type: "symmetric"});
        next = {...next, glyphs: next.glyphs.map((g, i) => i === glyph ? fromContours(g, paths) : g)};
      } else {
        const color = getComputedStyle(svg.current!).getPropertyValue("--accent").trim();glyph = next.glyphs.length;
        next = {...next, glyphs: [...next.glyphs, fromContours({letter: "Pen path", color, commands: [], style: {...defaultStyle(color), fills: [], stroke: defaultStroke(color)}},
          [{closed: false, nodes: [{p: at, incoming: {x: 0, y: 0}, outgoing: {x: 0, y: 0}, type: "symmetric"}]}])]};pen.current = {glyph, contour: ci};
      }
      change(next);setSelection([glyph]);setNodes([]);base.kind = "pen";base.glyph = glyph;base.contour = ci;base.start = at;base.moved = true;drag.current = base;return;
    }
    if (tool === "lasso") {drag.current = {...base, kind: "lasso"};setGesture([p]);return;}
    if (tool === "eraser") {drag.current = {...base, kind: "eraser", indices: indices.length ? indices : live.current.glyphs.map((_, i) => i), moved: true};setGesture([p]);return;}
    if (tool === "builder") {
      if (indices.length < 2) throw new Error("Select at least two closed layers with Move first. Drag regions to merge; Alt-drag removes.");
      drag.current = {...base, kind: "builder", remove: event.altKey, moved: true};setGesture([p]);return;
    }
    const node = tool === "nodes" || (tool === "move" && selectedNodes.length > 0) ? hitNode(p, event.pointerType === "touch" ? 22 : 14) : null;
    if (node) {
      let refs = selectedNodes.some(r => nodeKey(r) === nodeKey(node)) ? selectedNodes : event.shiftKey && !node.handle ? [...selectedNodes.filter(r => !r.handle), node] : [node];
      if (event.shiftKey && selectedNodes.some(r => nodeKey(r) === nodeKey(node))) {refs = refs.filter(r => nodeKey(r) !== nodeKey(node));setNodes(refs);return;}
      let before = live.current;
      if (event.altKey && node.handle) before = {...before, glyphs: before.glyphs.map((g, i) => i === node.glyph ? setNodeType(g, [node], "corner", true) : g)};
      setNodes(refs);drag.current = {...base, scene: base.scene, kind: "node", nodes: refs};
      if (before !== live.current) change(before);return;
    }
    let hit = hitSegment(p);
    if (tool === "width") for (const gi of indices) for (const handle of strokeHandles(live.current.glyphs[gi])) {
      if (Math.min(distance(handle.a, p), distance(handle.b, p)) < 14 / scale) {const nearest = nearestSegment(live.current.glyphs[gi], handle.p);if (nearest) hit = {glyph: gi, hit: nearest};}
    }
    if (hit && ["bend", "width", "cut"].includes(tool)) {
      setSelection([hit.glyph]);setSegment(hit);setNodes([]);
      if (tool === "cut") {commit({...live.current, glyphs: live.current.glyphs.map((g, i) => i === hit.glyph ? cutAt(g, hit.hit) : g)});return;}
      drag.current = {...base, kind: tool as "bend" | "width", glyph: hit.glyph, hit: hit.hit};return;
    }
    const attr = target.closest("[data-glyph]")?.getAttribute("data-glyph"), gi = attr == null ? -1 : Number(attr);
    if (gi >= 0) {
      const nextIndices = event.shiftKey ? indices.includes(gi) ? indices.filter(i => i !== gi) : [...indices, gi] : indices.includes(gi) ? indices : [gi];
      setSelection(nextIndices);setNodes([]);setSegment(tool === "nodes" && hit ? hit : null);
      if (tool === "move" && nextIndices.includes(gi)) drag.current = {...base, kind: "move", indices: nextIndices};
    } else {drag.current = {...base, kind: "pan", pan: {left: scroll.current!.scrollLeft, top: scroll.current!.scrollTop, x: event.clientX, y: event.clientY}};if (!event.shiftKey) {setNodes([]);setSelection([]);}}
  });
  const move = (event: PointerMove) => safe(() => {
    const p = local(event);setHover(p);const held = drag.current;if (!held || held.pointer !== event.pointerId) return;
    if (held.kind === "pan" && held.pan) {scroll.current!.scrollLeft = held.pan.left - event.clientX + held.pan.x;scroll.current!.scrollTop = held.pan.top - event.clientY + held.pan.y;return;}
    if (["lasso", "eraser", "builder"].includes(held.kind)) {
      const last = held.points.at(-1)!, d = distance(last, p), steps = Math.min(2000 - held.points.length, Math.ceil(d / (4 / scale)));
      if (d >= 2 / scale) for (let i = 1; i <= steps; i++) held.points.push({x: last.x + (p.x - last.x) * i / steps, y: last.y + (p.y - last.y) * i / steps});
      setGesture([...held.points]);return;
    }
    let delta = {x: p.x - held.start.x, y: p.y - held.start.y};
    if (Math.hypot(delta.x, delta.y) < .001) return;held.moved = true;
    if (held.kind === "pen") {
      const glyph = live.current.glyphs[held.glyph!], paths = contours(glyph), node = paths[held.contour!].nodes.at(-1)!;
      node.outgoing = delta;node.incoming = {x: -delta.x, y: -delta.y};
      change({...live.current, glyphs: live.current.glyphs.map((g, i) => i === held.glyph ? fromContours(g, paths) : g)});
    } else if (held.kind === "node") {
      const first = held.nodes[0], n = contours(held.scene.glyphs[first.glyph])[first.contour].nodes[first.node];
      if (!first.handle) {const to = snapped({x: n.p.x + delta.x, y: n.p.y + delta.y}, held.nodes);delta = {x: to.x - n.p.x, y: to.y - n.p.y};}
      let before = held.scene;
      if (event.altKey && first.handle) before = {...before, glyphs: before.glyphs.map((g, i) => i === first.glyph ? setNodeType(g, [first], "corner", true) : g)};
      change(patchNodes(before, held.nodes, delta));
    } else if (held.kind === "move") {
      if (event.shiftKey) delta = Math.abs(delta.x) > Math.abs(delta.y) ? {x: delta.x, y: 0} : {x: 0, y: delta.y};
      change({...held.scene, glyphs: held.scene.glyphs.map((g, i) => held.indices.includes(i) ? translateGlyph(g, delta.x, delta.y) : g)});
    } else if (held.kind === "bend") change({...held.scene, glyphs: held.scene.glyphs.map((g, i) => i === held.glyph ? bendSegment(g, held.hit!, delta) : g)});
    else if (held.kind === "width") {
      const width = Math.max(.1, distance(p, held.hit!.point) * 2);
      change({...held.scene, glyphs: held.scene.glyphs.map((g, i) => i === held.glyph ? setVariableWidth(g, held.hit!, width) : g)});
    }
  });
  const flushMove = () => {cancelAnimationFrame(pointerFrame.current);pointerFrame.current = 0;const event = pendingMove.current;pendingMove.current = null;if (event) move(event);};
  const queueMove = (event: PointerEvent<SVGSVGElement>) => {
    pendingMove.current = {clientX: event.clientX, clientY: event.clientY, pointerId: event.pointerId, altKey: event.altKey, shiftKey: event.shiftKey};
    if (!pointerFrame.current) pointerFrame.current = requestAnimationFrame(flushMove);
  };
  const up = (cancel = false) => safe(() => {
    if (!cancel) flushMove();else {cancelAnimationFrame(pointerFrame.current);pointerFrame.current = 0;pendingMove.current = null;}
    const held = drag.current;drag.current = null;setGesture([]);setSnapGuides([]);
    if (!held) return;
    if (cancel) {change(held.scene);if (held.kind === "pen") pen.current = null;}
    else if (held.kind === "lasso") {
      const found: NodeRef[] = [];
      live.current.glyphs.forEach((g, gi) => contours(g).forEach((c, ci) => c.nodes.forEach((n, ni) => {if (pointInPolygon(n.p, held.points)) found.push({glyph: gi, contour: ci, node: ni});})));
      setNodes(found);setSelection([...new Set(found.map(r => r.glyph))]);
    } else if (held.kind === "eraser") {
      commit({...held.scene, glyphs: held.scene.glyphs.map((g, i) => held.indices.includes(i) ? eraseGlyph(g, held.points, eraser / 2) : g)});
    } else if (held.kind === "builder") {
      const selected = held.indices.map(i => held.scene.glyphs[i]), glyphs = buildRegions(selected, held.points, Boolean(held.remove));replaceSelected(glyphs);
    } else if (held.moved && held.kind !== "pan") record(held.scene);
    if (svg.current?.hasPointerCapture(held.pointer)) svg.current.releasePointerCapture(held.pointer);
  });
  const keyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if ((event.target as Element).closest("input,textarea,[contenteditable=true]")) return;
    const key = event.key.toLowerCase(), command = event.ctrlKey || event.metaKey;
    if (command && key === "z") {event.preventDefault();if (event.shiftKey) redo();else undo();return;}
    if (command && key === "y") {event.preventDefault();redo();return;}
    if (command && key === "a") {event.preventDefault();if (tool === "nodes" || tool === "lasso") {const all: NodeRef[] = [];scene.glyphs.forEach((g, gi) => contours(g).forEach((c, ci) => c.nodes.forEach((_, ni) => all.push({glyph: gi, contour: ci, node: ni}))));setSelection(scene.glyphs.map((_, i) => i));setNodes(all);} else operation("Select all");return;}
    if (event.key === " ") {space.current = true;event.preventDefault();return;}
    if (event.key === "Escape") {event.preventDefault();up(true);pen.current = null;setPreview(false);setNodes([]);setSegment(null);onTool("move");return;}
    if (event.key === "Enter") {event.preventDefault();if (tool === "pen") {pen.current = null;onTool("nodes");} else onTool("nodes");return;}
    if (event.key === "Delete" || event.key === "Backspace") {event.preventDefault();operation(selectedNodes.length ? "Delete nodes" : segment ? "Delete segment" : "Delete layers");return;}
    const shortcut = VECTOR_TOOLS.find(t => t.key?.toLowerCase() === key);
    if (!command && !event.altKey && shortcut) {event.preventDefault();setTool(shortcut.id);return;}
    if (["Home", "End"].includes(event.key) || (event.altKey && ["ArrowLeft", "ArrowRight"].includes(event.key))) {
      if (!indices.length) return;event.preventDefault();onTool("nodes");
      const gi = indices[0], all = graphs[gi].flatMap((c, ci) => c.nodes.map((_, ni) => ({glyph: gi, contour: ci, node: ni}))), old = all.findIndex(n => selectedNodes[0] && nodeKey(n) === nodeKey(selectedNodes[0]));
      const at = event.key === "Home" ? 0 : event.key === "End" ? all.length - 1 : (old + (event.key === "ArrowLeft" ? all.length - 1 : 1) + all.length) % all.length;
      if (all[at]) setNodes([all[at]]);return;
    }
    if (event.key.startsWith("Arrow")) {
      event.preventDefault();const step = event.shiftKey ? 10 : 1, delta = {x: event.key === "ArrowLeft" ? -step : event.key === "ArrowRight" ? step : 0, y: event.key === "ArrowUp" ? -step : event.key === "ArrowDown" ? step : 0};
      safe(() => {if (selectedNodes.length) commit(patchNodes(live.current, selectedNodes, delta), true);else patchSelected(g => translateGlyph(g, delta.x, delta.y));});
    }
  };
  const importFile = async (file?: File) => {
    if (!file) return;
    try {const imported = importVectorSvg(await file.text());commit(imported);centerCamera(imported);setSelection(imported.glyphs.length ? [0] : []);pen.current = null;setNotice(`Imported ${imported.glyphs.length} vector layers.`);}
    catch (e) {setNotice(e instanceof Error ? e.message : "Could not import this SVG.");}
    if (importInput.current) importInput.current.value = "";
  };
  const builderRegion = useMemo(() => {
    if (tool !== "builder" || !hover || indices.length < 2) return null;
    try {return regionAt(indices.map(i => scene.glyphs[i]), hover);} catch {return null;}
  }, [scene, tool, hover, selection]);
  const display = previewScene ?? scene;
  return <div className="vector-editor" data-inspector={inspector} onKeyDown={keyDown} onKeyUp={e => {if (e.key === " ") space.current = false;}}
    onBlur={e => {if (!e.currentTarget.contains(e.relatedTarget)) {space.current = false;if (drag.current) up(true);}}}>
    <div className="vector-tools" role="toolbar" aria-label="Vector tools">{VECTOR_TOOLS.map(t => <VectorAction key={t.id} label={t.label} icon={t.id} shortcut={t.key} iconOnly
      aria-pressed={tool === t.id} onClick={() => setTool(t.id)} />)}
      <span className="vector-tool-divider" aria-hidden="true" />
      <VectorAction label="Undo" iconOnly disabled={!past.current.length} onClick={undo} />
      <VectorAction label="Redo" iconOnly disabled={!future.current.length} onClick={redo} />
      <VectorAction id={`${id}-properties-toggle`} label="Properties" iconOnly aria-expanded={inspector} aria-controls={`${id}-properties`} onClick={() => setInspector(!inspector)} />
    </div>
    <div className="vector-workspace">
      <div className="vector-canvas-scroll" ref={scroll} inert={phone && inspector} aria-hidden={phone && inspector ? true : undefined}>
      <svg ref={svg} className="vector-board" data-tool={tool} data-document-width={scene.width} data-document-height={scene.height}
        viewBox={`${origin.x} ${origin.y} ${surface.width} ${surface.height}`} width={surface.width * scale} height={surface.height * scale}
        style={{"--vector-scale": scale} as CSSProperties} role="group" aria-label="Vector editing canvas" aria-describedby={`${id}-hint`} tabIndex={0}
        onPointerDown={down} onPointerMove={queueMove} onPointerUp={() => up()} onPointerCancel={() => up(true)} onLostPointerCapture={() => up()}
        onDoubleClick={e => safe(() => {if (tool !== "nodes") {onTool("nodes");return;}const hit = hitSegment(local(e));if (hit) {setSelection([hit.glyph]);commit({...scene, glyphs: scene.glyphs.map((g, i) => i === hit.glyph ? addNode(g, hit.hit) : g)});}})}
        onFocus={e => {const attr = (e.target as Element).closest("[data-glyph]")?.getAttribute("data-glyph");if (attr != null) {setSelection([Number(attr)]);setNodes([]);}}}>
        {display.glyphs.map((glyph, index) => <Shape glyph={glyph} index={index} key={index} selected={indices.includes(index)} scale={scale} />)}
        <g className="vector-overlay" pointerEvents="none" aria-hidden="true">
          {(scene.guides ?? []).map((g, i) => <line key={`guide-${i}`} className="vector-guide" x1={g.axis === "x" ? g.position : 0} x2={g.axis === "x" ? g.position : scene.width} y1={g.axis === "y" ? g.position : 0} y2={g.axis === "y" ? g.position : scene.height} vectorEffect="non-scaling-stroke" />)}
          {snapGuides.map((g, i) => <g key={`snap-${i}`}><line className="vector-guide" x1={g.x} x2={g.x} y1={0} y2={scene.height} /><line className="vector-guide" x1={0} x2={scene.width} y1={g.y} y2={g.y} /></g>)}
          {segment && scene.glyphs[segment.glyph] && <circle className="vector-segment-marker" cx={segment.hit.point.x} cy={segment.hit.point.y} r={6 / scale} />}
          {(["nodes", "lasso", "pen"].includes(tool) || (tool === "move" && selectedNodes.length > 0)) && indices.flatMap(gi => graphs[gi]?.flatMap((c, ci) => c.nodes.map((n, ni) => {
            const base = {glyph: gi, contour: ci, node: ni};
            return <g key={`${gi}/${ci}/${ni}`}>
              {(["incoming", "outgoing"] as const).map(handle => Math.hypot(n[handle].x, n[handle].y) > .00001 && <g key={handle}>
                <line className="vector-handle-line" x1={n.p.x} y1={n.p.y} x2={n.p.x + n[handle].x} y2={n.p.y + n[handle].y} vectorEffect="non-scaling-stroke" />
                <circle className="vector-point" data-kind="handle" data-node={`${gi}/${ci}/${ni}/${handle}`} data-active={selectedNodes.some(r => nodeKey(r) === nodeKey({...base, handle}))} cx={n.p.x + n[handle].x} cy={n.p.y + n[handle].y} />
              </g>)}
              <circle className="vector-point" data-kind="anchor" data-node={nodeKey(base)} data-active={selectedNodes.some(r => !r.handle && nodeKey(r) === nodeKey(base))} cx={n.p.x} cy={n.p.y} />
            </g>;
          })) ?? [])}
          {builderRegion && <path className="vector-region-preview" d={pathData(builderRegion.commands)} />}
          {tool === "width" && indices.flatMap(gi => strokeHandles(scene.glyphs[gi]).map((handle, i) => <g key={`width-${gi}-${i}`}>
            <line className="vector-handle-line" x1={handle.a.x} y1={handle.a.y} x2={handle.b.x} y2={handle.b.y} vectorEffect="non-scaling-stroke" />
            {[handle.a, handle.b].map((p, j) => <circle className="vector-point" data-kind="handle" key={j} cx={p.x} cy={p.y} />)}
          </g>))}
          {gesture.length > 1 && tool === "lasso" && <path className="vector-lasso" d={`M${gesture.map(p => `${p.x} ${p.y}`).join("L")}Z`} />}
          {tool === "eraser" && hover && <circle className="vector-eraser-preview" cx={hover.x} cy={hover.y} r={eraser / 2} />}
          {previewScene && indices.map(i => <path key={`original-${i}`} className="vector-original-preview" d={pathData(scene.glyphs[i].commands)} />)}
        </g>
      </svg>
      </div>
      {inspector && <VectorProperties id={`${id}-properties`} onClose={() => {setInspector(false);document.getElementById(`${id}-properties-toggle`)?.focus();}} scene={scene} indices={indices} nodes={selectedNodes} patchStyle={patchStyle}
        setBox={box => safe(() => {const old = boundsOf(indices.map(i => scene.glyphs[i])), sx = old.width ? box.width / old.width : 1, sy = old.height ? box.height / old.height : 1;
          patchSelected(g => transformGlyph(g, [sx, 0, 0, sy, box.x - old.x * sx, box.y - old.y * sy]));})}
        setRotation={n => safe(() => {if (indices.length === 1) {patchSelected(g => rotateGlyph(g, n));return;}
          const box = boundsOf(indices.map(i => scene.glyphs[i])), x = box.x + box.width / 2, y = box.y + box.height / 2, a = (n - (scene.glyphs[indices[0]].rotation ?? 0)) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
          patchSelected(g => ({...transformGlyph(g, [c, s, -s, c, x - c * x + s * y, y - s * x - c * y]), rotation: n}));})}
        setNode={p => {const r = selectedNodes[0], node = graphs[r.glyph][r.contour].nodes[r.node], old = r.handle ? {x: node.p.x + node[r.handle].x, y: node.p.y + node[r.handle].y} : node.p;
          safe(() => commit(patchNodes(scene, [r], {x: p.x - old.x, y: p.y - old.y}), true));}} operation={operation} layers={<>
        <div className="vector-layer-list">{scene.glyphs.map((g, i) => <button type="button" className="vector-layer-row" key={i} aria-pressed={indices.includes(i)}
          onClick={e => {setSelection(e.shiftKey ? indices.includes(i) ? indices.filter(j => j !== i) : [...indices, i] : [i]);setNodes([]);}}>{i + 1}. {g.letter}</button>)}</div>
        <div className="vector-command-row">{["Select all", "Duplicate", "Raise", "Lower", "Delete layers"].map(name => <VectorAction key={name} label={name} onClick={() => operation(name)} />)}</div>
        </>}>
        <details><summary>Path operations</summary><div className="vector-command-row">{["Union", "Subtract", "Intersect", "Exclude", "Flatten", "Join", "Close path", "Reopen path", "Reverse", "Split intersections", "Add anchor", "Delete segment", "Outline stroke"].map(name => <VectorAction key={name} label={name} iconOnly={["Union", "Subtract", "Intersect", "Exclude", "Flatten"].includes(name)} disabled={!["Union", "Subtract", "Intersect", "Exclude"].includes(name) ? !indices.length : indices.length < 2} onClick={() => operation(name)} />)}</div></details>
        <details open={preview}><summary>Path cleanup</summary>
          <VectorNumber label="Offset distance" value={offset} onChange={setOffset} />
          <VectorChoices label="Offset joins" value={join} choices={["round", "bevel", "miter"]} names={{round: "Rounded", bevel: "Square", miter: "Sharp"}} onChange={setJoin} />
          <VectorAction label="Apply offset" disabled={!indices.length} onClick={() => operation("Apply offset")} />
          <VectorNumber label="Corner radius" value={radius} min={0} onChange={setRadius} /><VectorAction label="Apply corners" disabled={!indices.length} onClick={() => operation("Apply corners")} />
          <VectorNumber label="Simplify tolerance" value={strength} min={.01} max={100} onChange={setStrength} />
          <div className="vector-command-row"><VectorAction label={preview ? "Cancel preview" : "Preview simplify"} disabled={!indices.length} aria-pressed={preview} onClick={() => setPreview(!preview)} />
          {preview && <VectorAction label="Apply simplify" className="pill solid" onClick={() => operation("Apply simplify")} />}</div>
          {preview && <p className="vector-note" role="status">{total} → {reduced} anchors. Original boundary is dashed.</p>}
        </details>
        <details><summary>Canvas & snapping</summary><div className="vector-field-grid"><VectorNumber label="Canvas width" value={scene.width} min={50} max={100000} onChange={width => commit({...scene, width})} />
          <VectorNumber label="Canvas height" value={scene.height} min={50} max={100000} onChange={height => commit({...scene, height})} />
          <VectorNumber label="Grid spacing" value={grid} min={0} max={1000} onChange={setGrid} />
          <VectorNumber label="Guide position" value={guidePosition} onChange={setGuidePosition} />
          <VectorNumber label="Eraser size" value={eraser} min={1} max={500} onChange={setEraser} /></div>
          <div className="vector-command-row"><VectorAction label="Snapping" aria-pressed={snap} onClick={() => setSnap(!snap)} />
          {(["x", "y"] as const).map(axis => <VectorAction key={axis} label={`Add ${axis.toUpperCase()} guide`} onClick={() => commit({...scene, guides: [...(scene.guides ?? []), {axis, position: guidePosition}]}, true)} />)}
          <VectorAction label="Clear guides" disabled={!scene.guides?.length} onClick={() => commit({...scene, guides: []}, true)} /></div>
        </details>
      </VectorProperties>}
    </div>
    <div className="vector-status"><span className={phone && inspector ? "sr" : undefined} role="status">{notice || `${VECTOR_TOOLS.find(t => t.id === tool)?.label} · ${indices.length} selected layers · ${selectedNodes.length} selected nodes`}</span>
      <div><VectorAction label="Rectangle" iconOnly onClick={() => operation("Rectangle")} /><VectorAction label="Ellipse" iconOnly onClick={() => operation("Ellipse")} />
        <VectorAction label="Import SVG" onClick={() => importInput.current?.click()} /><input ref={importInput} className="sr" type="file" accept=".svg,image/svg+xml" aria-label="Import SVG file" onChange={e => void importFile(e.target.files?.[0])} /></div>
    </div>
    <p className="sr" id={`${id}-hint`}>P draws paths. Drag a pen point for handles. V moves layers, A or Enter edits nodes. Shift adds selections. Q selects nodes with a lasso. X cuts paths. Alt breaks handles or removes Shape builder regions. Space-drag or drag blank space to pan. Delete removes selections. Command or Control Z undoes; Shift Z redoes. Escape finishes drawing and exits node mode.</p>
  </div>;
}
