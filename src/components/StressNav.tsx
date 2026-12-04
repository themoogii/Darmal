import {useEffect, useId, useRef, useState} from "react";
import {Link, useRouterState} from "@tanstack/react-router";
import type {ExplorerSearch} from "../lib/explorer";

/** One disclosure for both activities; the chosen activity stays in the URL. */
export function StressNav({state, phone = false}: {state: ExplorerSearch; phone?: boolean}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const id = useId();
  const onPlay = useRouterState({select: router => router.location.pathname === "/play"});
  const letters = state.activity === "letters";
  const focusOption = (last = false) => requestAnimationFrame(() => {
    const links = root.current?.querySelectorAll<HTMLAnchorElement>(".stress-option");
    links?.[last ? links.length - 1 : 0]?.focus();
  });
  useEffect(() => {
    if (!open) return;
    const dismiss = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [open]);
  return <div ref={root} className={`stress-nav ${phone ? "phone-only" : "desktop-play"}`}
    onPointerEnter={event => {if (event.pointerType === "mouse") setOpen(true);}}
    onPointerLeave={event => {
      if (event.pointerType === "mouse" && !root.current?.contains(document.activeElement)) setOpen(false);
    }}
    onBlur={event => {if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);}}
    onKeyDown={event => {
      if (event.key === "Escape") {event.preventDefault();setOpen(false);trigger.current?.focus();}
      if (!(event.target as HTMLElement).closest(".stress-option")) return;
      const links = Array.from(root.current?.querySelectorAll<HTMLAnchorElement>(".stress-option") ?? []);
      const index = links.indexOf(document.activeElement as HTMLAnchorElement);
      const next = event.key === "Home" ? 0 : event.key === "End" ? links.length - 1
        : event.key === "ArrowDown" ? (index + 1) % links.length
        : event.key === "ArrowUp" ? (index + links.length - 1) % links.length : undefined;
      if (next !== undefined) {event.preventDefault();links[next]?.focus();}
    }}>
    <button ref={trigger} type="button" className={`pill ${phone ? "phone-play" : "page"}`}
      aria-label="Стрессээ тайлах" aria-current={onPlay ? "page" : undefined}
      aria-expanded={open} aria-controls={id} onClick={() => setOpen(previous => !previous)}
      onKeyDown={event => {
        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
          event.preventDefault();setOpen(true);focusOption(event.key === "ArrowUp");
        }
      }}>
      {!phone && <svg className="site-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M4 12c0-6 8-9 8-3s8 3 8-3M4 18c0-6 8-9 8-3s8 3 8-3" /></svg>}
      {phone ? "Тайлах" : <><span className="nav-label-wide">Стрессээ тайлах</span><span className="nav-label-short" aria-hidden="true">Тайлах</span></>}
      <svg className="stress-chevron" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="m4 6 4 4 4-4" /></svg>
    </button>
    <div className="stress-dropdown" id={id} hidden={!open}>
      <div className="stress-options" aria-label="Тоглоом сонгох">
        {[{name: "Хөөс", label: "Хөөс хагалах", activity: undefined}, {name: "Үсэг", label: "Үсгээр тоглох", activity: "letters" as const}].map(option =>
          <Link key={option.name} className="stress-option" to="/play" search={{...state, activity: option.activity}}
            resetScroll={false} activeOptions={{exact: true, includeSearch: true, explicitUndefined: true}}
            aria-label={option.label} aria-current={onPlay && letters === (option.activity === "letters") ? "page" : undefined}
            onClick={() => {setOpen(false);trigger.current?.focus();}}>
            <span>{option.name}</span><span aria-hidden="true">{onPlay && letters === (option.activity === "letters") ? "✓" : ""}</span>
          </Link>)}
      </div>
    </div>
  </div>;
}
