import {lazy, Suspense, useMemo, useRef, useState} from "react";
import {useQuery} from "@tanstack/react-query";
import {letterOutlines} from "../server/letter-outlines";
import {chosenStyle} from "../lib/family";
import {fontFixScene} from "../lib/font-fix";
import type {VectorScene} from "../lib/vector-editor";
import type {VectorTool} from "../lib/vector-engine";
import type {ExplorerSearch} from "../lib/explorer";
import type {Font} from "../server/types";
import type {VectorActions} from "./VectorBoard";
const VectorBoard = lazy(() => import("./VectorBoard").then(module => ({default: module.VectorBoard})));

export function FontFixWorkspace({font, face, text, target, zoom, tool, onTool, onZoom}: {
  font: Font; face?: string; text: string; target?: ExplorerSearch["fixGlyph"]; zoom: number; tool: VectorTool; onTool: (tool: VectorTool) => void; onZoom: (zoom: number) => void;
}) {
  const {key, weight, style, name} = chosenStyle(font, face);
  const outlines = useQuery({queryKey: ["font-fix-outlines", font.id, key, text],
    queryFn: () => letterOutlines({data: {fontId: font.id, weight, style, letters: Array.from(text)}}), staleTime: Infinity, retry: false});
  const initial = useMemo(() => outlines.data ? fontFixScene(text, outlines.data, target) : undefined, [outlines.data, text, target]);
  const [draft, setDraft] = useState<VectorScene>();
  const [notice, setNotice] = useState("");
  const actions = useRef<VectorActions>(null);
  const scene = draft ?? initial;
  const download = async () => {
    if (!scene) return;
    const {sceneSvg} = await import("../lib/vector-editor");
    const url = URL.createObjectURL(new Blob([sceneSvg(scene, `${font.name} ${name} · ${target ?? text}`)], {type: "image/svg+xml;charset=utf-8"}));
    const link = document.createElement("a");link.href = url;link.download = `darmal-${font.slug}-${key}-${target ?? "letters"}.svg`;link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);setNotice("SVG вектор татагдлаа.");
  };
  return <div className="font-fix-workspace">
    {outlines.isPending && <p role="status">Үсгийн дүрсийг ачаалж байна…</p>}
    {outlines.error && <div className="state" role="alert"><p>{outlines.error.message}</p><button className="pill" type="button" onClick={() => void outlines.refetch()}>Дахин оролдох</button><p>Эх үсэг эсвэл фонтоо солино уу.</p></div>}
    {scene && initial && <Suspense fallback={<p role="status">Loading vector tools…</p>}>
      <VectorBoard ref={actions} scene={scene} initial={initial} scale={zoom / 100} centerInitial onZoom={onZoom} tool={tool} onTool={onTool} onChange={setDraft} />
    </Suspense>}
    <div className="relax-actions"><span className="sr" role="status">{notice}</span><div>
      <button className="pill" type="button" disabled={!scene} onClick={() => void download()}>SVG татах</button>
      <button className="pill" type="button" disabled={!scene} onClick={() => actions.current?.reset()}>Эх дүрс сэргээх</button>
    </div></div>
  </div>;
}
