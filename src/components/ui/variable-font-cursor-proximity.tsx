import {useEffect, useMemo, useRef, type RefObject} from "react";
import {interactionAudio} from "../../lib/interaction-audio";

type Axis = {tag: string; from: number; to: number};
interface Props {
  children: string;
  className?: string;
  containerRef: RefObject<HTMLElement | null>;
  fromFontVariationSettings?: string;
  toFontVariationSettings?: string;
  radius?: number;
}

const axesOf = (value: string): Map<string, number> => new Map(
  Array.from(value.matchAll(/["']?([a-zA-Z0-9]{4})["']?\s+(-?\d+(?:\.\d+)?)/g), (m) => [m[1], Number(m[2])]),
);

/** Pointer proximity interpolates real variable axes; no React renders per frame. */
export function VariableFontCursorProximity({
  children, className = "", containerRef, fromFontVariationSettings,
  toFontVariationSettings, radius,
}: Props) {
  const rootRef = useRef<HTMLSpanElement>(null);
  // Joining scripts must stay a single text run, even if used in a title later.
  const joining = /[\u1800-\u18af]/u.test(children);
  const words = useMemo(() => {
    const segmenter = typeof Intl.Segmenter === "function" ? new Intl.Segmenter("mn", {granularity: "grapheme"}) : null;
    return children.split(/(\s+)/u).map((word) => ({
      word, chars: segmenter ? Array.from(segmenter.segment(word), (s) => s.segment) : Array.from(word),
    }));
  }, [children]);

  useEffect(() => {
    const root = rootRef.current;
    const container = containerRef.current;
    if (!root || !container || joining) return;
    const letters = Array.from(root.querySelectorAll<HTMLElement>(".vfc-letter"));
    const glyphs = letters.map((el) => el.querySelector<HTMLElement>(".vfc-glyph")!);
    const reserves = letters.map((el) => el.querySelector<HTMLElement>(".vfc-reserve")!);
    const css = getComputedStyle(root);
    const from = axesOf(fromFontVariationSettings ?? `"wght" ${css.getPropertyValue("--title-weight-rest").trim()}`);
    const to = axesOf(toFontVariationSettings ?? `"wght" ${css.getPropertyValue("--title-weight-near").trim()}`);
    const axes: Axis[] = [...new Set([...from.keys(), ...to.keys()])].map((tag) => ({
      tag, from: from.get(tag) ?? to.get(tag)!, to: to.get(tag) ?? from.get(tag)!,
    }));
    const settings = (amount: number) => axes.map((a) => `"${a.tag}" ${(a.from + (a.to - a.from) * amount).toFixed(2)}`).join(", ");
    const distance = Math.max(1, radius ?? (parseFloat(css.getPropertyValue("--title-proximity-radius")) || 240));
    const response = Math.max(.01, Math.min(1, parseFloat(css.getPropertyValue("--title-proximity-response")) || .2));
    reserves.forEach((el) => {el.style.fontVariationSettings = settings(1);});
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const pointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    let enabled = false, visible = false, alive = true, dirty = true, updateTargets = true;
    let raf = 0, lastTime = 0;
    let cursor: {x: number; y: number} | null = null;
    let centres: {x: number; y: number}[] = [];
    let soundLetter = -1;
    const current = letters.map(() => 0);
    const targets = letters.map(() => 0);

    const measure = () => {
      centres = letters.map((el) => {const r = el.getBoundingClientRect(); return {x: r.x + r.width / 2, y: r.y + r.height / 2};});
      dirty = false;
      updateTargets = true;
    };
    const stop = () => {cancelAnimationFrame(raf); raf = 0; lastTime = 0;};
    const reset = () => {
      stop(); cursor = null; soundLetter = -1;
      current.fill(0); targets.fill(0);
      glyphs.forEach((el) => el.style.removeProperty("font-variation-settings"));
    };
    const frame = (now: number) => {
      raf = 0;
      if (!enabled || !visible || document.hidden) return;
      if (dirty) measure();
      if (updateTargets) {
        centres.forEach((p, i) => {targets[i] = cursor ? Math.max(0, 1 - Math.hypot(cursor.x - p.x, cursor.y - p.y) / distance) : 0;});
        updateTargets = false;
      }
      const elapsed = lastTime ? Math.min(50, now - lastTime) : 16.67;
      lastTime = now;
      const ease = 1 - Math.pow(1 - response, elapsed / 16.67);
      let moving = false;
      glyphs.forEach((el, i) => {
        const delta = targets[i] - current[i];
        if (Math.abs(delta) > .001) {current[i] += delta * ease; moving = true;}
        else current[i] = targets[i];
        el.style.fontVariationSettings = settings(current[i]);
      });
      if (moving) raf = requestAnimationFrame(frame);
      else lastTime = 0;
    };
    const wake = () => {if (enabled && visible && !document.hidden && !raf) raf = requestAnimationFrame(frame);};
    const invalidate = () => {dirty = true; wake();};
    const move = (e: PointerEvent) => {
      if (!enabled || !visible || e.pointerType === "touch") return;
      cursor = {x: e.clientX, y: e.clientY};
      if (dirty) measure();
      const hit = e.target instanceof Element ? e.target.closest<HTMLElement>(".vfc-letter") : null;
      const hovered = hit && root.contains(hit) ? letters.indexOf(hit) : -1;
      if (e.isTrusted && hovered >= 0 && hovered !== soundLetter) {
        const centre = centres[hovered];
        const strength = Math.max(0, 1 - Math.hypot(e.clientX - centre.x, e.clientY - centre.y) / distance);
        interactionAudio.play("title", hovered / Math.max(1, letters.length - 1), strength);
      }
      soundLetter = hovered;
      updateTargets = true;
      wake();
    };
    const leave = () => {cursor = null; soundLetter = -1; updateTargets = true; wake();};
    const configure = () => {
      enabled = !motion.matches && pointer.matches;
      root.dataset.proximity = enabled ? "active" : "static";
      reset(); dirty = true;
      if (enabled) {glyphs.forEach((el) => {el.style.fontVariationSettings = settings(0);}); wake();}
    };
    const visibility = () => {if (document.hidden) reset(); else invalidate();};
    configure();
    const resize = new ResizeObserver(invalidate);
    resize.observe(container);
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? false;
      if (visible) invalidate(); else reset();
    });
    intersection.observe(root);
    window.addEventListener("pointermove", move, {passive: true});
    document.documentElement.addEventListener("pointerleave", leave);
    window.addEventListener("blur", leave);
    window.addEventListener("scroll", invalidate, {passive: true, capture: true});
    window.addEventListener("resize", invalidate, {passive: true});
    document.addEventListener("visibilitychange", visibility);
    motion.addEventListener("change", configure);
    pointer.addEventListener("change", configure);
    const fontsReady = () => {if (alive) invalidate();};
    void document.fonts.ready.then(fontsReady);
    document.fonts.addEventListener("loadingdone", fontsReady);
    return () => {
      alive = false; reset(); resize.disconnect(); intersection.disconnect();
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", leave);
      window.removeEventListener("blur", leave);
      window.removeEventListener("scroll", invalidate, true);
      window.removeEventListener("resize", invalidate);
      document.removeEventListener("visibilitychange", visibility);
      motion.removeEventListener("change", configure); pointer.removeEventListener("change", configure);
      document.fonts.removeEventListener("loadingdone", fontsReady);
    };
  }, [children, containerRef, fromFontVariationSettings, toFontVariationSettings, radius, joining]);

  if (joining) return <span className={className}>{children}</span>;
  return <span className={`vfc-root ${className}`} ref={rootRef}>
    <span className="sr">{children}</span>
    <span aria-hidden="true">
      {words.map(({word, chars}, i) => /^\s+$/u.test(word) ? word :
        <span className="vfc-word" key={i}>{chars.map((ch, j) =>
          <span className="vfc-letter" key={j}>
            <span className="vfc-reserve">{ch}</span><span className="vfc-glyph">{ch}</span>
          </span>)}</span>)}
    </span>
  </span>;
}
