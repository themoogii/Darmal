import {useId, useImperativeHandle, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent, type Ref} from "react";
import {editPoints, glyphBounds, movePoint, pathData, pointKey, translateGlyph, type Point, type PointRef, type VectorScene} from "../lib/vector-editor";

export interface VectorActions {reset: () => void; scatter: () => void}
type Drag = {pointer: number; start: Point; scene: VectorScene; glyph: number; node?: PointRef; moved: boolean; pan?: {left: number; top: number; x: number; y: number}};
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

export function VectorBoard({scene, initial, scale, tool, onTool, onChange, ref}: {
  scene: VectorScene; initial: VectorScene; scale: number; tool: "move" | "nodes";
  onTool: (tool: "move" | "nodes") => void; onChange: (scene: VectorScene) => void; ref?: Ref<VectorActions>;
}) {
  const svg = useRef<SVGSVGElement>(null), live = useRef(scene);live.current = scene;
  const drag = useRef<Drag | null>(null);
  const past = useRef<VectorScene[]>([]), future = useRef<VectorScene[]>([]);
  const [, renderHistory] = useState(0);
  const [selected, setSelected] = useState<number | null>(0);
  const [active, setActive] = useState<PointRef | null>(null);
  const id = useId();
  const view = useRef({scale, width: 0, height: 0});
  useLayoutEffect(() => {
    const scroll = svg.current!.closest<HTMLElement>(".relax-stage-scroll")!;
    const toolbar = scroll.querySelector<HTMLElement>(".vector-tools")!;
    const width = scroll.clientWidth, height = Math.max(0, scroll.clientHeight - toolbar.offsetHeight);
    if (view.current.width) {
      const ratio = scale / view.current.scale;
      scroll.scrollLeft = (scroll.scrollLeft + view.current.width / 2) * ratio - width / 2;
      scroll.scrollTop = (scroll.scrollTop + view.current.height / 2) * ratio - height / 2;
    }
    view.current = {scale, width, height};
  }, [scale, scene.width, scene.height]);
  const change = (next: VectorScene) => {live.current = next;onChange(next);};
  const record = (before: VectorScene) => {past.current = [...past.current.slice(-49), before];future.current = [];renderHistory(value => value + 1);};
  const commit = (next: VectorScene) => {record(live.current);change(next);};
  const undo = () => {const previous = past.current.pop();if (!previous) return;future.current.push(live.current);change(previous);renderHistory(value => value + 1);};
  const redo = () => {const next = future.current.pop();if (!next) return;past.current.push(live.current);change(next);renderHistory(value => value + 1);};
  useImperativeHandle(ref, () => ({
    reset: () => {commit(initial);setActive(null);},
    scatter: () => commit({...live.current, glyphs: live.current.glyphs.map(glyph => {
      const box = glyphBounds(glyph);
      const x = Math.random() * Math.max(0, scene.width - (box.maxX - box.minX)) - box.minX;
      const y = Math.random() * Math.max(0, scene.height - (box.maxY - box.minY)) - box.minY;
      return translateGlyph(glyph, x, y);
    })}),
  }));
  const local = (event: {clientX: number; clientY: number}) => {
    const matrix = svg.current!.getScreenCTM()!;
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    return {x: point.x, y: point.y};
  };
  const patchPoint = (before: VectorScene, glyph: number, node: PointRef, point: Point) => ({...before,
    glyphs: before.glyphs.map((item, i) => i === glyph ? {...item, commands: movePoint(item.commands, node,
      {x: clamp(point.x, 0, before.width), y: clamp(point.y, 0, before.height)})} : item),
  });
  const moveGlyph = (before: VectorScene, glyph: number, delta: Point) => {
    const box = glyphBounds(before.glyphs[glyph]);
    return {...before, glyphs: before.glyphs.map((item, i) => i === glyph ? translateGlyph(item,
      clamp(delta.x, -box.minX, Math.max(-box.minX, before.width - box.maxX)),
      clamp(delta.y, -box.minY, Math.max(-box.minY, before.height - box.maxY))) : item)};
  };
  const down = (event: PointerEvent<SVGSVGElement>) => {
    if (event.button !== 0) return;
    const point = local(event), target = event.target as Element;
    let node: PointRef | undefined;
    if (tool === "nodes" && selected !== null) {
      const radius = parseFloat(getComputedStyle(svg.current!).getPropertyValue("--control-h")) / 2 / scale;
      const nearest = editPoints(live.current.glyphs[selected].commands)
        .map(item => ({...item, distance: Math.hypot(item.position.x - point.x, item.position.y - point.y)}))
        .filter(item => item.distance <= radius).sort((a, b) => a.distance - b.distance)[0];
      if (nearest) node = nearest;
    }
    const pathIndex = target.closest("[data-glyph]")?.getAttribute("data-glyph");
    const glyph = node ? selected! : pathIndex === undefined || pathIndex === null ? -1 : Number(pathIndex);
    event.preventDefault();svg.current!.focus();svg.current!.setPointerCapture(event.pointerId);
    if (glyph < 0) {
      const scroll = svg.current!.closest<HTMLElement>(".relax-stage-scroll")!;
      drag.current = {pointer: event.pointerId, start: point, scene: live.current, glyph: -1, moved: false,
        pan: {left: scroll.scrollLeft, top: scroll.scrollTop, x: event.clientX, y: event.clientY}};
      setActive(null);return;
    }
    setSelected(glyph);setActive(node ?? null);
    if (tool === "move" || node) drag.current = {pointer: event.pointerId, start: point, scene: live.current, glyph, node, moved: false};
  };
  const move = (event: PointerEvent<SVGSVGElement>) => {
    const held = drag.current;if (!held || held.pointer !== event.pointerId) return;
    if (held.pan) {
      const scroll = svg.current!.closest<HTMLElement>(".relax-stage-scroll")!;
      scroll.scrollLeft = held.pan.left - (event.clientX - held.pan.x);scroll.scrollTop = held.pan.top - (event.clientY - held.pan.y);return;
    }
    const point = local(event), delta = {x: point.x - held.start.x, y: point.y - held.start.y};
    if (Math.hypot(delta.x, delta.y) < .01) return;
    held.moved = true;
    if (held.node) {
      const original = held.scene.glyphs[held.glyph].commands[held.node.command].points[held.node.point];
      change(patchPoint(held.scene, held.glyph, held.node, {x: original.x + delta.x, y: original.y + delta.y}));
    } else change(moveGlyph(held.scene, held.glyph, delta));
  };
  const up = (cancel = false) => {
    const held = drag.current;drag.current = null;
    if (held?.moved) {if (cancel) change(held.scene);else record(held.scene);}
    if (held && svg.current?.hasPointerCapture(held.pointer)) svg.current.releasePointerCapture(held.pointer);
  };
  const points = selected === null ? [] : editPoints(scene.glyphs[selected].commands);
  const activeIndex = active ? points.findIndex(point => pointKey(point) === pointKey(active)) : -1;
  return <>
    <div className="vector-tools" role="group" aria-label="Векторын хэрэгсэл">
      <button className="pill" type="button" aria-pressed={tool === "move"} onClick={() => {onTool("move");setActive(null);}}>Зөөх</button>
      <button className="pill" type="button" aria-pressed={tool === "nodes"} onClick={() => onTool("nodes")}>Цэг засах</button>
      <button className="pill" type="button" disabled={!past.current.length} onClick={undo}>Буцаах</button>
      <button className="pill" type="button" disabled={!future.current.length} onClick={redo}>Давтах</button>
      <span className="vector-selection" role="status">{selected !== null ? `${scene.glyphs[selected].letter}${activeIndex >= 0 ? ` · Цэг ${activeIndex + 1}` : ""}` : "Үсэг сонгоно уу"}</span>
    </div>
    <svg ref={svg} className="vector-board" data-tool={tool} viewBox={`0 0 ${scene.width} ${scene.height}`}
      width={scene.width * scale} height={scene.height * scale} style={{"--vector-scale": scale} as CSSProperties}
      role="group" aria-label="Вектор засах талбай" aria-describedby={`${id}-hint`} tabIndex={0}
      onPointerDown={down} onPointerMove={move} onPointerUp={() => up()} onPointerCancel={() => up(true)} onLostPointerCapture={() => up()}
      onKeyDown={event => {
        if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z") {event.preventDefault();if (event.shiftKey) redo();else undo();return;}
        if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "y") {event.preventDefault();redo();return;}
        if (event.key === "Escape") {up(true);setActive(null);return;}
        if (selected === null) return;
        if (tool === "nodes" && (event.key === "Enter" || event.key === "Home" || event.key === "End" || (event.altKey && ["ArrowLeft", "ArrowRight"].includes(event.key)))) {
          event.preventDefault();const index = event.key === "End" ? points.length - 1 : event.key === "Home" || event.key === "Enter" ? 0
            : (Math.max(0, activeIndex) + (event.key === "ArrowRight" ? 1 : points.length - 1)) % points.length;
          setActive(points[index]);return;
        }
        if (!event.key.startsWith("Arrow")) return;
        event.preventDefault();const step = (event.shiftKey ? 10 : 1) / scale;
        const delta = {x: event.key === "ArrowLeft" ? -step : event.key === "ArrowRight" ? step : 0,
          y: event.key === "ArrowUp" ? -step : event.key === "ArrowDown" ? step : 0};
        if (tool === "nodes" && active) {
          const old = scene.glyphs[selected].commands[active.command].points[active.point];commit(patchPoint(scene, selected, active, {x: old.x + delta.x, y: old.y + delta.y}));
        } else if (tool === "move") commit(moveGlyph(scene, selected, delta));
      }}>
      {scene.glyphs.map((glyph, index) => <path className="vector-shape" data-glyph={index} key={index} d={pathData(glyph.commands)} fill={glyph.color}
        data-selected={selected === index} tabIndex={0} role="button" aria-label={`${glyph.letter} үсэг · ${index + 1}`}
        onFocus={() => {setSelected(index);setActive(null);}} />)}
      {tool === "nodes" && selected !== null && <g className="vector-overlay" aria-hidden="true" pointerEvents="none">
        {points.filter(point => !point.anchor).flatMap(point => point.from?.map((from, i) =>
          <line className="vector-handle-line" key={`${pointKey(point)}:${i}`} x1={from.x} y1={from.y} x2={point.position.x} y2={point.position.y} vectorEffect="non-scaling-stroke" />) ?? [])}
        {points.map(point => <circle key={pointKey(point)} className="vector-point" data-kind={point.anchor ? "anchor" : "handle"}
          data-active={!!active && pointKey(point) === pointKey(active)} data-point={pointKey(point)} cx={point.position.x} cy={point.position.y} vectorEffect="non-scaling-stroke" />)}
      </g>}
    </svg>
    <p className="sr" id={`${id}-hint`}>Tab товчоор үсэг сонгоно. Enter товчоор цэг сонгоно. Alt ба зүүн, баруун сумаар цэг солино. Сумаар хөдөлгөнө. Shift товчтой хамт 10 алхмаар хөдөлгөнө. Ctrl эсвэл Command Z товчоор буцаана.</p>
  </>;
}
