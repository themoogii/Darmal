import {useRef} from "react";
import {VariableFontCursorProximity} from "./ui/variable-font-cursor-proximity";

/** Site headings only. Font specimens keep their original shaping and axes. */
export function ProximityTitle({children, as: Tag = "h2", className = ""}: {
  children: string; as?: "h1" | "h2"; className?: string;
}) {
  const containerRef = useRef<HTMLHeadingElement>(null);
  return <Tag className={`proximity-title ${className}`} ref={containerRef}>
    <VariableFontCursorProximity containerRef={containerRef}>{children}</VariableFontCursorProximity>
  </Tag>;
}
