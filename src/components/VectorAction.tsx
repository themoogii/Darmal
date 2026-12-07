import {useEffect, useId, useLayoutEffect, useRef, useState, type ButtonHTMLAttributes} from "react";
import {createPortal} from "react-dom";
import {VectorIcon} from "./VectorIcon";

export function VectorAction({label, icon = label, iconOnly = false, shortcut, className = "pill", ...props}: {
  label: string; icon?: string; iconOnly?: boolean; shortcut?: string;
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children">) {
  const id = useId(), button = useRef<HTMLButtonElement>(null), hint = useRef<HTMLSpanElement>(null);
  const [visible, setVisible] = useState(false), [at, setAt] = useState({left: 0, top: 0});
  const hovered = useRef(false), focused = useRef(false), touchUntil = useRef(0), timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const update = () => setVisible(hovered.current || focused.current || touchUntil.current > Date.now());
  useEffect(() => () => clearTimeout(timer.current), []);
  useLayoutEffect(() => {
    if (!visible || !button.current || !hint.current) return;
    const position = () => {
      const rect = button.current!.getBoundingClientRect(), box = hint.current!.getBoundingClientRect(), style = getComputedStyle(hint.current!);
      const gap = parseFloat(style.getPropertyValue("--vector-tooltip-gap")), inset = parseFloat(style.getPropertyValue("--vector-tooltip-inset"));
      const left = Math.max(inset, Math.min(innerWidth - box.width - inset, rect.left + (rect.width - box.width) / 2));
      const top = rect.bottom + box.height + gap + inset <= innerHeight ? rect.bottom + gap : Math.max(inset, rect.top - box.height - gap);
      setAt({left, top});
    };
    position();window.addEventListener("resize", position);window.addEventListener("scroll", position, true);
    return () => {window.removeEventListener("resize", position);window.removeEventListener("scroll", position, true);};
  }, [visible]);
  return <>
    <button {...props} ref={button} type="button" className={`${className} vector-action${iconOnly ? " vector-icon-button" : ""}`}
      aria-label={props["aria-label"] ?? `${label}${shortcut ? ` (${shortcut})` : ""}`} aria-describedby={visible ? id : undefined}
      onPointerEnter={() => {hovered.current = true;update();}} onPointerLeave={() => {hovered.current = false;update();}}
      onFocus={() => {focused.current = true;update();}} onBlur={() => {focused.current = false;update();}}
      onPointerDown={event => {
        if (event.pointerType !== "touch") return;
        hovered.current = false;touchUntil.current = Date.now() + 1500;update();clearTimeout(timer.current);
        timer.current = setTimeout(() => {touchUntil.current = 0;update();}, 1500);
      }} onKeyDown={event => {
        if (event.key === "Enter" || event.key === " ") event.stopPropagation();
        if (event.key === "Escape") {touchUntil.current = 0;setVisible(false);}
      }}>
      <VectorIcon name={icon} />{!iconOnly && <span>{label}</span>}
    </button>
    {visible && createPortal(<span ref={hint} id={id} role="tooltip" className="vector-action-tooltip" style={at}>{label}{shortcut && <span className="vector-tooltip-shortcut">{shortcut}</span>}</span>, document.body)}
  </>;
}
