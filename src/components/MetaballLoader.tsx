// Metaball Loader by Louis Studios, adapted for Darmal.
// https://studios.lou15.com/?ref=21st-code
import {useEffect, useRef} from "react";
import type {CSSProperties, HTMLAttributes} from "react";
import {METABALL_COUNT as N, METABALL_VIEW as VIEW, METABALL_VERTEX, metaballFragment, solveBeads} from "../lib/metaball";

export interface MetaballLoaderProps extends HTMLAttributes<HTMLDivElement> {
  size?: number;
  color?: string;
  speed?: number;
  label?: string;
}

function colorReader() {
  let last = "";
  let rgba = [0, 0, 0, 1];
  let ctx: CanvasRenderingContext2D | null = null;
  return (css: string) => {
    if (last === css) return rgba;
    last = css;
    if (!ctx) {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 1;
      ctx = canvas.getContext("2d", {willReadFrequently: true});
    }
    if (ctx) {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = css;
      ctx.fillRect(0, 0, 1, 1);
      // getImageData already returns straight, rather than premultiplied, RGBA.
      rgba = Array.from(ctx.getImageData(0, 0, 1, 1).data, (value) => value / 255);
    }
    return rgba;
  };
}

function createRenderer(canvas: HTMLCanvasElement, root: HTMLElement) {
  const gl = canvas.getContext("webgl", {premultipliedAlpha: true, alpha: true, antialias: false});
  if (!gl) return null;
  const shaders: WebGLShader[] = [];
  const program = gl.createProgram();
  const buffer = gl.createBuffer();
  const dispose = () => {
    for (const shader of shaders) gl.deleteShader(shader);
    gl.deleteProgram(program);
    gl.deleteBuffer(buffer);
  };
  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type);
    if (!shader) return null;
    shaders.push(shader);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null;
  };
  const vs = compile(gl.VERTEX_SHADER, METABALL_VERTEX);
  const fs = compile(gl.FRAGMENT_SHADER, metaballFragment(Boolean(gl.getExtension("OES_standard_derivatives"))));
  if (!program || !buffer || !vs || !fs) {dispose(); return null;}
  gl.attachShader(program, vs); gl.attachShader(program, fs); gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {dispose(); return null;}
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(program, "aPos");
  gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const uRes = gl.getUniformLocation(program, "uRes"), uBead = gl.getUniformLocation(program, "uBead[0]");
  const uAxis = gl.getUniformLocation(program, "uAxis[0]"), uNeck = gl.getUniformLocation(program, "uNeck[0]");
  const uColor = gl.getUniformLocation(program, "uColor");
  const pos = new Float32Array(N * 4), rad = new Float32Array(N * 2), neck = new Float32Array(N);
  const readColor = colorReader();
  return {
    draw(t: number) {
      const box = root.getBoundingClientRect();
      const px = Math.max(1, Math.round(Math.min(box.width, box.height) * Math.min(window.devicePixelRatio || 1, 2)));
      if (canvas.width !== px || canvas.height !== px) {canvas.width = canvas.height = px; gl.viewport(0, 0, px, px);}
      solveBeads(t, pos, rad, neck);
      const [r, g, b, a] = readColor(getComputedStyle(root).color);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(uRes, px, px); gl.uniform4fv(uBead, pos);
      gl.uniform2fv(uAxis, rad); gl.uniform1fv(uNeck, neck); gl.uniform4f(uColor, r, g, b, a);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose,
    release: () => gl.getExtension("WEBGL_lose_context")?.loseContext(),
  };
}

/** The supplied gooey bead motion, with a CSS-animated SVG while JS loads. */
export function MetaballLoader({size, color = "currentColor", speed = 1, label = "Ачааллаж байна…", className = "", style, ...props}: MetaballLoaderProps) {
  const rootRef = useRef<HTMLDivElement>(null), canvasRef = useRef<HTMLCanvasElement>(null);
  const releaseRef = useRef<(() => void) | null>(null);
  const rate = Number.isFinite(speed) ? Math.max(0, speed) : 1;
  useEffect(() => {
    const root = rootRef.current, canvas = canvasRef.current;
    if (!root || !canvas) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const forced = window.matchMedia("(forced-colors: active)");
    let renderer: ReturnType<typeof createRenderer> = null;
    let attempted = false, visible = !window.IntersectionObserver, raf = 0, elapsed = 0;
    let last: number | null = null;
    const moving = () => !reduce.matches && !forced.matches && rate > 0;
    const running = () => moving() && visible && !document.hidden;
    const stop = () => {cancelAnimationFrame(raf); raf = 0; last = null;};
    function frame(now: number) {
      raf = 0;
      if (!running() || !renderer) return;
      if (last !== null) elapsed += (now - last) / 1000 * rate;
      last = now;
      renderer.draw(elapsed);
      raf = requestAnimationFrame(frame);
    }
    function sync() {
      root!.dataset.running = String(running());
      if (!attempted && running()) {
        attempted = true;
        try {renderer = createRenderer(canvas!, root!);} catch {renderer = null;}
        if (renderer) releaseRef.current = renderer.release;
      }
      root!.dataset.renderer = renderer && moving() ? "webgl" : "svg";
      if (renderer && running()) {if (!raf) raf = requestAnimationFrame(frame);} else stop();
    }
    const io = window.IntersectionObserver ? new IntersectionObserver(([entry]) => {visible = entry.isIntersecting; sync();}) : null;
    io?.observe(root);
    const lost = (event: Event) => {
      event.preventDefault(); stop(); renderer?.dispose(); renderer = null; attempted = true; sync();
    };
    const restored = () => {attempted = false; sync();};
    canvas.addEventListener("webglcontextlost", lost);
    canvas.addEventListener("webglcontextrestored", restored);
    reduce.addEventListener("change", sync); forced.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    sync();
    return () => {
      stop(); io?.disconnect();
      reduce.removeEventListener("change", sync); forced.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
      canvas.removeEventListener("webglcontextlost", lost); canvas.removeEventListener("webglcontextrestored", restored);
      renderer?.dispose();
    };
  }, [rate]);
  // Changing speed rebuilds shader resources on the same canvas; only a real
  // unmount releases its context so a prop update cannot leave it lost.
  useEffect(() => () => {releaseRef.current?.(); releaseRef.current = null;}, []);
  const custom: CSSProperties = {"--loader-speed": rate || 1,
    ...(size !== undefined && Number.isFinite(size) && size > 0 ? {width: size, height: size} : {}),
    ...style, ...(color !== "currentColor" ? {color} : {})} as CSSProperties;
  return <div {...props} ref={rootRef} role="status" aria-label={label} data-running={rate === 0 ? "false" : undefined}
    className={`metaball-loader ${className}`} style={custom}>
    <canvas ref={canvasRef} aria-hidden="true" />
    <StaticBeads />
  </div>;
}

function StaticBeads() {
  const pos = new Float32Array(N * 4), rad = new Float32Array(N * 2);
  solveBeads(0, pos, rad);
  return <svg viewBox={`${-VIEW} ${-VIEW} ${VIEW * 2} ${VIEW * 2}`} aria-hidden="true" className="metaball-loader-fallback">
    {Array.from({length: N}, (_, i) => <ellipse key={i} cx={pos[i * 4]} cy={pos[i * 4 + 1]}
      rx={rad[i * 2]} ry={rad[i * 2 + 1]} fill="currentColor"
      transform={`rotate(${Math.atan2(pos[i * 4 + 3], pos[i * 4 + 2]) * 180 / Math.PI} ${pos[i * 4]} ${pos[i * 4 + 1]})`} />)}
  </svg>;
}

export default MetaballLoader;
