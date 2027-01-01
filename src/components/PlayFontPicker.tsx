import {useEffect, useId, useRef, useState} from "react";
import {styleCount, stylesOf} from "../lib/family";
import type {Font} from "../server/types";

export function PlayFontPicker({fonts, font, onChange}: {fonts: Font[]; font: Font; onChange: (slug: string) => void}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null), trigger = useRef<HTMLButtonElement>(null);
  const id = useId();
  const show = () => {
    setOpen(true);
    requestAnimationFrame(() => (root.current?.querySelector<HTMLButtonElement>('[aria-selected="true"]') ?? root.current?.querySelector<HTMLButtonElement>('[role="option"]'))?.focus());
  };
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {if (!root.current?.contains(event.target as Node)) setOpen(false);};
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);
  return <div className="relax-font-picker" ref={root}
    onBlur={event => {if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);}}
    onKeyDown={event => {
      if (event.key === "Escape") {event.preventDefault();setOpen(false);trigger.current?.focus();return;}
      if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      if (!open) {show();return;}
      const options = Array.from(root.current?.querySelectorAll<HTMLButtonElement>('[role="option"]') ?? []);
      const index = options.indexOf(document.activeElement as HTMLButtonElement);
      const next = event.key === "Home" ? 0 : event.key === "End" ? options.length - 1
        : (index + (event.key === "ArrowDown" ? 1 : options.length - 1)) % options.length;
      options[next]?.focus();
    }}>
    <span className="f-label" id={`${id}-label`}>Фонт</span>
    <button className="pill relax-font-trigger" ref={trigger} type="button" disabled={!fonts.length}
      aria-label={`Фонт: ${font.name}`} aria-haspopup="listbox" aria-expanded={open} aria-controls={id}
      onClick={() => {if (open) setOpen(false);else show();}}>
      <span>{font.name}</span><span aria-hidden="true">⌄</span>
    </button>
    <div className="relax-font-options" id={id} role="listbox" aria-labelledby={`${id}-label`} hidden={!open}>
      {fonts.map(option => <button className="relax-font-option" type="button" role="option" key={option.slug}
        aria-selected={option.slug === font.slug} tabIndex={-1} onClick={() => {onChange(option.slug);setOpen(false);trigger.current?.focus();}}>
        <span>{option.name}{stylesOf(option).length > 1 && <small> · {styleCount(option)}</small>}</span><span aria-hidden="true">{option.slug === font.slug ? "✓" : ""}</span>
      </button>)}
    </div>
  </div>;
}
