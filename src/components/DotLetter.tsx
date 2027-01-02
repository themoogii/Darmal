import {useEffect, useRef} from "react";
import {interactionAudio} from "../lib/interaction-audio";
import {hwfHex, hwfStep, hwfWarmth} from "./HalftoneWordmarkFooter";

const DRAWING = "/letter-dots.svg";

/** The square dots of a drawing as [centre x, centre y, size], in its viewBox's units from the top left. */
export function readDots(svg: string) {
  const box = /viewBox="([^"]+)"/.exec(svg)?.[1].trim().split(/\s+/).map(Number);
  if (!box || box.length !== 4 || !box.every(Number.isFinite)) return null;
  const dots = [...svg.matchAll(/M(-?[\d.]+) (-?[\d.]+)h([\d.]+)/g)].map(m => {
    const size = Number(m[3]);
    return [Number(m[1]) - box[0] + size / 2, Number(m[2]) - box[1] + size / 2, size] as const;
  });
  return dots.length ? {width: box[2], height: box[3], dots} : null;
}

/** The logo's letter, answering the pointer and presses like the footer's name.
 *  CSS prints it still; the canvas takes over once it can move. */
export function DotLetter() {
  const box = useRef<HTMLSpanElement>(null), sheet = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const root = box.current, canvas = sheet.current, ctx = canvas?.getContext("2d");
    const area = root?.parentElement;
    if (!root || !canvas || !ctx || !area) return;
    const still = matchMedia("(prefers-reduced-motion: reduce), (forced-colors: active)");
    let drawing: ReturnType<typeof readDots> = null;
    // x, y, vx, vy, home x, home y, size per dot.
    let dots = new Float32Array(0);
    let w = 0, h = 0, dpr = 1, radius = 80, px = -1e5, py = -1e5, soundX = -1e5, soundY = -1e5, raf = 0;
    let ring = {x: 0, y: 0, t: -1}, visible = false, live = false, ink = "", from: number[] | null = null, to: number[] | null = null;

    const layout = () => {
      live = Boolean(drawing) && !still.matches;
      root.toggleAttribute("data-live", live);
      if (!live || !drawing) return;
      const style = getComputedStyle(root), outer = canvas.getBoundingClientRect(), inner = root.getBoundingClientRect();
      ink = style.getPropertyValue("--field-ink").trim();
      from = hwfHex(ink);
      to = hwfHex(style.getPropertyValue("--field-stop").trim());
      w = Math.max(1, outer.width); h = Math.max(1, outer.height);
      dpr = Math.min(devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      const unit = Math.min(inner.width / drawing.width, inner.height / drawing.height);
      const left = inner.left - outer.left + (inner.width - drawing.width * unit) / 2;
      const top = inner.top - outer.top + (inner.height - drawing.height * unit) / 2;
      // The footer's reach, smaller where the letter is small.
      radius = Math.min(80, inner.height / 4);
      dots = new Float32Array(drawing.dots.flatMap(([x, y, size]) =>
        [left + x * unit, top + y * unit, 0, 0, left + x * unit, top + y * unit, size * unit]));
    };

    const draw = (now: number) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const age = ring.t < 0 ? 1e9 : now - ring.t;
      let moving = false;
      for (let j = 0; j < dots.length; j += 7) {
        const hx = dots[j + 4], hy = dots[j + 5], size = dots[j + 6];
        let x = dots[j], y = dots[j + 1], vx = dots[j + 2], vy = dots[j + 3];
        if (age < 900) {
          const dx = hx - ring.x, dy = hy - ring.y, d = Math.hypot(dx, dy) + .001;
          const band = 1 - Math.min(1, Math.abs(d - age * .9) / 26);
          if (band > 0) {
            const f = band * 3.2 * (1 - age / 900);
            vx += dx / d * f; vy += dy / d * f;
          }
        }
        [x, y, vx, vy] = hwfStep(x, y, vx, vy, hx, hy, px, py, radius);
        if (Math.abs(vx) + Math.abs(vy) > .02 || Math.abs(x - hx) + Math.abs(y - hy) > .05) moving = true;
        else {x = hx; y = hy; vx = vy = 0;}
        dots[j] = x; dots[j + 1] = y; dots[j + 2] = vx; dots[j + 3] = vy;
        const k = hwfWarmth(x, y, hx, hy, 28);
        ctx.fillStyle = k > .02 && from && to ? `rgb(${from.map((v, i) => Math.round(v + (to![i] - v) * k)).join(",")})` : ink;
        ctx.fillRect(x - size / 2, y - size / 2, size, size);
      }
      return moving || age < 900;
    };
    const loop = (now: number) => {
      raf = 0;
      if (live && visible && !document.hidden && draw(now)) raf = requestAnimationFrame(loop);
    };
    const wake = () => {if (!raf && live && visible && !document.hidden) raf = requestAnimationFrame(loop);};
    const refresh = () => {px = py = -1e5; ring.t = -1; layout(); if (live) draw(performance.now()); wake();};
    const at = (e: PointerEvent) => {const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top];};
    const nearDot = (x: number, y: number) => {
      for (let j = 0; j < dots.length; j += 7) if (Math.hypot(dots[j + 4] - x, dots[j + 5] - y) < radius) return true;
      return false;
    };
    const onMove = (e: PointerEvent) => {
      if (!live || e.pointerType === "touch") return;
      const [x, y] = at(e);
      if (!nearDot(x, y)) {if (px > -1e4) onLeave(); return;}
      px = x; py = y;
      if (e.isTrusted && Math.hypot(x - soundX, y - soundY) > 24) {
        interactionAudio.play("footer-hover", Math.min(1, Math.max(0, x / w)), .5);
        soundX = x; soundY = y;
      }
      wake();
    };
    const onLeave = () => {px = py = soundX = soundY = -1e5; wake();};
    const onDown = (e: PointerEvent) => {
      if (!live || (e.target as Element).closest("a,button,input,label")) return;
      const [x, y] = at(e);
      if (!nearDot(x, y)) return;
      ring = {x, y, t: performance.now()};
      if (e.isTrusted) {interactionAudio.activate(); interactionAudio.play("footer-ripple", Math.min(1, Math.max(0, x / w)));}
      wake();
    };

    const abort = new AbortController(), {signal} = abort;
    // Without the drawing the still letter simply stays.
    fetch(DRAWING, {signal}).then(r => r.ok ? r.text() : "").then(svg => {drawing = readDots(svg); refresh();}).catch(() => {});
    area.addEventListener("pointermove", onMove, {passive: true, signal});
    area.addEventListener("pointerleave", onLeave, {signal});
    area.addEventListener("pointerdown", onDown, {passive: true, signal});
    still.addEventListener("change", refresh, {signal});
    document.addEventListener("visibilitychange", wake, {signal});
    const size = new ResizeObserver(refresh);
    size.observe(root);
    const view = new IntersectionObserver(([entry]) => {visible = entry?.isIntersecting ?? false; wake();});
    view.observe(root);
    return () => {abort.abort(); cancelAnimationFrame(raf); size.disconnect(); view.disconnect();};
  }, []);

  return <span ref={box} className="print-letter" aria-hidden="true"><canvas ref={sheet} /></span>;
}
