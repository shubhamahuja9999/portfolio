// The real RaceMind circuit and recorded laps. 1 simulator unit = 1 metre.
import * as THREE from "three";
import G from "../../ghost-laps/ghosts_1028.json";
const V = (x, z) => new THREE.Vector3(x, 0, z);
export const HALF = G.half_width;
const curve = new THREE.CatmullRomCurve3(G.track.map(([x, y]) => V(x, -y)), true, "centripetal");
curve.arcLengthDivisions = 3000;
export const LEN = curve.getLength();
export const N = Math.round(LEN);
const pts = curve.getSpacedPoints(N).slice(0, N), STEP = LEN / N;
const mod = (i) => ((i % N) + N) % N;
/** Position, direction and left-hand normal at distance s (metres). */
export function at(s, lat = 0, y = 0) {
  const f = ((s / STEP) % N + N) % N, i = Math.floor(f), u = f - i;
  const p = pts[i].clone().lerp(pts[mod(i + 1)], u);
  const t0 = pts[mod(i + 1)].clone().sub(pts[mod(i - 1)]), t1 = pts[mod(i + 2)].clone().sub(pts[i]);
  const dir = t0.lerp(t1, u).normalize(), left = new THREE.Vector3(dir.z, 0, -dir.x);
  p.addScaledVector(left, lat); p.y = y; return { p, dir, left };
}
export function curvature(s) { const a = at(s - 5).dir, b = at(s + 5).dir; return (a.z * b.x - a.x * b.z) / 10; } // + = left
export const distToTrack = (p) => pts.reduce((m, q) => Math.min(m, (q.x - p.x) ** 2 + (q.z - p.z) ** 2), 1e9) ** 0.5;
export function project(p, hint) {
  let b = 1e9, k = 0; const c = Math.round(hint / STEP);
  for (let i = c - 25; i <= c + 40; i++) { const q = pts[mod(i)], d = (q.x - p.x) ** 2 + (q.z - p.z) ** 2; if (d < b) { b = d; k = i; } }
  const a = at(k * STEP), d = p.clone().sub(pts[mod(k)]); return { s: k * STEP + d.dot(a.dir), lat: d.dot(a.left) };
}
/** Recorded lap: exact positions, only interpolated between samples. */
function recorded(key) {
  const f = G.agents[key].x_y_heading, end = (f.length - 1) / G.fps;
  return { end, at(t) {
    const q = Math.min(Math.max(t, 0), end) * G.fps, i = Math.min(f.length - 2, Math.floor(q)), u = q - i, a = f[i], b = f[i + 1];
    return { p: V(a[0] + (b[0] - a[0]) * u, -(a[1] + (b[1] - a[1]) * u)), yaw: a[2] + (b[2] - a[2]) * u };
  } };
}
export const ghosts = Object.fromEntries(Object.keys(G.agents).map((k) => [k, recorded(k)]));

// --- Car 99 is choreographed: it runs inside the 400K ghost and beats it by a nose.
const T_END = ghosts["400k"].end, DT = 0.04, M = Math.round(17 / DT);
const keys = [[0, 0], [1, 0.4], [2.4, -5.5], [5, -7.5], [8, -5.5], [10.5, -3], [12.5, -1.2], [T_END, 1.7]];
const lead = (t) => { for (let i = 0; i < keys.length - 1; i++) if (t <= keys[i + 1][0]) { const [a, x] = keys[i], [b, y] = keys[i + 1], u = (t - a) / (b - a); return x + (y - x) * u * u * (3 - 2 * u); } return keys.at(-1)[1]; };
let hint = 0; const S = [], Lt = [];
for (let i = 0; i <= M; i++) { const t = i * DT; if (t <= T_END) { const q = project(ghosts["400k"].at(t).p, hint); hint = q.s; S.push(q.s); Lt.push(q.lat); } }
const smooth = (a, r) => a.map((_, i) => { let s = 0, w = 0; for (let k = -r; k <= r; k++) { const j = Math.min(a.length - 1, Math.max(0, i + k)), g = Math.exp(-((k / r) ** 2) * 3); s += a[j] * g; w += g; } return s / w; });
// Continue past the end in a straight line while smoothing, otherwise the last samples lag behind the ghost.
const more = [...S]; for (let i = 0; i < 12; i++) more.push(more.at(-1) + (S.at(-1) - S.at(-6)) / 5);
const sS = smooth(more, 5).slice(0, S.length).map((s, i) => s * Math.min(1, i / 8)), sL = smooth(Lt, 16);
const vEnd = (sS.at(-8) - sS.at(-18)) / (10 * DT), stop = 2.4;
export const FINISH = S.at(-1) + 2.75; // 400K's nose when its recording ends
export const T_MAX = T_END + stop;
export function hero(t) {
  let s, lat; const k = Math.min(t, T_END) / DT, i = Math.min(sS.length - 2, Math.floor(k)), u = k - i;
  s = sS[i] + (sS[i + 1] - sS[i]) * u + lead(Math.min(t, T_END));
  lat = Math.min(5.2, Math.max(-5.2, sL[i] + (sL[i + 1] - sL[i]) * u + 4));
  if (t > T_END) { const d = Math.min(stop, t - T_END); s += vEnd * (d - (d * d) / (2 * stop)); }
  const a = at(s, lat); return { ...a, s, lat };
}
const hp = []; for (let i = 0; i <= Math.ceil(T_MAX / DT) + 1; i++) hp.push(hero(i * DT));
export function heroPose(t) {
  const h = hero(t), i = Math.min(hp.length - 4, Math.max(3, Math.round(t / DT))), d = hp[i + 3].p.clone().sub(hp[i - 3].p);
  const dir = d.length() > 0.8 ? d.normalize() : h.dir, v = hp[i + 1].p.distanceTo(hp[i - 1].p) / (2 * DT);
  return { p: h.p, s: h.s, lat: h.lat, dir, yaw: Math.atan2(-dir.x, -dir.z), speed: t <= 0 || t >= T_MAX ? 0 : v };
}
export const GHOST_END = T_END;
export const trackXY = G.track;
