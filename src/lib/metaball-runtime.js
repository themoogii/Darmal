// Metaball Loader by Louis Studios, adapted for Darmal.
// https://studios.lou15.com/?ref=21st-code
// Keep this module as standalone JavaScript with no imports: the document also
// serves it directly via Vite's ?url, independently of the React application.
const LOOP = 12, LAPS = 2.5, CROWD = .12, CROWD_LAPS = .5, CROWD_AT = -1.96;
const TAU = Math.PI * 2;
const RING = { x: .0115, y: -.0004, a: .9542, b: .5154, tilt: -.7719 };
const RMS = Math.sqrt((RING.a ** 2 + RING.b ** 2) / 2);
const SWELL = .57;
export const METABALL_VIEW = 1.25;
const START = [
    -2.8303, -.0083, .2219, 1.0739, -.3467, .14,
    -2.0853, .0182, .2663, 1.1087, .0849, .1417,
    -1.3366, -.0178, .2831, 1.0344, .3093, .2817,
    -.5366, .0082, .2022, 1.2797, .9439, .1433,
    .3029, -.001, .1912, 1.436, -.4578, .135,
    1.0609, -.0002, .2401, 1.1389, -.3306, .1183,
    1.7501, -.002, .2661, 1.1877, .0899, .1317,
    2.5108, .0052, .242, 1.1876, .0444, .1383,
];
export const METABALL_COUNT = START.length / 6;
function pathSpeed(th) { return Math.hypot(RING.a * Math.sin(th), RING.b * Math.cos(th)) / RMS; }
function wave(at0, mean, amp, k, flip) {
    const c = Math.max(amp, Math.abs(at0 - mean) * 1.05);
    const s = Math.asin(Math.max(-1, Math.min(1, (at0 - mean) / c)));
    return { m: mean, c, k, p: flip ? Math.PI - s : s };
}
const waveAt = (w, ph) => w.m + w.c * Math.sin(w.k * ph + w.p);
function rng(seed) {
    return () => {
        seed = (seed + 0x6d2b79f5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}
const BEADS = (() => {
    const r = rng(7);
    return Array.from({ length: METABALL_COUNT }, (_, i) => {
        const [th, rho, size, aspect, turn, neck] = START.slice(i * 6, i * 6 + 6);
        const drift = [1, 2, 3].map((k) => ({ a: (.01 + r() * .02) / k, k, p: r() * TAU }));
        let u = th;
        for (let n = 0; n < 24; n++)
            u -= (u + CROWD * Math.sin(u - CROWD_AT) - th) / (1 + CROWD * Math.cos(u - CROWD_AT));
        return {
            th: u, base: size / pathSpeed(th) ** SWELL, drift,
            rho: wave(rho, 0, .012, 1 + Math.floor(r() * 2), r() < .5),
            breath: wave(1, 1, .05, 1 + Math.floor(r() * 3), r() < .5),
            aspect: wave(aspect, Math.max(1.08, (aspect + 1.02) / 2), .06, 1 + Math.floor(r() * 2), r() < .5),
            turn: wave(turn, 0, .15, 1, r() < .5),
            neck: wave(neck, Math.max(.15, (neck + .12) / 2), .035, 1 + Math.floor(r() * 3), r() < .5),
        };
    });
})();
const ORDER = BEADS.map((b, i) => [b.th, i]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
const TH = new Float64Array(METABALL_COUNT), SIZE = new Float64Array(METABALL_COUNT);
const ASP = new Float64Array(METABALL_COUNT), TURN = new Float64Array(METABALL_COUNT), RHO = new Float64Array(METABALL_COUNT);
/** Whole deterministic 12-second loop, shared by the shader and SVG fallback. */
export function solveBeads(t, pos, rad, neck) {
    const ph = TAU * (((t % LOOP) + LOOP) % LOOP) / LOOP;
    const ct = Math.cos(RING.tilt + ph / 2), st = Math.sin(RING.tilt + ph / 2);
    for (let i = 0; i < METABALL_COUNT; i++) {
        const b = BEADS[i];
        let u = b.th + LAPS * ph;
        for (const d of b.drift)
            u += d.a * (Math.sin(d.k * ph + d.p) - Math.sin(d.p));
        TH[i] = u + CROWD * Math.sin(u - CROWD_AT - CROWD_LAPS * ph);
        SIZE[i] = b.base * waveAt(b.breath, ph);
        ASP[i] = Math.max(1, waveAt(b.aspect, ph));
        TURN[i] = waveAt(b.turn, ph);
        RHO[i] = waveAt(b.rho, ph);
    }
    for (let pass = 0; pass < 4; pass++)
        for (let n = 0; n < METABALL_COUNT; n++) {
            const i = ORDER[n], j = ORDER[(n + 1) % METABALL_COUNT];
            const wrap = n === METABALL_COUNT - 1 ? TAU : 0;
            const tj = TH[j] + wrap + Math.round((TH[i] - TH[j] - wrap) / TAU) * TAU;
            const dx = (RING.a + RHO[j]) * Math.cos(tj) - (RING.a + RHO[i]) * Math.cos(TH[i]);
            const dy = (RING.b + RHO[j]) * Math.sin(tj) - (RING.b + RHO[i]) * Math.sin(TH[i]);
            const reach = (k, th) => SIZE[k] * pathSpeed(th) ** SWELL /
                Math.hypot(Math.cos(TURN[k]) / Math.sqrt(ASP[k]), Math.sin(TURN[k]) * Math.sqrt(ASP[k]));
            const deficit = reach(i, TH[i]) + reach(j, tj) - .04 - Math.hypot(dx, dy);
            if (deficit <= -.04)
                continue;
            const push = deficit >= .04 ? deficit : (deficit + .04) ** 2 / .16;
            const dth = push / (RMS * pathSpeed((TH[i] + tj) / 2)) / 2;
            TH[i] -= dth;
            TH[j] += dth;
        }
    for (let i = 0; i < METABALL_COUNT; i++) {
        const th = TH[i], lx = (RING.a + RHO[i]) * Math.cos(th), ly = (RING.b + RHO[i]) * Math.sin(th);
        const tx = -RING.a * Math.sin(th), ty = RING.b * Math.cos(th);
        const size = SIZE[i] * pathSpeed(th) ** SWELL;
        const ang = Math.atan2(st * tx + ct * ty, ct * tx - st * ty) + TURN[i];
        pos.set([RING.x + ct * lx - st * ly, RING.y + st * lx + ct * ly, Math.cos(ang), Math.sin(ang)], i * 4);
        rad.set([size * Math.sqrt(ASP[i]), size / Math.sqrt(ASP[i])], i * 2);
        if (neck)
            neck[i] = waveAt(BEADS[i].neck, ph);
    }
}
export const METABALL_VERTEX = `attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;
export const metaballFragment = (derivatives) => `
${derivatives ? "#extension GL_OES_standard_derivatives : enable" : ""}
precision highp float;
uniform vec2 uRes;
uniform vec4 uBead[${METABALL_COUNT}];
uniform vec2 uAxis[${METABALL_COUNT}];
uniform float uNeck[${METABALL_COUNT}];
uniform vec4 uColor;
float ellipse(vec2 p, vec4 b, vec2 r) {
  vec2 d = p - b.xy;
  vec2 q = vec2(b.z * d.x + b.w * d.y, -b.w * d.x + b.z * d.y);
  float k0 = length(q / r), k1 = length(q / (r * r));
  return k0 * (k0 - 1.0) / max(k1, 1e-5);
}
float smin(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * k * 0.25;
}
void main() {
  float unit = ${METABALL_VIEW.toFixed(4)} / (0.5 * uRes.y);
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) * unit;
  p.y = -p.y;
  float d = ellipse(p, uBead[0], uAxis[0]);
  for (int i = 1; i < ${METABALL_COUNT}; i++) d = smin(d, ellipse(p, uBead[i], uAxis[i]), uNeck[i]);
  ${derivatives ? "float w = max(length(vec2(dFdx(d), dFdy(d))), 1e-6);" : "float w = unit;"}
  float a = clamp(0.5 - d / w, 0.0, 1.0);
  gl_FragColor = vec4(uColor.rgb, 1.0) * (uColor.a * a);
}`;
const N = METABALL_COUNT;
function colorReader() {
    let last = "";
    let rgba = [0, 0, 0, 1];
    let ctx = null;
    return (css) => {
        if (last === css)
            return rgba;
        last = css;
        if (!ctx) {
            const canvas = document.createElement("canvas");
            canvas.width = canvas.height = 1;
            ctx = canvas.getContext("2d", { willReadFrequently: true });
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
function createRenderer(canvas, root) {
    const gl = canvas.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: false });
    if (!gl)
        return null;
    const shaders = [];
    const program = gl.createProgram();
    const buffer = gl.createBuffer();
    const dispose = () => {
        for (const shader of shaders)
            gl.deleteShader(shader);
        gl.deleteProgram(program);
        gl.deleteBuffer(buffer);
    };
    const compile = (type, source) => {
        const shader = gl.createShader(type);
        if (!shader)
            return null;
        shaders.push(shader);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null;
    };
    const vs = compile(gl.VERTEX_SHADER, METABALL_VERTEX);
    const fs = compile(gl.FRAGMENT_SHADER, metaballFragment(Boolean(gl.getExtension("OES_standard_derivatives"))));
    if (!program || !buffer || !vs || !fs) {
        dispose();
        return null;
    }
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        dispose();
        return null;
    }
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(program, "aPos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const uRes = gl.getUniformLocation(program, "uRes"), uBead = gl.getUniformLocation(program, "uBead[0]");
    const uAxis = gl.getUniformLocation(program, "uAxis[0]"), uNeck = gl.getUniformLocation(program, "uNeck[0]");
    const uColor = gl.getUniformLocation(program, "uColor");
    const pos = new Float32Array(N * 4), rad = new Float32Array(N * 2), neck = new Float32Array(N);
    const readColor = colorReader();
    return {
        draw(t) {
            const box = root.getBoundingClientRect();
            const px = Math.max(1, Math.round(Math.min(box.width, box.height) * Math.min(window.devicePixelRatio || 1, 2)));
            if (canvas.width !== px || canvas.height !== px) {
                canvas.width = canvas.height = px;
                gl.viewport(0, 0, px, px);
            }
            solveBeads(t, pos, rad, neck);
            const [r, g, b, a] = readColor(getComputedStyle(root).color);
            gl.clearColor(0, 0, 0, 0);
            gl.clear(gl.COLOR_BUFFER_BIT);
            gl.uniform2f(uRes, px, px);
            gl.uniform4fv(uBead, pos);
            gl.uniform2fv(uAxis, rad);
            gl.uniform1fv(uNeck, neck);
            gl.uniform4f(uColor, r, g, b, a);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
        },
        dispose,
        release: () => gl.getExtension("WEBGL_lose_context")?.loseContext(),
    };
}

/** No React dependency: this module is also loaded directly by the document head.
 * Vite may load that asset and the application bundle separately. Sharing one
 * registry avoids duplicate WebGL contexts and preserves time across hydration.
 */
export function bootstrapMetaballs() {
    if (typeof document === "undefined") return;
    const key = Symbol.for("darmal.metaball-runtime");
    if (globalThis[key]) { globalThis[key].scan(); return; }
    const roots = new Map();
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const forced = window.matchMedia("(forced-colors: active)");

    function mount(root) {
        const canvas = root.querySelector("canvas");
        if (!canvas) return;
        let renderer = null, attempted = false, visible = !window.IntersectionObserver;
        let raf = 0, elapsed = 0, last = null, disposed = false;
        const rate = () => Math.max(0, Number(root.dataset.speed ?? 1) || 0);
        const moving = () => !reduce.matches && !forced.matches && rate() > 0;
        const running = () => moving() && visible && !document.hidden;
        const stop = () => { cancelAnimationFrame(raf); raf = 0; last = null; };
        function frame(now) {
            raf = 0;
            if (disposed || !root.isConnected || !running() || !renderer) return;
            if (last !== null) elapsed += (now - last) / 1000 * rate();
            last = now;
            renderer.draw(elapsed);
            raf = requestAnimationFrame(frame);
        }
        function sync() {
            if (disposed) return;
            root.dataset.running = String(running());
            if (!attempted && running()) {
                attempted = true;
                try { renderer = createRenderer(canvas, root); } catch { renderer = null; }
                // Draw before hiding the SVG, so there is no empty canvas frame.
                renderer?.draw(elapsed);
            }
            root.dataset.renderer = renderer && moving() ? "webgl" : "svg";
            if (renderer && running()) { if (!raf) raf = requestAnimationFrame(frame); }
            else stop();
        }
        const io = window.IntersectionObserver ? new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting; sync();
        }) : null;
        io?.observe(root);
        const lost = event => {
            event.preventDefault(); stop(); renderer?.dispose(); renderer = null; attempted = true; sync();
        };
        const restored = () => { attempted = false; sync(); };
        canvas.addEventListener("webglcontextlost", lost);
        canvas.addEventListener("webglcontextrestored", restored);
        roots.set(root, {
            canvas,
            sync,
            dispose() {
                disposed = true; stop(); io?.disconnect();
                canvas.removeEventListener("webglcontextlost", lost);
                canvas.removeEventListener("webglcontextrestored", restored);
                renderer?.dispose(); renderer?.release();
            },
        });
        sync();
    }
    function scan() {
        for (const [root, controller] of roots) {
            if (!root.isConnected || root.querySelector("canvas") !== controller.canvas) {
                controller.dispose(); roots.delete(root);
            }
        }
        for (const root of document.querySelectorAll(".metaball-loader")) {
            if (!roots.has(root)) mount(root);
        }
    }
    const sync = () => { for (const controller of roots.values()) controller.sync(); };
    // Only speed changes need synchronization; our own data attributes must not
    // retrigger the observer or it would keep scheduling itself indefinitely.
    const observer = new MutationObserver(records => {
        if (records.some(record => record.type === "childList")) scan();
        if (records.some(record => record.type === "attributes")) sync();
    });
    observer.observe(document.documentElement, {subtree: true, childList: true, attributes: true, attributeFilter: ["data-speed"]});
    reduce.addEventListener("change", sync); forced.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    globalThis[key] = {scan};
    scan();
}

bootstrapMetaballs();
