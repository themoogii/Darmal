import {useRef} from "react";
import {VariableFontCursorProximity} from "./ui/variable-font-cursor-proximity";

/** Site headings only. Font specimens keep their original shaping and axes. */
export function ProximityTitle({children, as: Tag = "h2", className = ""}: {
  children: string; as?: "h1" | "h2"; className?: string;
}) {
  const containerRef = useRef<HTMLHeadingElement>(null);
  return <Tag className={`proximity-title ${className}`} ref={containerRef}>
    <span className="title-ink-mark" aria-hidden="true">
      <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeLinecap="round">
        <path d="M16 3v26M4.75 9.5l22.5 13M4.75 22.5l22.5-13" />
      </svg>
    </span>
    <VariableFontCursorProximity containerRef={containerRef}>{children}</VariableFontCursorProximity>
  </Tag>;
}
