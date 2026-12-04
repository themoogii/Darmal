// Metaball Loader by Louis Studios, adapted for Darmal.
// https://studios.lou15.com/?ref=21st-code
import type {CSSProperties, HTMLAttributes} from "react";
import {METABALL_COUNT as N, METABALL_VIEW as VIEW, solveBeads} from "../lib/metaball";

export interface MetaballLoaderProps extends HTMLAttributes<HTMLDivElement> {
  size?: number;
  color?: string;
  speed?: number;
  label?: string;
}

/** The original bead motion also runs in the startup shell before React mounts. */
export function MetaballLoader({size, color = "currentColor", speed = 1, label = "Ачааллаж байна…", className = "", style, ...props}: MetaballLoaderProps) {
  const rate = Number.isFinite(speed) ? Math.max(0, speed) : 1;
  const custom: CSSProperties = {"--loader-speed": rate || 1,
    ...(size !== undefined && Number.isFinite(size) && size > 0 ? {width: size, height: size} : {}),
    ...style, ...(color !== "currentColor" ? {color} : {})} as CSSProperties;
  // The standalone startup renderer owns these attributes before hydration.
  return <div {...props} suppressHydrationWarning role="status" aria-label={label} data-speed={rate} data-running={rate === 0 ? "false" : undefined}
    className={`metaball-loader ${className}`} style={custom}>
    <canvas suppressHydrationWarning aria-hidden="true" />
    <StaticBeads />
  </div>;
}

function StaticBeads() {
  const pos = new Float32Array(N * 4), rad = new Float32Array(N * 2);
  solveBeads(0, pos, rad);
  return <svg viewBox={`${-VIEW} ${-VIEW} ${VIEW * 2} ${VIEW * 2}`} aria-hidden="true" className="metaball-loader-fallback">
    {Array.from({length: N}, (_, i) => <ellipse key={i} cx={pos[i * 4]} cy={pos[i * 4 + 1]}
      rx={rad[i * 2]} ry={rad[i * 2 + 1]} fill="currentColor"
      transform={`rotate(${(Math.atan2(pos[i * 4 + 3], pos[i * 4 + 2]) * 180 / Math.PI).toFixed(6)} ${pos[i * 4]} ${pos[i * 4 + 1]})`} />)}
  </svg>;
}

export default MetaballLoader;
