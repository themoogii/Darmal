import {lazy, Suspense, useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent} from "react";
import {interactionAudio} from "../lib/interaction-audio";
import {letterOutlines} from "../server/letter-outlines";
import {vectorScene, snapshotLetters} from "../lib/play-vector-scene";
import type {VectorScene} from "../lib/vector-editor";
import type {VectorActions} from "./VectorBoard";
const VectorBoard = lazy(() => import("./VectorBoard").then(module => ({default: module.VectorBoard})));
import type {VectorTool} from "../lib/vector-engine";

type Body = {x: number; y: number; homeX: number; homeY: number; restX: number; restY: number; vx: number; vy: number};
type Actions = {scatter: () => void; reset: () => void; poke: (index: number, key?: string) => void;
  down: (event: ReactPointerEvent<HTMLButtonElement>, index: number) => void;
  move: (event: ReactPointerEvent<HTMLButtonElement>) => void; up: () => void};
const idle = () => {};
const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));

/** Transient spring positions stay outside React; the chosen word lives in the URL. */
export function LetterPlayground({text, fontFamily, weight, fontId, fontSlug, zoom = 100, active = true, vector = false, vectorTool = "move", onVector, onVectorTool}: {
  text: string; fontFamily: string; weight: number; fontId: number; fontSlug: string; zoom?: number;
  active?: boolean; vector?: boolean; vectorTool?: VectorTool; onVector: (enabled: boolean) => void; onVectorTool: (tool: VectorTool) => void;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const actions = useRef<Actions>({scatter: idle, reset: idle, poke: idle, down: idle, move: idle, up: idle});
  const letters = Array.from(text).filter(letter => letter.trim()).slice(0, 24);
  const word = letters.join("");
  const [exporting, setExporting] = useState(false);
  const [exportNotice, setExportNotice] = useState<{error?: boolean; text: string} | null>(null);
  const [draft, setDraft] = useState<{key: string; zoom: number; initial: VectorScene; scene: VectorScene} | null>(null);
  const [converting, setConverting] = useState(false);
  const vectorActions = useRef<VectorActions>(null);
  const sceneKey = `${fontId}/${weight}/${word}`;
  const ready = vector && draft?.key === sceneKey;
  const exportKey = `${fontId}/${text}/${zoom}`;
  const currentExportKey = useRef(exportKey);
  currentExportKey.current = exportKey;
  useEffect(() => {setExportNotice(null);}, [text, fontId, zoom]);
  const loadScene = async () => {
    const root = stage.current, button = buttons.current[0];
    if (!root || !button) throw new Error("Вектор болгох үсэг алга.");
    const style = getComputedStyle(button);
    await document.fonts.load(`${style.fontWeight} ${style.fontSize} ${style.fontFamily}`, word);
    if (currentExportKey.current !== exportKey) throw new Error("Тохиргоо өөрчлөгдлөө. Дахин вектор болгоно уу.");
    const snapshot = snapshotLetters(root);
    const outlines = await letterOutlines({data: {fontId, letters: snapshot.letters.map(letter => letter.letter)}});
    if (currentExportKey.current !== exportKey) throw new Error("Тохиргоо өөрчлөгдлөө. Дахин вектор болгоно уу.");
    const scene = vectorScene(snapshot, outlines);
    if (!scene.glyphs.length) throw new Error("Энэ бичвэрт вектор болгох дүрс алга.");
    return scene;
  };
  useEffect(() => {
    if (!active || !vector || !fontId || ready) {setConverting(false);return;}
    let alive = true;
    setConverting(true);setExportNotice(null);
    const timer = window.setTimeout(() => {
      void loadScene().then(scene => {
        // A drawing document needs room beyond the native letter rows. Native
        // SVG exports still use the compact snapshot when vector mode is off.
        const document = {...scene, height: Math.max(400, scene.height)};
        if (alive) setDraft({key: sceneKey, zoom, initial: document, scene: document});
      })
        .catch(error => {if (alive) {setExportNotice({error: true, text: error instanceof Error ? error.message : "Вектор үүсгэж чадсангүй."});onVector(false);}})
        .finally(() => {if (alive) setConverting(false);});
    }, 200);
    return () => {alive = false;window.clearTimeout(timer);};
  }, [active, vector, fontId, sceneKey, zoom]);
  const exportVector = async () => {
    if (exporting || converting) return;
    setExporting(true);setExportNotice(null);
    try {
      const scene = ready ? draft.scene : await loadScene();
      const {sceneSvg} = await import("../lib/vector-editor");
      const svg = sceneSvg(scene, text);
      const url = URL.createObjectURL(new Blob([svg], {type: "image/svg+xml;charset=utf-8"}));
      const link = document.createElement("a");link.href = url;link.download = `darmal-${fontSlug}.svg`;link.hidden = true;
      document.body.append(link);link.click();link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setExportNotice({text: "SVG вектор татагдлаа."});
    } catch (error) {
      setExportNotice({error: true, text: error instanceof Error ? error.message : "Вектор үүсгэж чадсангүй. Дахин оролдоно уу."});
    } finally {setExporting(false);}
  };

  useEffect(() => {
    const root = stage.current;
    if (!root) return;
    const glyphs = Array.from(word);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let bodies: Body[] = [], width = 0, height = 0, size = 0, raf = 0, last = 0;
    let drag: {index: number; pointer: number; dx: number; dy: number; at: number; moved: boolean} | null = null;
    let suppressClick = false;
    const stop = () => {cancelAnimationFrame(raf); raf = 0; last = 0;};
    const paint = () => bodies.forEach((body, i) => {
      const button = buttons.current[i];
      if (!button) return;
      const held = drag?.index === i;
      const distance = Math.hypot(body.x - body.restX, body.y - body.restY);
      const stretch = reduced.matches ? 1 : 1 + Math.min(.3, (held ? distance : Math.hypot(body.vx, body.vy) * .12) / 700);
      const angle = reduced.matches ? 0 : clamp((body.x - body.restX) * .08 + body.vx * .006, -25, 25);
      button.style.transform = `translate3d(${body.x - size / 2}px, ${body.y - size / 2}px, 0) rotate(${angle}deg) scale(${stretch}, ${1 / stretch})`;
      button.dataset.held = String(held);
    });
    const reset = () => {
      stop();
      if (drag && buttons.current[drag.index]?.hasPointerCapture(drag.pointer)) buttons.current[drag.index]?.releasePointerCapture(drag.pointer);
      drag = null;
      bodies.forEach(body => {body.x = body.restX = body.homeX; body.y = body.restY = body.homeY; body.vx = body.vy = 0;});
      paint();
    };
    function frame(now: number) {
      raf = 0;
      const dt = Math.min((now - (last || now)) / 1000, 1 / 30);
      last = now;
      let moving = false;
      for (let i = 0; i < bodies.length; i++) {
        if (drag?.index === i) continue;
        const body = bodies[i];
        body.vx += ((body.restX - body.x) * 90 - body.vx * 10) * dt;
        body.vy += ((body.restY - body.y) * 90 - body.vy * 10) * dt;
        body.x = clamp(body.x + body.vx * dt, size / 2, width - size / 2);
        body.y = clamp(body.y + body.vy * dt, size / 2, height - size / 2);
        if (Math.abs(body.vx) + Math.abs(body.vy) + Math.hypot(body.x - body.restX, body.y - body.restY) > .25) moving = true;
        else {body.x = body.restX; body.y = body.restY; body.vx = body.vy = 0;}
      }
      paint();
      if (moving && !document.hidden) raf = requestAnimationFrame(frame);
      else last = 0;
    }
    const wake = () => {
      if (reduced.matches || document.hidden) {stop();paint();return;}
      if (!raf) raf = requestAnimationFrame(frame);
    };
    const sound = (index: number) => interactionAudio.play("footer-ripple", index / Math.max(1, bodies.length - 1), .45);
    const layout = () => {
      stop();drag = null;
      const nextWidth = root.clientWidth, nextSize = buttons.current[0]?.offsetWidth ?? 64;
      if (!nextWidth || !nextSize) return;
      const previous = bodies, ratio = size ? nextSize / size : 1;
      width = nextWidth;size = nextSize;
      const columns = Math.max(1, Math.min(glyphs.length, Math.floor((width - size) / (size * 1.12)) + 1));
      const rows = Math.ceil(glyphs.length / columns);
      root.style.minHeight = `${rows * size * 1.35 + size * .35}px`;
      height = root.clientHeight;
      const rowGap = size * 1.35;
      bodies = glyphs.map((_, i) => {
        const row = Math.floor(i / columns), count = Math.min(columns, glyphs.length - row * columns);
        const x = width / 2 + (i % columns - (count - 1) / 2) * size * 1.12;
        const y = height / 2 + (row - (rows - 1) / 2) * rowGap;
        const old = previous[i];
        const restX = clamp(x + (old ? (old.restX - old.homeX) * ratio : 0), size / 2, width - size / 2);
        const restY = clamp(y + (old ? (old.restY - old.homeY) * ratio : 0), size / 2, height - size / 2);
        return {x: restX, y: restY, homeX: x, homeY: y, restX, restY, vx: 0, vy: 0};
      });
      paint();
    };
    actions.current = {
      reset,
      scatter() {
        if (drag) return;
        bodies.forEach(body => {
          body.x = body.restX = size / 2 + Math.random() * Math.max(0, width - size);
          body.y = body.restY = size / 2 + Math.random() * Math.max(0, height - size);
          body.vx = body.vy = 0;
        });
        sound(Math.floor(bodies.length / 2)); paint(); if (!reduced.matches) wake();
      },
      poke(index, key) {
        if (suppressClick && !key) {suppressClick = false; return;}
        const body = bodies[index];
        if (!body || drag) return;
        if (key) {
          body.restX = clamp(body.restX + (key === "ArrowLeft" ? -size / 4 : key === "ArrowRight" ? size / 4 : 0), size / 2, width - size / 2);
          body.restY = clamp(body.restY + (key === "ArrowUp" ? -size / 4 : key === "ArrowDown" ? size / 4 : 0), size / 2, height - size / 2);
        }
        if (reduced.matches) {
          body.x = body.restX;body.y = body.restY;
          sound(index); paint(); return;
        }
        body.vx += key === "ArrowLeft" ? -650 : key === "ArrowRight" ? 650 : key ? 0 : (Math.random() - .5) * 700;
        body.vy += key === "ArrowUp" ? -650 : key === "ArrowDown" ? 650 : key ? 0 : -450;
        sound(index); wake();
      },
      down(event, index) {
        if (event.button !== 0 || drag || !bodies[index]) return;
        const box = root.getBoundingClientRect(), body = bodies[index];
        event.currentTarget.setPointerCapture(event.pointerId);
        drag = {index, pointer: event.pointerId, dx: body.x - (event.clientX - box.left), dy: body.y - (event.clientY - box.top), at: performance.now(), moved: false};
        suppressClick = false; body.vx = body.vy = 0; paint();
      },
      move(event) {
        if (!drag || drag.pointer !== event.pointerId) return;
        const body = bodies[drag.index], box = root.getBoundingClientRect(), now = performance.now();
        const x = clamp(event.clientX - box.left + drag.dx, size * .7, width - size * .7);
        const y = clamp(event.clientY - box.top + drag.dy, size * .7, height - size * .7);
        const dt = Math.max(.016, (now - drag.at) / 1000);
        if (Math.hypot(x - body.x, y - body.y) > 3) drag.moved = true;
        body.vx = clamp((x - body.x) / dt, -900, 900); body.vy = clamp((y - body.y) / dt, -900, 900);
        body.x = x; body.y = y; drag.at = now; paint();
      },
      up() {
        if (!drag) return;
        suppressClick = drag.moved;
        const body = bodies[drag.index];
        body.restX = body.x;body.restY = body.y;body.vx = body.vy = 0;
        sound(drag.index); drag = null; wake(); paint();
      },
    };
    const observer = new ResizeObserver(layout);
    observer.observe(root);if (buttons.current[0]) observer.observe(buttons.current[0]);layout();
    const settle = () => {stop();drag = null;bodies.forEach(body => {body.x = body.restX;body.y = body.restY;body.vx = body.vy = 0;});paint();};
    const visibility = () => {if (document.hidden) settle();};
    document.addEventListener("visibilitychange", visibility);
    reduced.addEventListener("change", settle);
    return () => {
      stop(); observer.disconnect(); document.removeEventListener("visibilitychange", visibility);
      reduced.removeEventListener("change", settle);
      actions.current = {scatter: idle, reset: idle, poke: idle, down: idle, move: idle, up: idle};
    };
  }, [word]);

  return <div className="relax-instrument" style={{"--relax-zoom": zoom / 100} as CSSProperties}>
    <div className="relax-stage-scroll">
    <div ref={stage} className="relax-stage" hidden={ready} inert={converting} role="group" aria-label="Үсгээр тоглох талбай" aria-describedby="relax-hint" style={{fontFamily, fontWeight: weight}}>
      {letters.map((letter, index) => <button type="button" className="relax-letter" key={`${index}-${letter}`}
        ref={button => {buttons.current[index] = button;}} aria-label={`${letter} үсэг · ${index + 1}`}
        onPointerDown={event => actions.current.down(event, index)} onPointerMove={event => actions.current.move(event)}
        onPointerUp={() => actions.current.up()} onPointerCancel={() => actions.current.up()} onLostPointerCapture={() => actions.current.up()}
        onClick={() => actions.current.poke(index)} onKeyDown={event => {
          if (event.key.startsWith("Arrow")) {event.preventDefault(); actions.current.poke(index, event.key);}
          if (event.key === "Escape") {event.preventDefault(); actions.current.reset();}
        }}>{letter}</button>)}
    </div>
    {ready && <Suspense fallback={<p role="status">Loading vector tools…</p>}><VectorBoard key={sceneKey} ref={vectorActions} scene={draft.scene} initial={draft.initial} scale={zoom / draft.zoom} tool={vectorTool}
      onTool={onVectorTool} onChange={scene => setDraft(previous => previous?.key === sceneKey ? {...previous, scene} : previous)} /></Suspense>}
    </div>
    <div className="relax-actions"><p id="relax-hint">{ready ? "P Pen · A Nodes · Space-drag to pan" : "Чирээд байрлуул."}</p>
      <div><button type="button" className="pill" disabled={converting || !fontId} aria-pressed={vector} onClick={() => onVector(!vector)}>{converting ? "Вектор үүсгэж байна…" : vector ? "Үсэг рүү буцах" : "Вектор засах"}</button>
        <button type="button" className="pill" disabled={exporting || converting || !fontId} onClick={() => void exportVector()}>{exporting ? "Татаж байна…" : "SVG татах"}</button>
        <button type="button" className="pill" disabled={converting} onClick={() => ready ? vectorActions.current?.scatter() : actions.current.scatter()}>Задлах</button>
        <button type="button" className="pill solid" disabled={converting} onClick={() => ready ? vectorActions.current?.reset() : actions.current.reset()}>Эвлүүлэх</button></div>
    </div>
    {exportNotice && <p className="relax-export-notice" role={exportNotice.error ? "alert" : "status"}>{exportNotice.text}</p>}
    <p className="sr">Tab товчоор үсэг сонгоно. Суман товчоор хөдөлгөнө. Escape товчоор эвлүүлнэ.</p>
  </div>;
}
