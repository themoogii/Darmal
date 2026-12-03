// Metaball Loader by Louis Studios, adapted for Darmal.
// https://studios.lou15.com/?ref=21st-code
const LOOP = 12, LAPS = 2.5, CROWD = .12, CROWD_LAPS = .5, CROWD_AT = -1.96;
const TAU = Math.PI * 2;
const RING = {x: .0115, y: -.0004, a: .9542, b: .5154, tilt: -.7719};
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
function pathSpeed(th: number) {return Math.hypot(RING.a * Math.sin(th), RING.b * Math.cos(th)) / RMS;}
type Wave = {m: number; c: number; k: number; p: number};
function wave(at0: number, mean: number, amp: number, k: number, flip: boolean): Wave {
  const c = Math.max(amp, Math.abs(at0 - mean) * 1.05);
  const s = Math.asin(Math.max(-1, Math.min(1, (at0 - mean) / c)));
  return {m: mean, c, k, p: flip ? Math.PI - s : s};
}
const waveAt = (w: Wave, ph: number) => w.m + w.c * Math.sin(w.k * ph + w.p);
function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const BEADS = (() => {
  const r = rng(7);
  return Array.from({length: METABALL_COUNT}, (_, i) => {
    const [th, rho, size, aspect, turn, neck] = START.slice(i * 6, i * 6 + 6);
    const drift = [1, 2, 3].map((k) => ({a: (.01 + r() * .02) / k, k, p: r() * TAU}));
    let u = th;
    for (let n = 0; n < 24; n++) u -= (u + CROWD * Math.sin(u - CROWD_AT) - th) / (1 + CROWD * Math.cos(u - CROWD_AT));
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
export function solveBeads(t: number, pos: Float32Array, rad: Float32Array, neck?: Float32Array) {
  const ph = TAU * (((t % LOOP) + LOOP) % LOOP) / LOOP;
  const ct = Math.cos(RING.tilt + ph / 2), st = Math.sin(RING.tilt + ph / 2);
  for (let i = 0; i < METABALL_COUNT; i++) {
    const b = BEADS[i];
    let u = b.th + LAPS * ph;
    for (const d of b.drift) u += d.a * (Math.sin(d.k * ph + d.p) - Math.sin(d.p));
    TH[i] = u + CROWD * Math.sin(u - CROWD_AT - CROWD_LAPS * ph);
    SIZE[i] = b.base * waveAt(b.breath, ph);
    ASP[i] = Math.max(1, waveAt(b.aspect, ph));
    TURN[i] = waveAt(b.turn, ph);
    RHO[i] = waveAt(b.rho, ph);
  }
  for (let pass = 0; pass < 4; pass++) for (let n = 0; n < METABALL_COUNT; n++) {
    const i = ORDER[n], j = ORDER[(n + 1) % METABALL_COUNT];
    const wrap = n === METABALL_COUNT - 1 ? TAU : 0;
    const tj = TH[j] + wrap + Math.round((TH[i] - TH[j] - wrap) / TAU) * TAU;
    const dx = (RING.a + RHO[j]) * Math.cos(tj) - (RING.a + RHO[i]) * Math.cos(TH[i]);
    const dy = (RING.b + RHO[j]) * Math.sin(tj) - (RING.b + RHO[i]) * Math.sin(TH[i]);
    const reach = (k: number, th: number) => SIZE[k] * pathSpeed(th) ** SWELL /
      Math.hypot(Math.cos(TURN[k]) / Math.sqrt(ASP[k]), Math.sin(TURN[k]) * Math.sqrt(ASP[k]));
    const deficit = reach(i, TH[i]) + reach(j, tj) - .04 - Math.hypot(dx, dy);
    if (deficit <= -.04) continue;
    const push = deficit >= .04 ? deficit : (deficit + .04) ** 2 / .16;
    const dth = push / (RMS * pathSpeed((TH[i] + tj) / 2)) / 2;
    TH[i] -= dth; TH[j] += dth;
  }
  for (let i = 0; i < METABALL_COUNT; i++) {
    const th = TH[i], lx = (RING.a + RHO[i]) * Math.cos(th), ly = (RING.b + RHO[i]) * Math.sin(th);
    const tx = -RING.a * Math.sin(th), ty = RING.b * Math.cos(th);
    const size = SIZE[i] * pathSpeed(th) ** SWELL;
    const ang = Math.atan2(st * tx + ct * ty, ct * tx - st * ty) + TURN[i];
    pos.set([RING.x + ct * lx - st * ly, RING.y + st * lx + ct * ly, Math.cos(ang), Math.sin(ang)], i * 4);
    rad.set([size * Math.sqrt(ASP[i]), size / Math.sqrt(ASP[i])], i * 2);
    if (neck) neck[i] = waveAt(BEADS[i].neck, ph);
  }
}

export const METABALL_VERTEX = `attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;
export const metaballFragment = (derivatives: boolean) => `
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
