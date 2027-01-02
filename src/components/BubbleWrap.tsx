// Bubble Wrap supplied by the owner, from xevrion/ui-lab.
// Original hex packing, sweep hit testing, squash and diagonal refill retained.
import {DotText} from "./Dots";
import {memo, useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type PointerEvent, type ReactNode} from "react";
import {motion} from "motion/react";
import {interactionAudio} from "../lib/interaction-audio";

const query = "(prefers-reduced-motion: reduce)";
function subscribe(onChange: () => void) {
  const media = window.matchMedia(query);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}
function useReducedMotion() {
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => false);
}
const cn = (...classes: (string | false | undefined)[]) => classes.filter(Boolean).join(" ");
const D = 48, PITCH_X = 58, PITCH_Y = 51, PAD = 20;
const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const POP = {duration: 0.18, times: [0, 0.35, 1], ease: EASE_OUT};
const INFLATE = {type: "spring", duration: 0.4, bounce: 0.35} as const;
const WAVE_STEP = 0.03;
const DOME = "var(--bubble-dome)", DOME_EDGE = "var(--bubble-dome-edge)";
type Cell = {row: number; col: number; x: number; y: number};
function layout(rows: number, cols: number) {
  const cells: Cell[] = [];
  for (let row = 0; row < rows; row++) for (let col = 0; col < cols; col++) {
    cells.push({row, col, x: PAD + D / 2 + col * PITCH_X + (row % 2 ? PITCH_X / 2 : 0), y: PAD + D / 2 + row * PITCH_Y});
  }
  return {cells, rows, cols, width: PAD * 2 + D + (cols - 1) * PITCH_X + PITCH_X / 2, height: PAD * 2 + D + (rows - 1) * PITCH_Y};
}

export function BubbleWrap({rows = 4, cols = 6, fill = false, label = "Хөөс хагалах", onPop, onComplete, className, actions}: {
  rows?: number; cols?: number; label?: string; onPop?: (popped: number, total: number) => void;
  onComplete?: () => void; className?: string; fill?: boolean; actions?: ReactNode;
}) {
  const reduceMotion = !!useReducedMotion();
  const [board, setBoard] = useState(() => layout(rows, cols));
  const {cells, width, height, rows: boardRows, cols: boardCols} = board;
  const boardRef = useRef(board);
  const total = cells.length;
  const [popped, setPopped] = useState<boolean[]>(() => Array(total).fill(false));
  const poppedRef = useRef(popped);
  const [active, setActive] = useState(0);
  const sheet = useRef<HTMLDivElement>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const drag = useRef<{id: number; x: number; y: number} | null>(null);
  useEffect(() => {void interactionAudio.preloadBubblePops();}, []);
  useLayoutEffect(() => {
    const element = sheet.current;
    if (!fill || !element) return;
    const fit = () => {
      const box = element.getBoundingClientRect();
      if (!box.width || !box.height) return; // Inactive tabs retain their board.
      const css = getComputedStyle(element);
      const target = parseFloat(css.getPropertyValue("--bubble-target-size")) || D;
      const minimum = parseFloat(css.getPropertyValue("--control-h")) || D;
      let columns = Math.max(1, Math.round((box.width * D / target - PAD * 2 - D - PITCH_X / 2) / PITCH_X) + 1);
      let scale = Math.min(target / D, box.width / layout(1, columns).width);
      while (columns > 1 && D * scale < minimum) {
        columns--; scale = Math.min(target / D, box.width / layout(1, columns).width);
      }
      const lines = Math.max(1, Math.floor((box.height / scale - PAD * 2 - D) / PITCH_Y) + 1);
      const fitted = layout(lines, columns), viewWidth = box.width / scale, viewHeight = box.height / scale;
      const next = {...fitted, width: viewWidth, height: viewHeight, cells: fitted.cells.map(cell => ({
        ...cell, x: cell.x + (viewWidth - fitted.width) / 2, y: cell.y + (viewHeight - fitted.height) / 2,
      }))};
      const previous = boardRef.current;
      if (previous.cols === columns && previous.rows === lines && Math.abs(previous.width - viewWidth) < .5 && Math.abs(previous.height - viewHeight) < .5) return;
      const retained = next.cells.map(cell => cell.row < previous.rows && cell.col < previous.cols
        ? poppedRef.current[cell.row * previous.cols + cell.col] ?? false : false);
      poppedRef.current = retained; setPopped(retained);
      setActive(index => Math.min(index, next.cells.length - 1));
      drag.current = null; boardRef.current = next; setBoard(next);
    };
    const observer = new ResizeObserver(fit);
    observer.observe(element); fit();
    return () => observer.disconnect();
  }, [fill]);
  const count = popped.filter(Boolean).length;
  const register = useCallback((i: number, el: HTMLButtonElement | null) => {buttons.current[i] = el;}, []);
  const pop = useCallback((i: number) => {
    if (poppedRef.current[i]) return;
    const next = poppedRef.current.slice(); next[i] = true;
    poppedRef.current = next; setPopped(next);
    try {navigator.vibrate?.(8);} catch { /* Haptics are optional. */ }
    interactionAudio.play("bubble-pop", cells[i].x / width);
    const n = next.filter(Boolean).length;
    onPop?.(n, next.length);
    if (n === next.length) onComplete?.();
  }, [onPop, onComplete, cells, width]);
  const reset = () => {
    const next = Array(total).fill(false);
    poppedRef.current = next; setPopped(next);
  };
  // Dense samples preserve every pop, even during a fast swipe.
  const sweep = (ax: number, ay: number, bx: number, by: number) => {
    const steps = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / (D / 4)));
    for (let s = 0; s <= steps; s++) {
      const px = ax + ((bx - ax) * s) / steps, py = ay + ((by - ay) * s) / steps;
      cells.forEach((c, i) => {if (Math.hypot(c.x - px, c.y - py) < D * 0.45) pop(i);});
    }
  };
  const toUnits = (event: PointerEvent) => {
    const box = sheet.current!.getBoundingClientRect();
    return {x: ((event.clientX - box.left) / box.width) * width, y: ((event.clientY - box.top) / box.height) * height};
  };
  const endDrag = (event: PointerEvent) => {if (drag.current?.id === event.pointerId) drag.current = null;};
  const move = useCallback((i: number, key: string) => {
    const c = cells[i];
    const at = (row: number, col: number) => cells.findIndex(cell => cell.row === row && cell.col === col);
    const next = {ArrowLeft: at(c.row, Math.max(c.col - 1, 0)), ArrowRight: at(c.row, Math.min(c.col + 1, boardCols - 1)),
      ArrowUp: at(Math.max(c.row - 1, 0), c.col), ArrowDown: at(Math.min(c.row + 1, boardRows - 1), c.col),
      Home: at(c.row, 0), End: at(c.row, boardCols - 1)}[key];
    if (next === undefined) return false;
    setActive(next); buttons.current[next]?.focus(); return true;
  }, [cells, boardRows, boardCols]);
  const done = count === total;
  return <div className={cn("bubble-wrap", fill && "bubble-wrap-fill", className)}>
    <div className="bubble-toolbar">
      <p className="bubble-status"><span className={cn("bubble-count", done && "bubble-status-hidden")}>
        <DotText large>{count}</DotText><span className="bubble-count-total"> / <DotText>{total}</DotText> хагарсан</span>
      </span><span aria-live="polite" className={cn("bubble-complete", !done && "bubble-status-hidden")}>{done ? "Бүгд хагарлаа" : ""}</span></p>
      <div className="bubble-toolbar-actions"><button type="button" onClick={reset} disabled={count === 0} className="pill bubble-reset">Дахин дүүргэх</button>{actions}</div>
    </div>
    <div ref={sheet} role="group" aria-label={`${label}, ${total - count} / ${total} үлдсэн`} className="bubble-sheet" style={fill ? undefined : {aspectRatio: `${width} / ${height}`}}
      onPointerDown={event => {
        if (event.button !== 0 || drag.current) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        const p = toUnits(event); drag.current = {id: event.pointerId, ...p}; sweep(p.x, p.y, p.x, p.y);
      }} onPointerMove={event => {
        const d = drag.current; if (!d || d.id !== event.pointerId) return;
        const p = toUnits(event); sweep(d.x, d.y, p.x, p.y); d.x = p.x; d.y = p.y;
      }} onPointerUp={endDrag} onPointerCancel={endDrag} onLostPointerCapture={endDrag}>
      {cells.map((c, i) => <Bubble key={i} register={register} index={i} cell={c} popped={popped[i]} focusable={i === active}
        left={(c.x - D / 2) / width} top={(c.y - D / 2) / height} size={D / width} delay={(c.row + c.col) * WAVE_STEP}
        reduceMotion={reduceMotion} onPop={pop} onFocusIndex={setActive} onMove={move} />)}
    </div>
    <p className="sr">Суман товчоор хөөс сонгоно. Enter эсвэл Space товчоор хагална.</p>
  </div>;
}

const Bubble = memo(function Bubble({register, index, cell, popped, focusable, left, top, size, delay, reduceMotion, onPop, onFocusIndex, onMove}: {
  register: (i: number, el: HTMLButtonElement | null) => void; index: number; cell: Cell; popped: boolean; focusable: boolean;
  left: number; top: number; size: number; delay: number; reduceMotion: boolean; onPop: (i: number) => void;
  onFocusIndex: (i: number) => void; onMove: (i: number, key: string) => boolean;
}) {
  const squash = reduceMotion ? {duration: 0} : popped ? POP : {...INFLATE, delay};
  const twist = (index * 47) % 360;
  return <button ref={el => {register(index, el);}} type="button" tabIndex={focusable ? 0 : -1} aria-pressed={popped}
    aria-label={`Хөөс, мөр ${cell.row + 1}, багана ${cell.col + 1}`} onClick={() => onPop(index)} onFocus={() => onFocusIndex(index)}
    onKeyDown={event => {if (onMove(index, event.key)) event.preventDefault();}}
    className="bubble-cell" style={{left: `${left * 100}%`, top: `${top * 100}%`, width: `${size * 100}%`, aspectRatio: "1"}}>
    <span className="bubble-footprint" />
    <motion.span aria-hidden className="bubble-layer" initial={false}
      animate={popped ? {scaleX: [1, 1.1, 0.92], scaleY: [1, 0.84, 0.92]} : {scaleX: 1, scaleY: 1}} transition={squash}>
      <motion.span className="bubble-dome" style={{background: DOME, boxShadow: DOME_EDGE}} initial={false} animate={{opacity: popped ? 0 : 1}}
        transition={popped ? {duration: reduceMotion ? 0.1 : 0.14, ease: EASE_OUT} : {duration: 0.2, ease: EASE_OUT, delay: reduceMotion ? 0 : delay}} />
      <motion.svg viewBox="0 0 48 48" className="bubble-creases" fill="none" strokeLinecap="round" strokeLinejoin="round" initial={false}
        animate={{opacity: popped ? 1 : 0}} transition={{duration: popped ? 0.2 : 0.1, ease: EASE_OUT}} style={{rotate: twist}}>
        <path d="M13 20l6 3 3-5 5 6 7-2M16 30l5-2 4 4 5-3 4 2M22 12l2 4" strokeWidth={1} />
      </motion.svg>
    </motion.span>
    {!reduceMotion && <motion.span aria-hidden className="bubble-ring" initial={false}
      animate={popped ? {scale: [1, 1.3], opacity: [0.8, 0]} : {scale: 1, opacity: 0}} transition={{duration: 0.25, ease: EASE_OUT}} />}
  </button>;
});
