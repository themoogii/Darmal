import {VectorAction} from "./VectorAction";
import {useEffect, useState, type ReactNode} from "react";
import {boundsOf, nodeCount, styleFor, defaultStroke, contours, type NodeRef} from "../lib/vector-engine";
import type {Point, VectorGlyph, VectorScene, VectorStyle} from "../lib/vector-editor";

export function VectorNumber({label, value, onChange, min, max, step = .1}: {label: string; value: number; onChange: (n: number) => void; min?: number; max?: number; step?: number}) {
  const [draft, setDraft] = useState(String(Math.round(value * 1000) / 1000));
  useEffect(() => {setDraft(String(Math.round(value * 1000) / 1000));}, [value]);
  return <label className="vector-field"><span>{label}</span><input type="number" value={draft} min={min} max={max} step={step}
    onChange={e => setDraft(e.target.value)} onKeyDown={e => {if (e.key === "Enter") e.currentTarget.blur();}}
    onBlur={() => {const n = Number(draft);if (draft.trim() && Number.isFinite(n) && (min === undefined || n >= min) && (max === undefined || n <= max)) {if (n !== value) onChange(n);} else setDraft(String(value));}} /></label>;
}
function ColorField({label, value, onChange}: {label: string; value: string; onChange: (value: string) => void}) {
  const [draft, setDraft] = useState(value);
  useEffect(() => {setDraft(value);}, [value]);
  return <div className="vector-color"><label className="vector-field"><span>{label}</span><input value={draft} aria-label={label}
    spellCheck={false} onChange={e => setDraft(e.target.value)} onKeyDown={e => {if (e.key === "Enter") e.currentTarget.blur();}}
    onBlur={() => {if (CSS.supports("color", draft) && !/var\(|url\(|currentColor/i.test(draft)) {if (draft !== value) onChange(draft);} else setDraft(value);}} /></label>
    <div className="vector-swatches">{["accent", "ink", "surface", "ink-muted"].map(token => <button type="button" key={token} aria-label={`${label}: ${token}`}
      style={{background: `var(--${token})`}} onClick={() => onChange(getComputedStyle(document.documentElement).getPropertyValue(`--${token}`).trim())} />)}</div></div>;
}
export function VectorChoices<T extends string>({label, value, choices, onChange, names}: {label: string; value: T; choices: readonly T[]; onChange: (value: T) => void; names?: Partial<Record<T, string>>}) {
  const prefix = label === "Caps" ? "cap" : label === "Joins" || label === "Offset joins" ? "join" : label === "Stroke alignment" ? "stroke" : undefined;
  return <div className="vector-choice"><span>{label}</span><div role="group" aria-label={label}>{choices.map(choice => prefix
    ? <VectorAction key={choice} label={names?.[choice] ?? choice} icon={`${prefix}-${choice}`} iconOnly aria-pressed={value === choice} onClick={() => onChange(choice)} />
    : <button className="pill" type="button" key={choice} aria-pressed={value === choice} onClick={() => onChange(choice)}>{names?.[choice] ?? choice}</button>)}</div></div>;
}
export function VectorProperties({scene, indices, nodes, patchStyle, setBox, setRotation, setNode, operation, children, layers, id, onClose}: {
  scene: VectorScene; indices: number[]; nodes: NodeRef[]; patchStyle: (update: (s: VectorStyle) => VectorStyle, global?: boolean) => void;
  setBox: (box: {x: number; y: number; width: number; height: number}) => void; setRotation: (n: number) => void;
  id: string; onClose: () => void;
  setNode: (p: Point) => void; operation: (name: string) => void; children: ReactNode; layers: ReactNode;
}) {
  const selected = indices.map(i => scene.glyphs[i]).filter(Boolean), glyph: VectorGlyph | undefined = selected[0];
  const style = glyph ? styleFor(glyph) : undefined, box = glyph ? boundsOf(selected) : null;
  const nodeRef = nodes.length === 1 ? nodes[0] : undefined;
  const node = nodeRef ? contours(scene.glyphs[nodeRef.glyph])[nodeRef.contour]?.nodes[nodeRef.node] : undefined;
  const point = node && nodeRef?.handle ? {x: node.p.x + node[nodeRef.handle].x, y: node.p.y + node[nodeRef.handle].y} : node?.p;
  return <aside id={id} className="vector-properties" aria-label="Vector properties">
    <div className="vector-properties-heading"><h2>Layers &amp; properties</h2>
      <VectorAction label="Close properties" icon="Cancel" iconOnly onClick={onClose} />
    </div>
    <details><summary>Layers · {scene.glyphs.length}</summary><p className="vector-note">Shift-click to select multiple layers. A edits anchors; Shift-click adds nodes.</p>{layers}</details>
    {!glyph && <p className="vector-note">Select a vector to edit its properties.</p>}
    {glyph && style && box && <>
      <details open><summary>Geometry · {selected.reduce((n, g) => n + nodeCount(g), 0)} anchors</summary>
        <div className="vector-field-grid">{(["x", "y", "width", "height"] as const).map(key => <VectorNumber key={key} label={key.toUpperCase()} value={box[key]} min={key === "width" || key === "height" ? .01 : undefined} onChange={n => setBox({...box, [key]: n})} />)}
          <VectorNumber label="Rotation °" value={glyph.rotation ?? 0} onChange={setRotation} />
          <VectorNumber label="Opacity %" value={style.opacity * 100} min={0} max={100} onChange={n => patchStyle(s => ({...s, opacity: n / 100}), true)} /></div>
      </details>
      <details open><summary>Fills</summary>{style.fills.map((fill, i) => <div className="vector-fill" key={i}>
        <ColorField label={`Fill ${i + 1}`} value={fill.color} onChange={color => patchStyle(s => ({...s, fills: s.fills.map((f, j) => j === i ? {...f, color} : f)}))} />
        <VectorNumber label={`Fill ${i + 1} opacity %`} value={fill.opacity * 100} min={0} max={100} onChange={opacity => patchStyle(s => ({...s, fills: s.fills.map((f, j) => j === i ? {...f, opacity: opacity / 100} : f)}))} />
        <VectorAction label="Remove fill" onClick={() => patchStyle(s => ({...s, fills: s.fills.filter((_, j) => j !== i)}))} />
      </div>)}<VectorAction label="Add fill" onClick={() => patchStyle(s => ({...s, fills: [...s.fills, {color: glyph.color, opacity: 1}]}))} /></details>
      <details open><summary>Stroke</summary>{!style.stroke ? <VectorAction label="Add stroke" onClick={() => patchStyle(s => ({...s, stroke: defaultStroke(glyph.color === "none" ? "black" : glyph.color)}))} /> : <>
        <ColorField label="Stroke color" value={style.stroke.color} onChange={color => patchStyle(s => ({...s, stroke: {...s.stroke!, color}}))} />
        <VectorNumber label="Stroke width" value={style.stroke.width} min={0} max={2000} onChange={width => patchStyle(s => ({...s, stroke: {...s.stroke!, width}}))} />
        <VectorNumber label="Stroke opacity %" value={(style.stroke.opacity ?? 1) * 100} min={0} max={100} onChange={opacity => patchStyle(s => ({...s, stroke: {...s.stroke!, opacity: opacity / 100}}))} />
        <VectorChoices label="Stroke alignment" value={style.stroke.alignment} choices={["center", "inside", "outside"]} onChange={alignment => patchStyle(s => ({...s, stroke: {...s.stroke!, alignment}}))} />
        <VectorChoices label="Caps" value={style.stroke.cap} choices={["butt", "round", "square"]} onChange={cap => patchStyle(s => ({...s, stroke: {...s.stroke!, cap}}))} />
        <VectorChoices label="Joins" value={style.stroke.join} choices={["miter", "round", "bevel"]} onChange={join => patchStyle(s => ({...s, stroke: {...s.stroke!, join}}))} />
        <label className="vector-field"><span>Dash pattern</span><input key={style.stroke.dash.join(" ")} defaultValue={style.stroke.dash.join(" ")} placeholder="e.g. 8 4" onBlur={e => {
          const dash = e.target.value.trim() ? e.target.value.trim().split(/[ ,]+/).map(Number) : [];
          if (dash.every(n => Number.isFinite(n) && n >= 0) && dash.length <= 32) patchStyle(s => ({...s, stroke: {...s.stroke!, dash}}));
          else e.target.value = style.stroke!.dash.join(" ");
        }} /></label>
        {style.stroke.widths?.map((sample, i) => <div className="vector-field-grid" key={`${i}/${sample.t}`}>
          <VectorNumber label={`Width ${i + 1} position %`} value={sample.t * 100} min={0} max={100} onChange={t => patchStyle(s => ({...s, stroke: {...s.stroke!, widths: s.stroke!.widths!.map((w, j) => i === j ? {...w, t: t / 100} : w)}}))} />
          <VectorNumber label={`Width ${i + 1}`} value={sample.width} min={0} max={2000} onChange={width => patchStyle(s => ({...s, stroke: {...s.stroke!, widths: s.stroke!.widths!.map((w, j) => i === j ? {...w, width} : w)}}))} />
          <VectorAction label="Remove width" onClick={() => patchStyle(s => ({...s, stroke: {...s.stroke!, widths: s.stroke!.widths!.filter((_, j) => i !== j)}}))} />
        </div>)}
        <VectorAction label="Remove stroke" onClick={() => patchStyle(s => ({...s, stroke: undefined}))} />
      </>}</details>
      {!!nodes.length && <details open><summary>Selected nodes · {nodes.length}</summary>
        {point && <div className="vector-field-grid"><VectorNumber label={`${nodeRef?.handle ? "Handle" : "Anchor"} X`} value={point.x} onChange={x => setNode({x, y: point.y})} /><VectorNumber label={`${nodeRef?.handle ? "Handle" : "Anchor"} Y`} value={point.y} onChange={y => setNode({x: point.x, y})} /></div>}
        <div className="vector-command-row">{["Corner", "Smooth", "Symmetric", "Break handles", "Delete nodes", "Cut nodes"].map(label => <VectorAction key={label} label={label} iconOnly onClick={() => operation(label)} />)}</div>
        <div className="vector-command-row">{["Align left", "Align center X", "Align right", "Align top", "Align center Y", "Align bottom", "Distribute X", "Distribute Y"].map(label => <VectorAction key={label} label={label} iconOnly onClick={() => operation(label)} />)}</div>
      </details>}
    </>}
    {children}
  </aside>;
}
