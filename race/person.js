// The human under the suit: a real body model (MakeHuman, CC0), smoothed, dressed and groomed here.
// person.bin is made by brand/person/build_person.py. Local space: feet at y = 0, facing +Z, his left is +X.
import * as THREE from "three";
import { tex } from "./decals.js";
const V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
let D = null, seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
export const joints = () => D.joints;
export async function loadPerson(url = "/person.bin") {
  const r = await fetch(url); if (!r.ok) throw new Error(`person.bin: ${r.status}`);
  const buf = await r.arrayBuffer(), n = new DataView(buf).getUint32(0, true), meta = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), T = { pos: Int16Array, u2: Uint16Array, u1: Uint8Array };
  D = { joints: Object.fromEntries(Object.entries(meta.joints).map(([k, v]) => [k, V(...v)])), eyeR: meta.eyeR };
  for (const [k, [t, o, c]] of Object.entries(meta.parts)) { const a = new T[t](buf, 4 + n + o, c); D[k] = t === "pos" ? Float32Array.from(a, (x) => x / 20000) : a; }
}

/** One round of Catmull-Clark smoothing. `ex` holds extra per-point values, `w` of them each. */
function subdivide(P, F, ex = null, w = 0) {
  const n = P.length / 3, nf = F.length / 4, edges = new Map(), E = [], fe = new Uint32Array(nf * 4), st = 3 + w, A = new Float32Array(n * st);
  for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) A[i * st + k] = P[i * 3 + k]; for (let k = 0; k < w; k++) A[i * st + 3 + k] = ex[i * w + k]; }
  for (let f = 0; f < nf; f++) for (let k = 0; k < 4; k++) { const a = F[f * 4 + k], b = F[f * 4 + ((k + 1) % 4)], id = a < b ? a * 65536 + b : b * 65536 + a; let e = edges.get(id); if (e === undefined) { edges.set(id, (e = E.length)); E.push([a, b, f, -1]); } else E[e][3] = f; fe[f * 4 + k] = e; }
  const ne = E.length, R = new Float32Array((n + ne + nf) * st), oe = n, of = n + ne;
  for (let f = 0; f < nf; f++) for (let c = 0; c < st; c++) R[(of + f) * st + c] = (A[F[f * 4] * st + c] + A[F[f * 4 + 1] * st + c] + A[F[f * 4 + 2] * st + c] + A[F[f * 4 + 3] * st + c]) / 4;
  const val = new Uint16Array(n), Q = new Float32Array(n * 3), M = new Float32Array(n * 3), rim = new Uint8Array(n), B = new Float32Array(n * 3);
  E.forEach(([a, b, f, g], e) => { for (let c = 0; c < st; c++) { const m = (A[a * st + c] + A[b * st + c]) / 2; R[(oe + e) * st + c] = g < 0 || c > 2 ? m : m / 2 + (R[(of + f) * st + c] + R[(of + g) * st + c]) / 4; if (c < 3) { M[a * 3 + c] += m; M[b * 3 + c] += m; if (g < 0) { B[a * 3 + c] += m; B[b * 3 + c] += m; } } } val[a]++; val[b]++; if (g < 0) { rim[a]++; rim[b]++; } });
  for (let f = 0; f < nf; f++) for (let k = 0; k < 4; k++) for (let c = 0; c < 3; c++) Q[F[f * 4 + k] * 3 + c] += R[(of + f) * st + c];
  for (let i = 0; i < n; i++) for (let c = 0; c < st; c++) { const p = A[i * st + c], v = val[i]; R[i * st + c] = c > 2 ? p : rim[i] ? (rim[i] === 2 ? p / 2 + B[i * 3 + c] / 4 : p) : (Q[i * 3 + c] / v + (2 * M[i * 3 + c]) / v + (v - 3) * p) / v; }
  const G = new Uint32Array(nf * 16); for (let f = 0; f < nf; f++) for (let k = 0; k < 4; k++) G.set([F[f * 4 + k], oe + fe[f * 4 + k], of + f, oe + fe[f * 4 + ((k + 3) % 4)]], (f * 4 + k) * 4);
  const N = n + ne + nf, p2 = new Float32Array(N * 3), x2 = new Float32Array(N * w); for (let i = 0; i < N; i++) { for (let k = 0; k < 3; k++) p2[i * 3 + k] = R[i * st + k]; for (let k = 0; k < w; k++) x2[i * w + k] = R[i * st + 3 + k]; }
  return { P: p2, F: G, ex: x2 };
}
function mesh(P, F, flip = false) { const g = new THREE.BufferGeometry(), I = new Uint32Array((F.length / 4) * 6); for (let f = 0; f < F.length / 4; f++) { const [a, b, c, d] = [0, 1, 2, 3].map((k) => F[f * 4 + (flip ? 3 - k : k)]); I.set([a, b, c, a, c, d], f * 6); } g.setAttribute("position", new THREE.BufferAttribute(P, 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeVertexNormals(); return g; }

export const NOISE = `float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec3 bumped(vec3 n,vec3 p,float h){vec3 a=dFdx(p),b=dFdy(p),r1=cross(b,n),r2=cross(n,a);float d=dot(a,r1);vec3 q=abs(d)*n-sign(d)*(dFdx(h)*r1+dFdy(h)*r2);float l=length(q);return l>1e-12?q/l:n;}`;
/** Add colour, relief and glow (Fresnel rim, light through skin) to a material from the resting shape, so patterns stay put when he moves. */
function painted(m, key, color, relief, glow = "") {
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec3 rest; attribute vec3 mask; varying vec3 vRest, vMask;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvRest = rest; vMask = mask;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vRest, vMask;\n${NOISE}`).replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>\n{ vec3 r = vRest; float x = abs(r.x), rim = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.5); ${glow} }`).replace("#include <color_fragment>", `#include <color_fragment>\n{ vec3 r = vRest; float x = abs(r.x); ${color} }`).replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\n{ vec3 r = vRest; float x = abs(r.x), h = 0.0; ${relief} normal = bumped(normal, -vViewPosition, h); }`);
  };
  m.customProgramCacheKey = () => key; return m;
}

// Where hair grows, in head space (metres). Each returns 0..1.
const MOUTH = -0.0838, lips = (x) => MOUTH + 5.6 * x * x; // the line where the lips meet, lifted at the corners by the smile
function beardAt(x, y, z) { // a thin moustache and a small chin beard that do not join, with light stubble along the jaw
  x = Math.abs(x); const front = ss(0.045, 0.07, z), v = y - lips(x), tash = ss(0.0075, 0.0095, v) * (1 - ss(0.0135, 0.018, v)) * (1 - ss(0.027, 0.036, x)) * mix(0.45, 1, ss(0.0, 0.005, x)), soul = (1 - ss(0.004, 0.009, x)) * ss(-0.112, -0.107, y) * (1 - ss(-0.101, -0.097, y)) * 0.7, chin = (1 - ss(-0.116, -0.106, y)) * (1 - ss(0.014, 0.03, x)) * ss(-0.15, -0.134, y) * 0.8;
  const line = mix(-0.116, -0.04, ss(0.09, 0.016, z)), jaw = ss(line - 0.026, line - 0.01, y) * (1 - ss(line - 0.006, line + 0.012, y)) * ss(0.02, 0.04, x) * ss(0.012, 0.026, z);
  return { full: Math.max(tash, soul, chin) * front, jaw };
}
function scalpAt(x, y, z) { x = Math.abs(x); const front = 0.064 - 7 * x * x, temple = mix(front, 0.016, ss(0.064, 0.034, z)), line = z > 0.034 ? temple : mix(-0.02, 0.016, ss(-0.01, 0.034, z)), neck = mix(line, -0.06, ss(0.0, -0.05, z)), burn = z > 0.004 && z < 0.028 && x > 0.06 ? ss(-0.036, -0.016, y) : 0; return Math.max(burn, ss(neck - 0.004, neck + (z > 0.03 ? 0.006 : 0.016), y)); }
const topAt = (x, y, z) => ss(0.03, 0.052, y - 1.2 * x * x + 0.12 * Math.min(0, z + 0.02)) * scalpAt(x, y, z);

let H = null; // head surface: geometry, a sampler and a radius table for combing hair over it
const C = V(0, 0.018, 0.006), TA = 96, TB = 64;
function head(light) {
  if (H) return H; const s = subdivide(D.headP, D.headF), g = mesh(s.P, s.F), P = s.P, n = P.length / 3, mask = new Float32Array(n * 3), idx = new Uint8Array(n * 4), wt = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], b = beardAt(x, y, z), k = ss(-0.165, -0.105, y + 0.4 * Math.max(0, z - 0.03)); mask.set([Math.max(b.full * 0.6, b.jaw * 0.2), scalpAt(x, y, z), 0], i * 3); idx.set([0, 1, 0, 0], i * 4); wt.set([1 - k, k, 0, 0], i * 4); }
  g.setAttribute("rest", g.attributes.position); g.setAttribute("mask", new THREE.BufferAttribute(mask, 3)); g.setAttribute("skinIndex", new THREE.BufferAttribute(idx, 4)); g.setAttribute("skinWeight", new THREE.BufferAttribute(wt, 4));
  const I = g.index.array, N = g.attributes.normal.array, tri = [], area = [], a = V(), b = V(), c = V(); for (let i = 0; i < I.length; i += 3) { a.fromArray(P, I[i] * 3); b.fromArray(P, I[i + 1] * 3); c.fromArray(P, I[i + 2] * 3); area.push(b.sub(a).cross(c.sub(a)).length() / 2); tri.push(i); }
  const R = new Float32Array(TA * TB); for (let i = 0; i < n; i++) { a.fromArray(P, i * 3).sub(C); const r = a.length(), u = Math.floor(((Math.atan2(a.x, a.z) / Math.PI + 1) / 2) * TA) % TA, v = Math.min(TB - 1, Math.floor((Math.acos(clamp(a.y / r, -1, 1)) / Math.PI) * TB)); R[v * TA + u] = Math.max(R[v * TA + u], r); }
  for (let q = 0; q < 12; q++) for (let i = 0; i < TA * TB; i++) if (!R[i]) { const u = i % TA, v = (i / TA) | 0, l = [R[v * TA + ((u + 1) % TA)], R[v * TA + ((u + TA - 1) % TA)], R[Math.min(TB - 1, v + 1) * TA + u], R[Math.max(0, v - 1) * TA + u]].filter(Boolean); if (l.length) R[i] = l.reduce((x, y) => x + y) / l.length; }
  const radius = (d) => { const u = ((Math.atan2(d.x, d.z) / Math.PI + 1) / 2) * TA - 0.5, v = clamp((Math.acos(clamp(d.y, -1, 1)) / Math.PI) * TB - 0.5, 0, TB - 1.001), u0 = Math.floor(u), v0 = Math.floor(v), f = u - u0, h = v - v0, q = (i, j) => R[j * TA + ((i + TA) % TA)]; return mix(mix(q(u0, v0), q(u0 + 1, v0), f), mix(q(u0, v0 + 1), q(u0 + 1, v0 + 1), f), h); };
  /** Scatter up to n roots where `density(x, y, z)` says hair grows. */
  const roots = (count, density) => { const cdf = [], out = []; let sum = 0; tri.forEach((i, t) => { let d = 0; for (let k = 0; k < 3; k++) { const j = I[i + k] * 3; d += density(P[j], P[j + 1], P[j + 2]) / 3; } sum += d * area[t]; cdf.push(sum); }); for (let q = 0; q < count; q++) { const r = rnd() * sum; let lo = 0, hi = cdf.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; cdf[m] < r ? (lo = m + 1) : (hi = m); } const i = tri[lo]; let u = rnd(), v = rnd(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const w = 1 - u - v, at = (A) => V(0, 0, 0).addScaledVector(V().fromArray(A, I[i] * 3), w).addScaledVector(V().fromArray(A, I[i + 1] * 3), u).addScaledVector(V().fromArray(A, I[i + 2] * 3), v); out.push({ p: at(P), n: at(N).normalize() }); } return out; };
  return (H = { g, radius, roots });
}

/** Collects thin tapered ribbons, one per hair. */
function strands() {
  const P = [], N = [], K = [], I = []; const side = V(), t = V();
  return { add(pts, up, w, tone) { const b = P.length / 3, m = pts.length - 1; pts.forEach((p, i) => { t.copy(pts[Math.min(m, i + 1)]).sub(pts[Math.max(0, i - 1)]); side.crossVectors(t, up).normalize(); const f = i / m, h = w * (1 - f ** 2.2 * 0.88), c = tone * mix(0.45, 1.15, f ** 0.7); for (const s of [-1, 1]) { P.push(p.x + side.x * h * s, p.y + side.y * h * s, p.z + side.z * h * s); N.push(up.x + side.x * s * 0.55, up.y + side.y * s * 0.55, up.z + side.z * s * 0.55); K.push(c, c, c); } if (i < m) { const q = b + i * 2; I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }); },
    build() { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); return g; } };
}
function groom(light) {
  const h = head(), k = light ? 0.8 : 1, fat = light ? 1.2 : 1, top = strands(), short = strands(), jit = (a) => (rnd() - 0.5) * a;
  // Top: thick and tousled. Hairs belong to locks; each lock runs out from the crown in loose waves, and the front ones drop over the forehead.
  const crown = V(-0.018, 0.1, -0.045).normalize(), locks = h.roots(light ? 230 : 300, topAt).map(({ p }) => {
    const d = p.clone().sub(C), base = d.length(); d.normalize(); const front = ss(0.015, 0.075, p.z), side = ss(0.035, 0.07, Math.abs(p.x)), M = light ? 7 : 9, len = mix(mix(0.054, 0.053, front), 0.034, side) * (0.8 + rnd() * 0.45), lift = mix(mix(0.026, 0.038, front), 0.009, side) * (0.75 + rnd() * 0.5), turn = jit(1.5), wave = 0.0075 * (0.6 + rnd() * 0.8) * (1 - 0.4 * side), beat = 8.5 + rnd() * 4, start = rnd() * 6.28;
    const flow = d.clone().sub(crown); flow.addScaledVector(d, -flow.dot(d)).normalize(); flow.add(V(1.05 * front, 0.1 * front, 0.1 * front)).applyAxisAngle(d, turn); const c = d.clone(), pts = [];
    for (let i = 0; i <= M; i++) { const f = i / M, T = flow.clone().addScaledVector(c, -flow.dot(c)).normalize(), across = T.clone().cross(c), up = lift * Math.sin(Math.min(1, 0.12 + f * 1.15) * Math.PI * 0.72) * (1 - 0.3 * f * f) + 0.006 * Math.cos(start + beat * f) * f * (1 - 0.6 * side); if (i) c.addScaledVector(T, len / M / base).normalize(); pts.push(C.clone().addScaledVector(c, h.radius(c) + Math.max(0.0015, up)).addScaledVector(across, wave * Math.sin(start + beat * f) * ss(0, 0.35, f))); }
    return { p, pts, tone: 0.8 + rnd() * 0.4 }; });
  for (const { p, n } of h.roots(11500 * k, topAt)) {
    let own = locks[0], best = 1; for (const l of locks) { const q = l.p.distanceToSquared(p) * (1 + 0.0); if (q < best) { best = q; own = l; } } const off = p.clone().sub(own.p), pinch = 0.3 + rnd() * 0.4, stray = rnd() < 0.06 ? 0.012 : 0.0045, drift = V(jit(stray), jit(stray), jit(stray)), size = 0.86 + rnd() * 0.2;
    const pts = own.pts.map((q, i) => { const f = i / (own.pts.length - 1), at = own.pts[0].clone().lerp(q, 1).sub(own.pts[0]).multiplyScalar(size); return p.clone().addScaledVector(n, -0.001 * (1 - f)).add(at).addScaledVector(off, -pinch * ss(0.1, 1, f)).addScaledVector(drift, f); });
    top.add(pts, p.clone().sub(C).normalize().add(V(0, 0.2, 0)).normalize(), 0.00066 * fat * (0.8 + rnd() * 0.5), own.tone * (0.85 + rnd() * 0.3));
  }
  const fuzz = (count, density, dir, len, w, tone = 1, flat = 0.75) => { for (const { p, n } of h.roots(count * k, density)) { const f = dir(p); f.addScaledVector(n, -f.dot(n)).normalize(); f.x += jit(0.5); f.y += jit(0.5); f.z += jit(0.5); const l = len(p) * (0.7 + rnd() * 0.6), a = p.clone().addScaledVector(n, l * (1 - flat) * 0.75).addScaledVector(f, l * 0.5), b = p.clone().addScaledVector(n, l * (1 - flat)).addScaledVector(f, l); short.add([p.clone().addScaledVector(n, -0.0004), a, b], n, w * fat, tone * (0.8 + rnd() * 0.4)); } };
  { const at = C.clone().addScaledVector(crown, h.radius(crown)); fuzz(2600, (x, y, z) => (y > 0.03 ? 1 - ss(0.016, 0.036, Math.hypot(x - at.x, y - at.y, z - at.z)) : 0), () => V(0.7, 0, -0.7), () => 0.017, 0.0005, 0.9, 0.62); } // cover the crown, where the locks part
  fuzz(17000, (x, y, z) => scalpAt(x, y, z) * (0.6 + 0.4 * ss(-0.02, 0.03, y)) * (1 - 0.75 * topAt(x, y, z)), (p) => V(0, -0.8, -0.6), (p) => mix(0.005, 0.017, ss(-0.03, 0.045, p.y)), 0.00032, 1, 0.68);
  fuzz(5200, (x, y, z) => beardAt(x, y, z).full, (p) => V(p.x * (p.y > -0.09 ? 40 : 8), -1, 0.1), (p) => (p.y < -0.1 ? 0.004 : 0.0042), 0.00017, 1, 0.9);
  fuzz(1500, (x, y, z) => beardAt(x, y, z).jaw, (p) => V(0, -0.8, 0.5), () => 0.0022, 0.00015, 1, 0.8);
  // Brows, hair by hair along an arch
  const browY = (x) => 0.0072 + 0.0034 * ss(0.012, 0.038, x) - 0.0056 * ss(0.036, 0.058, x), brow = (x, y, z) => { x = Math.abs(x); const half = mix(0.003, 0.0012, ss(0.03, 0.057, x)); return z > 0.06 ? ss(0.0105, 0.0145, x) * (1 - ss(0.054, 0.059, x)) * (1 - ss(half * 0.75, half * 1.3, Math.abs(y - browY(x)))) : 0; };
  fuzz(1900, brow, (p) => { const x = Math.abs(p.x); return V(Math.sign(p.x), mix(0.9, -0.35, ss(0.014, 0.05, x)), 0); }, () => 0.0058, 0.00024, 1, 0.9);
  for (let i = 0; i < D.lash.length; i += 12) { const q = [0, 3, 6, 9].map((o) => V().fromArray(D.lash, i + o)); for (let j = 0; j < 3; j++) { const u = (j + rnd()) / 3, a = q[0].clone().lerp(q[1], u), b = q[2].clone().lerp(q[3], u); short.add([a, a.clone().lerp(b, 0.55), b], V(0, 0.3, 1).normalize(), 0.00022, 0.5); } }
  return { top: top.build(), short: short.build() };
}
function iris() { return tex(1024, 512, (c, w, h) => { // v = 0 at the pupil
    const at = (a) => (a / Math.PI) * h; c.fillStyle = "#ddd3ca"; c.fillRect(0, 0, w, h); let g = c.createLinearGradient(0, at(0.4), 0, at(1.25)); g.addColorStop(0, "#e9e4de"); g.addColorStop(0.5, "#dfd2ca"); g.addColorStop(1, "#b98a7c"); c.fillStyle = g; c.fillRect(0, 0, w, at(1.25)); g = c.createLinearGradient(0, at(0.13), 0, at(0.445)); g.addColorStop(0, "#1c0d06"); g.addColorStop(0.35, "#4a2812"); g.addColorStop(0.75, "#3a1e0e"); g.addColorStop(0.92, "#140a06"); g.addColorStop(1, "rgba(60,40,32,0)"); c.fillStyle = g; c.fillRect(0, 0, w, at(0.445)); for (let i = 0; i < 260; i++) { c.strokeStyle = `rgba(${rnd() > 0.5 ? "150,92,44" : "18,8,4"},${rnd() * 0.32})`; c.lineWidth = 1 + rnd() * 2; const x = rnd() * w; c.beginPath(); c.moveTo(x, at(0.17)); c.lineTo(x + jitter(8), at(0.3 + rnd() * 0.1)); c.stroke(); } c.fillStyle = "#050303"; c.fillRect(0, 0, w, at(0.165)); }); }
const jitter = (a) => (rnd() - 0.5) * a;

export const skinPaint = (m) => painted(m, "skin", `
    float lv = r.y - (${MOUTH} + 5.6 * x * x), taper = sqrt(max(0.0, 1.0 - pow(x / 0.0325, 2.0))), lip = (lv > 0.0 ? 1.0 - smoothstep(0.75, 1.05, lv / (0.0085 * taper + 0.0004)) : 1.0 - smoothstep(0.75, 1.05, -lv / (0.0098 * taper + 0.0004))) * step(x, 0.0325) * step(0.075, r.z);
    float cheek = exp(-pow(length(vec3(x - 0.047, r.y + 0.046, r.z - 0.09)) / 0.024, 2.0)), nose = exp(-pow(length(vec3(x, r.y + 0.05, r.z - 0.138)) / 0.018, 2.0)), ear = smoothstep(0.074, 0.082, x), sock = exp(-pow(length(vec3(x - 0.03, (r.y + 0.012) * 1.2, r.z - 0.1)) / 0.0185, 2.0));
    diffuseColor.rgb *= 0.93 + 0.14 * vn(r * 60.0) + 0.05 * (vn(r * 700.0) - 0.5); diffuseColor.rgb *= mix(vec3(1.0), vec3(1.10, 0.86, 0.80), clamp(cheek * 0.45 + nose * 0.5 + ear * 0.5, 0.0, 1.0)); diffuseColor.rgb *= 1.0 - 0.24 * sock;
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.17, 0.135), lip * 0.6); diffuseColor.rgb *= 1.0 - 0.45 * smoothstep(0.0014, 0.0, abs(lv)) * step(x, 0.032) * step(0.08, r.z);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.012), 1.0 - smoothstep(-0.002, 0.002, r.y + mix(0.143, 0.160, smoothstep(0.03, 0.07, r.z))));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.030, 0.020, 0.016), clamp(vMask.x * 0.92 + vMask.y, 0.0, 0.98));`, `
    h = 0.00013 * vn(r * 1100.0) + 0.00014 * vn(r * 320.0);`, `
    float thin = max(smoothstep(0.072, 0.084, x) * step(-0.05, r.y) * step(r.y, 0.03), exp(-pow(length(vec3(x - 0.012, r.y + 0.054, r.z - 0.134)) / 0.013, 2.0))); totalEmissiveRadiance += vec3(0.30, 0.045, 0.02) * (thin * 0.5 + 0.25) * rim * (1.0 - vMask.y);`);
export const suitPaint = (m, J, crew) => painted(m, crew ? "crewsuit" : "suit", `
    float arm = smoothstep(0.0, 0.02, dot(vec2(x - ${J.shoulder.x.toFixed(4)}, r.y - ${J.shoulder.y.toFixed(4)}), vec2(0.658, -0.753))) * step(0.9, r.y) * step(0.17, x);
    vec2 sd = arm > 0.5 ? vec2(-(x - ${J.shoulder.x.toFixed(4)}) * 0.753 - (r.y - ${J.shoulder.y.toFixed(4)}) * 0.658, 0.0) : vec2(x - (r.y > 0.93 ? 0.122 + 0.034 * smoothstep(1.05, 1.32, r.y) : 0.165 + 0.055 * smoothstep(0.9, 0.2, r.y)), 0.0); float e = arm > 0.5 ? sd.x - 0.012 : sd.x, w = min(fwidth(e), 0.004) + 0.0004; if (arm < 0.5 && r.y > 1.37) e = -1.0;
    float yoke = smoothstep(1.452 - w, 1.452 + w, r.y - 0.10 * (x - 0.1) - 0.25 * max(0.0, 0.05 - r.z) * 0.3); vec3 ink = vec3(0.012, 0.013, 0.015), bone = vec3(0.72, 0.69, 0.62), sun = vec3(0.80, 0.50, 0.03);
    ${crew ? "" : `diffuseColor.rgb = mix(diffuseColor.rgb, bone, smoothstep(-0.0125 - w, -0.0125 + w, e)); diffuseColor.rgb = mix(diffuseColor.rgb, sun, smoothstep(-0.0065 - w, -0.0065 + w, e));`} diffuseColor.rgb = mix(diffuseColor.rgb, ink, smoothstep(-w, w, e)); diffuseColor.rgb *= 0.94 + 0.1 * vn(r * 35.0);`, `
    vec3 q = vec3(x, r.yz), E = vec3(${J.elbow.toArray().map((v) => v.toFixed(4))}), K = vec3(${J.knee.toArray().map((v) => v.toFixed(4))}); float n1 = vn(r * 17.0), n2 = vn(r * vec3(26.0, 34.0, 26.0) + 9.0), dE = length(q - E), dK = length(q - K), aE = dot(q - E, vec3(0.68, -0.70, 0.2));
    h = 0.0052 * exp(-dE * dE / 0.0075) * sin(aE * 175.0 + n1 * 7.0) + 0.005 * exp(-dK * dK / 0.010) * sin(r.y * 130.0 + n1 * 8.0 + x * 30.0) + 0.0042 * exp(-pow((r.y - 0.97) / 0.055, 2.0)) * sin(r.y * 120.0 + n1 * 9.0) + 0.0046 * exp(-pow((r.y - 0.2) / 0.07, 2.0)) * sin(r.y * 150.0 + n1 * 6.0) + 0.0035 * exp(-pow(length(vec2(x - 0.165, r.y - 1.33)) / 0.07, 2.0)) * sin((x + r.y) * 130.0 + n1 * 7.0);
    h += 0.0075 * (n2 - 0.5) * (1.0 - 0.6 * smoothstep(1.15, 1.3, r.y) * smoothstep(0.16, 0.09, x)) + 0.00012 * sin(r.y * 2600.0) * sin((r.x + r.z) * 2600.0) * smoothstep(0.0007, 0.0002, fwidth(r.y));
    diffuseColor.rgb *= clamp(1.0 + h * 34.0, 0.62, 1.08);`, `
    totalEmissiveRadiance += vec3(0.35, 0.48, 0.75) * rim * 0.10;`);
/** Hair ribbons are seen from both sides, so keep one normal for both. */
export const hairPaint = (m) => { m.vertexColors = true; m.side = THREE.DoubleSide; m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_begin>", "float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;"); }; m.customProgramCacheKey = () => "hairs"; return m; };

/** Head on a neck. The returned group turns like a head; the bottom of the neck stays still. */
export function buildFace(m, light) {
  const g = new THREE.Group(), still = new THREE.Object3D(), turn = new THREE.Object3D(), h = head(); g.add(turn);
  const s = new THREE.SkinnedMesh(h.g, m.skin); s.castShadow = s.receiveShadow = true; s.frustumCulled = false; g.add(s); const id = new THREE.Matrix4(); s.bind(new THREE.Skeleton([still, turn], [id, id.clone()]), id.clone());
  const G = groom(light), hair = new THREE.Group(), hs = new THREE.Mesh(G.top, m.hair), fz = new THREE.Mesh(G.short, m.fuzz); hs.castShadow = true; g.add(hair, fz); hair.add(hs);
  const eyes = [], ball = new THREE.SphereGeometry(D.eyeR * 0.985, 40, 32).rotateX(Math.PI / 2), wet = new THREE.SphereGeometry(D.eyeR * 0.52, 24, 14, 0, Math.PI * 2, 0, 0.95).rotateX(Math.PI / 2).translate(0, 0, D.eyeR * 0.535); m.eye.map = iris(); for (const x of [-1, 1]) { const e = new THREE.Group(); e.position.set(x * D.joints.eye.x, D.joints.eye.y, D.joints.eye.z); const a = new THREE.Mesh(ball, m.eye); a.receiveShadow = true; e.add(a, new THREE.Mesh(wet, m.wet)); g.add(e); eyes.push(e); }
  return { group: g, eyes, hair, still };
}

/** The race suit, bent by 17 joints: torso, then for each side half shoulder, upper arm, half elbow, forearm, half hip, thigh, half knee, shin. */
export function buildSuit(mat, detail) {
  const n = D.suitP.length / 3, W = 17; let P = D.suitP, F = D.suitF, ex = new Float32Array(n * W); for (let i = 0; i < n * 4; i++) ex[((i / 4) | 0) * W + D.suitI[i]] += D.suitW[i] / 255;
  if (detail) ({ P, F, ex } = subdivide(P, F, ex, W)); const N = P.length / 3, g = mesh(P, F), I = new Uint8Array(N * 4), K = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) { const l = Array.from({ length: W }, (_, b) => [ex[i * W + b], b]).sort((a, b) => b[0] - a[0]).slice(0, 4), s = l.reduce((a, b) => a + b[0], 0) || 1; l.forEach(([w, b], k) => { I[i * 4 + k] = b; K[i * 4 + k] = w / s; }); }
  g.setAttribute("rest", new THREE.BufferAttribute(P.slice(), 3)); g.setAttribute("mask", new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute("skinIndex", new THREE.BufferAttribute(I, 4)); g.setAttribute("skinWeight", new THREE.BufferAttribute(K, 4));
  const bones = Array.from({ length: W }, () => { const b = new THREE.Object3D(); b.matrixAutoUpdate = false; return b; }), o = new THREE.SkinnedMesh(g, mat); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; const id = new THREE.Matrix4(); o.bind(new THREE.Skeleton(bones, bones.map(() => id.clone())), id.clone());
  const J = D.joints, rest = {}; for (const s of [1, -1]) rest[s] = Object.fromEntries(Object.entries(J).map(([k, v]) => [k, v.clone().multiply(V(s, 1, 1))]));
  const one = V(1, 1, 1), q0 = new THREE.Quaternion(), set = (b, from, to, q, along, len) => { // carry `from` to `to`, turning by q and stretching along the limb
    const S = new THREE.Matrix4(); if (along) { const k = len - 1, [x, y, z] = along.toArray(); S.set(1 + k * x * x, k * x * y, k * x * z, 0, k * x * y, 1 + k * y * y, k * y * z, 0, k * x * z, k * y * z, 1 + k * z * z, 0, 0, 0, 0, 1); }
    bones[b].matrix.compose(to, q, one).multiply(S).multiply(new THREE.Matrix4().makeTranslation(-from.x, -from.y, -from.z)); bones[b].matrixWorldNeedsUpdate = true; };
  /** Pose one limb through three points. */
  const limb = (s, leg, a, b, c) => { const R = rest[s], [A, B, E] = leg ? [R.hip, R.knee, R.ankle] : [R.shoulder, R.elbow, R.wrist], base = 1 + (s > 0 ? 0 : 8) + (leg ? 4 : 0), r1 = B.clone().sub(A), r2 = E.clone().sub(B), p1 = b.clone().sub(a), p2 = c.clone().sub(b), k1 = p1.length() / r1.length(), k2 = p2.length() / r2.length(); [r1, r2, p1, p2].forEach((v) => v.normalize());
    const q1 = new THREE.Quaternion().setFromUnitVectors(r1, p1), q2 = new THREE.Quaternion().setFromUnitVectors(r2.clone().applyQuaternion(q1), p2).multiply(q1); set(base, A, a, q0.clone().slerp(q1, 0.5)); set(base + 1, A, a, q1, r1, k1); set(base + 2, B, b, q1.clone().slerp(q2, 0.5)); set(base + 3, B, b, q2, r2, k2); };
  return { mesh: o, bones, limb };
}

/** Outline of the body at height y, pushed out by `out`: for belts and collars. */
export function outline(which, y, out, n = 40) {
  const P = which === "neck" ? D.headP : D.suitP, off = which === "neck" ? [1.69, 0.006] : [0, 0], pts = []; let cz = 0, k = 0; for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i + 1] + off[0] - y) < 0.022 && Math.abs(P[i]) < 0.2) { pts.push([P[i], P[i + 2] + off[1]]); cz += P[i + 2] + off[1]; k++; } cz /= k;
  const r = Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); return Math.max(...pts.map(([x, z]) => x * c + (z - cz) * s)); }); // support line, so it wraps like a strap
  return r.map((_, i) => { const a = (i / n) * Math.PI * 2, q = (r[(i + 1) % n] - r[(i + n - 1) % n]) / ((4 * Math.PI) / n), R = r[i] + out; return V(R * Math.cos(a) - q * Math.sin(a), y, cz + R * Math.sin(a) + q * Math.cos(a)); });
}
/** Real hand in a glove. Fingers along +Y, palm facing +Z. */
const gloves = {}; export function gloveGeometry(side, fist, detail = true) { const k = `${side}${fist}${detail}`; if (gloves[k]) return gloves[k]; let P = (fist ? D.handB : D.handA).slice(), F = D.handF; if (side < 0) for (let i = 0; i < P.length; i += 3) P[i] *= -1; return (gloves[k] = mesh(P, F, side < 0)); }
