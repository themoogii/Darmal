import {useCallback, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent} from "react";
import {interactionAudio} from "../lib/interaction-audio";

/** Curved option wheel adapted from the supplied component. Selection is controlled
 * by the URL owner; only the in-progress wheel/drag position is transient. */
export default function OptionWheel({items, selectedIndex, onChange, label = "Фонт сонгох"}: {
  items: string[]; selectedIndex: number; onChange: (index: number, item: string) => void; label?: string;
}) {
  const itemsKey = items.join("\u0000");
  const id = useId(), root = useRef<HTMLDivElement>(null), options = useRef<(HTMLDivElement | null)[]>([]);
  const scrollbar = useRef<HTMLDivElement>(null), thumb = useRef<HTMLSpanElement>(null);
  const barDrag = useRef<{pointer: number; grab: number} | null>(null);
  const position = useRef(Math.max(0, selectedIndex)), target = useRef(Math.max(0, selectedIndex));
  const frame = useRef<number | null>(null), last = useRef(0), timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const drag = useRef<{y: number; start: number; pointer: number} | null>(null), moved = useRef(false);
  const [dragging, setDragging] = useState(false);
  const search = useRef({text: "", at: 0});
  const props = useRef({items, selectedIndex, onChange});props.current = {items, selectedIndex, onChange};
  const hasOptions = useRef(false);
  const notified = useRef(selectedIndex), reduced = useRef(false), forced = useRef(false), alive = useRef(false);
  const config = useRef({row: 44, curve: 1, tilt: 6, blur: 1, fade: .22, opacity: .1, smoothing: 200});

  const paint = useCallback(() => {
    const cfg = config.current, tiltRad = cfg.tilt * Math.PI / 180;
    const radius = tiltRad > .0005 ? cfg.row / tiltRad : 0;
    const halfViewport = (root.current?.clientHeight ?? 0) / 2;
    if (scrollbar.current && thumb.current) {
      const bar = scrollbar.current;
      const max = Math.max(0, props.current.items.length - 1);
      const height = Math.min(bar.clientHeight, Math.max(parseFloat(getComputedStyle(bar).getPropertyValue("--control-h")), bar.clientHeight ** 2 / (bar.clientHeight + max * cfg.row)));
      thumb.current.style.height = `${height}px`;
      thumb.current.style.top = `${max ? target.current / max * (bar.clientHeight - height) : 0}px`;
      const index = Math.max(0, Math.min(Math.round(target.current), max));
      bar.setAttribute("aria-valuenow", String(index));
      bar.setAttribute("aria-valuetext", props.current.items[index] ?? "");
    }
    options.current.forEach((el, index) => {
      if (!el) return;
      const d = index - position.current, distance = Math.abs(d);
      let x = 0, y = d * cfg.row, rotation = 0;
      if (radius > 0) {
        const angle = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, d * tiltRad));
        y = radius * Math.sin(angle);x = -radius * (1 - Math.cos(angle)) * cfg.curve;rotation = angle * 180 / Math.PI;
      }
      // The rotated row must fit completely: a clipped half-name is not an option.
      const angle = rotation * Math.PI / 180;
      const halfHeight = (el.offsetHeight * Math.abs(Math.cos(angle)) + el.offsetWidth * Math.abs(Math.sin(angle))) / 2;
      const fits = Math.abs(y) + halfHeight <= halfViewport;
      el.style.transform = `translate(calc(-50% + ${x.toFixed(2)}px), calc(${y.toFixed(2)}px - 50%)) rotate(${rotation.toFixed(3)}deg)`;
      el.style.opacity = fits ? forced.current ? "1" : String(Math.max(cfg.opacity, 1 - distance * cfg.fade)) : "0";
      el.style.pointerEvents = fits ? "auto" : "none";
      el.style.filter = forced.current || !cfg.blur ? "none" : `blur(${(Math.min(distance, 2) * cfg.blur).toFixed(2)}px)`;
      el.style.setProperty("--ow-p", Math.max(0, 1 - Math.min(distance, 1)).toFixed(4));
    });
  }, []);
  const stop = useCallback(() => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = null;
    if (root.current) root.current.dataset.running = "false";
  }, []);
  const animate = useCallback(function run(now: number) {
    frame.current = null;
    if (!alive.current || document.hidden) return;
    const dt = Math.min((now - last.current) / 1000, .05);last.current = now;
    const k = 1 - Math.exp(-dt / (Math.max(config.current.smoothing, 1) / 1000));
    const next = position.current + (target.current - position.current) * k;
    const settled = reduced.current || Math.abs(target.current - next) < .001;
    position.current = settled ? target.current : next;paint();
    if (!settled) frame.current = requestAnimationFrame(run);
    else if (root.current) root.current.dataset.running = "false";
  }, [paint]);
  const start = useCallback(() => {
    stop();
    if (!alive.current) return;
    if (reduced.current || document.hidden) {position.current = target.current;paint();return;}
    last.current = performance.now();
    if (root.current) root.current.dataset.running = "true";
    frame.current = requestAnimationFrame(animate);
  }, [animate, paint, stop]);
  const clearTimer = useCallback(() => {if (timer.current !== null) clearTimeout(timer.current);timer.current = null;}, []);
  const applyTarget = useCallback((value: number, snap: boolean) => {
    const current = props.current;
    if (!current.items.length) return;
    const clamped = Math.max(0, Math.min(value, current.items.length - 1));
    const previousRow = Math.round(target.current);
    target.current = snap ? Math.round(clamped) : clamped;
    if (Math.round(target.current) !== previousRow) interactionAudio.play("wheel-tick");
    if (snap && target.current !== notified.current) {
      notified.current = target.current;
      current.onChange(target.current, current.items[target.current]);
    }
    start();
  }, [start]);

  // Read geometry from shared design tokens, including changes across breakpoints.
  useLayoutEffect(() => {
    const el = root.current;if (!el) return;
    alive.current = true;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)"), colors = matchMedia("(forced-colors: active)");
    const measure = () => {
      const style = getComputedStyle(el), n = (name: string) => parseFloat(style.getPropertyValue(name));
      config.current = {row: Math.max(n("--control-h"), parseFloat(style.fontSize) * n("--option-wheel-spacing"), ...options.current.map(option => option?.offsetHeight ?? 0)),
        curve: n("--option-wheel-curve"), tilt: n("--option-wheel-tilt"), blur: n("--option-wheel-blur"),
        fade: n("--option-wheel-fade"), opacity: n("--option-wheel-min-opacity"), smoothing: n("--option-wheel-smoothing")};
      el.style.setProperty("--ow-row-height", `${config.current.row}px`);
      reduced.current = reduce.matches;forced.current = colors.matches;
      if (reduced.current) {stop();position.current = target.current;}
      paint();
    };
    const visibility = () => {
      if (!document.hidden) return;
      stop();clearTimer();drag.current = null;setDragging(false);
      barDrag.current = null;
      position.current = target.current = Math.max(0, props.current.selectedIndex);paint();
    };
    const observer = new ResizeObserver(measure);observer.observe(el);measure();
    document.fonts.addEventListener("loadingdone", measure);
    reduce.addEventListener("change", measure);colors.addEventListener("change", measure);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      alive.current = false;stop();clearTimer();observer.disconnect();
      reduce.removeEventListener("change", measure);colors.removeEventListener("change", measure);
      document.removeEventListener("visibilitychange", visibility);
      document.fonts.removeEventListener("loadingdone", measure);
    };
  }, [clearTimer, paint, stop]);

  // Refresh/Back/font-list changes move the wheel to the actual URL selection.
  useLayoutEffect(() => {
    barDrag.current = null;
    clearTimer();drag.current = null;setDragging(false);notified.current = selectedIndex;
    target.current = Math.max(0, Math.min(selectedIndex, items.length - 1));
    if (!hasOptions.current || items.length < 2 || selectedIndex < 0) position.current = target.current;
    hasOptions.current = items.length > 0;
    paint();start();
  }, [selectedIndex, itemsKey, items.length, clearTimer, paint, start]);

  useLayoutEffect(() => {
    const el = root.current;if (!el) return;
    const wheel = (event: WheelEvent) => {
      if (event.ctrlKey || event.metaKey || !event.deltaY || props.current.items.length < 2) return;
      const delta = event.deltaY * (event.deltaMode === 1 ? config.current.row : event.deltaMode === 2 ? el.clientHeight : 1);
      const next = Math.max(0, Math.min(target.current + Math.max(-1, Math.min(1, delta / config.current.row)), props.current.items.length - 1));
      if (next === target.current) return; // Let the page scroll at either end.
      event.preventDefault();applyTarget(next, false);clearTimer();
      timer.current = setTimeout(() => {timer.current = null;applyTarget(target.current, true);}, 140);
    };
    const bar = scrollbar.current;
    el.addEventListener("wheel", wheel, {passive: false});bar?.addEventListener("wheel", wheel, {passive: false});
    return () => {el.removeEventListener("wheel", wheel);bar?.removeEventListener("wheel", wheel);};
  }, [applyTarget, clearTimer]);

  const end = (event: PointerEvent<HTMLDivElement>, cancel = false) => {
    const held = drag.current;if (!held || held.pointer !== event.pointerId) return;
    drag.current = null;setDragging(false);
    if (cancel) {target.current = Math.max(0, props.current.selectedIndex);start();}
    else if (moved.current) applyTarget(target.current, true);
    else {
      const item = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>("[data-wheel-index]");
      if (item && root.current?.contains(item)) applyTarget(Number(item.dataset.wheelIndex), true);
    }
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  };
  const keyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.ctrlKey || event.metaKey || event.altKey || !items.length) return;
    const current = Math.round(target.current);
    const next = event.key === "Home" ? 0 : event.key === "End" ? items.length - 1
      : ["ArrowUp", "ArrowLeft"].includes(event.key) ? current - 1
      : ["ArrowDown", "ArrowRight"].includes(event.key) ? current + 1
      : event.key === "PageUp" ? current - 5 : event.key === "PageDown" ? current + 5
      : ["Enter", " "].includes(event.key) ? current : undefined;
    if (next !== undefined) {event.preventDefault();clearTimer();applyTarget(next, true);return;}
    if (event.key.length === 1) {
      const now = performance.now(), letter = event.key.toLocaleLowerCase();
      const previous = now - search.current.at < 700 ? search.current.text : "";
      const repeat = previous === letter;
      const text = repeat ? letter : previous + letter;search.current = {text, at: now};
      const from = previous && !repeat ? Math.max(0, selectedIndex) : Math.max(-1, selectedIndex) + 1;
      const match = Array.from({length: items.length}, (_, i) => (from + i) % items.length)
        .find(i => items[i].toLocaleLowerCase().startsWith(text));
      if (match !== undefined) {event.preventDefault();clearTimer();applyTarget(match, true);}
    }
  };

  const moveBar = (event: PointerEvent<HTMLDivElement>) => {
    const held = barDrag.current, bar = scrollbar.current, mark = thumb.current;
    if (!held || held.pointer !== event.pointerId || !bar || !mark) return;
    const travel = bar.clientHeight - mark.offsetHeight;
    if (travel > 0) applyTarget((event.clientY - bar.getBoundingClientRect().top - held.grab) / travel * (items.length - 1), false);
  };
  const endBar = (event: PointerEvent<HTMLDivElement>, cancel = false) => {
    if (barDrag.current?.pointer !== event.pointerId) return;
    barDrag.current = null;
    if (cancel) {target.current = Math.max(0, props.current.selectedIndex);start();}
    else applyTarget(target.current, true);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  };

  return <div className="font-wheel-control">
    <div className="font-wheel-label"><span id={`${id}-label`}>{label}</span><span id={`${id}-hint`}>Гүйлгэх · Чирэх · ↑ ↓</span></div>
    <div className="option-wheel-shell">
    <div ref={root} id={`${id}-list`} className="option-wheel" role="listbox" aria-labelledby={`${id}-label`} aria-describedby={`${id}-hint`}
      aria-orientation="vertical" aria-activedescendant={selectedIndex >= 0 && selectedIndex < items.length ? `${id}-${selectedIndex}` : undefined}
      aria-disabled={!items.length} tabIndex={items.length ? 0 : -1} data-dragging={dragging} onKeyDown={keyDown}
      onPointerDown={event => {
        if (event.button !== 0 || !event.isPrimary || items.length < 2) return;
        clearTimer();root.current?.focus({preventScroll: true});moved.current = false;
        drag.current = {y: event.clientY, start: target.current, pointer: event.pointerId};setDragging(true);
        event.currentTarget.setPointerCapture(event.pointerId);
      }} onPointerMove={event => {
        const held = drag.current;if (!held || held.pointer !== event.pointerId) return;
        const dy = event.clientY - held.y;if (Math.abs(dy) > 4) moved.current = true;
        if (moved.current) applyTarget(held.start - dy / config.current.row, false);
      }} onPointerUp={event => end(event)} onPointerCancel={event => end(event, true)} onLostPointerCapture={event => end(event, true)}>
      {items.map((item, index) => <div key={`${item}-${index}`} id={`${id}-${index}`} role="option" aria-selected={index === selectedIndex}
        data-wheel-index={index} className="option-wheel-item" ref={el => {options.current[index] = el;}}
        onClick={() => {if (!moved.current) {clearTimer();applyTarget(index, true);}}}>{item}</div>)}
    </div>
    <div ref={scrollbar} className="option-wheel-scrollbar" role="scrollbar" aria-label="Фонтын жагсаалтыг гүйлгэх"
      aria-controls={`${id}-list`} aria-orientation="vertical" aria-valuemin={0} aria-valuemax={Math.max(0, items.length - 1)}
      aria-valuenow={Math.max(0, selectedIndex)} aria-valuetext={items[selectedIndex] ?? ""}
      aria-disabled={items.length < 2} tabIndex={items.length > 1 ? 0 : -1} onKeyDown={keyDown}
      onPointerDown={event => {
        if (event.button !== 0 || !event.isPrimary || items.length < 2 || !thumb.current) return;
        event.preventDefault();clearTimer();event.currentTarget.focus({preventScroll: true});
        const mark = thumb.current.getBoundingClientRect();
        barDrag.current = {pointer: event.pointerId, grab: event.target === thumb.current ? event.clientY - mark.top : mark.height / 2};
        event.currentTarget.setPointerCapture(event.pointerId);moveBar(event);
      }} onPointerMove={moveBar} onPointerUp={event => endBar(event)} onPointerCancel={event => endBar(event, true)} onLostPointerCapture={event => endBar(event, true)}
      ><span ref={thumb} className="option-wheel-scrollbar-thumb" aria-hidden="true" /></div>
    </div>
  </div>;
}
