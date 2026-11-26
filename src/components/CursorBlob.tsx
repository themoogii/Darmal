import {useEffect, useRef} from "react";

/** Replace the text cursor only over animated editorial titles. */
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
    const pressScale = token("--cursor-press-scale", .9);
    let enabled = false, shown = false, inside = false, pressed = false;
    let targetX = 0, targetY = 0, scale = 1;
    let raf = 0, last = 0;
    const render = () => {
      blob.style.transform = `translate3d(${targetX}px,${targetY}px,0) translate(-50%,-50%) scale(${scale.toFixed(3)})`;
    };
    const frame = (now: number) => {
      raf = 0;
      if (!enabled || !shown || document.hidden) return;
      const ease = 1 - Math.pow(1 - response, Math.min(50, last ? now - last : 16.67) / 16.67);
      last = now;
      const goalScale = pressed ? pressScale : 1;
      scale += (goalScale - scale) * ease;
      render();
      if (Math.abs(goalScale - scale) > .001) raf = requestAnimationFrame(frame);
      else last = 0;
    };
    const wake = () => {if (shown && !raf) raf = requestAnimationFrame(frame);};
    const hide = () => {
      shown = false; blob.dataset.visible = "false";
      delete document.documentElement.dataset.titleCursor;
      cancelAnimationFrame(raf); raf = 0; last = 0;
    };
    const update = (target: Element | null) => {
      const titleText = target?.closest(".proximity-title .vfc-root");
      if (!enabled || document.hidden || !inside || !titleText || target?.closest("input,textarea,[contenteditable]:not([contenteditable=false])")) {
        hide(); return;
      }
      if (!shown) scale = .85;
      shown = true;
      blob.dataset.visible = "true";
      document.documentElement.dataset.titleCursor = "active";
      render(); wake();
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
    window.addEventListener("resize", scroll, {passive: true});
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
      window.removeEventListener("resize", scroll);
      window.removeEventListener("keydown", keyboard);
      document.documentElement.removeEventListener("pointerleave", leave);
      document.removeEventListener("visibilitychange", visibility);
      [fine, reduced, contrast].forEach((media) => media.removeEventListener("change", configure));
    };
  }, []);
  return <div ref={ref} className="cursor-blob" data-visible="false" aria-hidden="true" />;
}
