import {useEffect, useRef} from "react";

/** A soft ink follower. The native pointer remains precise and all clicks pass through. */
export function CursorBlob() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const blob = ref.current;
    if (!blob) return;
    const fine = matchMedia("(hover: hover) and (pointer: fine)");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const contrast = matchMedia("(forced-colors: active)");
    const css = getComputedStyle(blob);
    const token = (name: string, fallback: number) => parseFloat(css.getPropertyValue(name)) || fallback;
    const response = Math.max(.01, Math.min(1, token("--cursor-response", .2)));
    const hoverScale = token("--cursor-hover-scale", 1.8);
    const footerScale = token("--cursor-footer-scale", 2.4);
    const pressScale = token("--cursor-press-scale", .75);
    const maxStretch = token("--cursor-max-stretch", .35);
    let enabled = false, shown = false, inside = false, pressed = false;
    let x = 0, y = 0, targetX = 0, targetY = 0, scale = 1, targetScale = 1, stretch = 0;
    let raf = 0, last = 0;
    const frame = (now: number) => {
      raf = 0;
      if (!enabled || !shown || document.hidden) return;
      const ease = 1 - Math.pow(1 - response, Math.min(50, last ? now - last : 16.67) / 16.67);
      last = now;
      const dx = targetX - x, dy = targetY - y;
      x += dx * ease; y += dy * ease;
      const goalScale = targetScale * (pressed ? pressScale : 1);
      scale += (goalScale - scale) * ease;
      const goalStretch = Math.min(maxStretch, Math.hypot(dx, dy) / 180);
      stretch += (goalStretch - stretch) * ease;
      const angle = Math.atan2(dy, dx) * 180 / Math.PI;
      blob.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) translate(-50%,-50%) rotate(${angle.toFixed(2)}deg) scale(${(scale * (1 + stretch)).toFixed(3)},${(scale / (1 + stretch)).toFixed(3)})`;
      if (Math.hypot(dx, dy) > .1 || Math.abs(goalScale - scale) > .001 || stretch > .001) raf = requestAnimationFrame(frame);
      else last = 0;
    };
    const wake = () => {if (shown && !raf) raf = requestAnimationFrame(frame);};
    const hide = () => {
      shown = false; blob.dataset.visible = "false";
      cancelAnimationFrame(raf); raf = 0; last = 0;
    };
    const update = (target: Element | null) => {
      if (!enabled || document.hidden || !inside || target?.closest("input,textarea,[contenteditable]:not([contenteditable=false])")) {
        blob.dataset.mode = "text"; hide(); return;
      }
      const interactive = !!target?.closest("a,button,label,[role=button]");
      const footer = !!target?.closest(".hwf-root");
      targetScale = interactive ? hoverScale : footer ? footerScale : 1;
      blob.dataset.mode = interactive ? "interactive" : footer ? "footer" : "idle";
      if (!shown) {x = targetX; y = targetY; scale = targetScale; stretch = 0;}
      shown = true; blob.dataset.visible = "true"; wake();
    };
    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" && event.pointerType !== "pen") {hide(); return;}
      targetX = event.clientX; targetY = event.clientY; inside = true;
      update(event.target as Element);
    };
    const down = (event: PointerEvent) => {
      if (event.button !== 0) return;
      pressed = true; move(event); wake();
    };
    const up = () => {pressed = false; wake();};
    const leave = () => {inside = false; pressed = false; hide();};
    const scroll = () => {if (inside) update(document.elementFromPoint(targetX, targetY));};
    const keyboard = (event: KeyboardEvent) => {if (event.key === "Tab") {inside = false; hide();}};
    const configure = () => {enabled = fine.matches && !reduced.matches && !contrast.matches; hide();};
    const visibility = () => {if (document.hidden) leave();};
    configure();
    window.addEventListener("pointermove", move, {passive: true});
    window.addEventListener("pointerdown", down, {passive: true});
    window.addEventListener("pointerup", up, {passive: true});
    window.addEventListener("pointercancel", up);
    window.addEventListener("blur", leave);
    window.addEventListener("scroll", scroll, {passive: true, capture: true});
    window.addEventListener("keydown", keyboard);
    document.documentElement.addEventListener("pointerleave", leave);
    document.addEventListener("visibilitychange", visibility);
    [fine, reduced, contrast].forEach((media) => media.addEventListener("change", configure));
    return () => {
      hide();
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      window.removeEventListener("blur", leave);
      window.removeEventListener("scroll", scroll, true);
      window.removeEventListener("keydown", keyboard);
      document.documentElement.removeEventListener("pointerleave", leave);
      document.removeEventListener("visibilitychange", visibility);
      [fine, reduced, contrast].forEach((media) => media.removeEventListener("change", configure));
    };
  }, []);
  return <div ref={ref} className="cursor-blob" data-visible="false" aria-hidden="true" />;
}
