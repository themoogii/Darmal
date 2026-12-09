import * as React from "react";
import {interactionAudio} from "../lib/interaction-audio";
import {positionHint} from "./CompareToggle";

export interface FooterLink { label: string; href: string; }
export interface FooterColumn { title: string; links: FooterLink[]; }
export interface HalftoneWordmarkFooterProps {
  wordmark?: string;
  label?: string;
  meta?: string;
  location?: React.ReactNode;
  showContact?: boolean;
  columns?: FooterColumn[];
  children?: React.ReactNode;
  actions?: React.ReactNode;
  secondary?: React.ReactNode;
  backToTop?: boolean;
  dotGap?: number;
  radius?: number;
  crop?: number;
  grain?: number;
  interactive?: boolean;
  fontFamily?: string;
  fontWeight?: number;
  className?: string;
}

export function hwfHex(hex: string) {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec((hex || "").trim());
  if (!m) return null;
  const h = m[1].length === 3 ? m[1].split("").map((c) => c + c).join("") : m[1];
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

export function hwfRadius(coverage: number, gap: number) {
  return Math.sqrt(Math.max(0, Math.min(1, coverage))) * gap * .56;
}

export function hwfStep(
  x: number, y: number, vx: number, vy: number,
  hx: number, hy: number, px: number, py: number, r: number,
) {
  const dx = x - px;
  const dy = y - py;
  const d2 = dx * dx + dy * dy;
  if (r > 0 && d2 < r * r) {
    const d = Math.sqrt(d2) + .001;
    const f = (1 - d / r) * 2.6;
    vx += dx / d * f;
    vy += dy / d * f;
  }
  vx = (vx + (hx - x) * .05) * .84;
  vy = (vy + (hy - y) * .05) * .84;
  return [x + vx, y + vy, vx, vy];
}

export function hwfWarmth(x: number, y: number, hx: number, hy: number, span: number) {
  return span > 0 ? Math.min(1, Math.hypot(x - hx, y - hy) / span) : 0;
}

export function hwfFitSize(measured: number, width: number) {
  return measured > 0 ? width / measured * 100 : 0;
}

/** Coverage-based halftone lettering with pointer springs and click ripples. */
export default function HalftoneWordmarkFooter({
  wordmark = "Дармал", label = "Дармал · Darmal", meta = "Улаанбаатар",
  columns = [], children, actions, secondary, location, showContact = true, backToTop = true, dotGap = 6, radius = 80,
  crop = .2, grain = .5, interactive = true, fontFamily, fontWeight = 800, className = "",
}: HalftoneWordmarkFooterProps) {
  const rootRef = React.useRef<HTMLElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);

  React.useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    if (!root || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const style = getComputedStyle(root);
    const colors = {
      background: style.getPropertyValue("--hwf-bg").trim(),
      ink: style.getPropertyValue("--hwf-ink").trim(),
      warm: style.getPropertyValue("--hwf-warm").trim(),
    };
    const face = fontFamily || style.getPropertyValue("--font-display").trim();
    const ink = hwfHex(colors.ink);
    const warm = hwfHex(colors.warm);
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reduced = media.matches;
    let w = 0, h = 0, dpr = 1, px = -1e5, py = -1e5, raf = 0;
    let visible = false, awake = true, alive = true;
    let ring = {x: 0, y: 0, t: -1};
    let soundX = -1e5, soundY = -1e5;
    // x, y, vx, vy, home x, home y, radius per dot.
    let dots = new Float32Array(0);
    let grainTile: HTMLCanvasElement | null = null;

    const layout = () => {
      const rect = root.getBoundingClientRect();
      w = Math.max(1, Math.round(rect.width));
      h = Math.max(1, Math.round(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      const mask = document.createElement("canvas");
      mask.width = w;
      mask.height = h;
      const m = mask.getContext("2d", {willReadFrequently: true});
      if (!m) return;
      m.font = `${fontWeight} 100px ${face}`;
      const word = wordmark || " ";
      const fit = hwfFitSize(m.measureText(word).width, w * 1.02);
      m.font = `${fontWeight} ${fit}px ${face}`;
      const box = m.measureText(word);
      const cap = box.actualBoundingBoxAscent || fit * .72;
      m.fillStyle = colors.ink;
      m.textBaseline = "alphabetic";
      m.fillText(word, (w - box.width) / 2, h + cap * Math.max(0, Math.min(.6, crop)));
      const img = m.getImageData(0, 0, w, h).data;
      const gap = Math.max(3, dotGap);
      const tmp: number[] = [];
      for (let gy = 0; gy < Math.ceil(h / gap); gy++) {
        for (let gx = 0; gx < Math.ceil(w / gap); gx++) {
          let sum = 0;
          for (let sy = 0; sy < 3; sy++) {
            for (let sx = 0; sx < 3; sx++) {
              const x = Math.min(w - 1, Math.floor(gx * gap + (sx + .5) * gap / 3));
              const y = Math.min(h - 1, Math.floor(gy * gap + (sy + .5) * gap / 3));
              sum += img[(y * w + x) * 4 + 3];
            }
          }
          const cov = sum / (9 * 255);
          if (cov < .06) continue;
          const hx = gx * gap + gap / 2, hy = gy * gap + gap / 2;
          tmp.push(hx, hy, 0, 0, hx, hy, hwfRadius(cov, gap));
        }
      }
      dots = new Float32Array(tmp);
      if (!grainTile && grain > 0) {
        grainTile = document.createElement("canvas");
        grainTile.width = grainTile.height = 256;
        const g = grainTile.getContext("2d");
        if (g) {
          const id = g.createImageData(256, 256);
          for (let i = 0; i < id.data.length; i += 4) {
            id.data[i] = id.data[i + 1] = id.data[i + 2] = Math.random() * 255;
            id.data[i + 3] = Math.random() < .5 ? 0 : 255;
          }
          g.putImageData(id, 0, 0);
        }
      }
      awake = true;
    };

    const draw = (now: number) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = colors.background;
      ctx.fillRect(0, 0, w, h);
      const r = interactive && !reduced ? Math.max(0, radius) : 0;
      const ringAge = ring.t < 0 ? 1e9 : now - ring.t;
      const ringR = ringAge * .9;
      let moving = false;
      for (let j = 0; j < dots.length; j += 7) {
        let x = dots[j], y = dots[j + 1], vx = dots[j + 2], vy = dots[j + 3];
        const hx = dots[j + 4], hy = dots[j + 5];
        if (!reduced) {
          if (ringAge < 900) {
            const dx = hx - ring.x, dy = hy - ring.y;
            const d = Math.hypot(dx, dy) + .001;
            const band = 1 - Math.min(1, Math.abs(d - ringR) / 26);
            if (band > 0) {
              const f = band * 3.2 * (1 - ringAge / 900);
              vx += dx / d * f;
              vy += dy / d * f;
            }
          }
          [x, y, vx, vy] = hwfStep(x, y, vx, vy, hx, hy, px, py, r);
          if (Math.abs(vx) + Math.abs(vy) > .02 || Math.abs(x - hx) + Math.abs(y - hy) > .05) moving = true;
          else { x = hx; y = hy; vx = vy = 0; }
          dots[j] = x; dots[j + 1] = y; dots[j + 2] = vx; dots[j + 3] = vy;
        }
        const k = hwfWarmth(x, y, hx, hy, 28);
        ctx.fillStyle = k > .02 && ink && warm
          ? `rgb(${ink.map((v, i) => Math.round(v + (warm[i] - v) * k)).join(",")})`
          : colors.ink;
        ctx.beginPath();
        ctx.arc(x, y, dots[j + 6], 0, Math.PI * 2);
        ctx.fill();
      }
      if (grainTile && grain > 0) {
        ctx.globalAlpha = Math.min(1, grain) * .09;
        ctx.globalCompositeOperation = "overlay";
        const pattern = ctx.createPattern(grainTile, "repeat");
        if (pattern) {ctx.fillStyle = pattern; ctx.fillRect(0, 0, w, h);}
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = "source-over";
      }
      awake = !reduced && (moving || ringAge < 900 || (r > 0 && px > -1e4));
    };
    const loop = (now: number) => {
      raf = 0;
      if (!visible || document.hidden) return;
      draw(now);
      if (awake) raf = requestAnimationFrame(loop);
    };
    const wake = () => {
      awake = true;
      if (!raf && visible && !document.hidden) raf = requestAnimationFrame(loop);
    };
    const local = (e: PointerEvent) => {
      const b = canvas.getBoundingClientRect();
      return [e.clientX - b.left, e.clientY - b.top];
    };
    const onMove = (e: PointerEvent) => {
      if (!interactive || reduced || !visible || document.hidden || e.pointerType === "touch") return;
      [px, py] = local(e);
      if (e.isTrusted && !(e.target as Element).closest("a,button") && Math.hypot(px - soundX, py - soundY) > dotGap * 4) {
        let nearDot = false;
        for (let i = 0; i < dots.length; i += 7) {
          if (Math.hypot(dots[i + 4] - px, dots[i + 5] - py) < radius) {nearDot = true; break;}
        }
        if (nearDot) {interactionAudio.play("footer-hover", px / w, .5); soundX = px; soundY = py;}
      }
      wake();
    };
    const onLeave = () => {px = py = soundX = soundY = -1e5; wake();};
    const onDown = (e: PointerEvent) => {
      if (!interactive || reduced || !visible || document.hidden || (e.target as Element).closest("a,button")) return;
      const [x, y] = local(e);
      ring = {x, y, t: performance.now()};
      if (e.isTrusted) {
        interactionAudio.activate();
        interactionAudio.play("footer-ripple", x / w);
      }
      wake();
    };
    const onMotion = () => {
      reduced = media.matches;
      px = py = -1e5;
      ring.t = -1;
      layout();
      wake();
    };
    layout();
    draw(performance.now());
    root.addEventListener("pointermove", onMove, {passive: true});
    root.addEventListener("pointerleave", onLeave);
    root.addEventListener("pointerdown", onDown, {passive: true});
    media.addEventListener("change", onMotion);
    document.addEventListener("visibilitychange", wake);
    const ro = new ResizeObserver(() => {layout(); wake();});
    ro.observe(root);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? false;
      if (visible) wake();
      else {cancelAnimationFrame(raf); raf = 0;}
    });
    io.observe(root);
    const onFonts = () => {if (alive) {layout(); wake();}};
    void document.fonts.ready.then(onFonts);
    document.fonts.addEventListener("loadingdone", onFonts);

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect(); io.disconnect();
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerleave", onLeave);
      root.removeEventListener("pointerdown", onDown);
      media.removeEventListener("change", onMotion);
      document.removeEventListener("visibilitychange", wake);
      document.fonts.removeEventListener("loadingdone", onFonts);
    };
  }, [wordmark, dotGap, radius, crop, grain, interactive, fontFamily, fontWeight]);

  return (
    <footer ref={rootRef} className={`hwf-root ${className}`} data-contact={showContact} id="holboo" aria-label="Дармалын хөл хэсэг">
      <canvas ref={canvasRef} aria-hidden="true" />
      <span className="sr">{wordmark}</span>
      {showContact && <div className="hwf-top">
        <div className="hwf-brand" aria-label={label}><span>{meta}</span>{location}</div>
        {children ?? columns.map((col) => (
          <nav className="hwf-col" key={col.title} aria-label={col.title}>
            <h3>{col.title}</h3>
            <ul>{col.links.map((link) => <li key={link.label}><a href={link.href}>{link.label}</a></li>)}</ul>
          </nav>
        ))}
      </div>}
      <div className="hwf-rule">
        {secondary}
        {backToTop && <button type="button" className="hwf-up hardware-icon" aria-label="Дээш буцах"
          onPointerEnter={(e) => positionHint(e.currentTarget)} onFocus={(e) => positionHint(e.currentTarget)} onClick={() => window.scrollTo({
          top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
        })}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 20V4m-7 7 7-7 7 7" /></svg>
          <span className="compare-toggle-hint" aria-hidden="true">Дээш буцах</span>
        </button>}
        {actions}
      </div>
    </footer>
  );
}
