// Stand-in driver, styled after Shubham's avatar until the real 3D character is ready.
// Local space: feet at y = 0, facing +Z, his left hand is at +X.
import * as THREE from "three";
import { DecalGeometry } from "three/examples/jsm/geometries/DecalGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { loft, helmetTex } from "./car.js";
import { staged } from "./stage.js";
import { RED, BONE, INK, markTex, numTex, textTex, tex } from "./decals.js";
const V = (x, y, z) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2;
let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

const M = () => ({
  suit: new THREE.MeshPhysicalMaterial({ color: "#b90716", roughness: 0.72, sheen: 0.6, sheenRoughness: 0.5, sheenColor: new THREE.Color("#ff8a80") }),
  sleeve: new THREE.MeshPhysicalMaterial({ roughness: 0.72, sheen: 0.6, sheenRoughness: 0.5, sheenColor: new THREE.Color("#ff8a80"), map: tex(256, 64, (c, w, h) => { c.fillStyle = "#b90716"; c.fillRect(0, 0, w, h); c.fillStyle = INK; c.fillRect(0, 0, 11, h); c.fillRect(w - 11, 0, 11, h); c.fillStyle = "#cfcabf"; c.fillRect(11, 0, 4, h); c.fillRect(w - 15, 0, 4, h); }) }),
  black: new THREE.MeshStandardMaterial({ color: "#101114", roughness: 0.7 }), glove: new THREE.MeshStandardMaterial({ color: "#17181c", roughness: 0.75 }),
  bone: new THREE.MeshStandardMaterial({ color: "#a9a59c", roughness: 0.8, envMapIntensity: 0.5 }),
  skin: new THREE.MeshPhysicalMaterial({ color: "#b97a50", roughness: 0.52, sheen: 0.5, sheenRoughness: 0.4, sheenColor: new THREE.Color("#ff9d78") }),
  hair: new THREE.MeshStandardMaterial({ color: "#0e0b0a", roughness: 0.62 }), beard: trimmed(new THREE.MeshStandardMaterial({ color: "#120d0b", roughness: 0.9 }), `float sd = abs(q.x), fr = smoothstep(0.42, 0.62, q.z); float line = mix(-0.33 + (0.85 - max(0.0, q.z)) * 0.42, -0.31 + 0.36 * max(0.0, sd - 0.3), fr); line = min(0.1, line) + 0.008 * sin(q.x * 90.0) * sin(q.y * 70.0 + q.x * 40.0); float mouth = pow(q.x / 0.3, 2.0) + pow((q.y + 0.462) / 0.082, 2.0); if (q.z < -0.12 || q.y > line || (mouth < 1.0 && q.z > 0.4)) discard;`),
  white: new THREE.MeshPhysicalMaterial({ color: "#f3f1ec", roughness: 0.18, clearcoat: 1 }), iris: new THREE.MeshPhysicalMaterial({ color: "#2a1509", roughness: 0.1, clearcoat: 1 }), lip: new THREE.MeshStandardMaterial({ color: "#3a0f0c", roughness: 0.6 }),
});

/** Keep only part of a unit-sphere shape, tested per pixel so the edge is clean. `keep` is GLSL using vec3 q. */
const trimmed = (m, keep) => { m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec3 unit; varying vec3 vUnit;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvUnit = unit;"); s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vUnit;").replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>\n{ vec3 q = normalize(vUnit); ${keep} }`); }; m.customProgramCacheKey = () => keep; return m; };
const withUnit = (g) => { g.setAttribute("unit", g.attributes.position.clone()); return g; };
const APERTURE = "float lo = atan(q.x, -q.z), la = asin(q.y); if (pow(abs(lo) / 1.1, 5.0) + pow(abs(la - 0.02) / 0.32, 5.0) < 1.0 || la < -1.02) discard;";

/** A sleeve or trouser leg that bends smoothly through its joint. */
class Limb {
  constructor(mat, radii, outward, folds = 0.035) {
    this.n = 30; this.k = 18; this.radii = radii; this.out = outward; this.folds = folds;
    const uv = [], idx = [], g = (this.g = new THREE.BufferGeometry());
    for (let i = 0; i <= this.n; i++) for (let j = 0; j <= this.k; j++) { uv.push(j / this.k, i / this.n); if (i < this.n && j < this.k) { const a = i * (this.k + 1) + j, b = a + this.k + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); } }
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array((this.n + 1) * (this.k + 1) * 3), 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, mat); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false;
  }
  set(a, b, c) {
    const P = this.g.attributes.position, L1 = a.distanceTo(b), L2 = b.distanceTo(c), soft = 0.1, b0 = b.clone().lerp(a, soft / L1), b1 = b.clone().lerp(c, soft / L2), pts = [];
    for (let i = 0; i <= this.n; i++) { const t = i / this.n; if (t < 0.42) pts.push(a.clone().lerp(b0, t / 0.42)); else if (t > 0.58) pts.push(b1.clone().lerp(c, (t - 0.58) / 0.42)); else { const u = (t - 0.42) / 0.16; pts.push(b0.clone().multiplyScalar((1 - u) ** 2).addScaledVector(b, 2 * u * (1 - u)).addScaledVector(b1, u * u)); } }
    for (let i = 0; i <= this.n; i++) {
      const T = pts[Math.min(this.n, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize(), t = i / this.n; if (!i) this.N = this.out.clone(); const N = this.N.addScaledVector(T, -this.N.dot(T)).normalize().clone(), B = T.clone().cross(N); // carry the frame along, so it never flips
      const f = t * (this.radii.length - 1), q = Math.min(this.radii.length - 2, Math.floor(f)), r0 = this.radii[q] + (this.radii[q + 1] - this.radii[q]) * (f - q), bend = Math.exp(-(((t - 0.5) / 0.14) ** 2)) + 0.5 * Math.exp(-(((t - 0.93) / 0.07) ** 2));
      for (let j = 0; j <= this.k; j++) { const h = (j / this.k) * TAU, r = r0 * (1 + this.folds * bend * Math.sin(t * 95 + Math.sin(h) * 2)); const p = pts[i]; P.setXYZ(i * (this.k + 1) + j, p.x + r * (Math.cos(h) * N.x - Math.sin(h) * B.x), p.y + r * (Math.cos(h) * N.y - Math.sin(h) * B.y), p.z + r * (Math.cos(h) * N.z - Math.sin(h) * B.z)); }
    }
    P.needsUpdate = true; this.g.computeVertexNormals();
  }
}
export function bend(a, c, l1, l2, pole) { // two-bone reach: where does the elbow or knee go?
  const d = c.clone().sub(a), L = Math.min(d.length(), (l1 + l2) * 0.998); d.normalize(); const end = a.clone().addScaledVector(d, L);
  const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), p = pole.clone().addScaledVector(d, -pole.dot(d)).normalize();
  return { mid: a.clone().addScaledVector(d, x).addScaledVector(p, h), end };
}

/** Gloved hand. Fingers run along +Y, palm faces +Z. curl 0 = flat, 1 = fist. */
export function hand(side, curl, m) {
  const parts = [], cap = (r, l, x, y, z, rx = 0, rz = 0) => { const g = new THREE.CapsuleGeometry(r, l, 5, 10); g.rotateX(rx); g.rotateZ(rz); g.translate(x, y, z); parts.push(g); };
  const palm = new THREE.SphereGeometry(1, 20, 14); palm.scale(0.046, 0.058, 0.025); palm.translate(0, 0.045, 0); parts.push(palm);
  for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 0.0205, l = [0.03, 0.036, 0.034, 0.024][side > 0 ? i : 3 - i], a = curl * 0.75, y1 = 0.088, z1 = 0; const y2 = y1 + Math.cos(a) * 0.036, z2 = z1 + Math.sin(a) * 0.036, b = a + curl * 1.1; cap(0.0134, 0.026, x, (y1 + y2) / 2, (z1 + z2) / 2, a); cap(0.0124, l, x, y2 + Math.cos(b) * (l / 2 + 0.006), z2 + Math.sin(b) * (l / 2 + 0.006), b); }
  cap(0.0135, 0.036, -side * 0.05, 0.052, 0.018 + curl * 0.012, 0.5, side * 0.65);
  const g = new THREE.Group(), o = new THREE.Mesh(mergeGeometries(parts), m.glove); o.castShadow = true; g.add(o);
  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.043, 0.047, 0.055, 22).translate(0, -0.012, 0), m.black), ring = new THREE.Mesh(new THREE.TorusGeometry(0.0465, 0.005, 8, 26).rotateX(Math.PI / 2).translate(0, -0.036, 0), m.bone); cuff.castShadow = true; g.add(cuff, ring); return g;
}
const boot = (m) => { const g = new THREE.Group(), add = (x, k) => { const o = new THREE.Mesh(x, k); o.castShadow = o.receiveShadow = true; g.add(o); }; const r = []; for (let i = 0; i <= 16; i++) { const t = i / 16, z = -0.075 + t * 0.25, w = 0.036 + 0.014 * Math.sin(t * Math.PI) + 0.006 * t, h = 0.105 - 0.07 * Math.min(1, t * 1.25) ** 0.8 + (t > 0.93 ? -0.012 : 0), ring = []; for (let j = 0; j < 20; j++) { const a = (j / 20) * TAU; ring.push(V(Math.cos(a) * w, Math.max(0.012, 0.045 + Math.sin(a) * (Math.sin(a) > 0 ? h : 0.04)), z)); } r.push(ring); } add(loft(r), m.black); const s = new THREE.BoxGeometry(0.094, 0.016, 0.25); s.translate(0, 0.008, 0.05); add(s, m.bone); add(new THREE.CylinderGeometry(0.05, 0.047, 0.15, 20).translate(0, 0.14, -0.03), m.black); return g; };

/** Helmet with a real opening and a visor that shuts. Faces +Z. */
export function openHelmet() {
  const g = new THREE.Group(), turn = new THREE.Group(); turn.rotation.y = Math.PI; g.add(turn); const S = [0.158, 0.17, 0.188];
  const cut = (geo) => withUnit(geo);
  const shell = new THREE.Mesh(cut(new THREE.SphereGeometry(1, 128, 96)).scale(...S), staged(trimmed(new THREE.MeshPhysicalMaterial({ map: helmetTex(), roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.04 }), APERTURE)));
  const liner = new THREE.Mesh(cut(new THREE.SphereGeometry(0.955, 64, 48)).scale(...S), staged(trimmed(new THREE.MeshStandardMaterial({ color: "#08080a", roughness: 1, side: THREE.DoubleSide }), APERTURE)));
  const edge = []; for (let i = 0; i < 80; i++) { const a = (i / 80) * TAU, q = 0.35, lon = 1.1 * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** q, lat = 0.02 + 0.32 * Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** q; edge.push(V(Math.sin(lon) * Math.cos(lat), Math.sin(lat), -Math.cos(lon) * Math.cos(lat)).multiply(V(...S))); }
  const dark = staged(new THREE.MeshStandardMaterial({ color: "#0a0a0c", roughness: 0.6 })), trim = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(edge, true), 200, 0.008, 8, true), dark);
  const hem = []; for (let i = 0; i < 48; i++) { const a = (i / 48) * TAU, l = -1.02; hem.push(V(Math.sin(a) * Math.cos(l), Math.sin(l), Math.cos(a) * Math.cos(l)).multiply(V(...S))); } const base = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hem, true), 90, 0.012, 8, true), dark);
  const chin = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20).scale(0.118, 0.062, 0.07).translate(0, -0.092, -0.128), staged(new THREE.MeshPhysicalMaterial({ color: RED, roughness: 0.3, clearcoat: 1 })));
  const visor = new THREE.Group(), glass = staged(new THREE.MeshPhysicalMaterial({ color: "#07080c", roughness: 0.05, metalness: 0.6, clearcoat: 1, iridescence: 0.35, iridescenceIOR: 1.5, transparent: true, opacity: 0.97, side: THREE.DoubleSide }));
  visor.add(new THREE.Mesh(new THREE.SphereGeometry(1.035, 56, 18, Math.PI * 1.5 - 1.2, 2.4, 1.19, 0.72).scale(...S), glass));
  for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.012, 20).rotateZ(Math.PI / 2).translate(s * 0.165, 0.012, -0.012), dark); turn.add(b); }
  turn.add(shell, liner, trim, base, chin, visor); g.traverse((o) => { if (o.isMesh) o.castShadow = true; }); liner.castShadow = false;
  return { group: g, visor, glass, liner, chin, open: (k) => { visor.rotation.x = k * 0.95; visor.scale.setScalar(1 + k * 0.03); } };
}

function face(m) {
  const g = new THREE.Group(), add = (geo, mat, p = g) => { const o = new THREE.Mesh(geo, mat); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
  const shape = (p, r = 1) => { const y = p.y, low = Math.max(0, -y - 0.1), jaw = 1 - 0.3 * low ** 1.3; const x = p.x * 0.118 * jaw, z = p.z * (p.z > 0 ? 0.122 - 0.012 * Math.max(0, y) : 0.132) * (1 - 0.12 * low) + (y < -0.45 && p.z > 0 ? 0.014 * (-y - 0.45) * p.z : 0); return V(x * r, y * 0.152 * (r * 0.5 + 0.5), z * r); };
  const ball = (w, h, r) => { const s = new THREE.SphereGeometry(1, w, h), P = s.attributes.position; for (let i = 0; i < P.count; i++) { const q = shape(V(P.getX(i), P.getY(i), P.getZ(i)), r); P.setXYZ(i, q.x, q.y, q.z); } s.computeVertexNormals(); return s; };
  add(ball(56, 40, 1), m.skin);
  // Beard: a second, slightly larger skin kept only around the jaw, chin and upper lip
  { const s = new THREE.SphereGeometry(1, 120, 90), P = s.attributes.position, I = s.index.array; withUnit(s); for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), q = shape(V(x, y, z), 1.05 + 0.02 * Math.max(0, -y) + 0.006 * rnd()); P.setXYZ(i, q.x, q.y, q.z); } s.computeVertexNormals(); const o = add(s, m.beard); o.material.side = THREE.DoubleSide; }
  // Mouth: an easy smile
  { const smile = new THREE.Shape(); smile.moveTo(-0.031, 0.006); smile.quadraticCurveTo(0, -0.003, 0.031, 0.006); smile.quadraticCurveTo(0, -0.026, -0.031, 0.006); const curve = (geo, z) => { const P = geo.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, z - P.getX(i) ** 2 * 5); geo.computeVertexNormals(); return geo; }; add(curve(new THREE.ShapeGeometry(smile, 16).translate(0, -0.066, 0), 0.1155), m.lip); add(curve(new THREE.ShapeGeometry(smile, 16).scale(0.86, 0.62, 1).translate(0, -0.0655, 0), 0.1172), m.white); }
  // Nose and ears
  add(new THREE.SphereGeometry(1, 24, 18).scale(0.0175, 0.016, 0.02).translate(0, -0.021, 0.126), m.skin); add(new THREE.CapsuleGeometry(0.0105, 0.04, 8, 14).rotateX(-0.32).translate(0, 0.008, 0.117), m.skin); for (const s of [-1, 1]) add(new THREE.SphereGeometry(1, 14, 10).scale(0.0095, 0.0085, 0.0115).translate(s * 0.0145, -0.025, 0.12), m.skin);
  for (const s of [-1, 1]) { const e = new THREE.SphereGeometry(1, 22, 16); e.scale(0.012, 0.031, 0.021); e.rotateY(s * 0.35); e.translate(s * 0.119, 0, -0.004); add(e, m.skin); }
  // Eyes, lids and brows
  const eyes = []; for (const s of [-1, 1]) {
    const e = new THREE.Group(); e.position.set(s * 0.043, 0.021, 0.0965); g.add(e); add(new THREE.SphereGeometry(0.0205, 28, 20), m.white, e);
    const look = new THREE.Group(); e.add(look); add(new THREE.SphereGeometry(0.0208, 24, 16, 0, TAU, 0, 0.5).rotateX(Math.PI / 2), m.iris, look); add(new THREE.SphereGeometry(0.0024, 8, 6).translate(-0.004, 0.006, 0.0202), new THREE.MeshBasicMaterial({ color: "#ffffff" }), look); eyes.push(look);
    add(new THREE.SphereGeometry(0.0222, 28, 14, 0, TAU, 0, 1.16).rotateX(0.18), m.skin, e); add(new THREE.SphereGeometry(0.022, 28, 10, 0, TAU, 2.28, 0.86), m.skin, e);
    const brow = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(s * 0.0165, 0.051, 0.121), V(s * 0.04, 0.0595, 0.114), V(s * 0.069, 0.052, 0.0945)]), 20, 0.0066, 8); add(brow, m.hair);
  }
  // Curly hair: a cap plus a few hundred small curls
  const hair = new THREE.Group(); hair.position.y = 0.02; g.add(hair); { const s = new THREE.SphereGeometry(1, 48, 32), P = s.attributes.position, I = s.index.array, keep = []; for (let i = 0; i < I.length; i += 3) { const y = (P.getY(I[i]) + P.getY(I[i + 1]) + P.getY(I[i + 2])) / 3, z = (P.getZ(I[i]) + P.getZ(I[i + 1]) + P.getZ(I[i + 2])) / 3; if (y > (z > 0.35 ? 0.62 : z > 0 ? 0.62 - (0.35 - z) * 1.7 : -0.12)) keep.push(I[i], I[i + 1], I[i + 2]); } s.setIndex(keep); for (let i = 0; i < P.count; i++) { const q = shape(V(P.getX(i), P.getY(i), P.getZ(i)), 1.06); P.setXYZ(i, q.x, q.y - 0.02, q.z); } s.computeVertexNormals(); add(s, m.hair, hair); }
  const list = [], q = new THREE.Quaternion(), E = new THREE.Euler(); for (let i = 0; i < 2600 && list.length < 560; i++) { const y = rnd() * 1.1 - 0.12, a = rnd() * TAU, r = Math.sqrt(Math.max(0, 1 - y * y)), z = Math.cos(a) * r, x = Math.sin(a) * r; if (y > 0.985 || y < (z > 0.3 ? 0.66 : z > 0 ? 0.62 - (0.3 - z) * 1.6 : -0.1)) continue; const top = Math.max(0, y - 0.35) / 0.65, p = shape(V(x, y, z), 1.07 + top * (0.1 + 0.13 * rnd())), k = 0.62 + top * 0.65 + rnd() * 0.25; p.y += top * 0.014 * rnd() - 0.012; q.setFromEuler(E.set(rnd() * 6, rnd() * 6, rnd() * 6)); list.push(new THREE.Matrix4().compose(p, q, V(k, k, k))); }
  const curls = new THREE.InstancedMesh(new THREE.TorusGeometry(0.0135, 0.0072, 6, 11), m.hair, list.length); list.forEach((x, i) => curls.setMatrixAt(i, x)); curls.castShadow = true; hair.add(curls);
  return { group: g, eyes, hair };
}

/** Plain closed helmet for the pit crew */
function crewHelmet(m) { const g = new THREE.Group(), add = (x, k) => { const o = new THREE.Mesh(x, k); g.add(o); }; add(new THREE.SphereGeometry(1, 28, 20).scale(0.15, 0.165, 0.18), m.crew); add(new THREE.SphereGeometry(1.03, 24, 8, Math.PI * 0.5 - 1.15, 2.3, 1.2, 0.6).scale(0.15, 0.165, 0.18), m.gloss); add(new THREE.SphereGeometry(1, 18, 12).scale(0.105, 0.06, 0.065).translate(0, -0.088, 0.122), m.crew); return { group: g }; }

export function buildDriver({ crew = false } = {}) {
  const m = M(); m.crew = new THREE.MeshPhysicalMaterial({ color: "#d9d4c9", roughness: 0.3, clearcoat: 1 }); m.gloss = new THREE.MeshPhysicalMaterial({ color: "#07080c", roughness: 0.06, metalness: 0.5, clearcoat: 1 }); Object.values(m).forEach((x) => staged(x)); const root = new THREE.Group(), add = (geo, mat, p = root) => { const o = new THREE.Mesh(geo, mat); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
  const sec = [[0.86, 0.13, 0.1, 0], [0.93, 0.168, 0.118, 0], [1.03, 0.158, 0.112, 0.004], [1.12, 0.155, 0.112, 0.008], [1.24, 0.186, 0.128, 0.012], [1.35, 0.205, 0.132, 0.008], [1.43, 0.192, 0.112, -0.002], [1.48, 0.13, 0.088, -0.008], [1.515, 0.074, 0.072, -0.008], [1.53, 0.066, 0.068, -0.006]], rings = [];
  for (let i = 0; i <= 54; i++) { const f = (i / 54) * (sec.length - 1), k = Math.min(sec.length - 2, Math.floor(f)), u = f - k, s = u * u * (3 - 2 * u), [y, w, d, o] = sec[k].map((x, j) => x + (sec[k + 1][j] - x) * (j ? s : u)), r = []; for (let j = 0; j < 44; j++) { const a = (j / 44) * TAU, c = Math.cos(a), n = -Math.sin(a), fold = 1 + 0.012 * Math.sin(y * 70 + c * 3) * Math.exp(-(((y - 1.05) / 0.09) ** 2)); r.push(V(w * fold * Math.sign(c) * Math.abs(c) ** 0.88, y, o + d * fold * Math.sign(n) * Math.abs(n) ** 0.88)); } rings.push(r); }
  const torso = add(loft(rings), m.suit); const oval = (y, w, d, r, mat, oz = 0) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 36 }, (_, i) => V(w * Math.cos((i / 36) * TAU), y, oz + d * Math.sin((i / 36) * TAU))), true), 80, r, 10, true), mat);
  oval(1.02, 0.158, 0.112, 0.0155, m.black, 0.004); oval(1.525, 0.07, 0.072, 0.0135, m.black, -0.006); oval(1.543, 0.068, 0.07, 0.006, m.bone, -0.006); add(new THREE.BoxGeometry(0.05, 0.034, 0.014).translate(0, 1.02, 0.127), m.bone); add(new THREE.CylinderGeometry(0.056, 0.06, 0.1, 24).translate(0, 1.55, -0.004), m.skin);
  for (const s of [-1, 1]) { const e = new THREE.SphereGeometry(1, 24, 18); e.scale(0.064, 0.056, 0.066); e.translate(s * 0.176, 1.41, 0); add(e, m.suit); const flap = new THREE.BoxGeometry(0.1, 0.01, 0.045); flap.rotateZ(-s * 0.42); flap.translate(s * 0.14, 1.483, 0); add(flap, m.black); }
  { const zip = []; for (let i = 0; i <= 20; i++) { const y = 1.05 + i * 0.0232, k = Math.min(rings.length - 1, rings.findIndex((r) => r[0].y >= y)); zip.push(V(0, y, Math.max(...rings[k].map((p) => p.z)) + 0.001)); } add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(zip), 40, 0.0042, 6), m.black); }
  root.updateMatrixWorld(true); const decal = (map, p, ry, w, h) => { const o = add(new DecalGeometry(torso, p, new THREE.Euler(0, ry, 0), V(w, h, 0.14)), staged(new THREE.MeshStandardMaterial({ map, transparent: true, polygonOffset: true, polygonOffsetFactor: -4, depthWrite: false, roughness: 0.7 }))); o.castShadow = false; };
  decal(markTex(BONE, INK), V(0.092, 1.335, 0.12), 0.25, 0.098, 0.054); decal(numTex(BONE), V(-0.092, 1.335, 0.12), -0.25, 0.082, 0.041); decal(textTex("AHUJA"), V(0.092, 1.285, 0.12), 0.2, 0.115, 0.0216); decal(numTex(BONE), V(0, 1.28, -0.11), Math.PI, 0.24, 0.12);

  const head = new THREE.Group(); head.position.set(0, 1.69, 0.006); root.add(head); const f = crew ? { group: new THREE.Group() } : face(m); head.add(f.group);
  const arms = {}, HANDS = {}; for (const s of [1, -1]) { const L = new Limb(m.sleeve, [0.063, 0.061, 0.056, 0.053, 0.048, 0.041], V(s, 0.15, 0)); root.add(L.mesh); arms[s] = L; HANDS[s] = [hand(s, 0.45, m), hand(s, 0.95, m)]; HANDS[s].forEach((h) => root.add(h)); }
  const legs = new THREE.Group(), legParts = {}; root.add(legs); for (const s of [1, -1]) { const L = new Limb(m.sleeve, [0.095, 0.088, 0.075, 0.066, 0.06, 0.054], V(s, 0, 0)); L.set(V(s * 0.082, 0.95, 0), V(s * 0.108, 0.5, 0.024), V(s * 0.125, 0.14, -0.022)); legs.add(L.mesh); const b = boot(m); b.position.set(s * 0.127, 0, 0.004); b.rotation.y = s * 0.2; legs.add(b); legParts[s] = { L, b }; }
  /** Bend one leg so the foot (sole position, in local space) stays planted. */
  const plant = (s, sole, knee, yaw = 0) => { const { L, b } = legParts[s], { mid, end } = bend(V(s * 0.082, 0.95, 0), sole.clone().add(V(0, 0.14, -0.026)), 0.45, 0.4, knee); L.set(V(s * 0.082, 0.95, 0), mid, end); b.position.copy(end).add(V(0, -0.14, 0.026)); b.rotation.set(0, yaw, 0); };
  const X = V(0, 0, 0), Y = V(0, 0, 0), Z = V(0, 0, 0), mat = new THREE.Matrix4();
  /** Place one arm: wrist position, finger direction, palm direction, elbow direction, and grip 0..1 */
  const reach = (s, wrist, fingers, palm, pole, grip = 0) => { const sh = V(s * 0.18, 1.412, 0), { mid, end } = bend(sh, wrist, 0.3, 0.285, pole); arms[s].set(sh, mid, end); HANDS[s].forEach((h, i) => { h.visible = (grip > 0.5) === !!i; Y.copy(fingers).normalize(); Z.copy(palm).addScaledVector(Y, -palm.dot(Y)).normalize(); X.crossVectors(Y, Z); h.quaternion.setFromRotationMatrix(mat.makeBasis(X, Y, Z)); h.position.copy(end); }); };
  const helmet = crew ? crewHelmet(m) : openHelmet(); if (crew) { helmet.group.position.set(0, 1.68, 0.004); helmet.group.scale.setScalar(0.9); } root.add(helmet.group);
  return { root, head, eyes: f.eyes, hair: f.hair, face: f.group, legs, plant, reach, helmet, m, Limb, boot: () => boot(m), hand: (s, c) => hand(s, c, m), sleeve: m.sleeve };
}
