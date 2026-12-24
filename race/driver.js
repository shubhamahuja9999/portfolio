// Driver 99 and the pit crew: a real human body in a race suit, posed by hand and foot positions.
// Local space: feet at y = 0, facing +Z, his left hand is at +X.
import * as THREE from "three";
import { DecalGeometry } from "three/examples/jsm/geometries/DecalGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { loft, helmetTex } from "./car.js";
import { staged } from "./stage.js";
import { buildFace, buildSuit, gloveGeometry, hairPaint, joints, outline, skinPaint, suitPaint } from "./person.js";
import { RED, BONE, INK, markTex, numTex, textTex, tex } from "./decals.js";
const V = (x, y, z) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2;



const M = () => ({
  suit: new THREE.MeshPhysicalMaterial({ color: "#b90716", roughness: 0.74, sheen: 0.22, sheenRoughness: 0.5, sheenColor: new THREE.Color("#ff8a80") }),
  sleeve: new THREE.MeshPhysicalMaterial({ roughness: 0.72, sheen: 0.6, sheenRoughness: 0.5, sheenColor: new THREE.Color("#ff8a80"), map: tex(256, 64, (c, w, h) => { c.fillStyle = "#b90716"; c.fillRect(0, 0, w, h); c.fillStyle = INK; c.fillRect(0, 0, 11, h); c.fillRect(w - 11, 0, 11, h); c.fillStyle = "#cfcabf"; c.fillRect(11, 0, 4, h); c.fillRect(w - 15, 0, 4, h); }) }),
  collar: new THREE.MeshStandardMaterial({ color: "#101114", roughness: 0.8, side: THREE.DoubleSide }), black: new THREE.MeshStandardMaterial({ color: "#101114", roughness: 0.7 }), glove: new THREE.MeshStandardMaterial({ color: "#17181c", roughness: 0.75 }),
  bone: new THREE.MeshStandardMaterial({ color: "#a9a59c", roughness: 0.8, envMapIntensity: 0.5 }),
  skin: skinPaint(new THREE.MeshPhysicalMaterial({ color: "#ca9470", roughness: 0.5, sheen: 0.35, sheenRoughness: 0.5, sheenColor: new THREE.Color("#ff8f6b"), specularIntensity: 0.7 })),
  hair: hairPaint(new THREE.MeshPhysicalMaterial({ color: "#120e0c", roughness: 0.36, specularIntensity: 0.8 })), fuzz: hairPaint(new THREE.MeshStandardMaterial({ color: "#1a120e", roughness: 0.7 })),
  eye: new THREE.MeshPhysicalMaterial({ roughness: 0.22, envMapIntensity: 0.6 }), wet: new THREE.MeshPhysicalMaterial({ color: "#000000", roughness: 0.03, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, specularIntensity: 1 }),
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
  const g = new THREE.Group(), o = new THREE.Mesh(gloveGeometry(side, curl > 0.7), m.glove); o.castShadow = true; g.add(o);
  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.05, 0.1, 28).translate(0, -0.03, 0), m.black), ring = new THREE.Mesh(new THREE.TorusGeometry(0.0502, 0.0035, 8, 30).rotateX(Math.PI / 2).translate(0, -0.079, 0), m.bone); cuff.castShadow = true; const c = (g.userData.cuff = new THREE.Group()); c.add(cuff, ring); g.add(c); return g;
}
/** Front surface of the suit: z at (x, y). */
const D3 = (g) => (x, y) => { const P = g.attributes.position; let best = 1, z = 0; for (let i = 0; i < P.count; i++) { const d = Math.hypot(P.getX(i) - x, (P.getY(i) - y)); if (P.getZ(i) > 0 && d < best) { best = d; z = P.getZ(i); } } return z; };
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
  const chin = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20).scale(0.116, 0.05, 0.07).translate(0, -0.112, -0.122), staged(new THREE.MeshPhysicalMaterial({ color: RED, roughness: 0.3, clearcoat: 1 })));
  const visor = new THREE.Group(), glass = staged(new THREE.MeshPhysicalMaterial({ color: "#07080c", roughness: 0.05, metalness: 0.6, clearcoat: 1, iridescence: 0.35, iridescenceIOR: 1.5, transparent: true, opacity: 0.97, side: THREE.DoubleSide }));
  visor.add(new THREE.Mesh(new THREE.SphereGeometry(1.035, 56, 18, Math.PI * 1.5 - 1.2, 2.4, 1.19, 0.72).scale(...S), glass));
  for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.012, 20).rotateZ(Math.PI / 2).translate(s * 0.165, 0.012, -0.012), dark); turn.add(b); }
  turn.add(shell, liner, trim, base, chin, visor); g.traverse((o) => { if (o.isMesh) o.castShadow = true; }); liner.castShadow = false;
  return { group: g, visor, glass, liner, chin, open: (k) => { visor.rotation.x = k * 0.95; visor.scale.setScalar(1 + k * 0.03); } };
}

/** Plain closed helmet for the pit crew */
function crewHelmet(m) { const g = new THREE.Group(), add = (x, k) => { const o = new THREE.Mesh(x, k); g.add(o); }; add(new THREE.SphereGeometry(1, 28, 20).scale(0.15, 0.165, 0.18), m.crew); add(new THREE.SphereGeometry(1.03, 24, 8, Math.PI * 0.5 - 1.15, 2.3, 1.2, 0.6).scale(0.15, 0.165, 0.18), m.gloss); add(new THREE.SphereGeometry(1, 18, 12).scale(0.105, 0.06, 0.065).translate(0, -0.088, 0.122), m.crew); return { group: g }; }

export const HELMET = 0.86; // real helmet size for a real head
export function buildDriver({ crew = false, light = false } = {}) {
  const m = M(), J = joints(); suitPaint(m.suit, J, crew); m.crew = new THREE.MeshPhysicalMaterial({ color: "#d9d4c9", roughness: 0.3, clearcoat: 1 }); m.gloss = new THREE.MeshPhysicalMaterial({ color: "#07080c", roughness: 0.06, metalness: 0.5, clearcoat: 1 }); Object.values(m).forEach((x) => staged(x)); const root = new THREE.Group(), add = (geo, mat, p = root) => { const o = new THREE.Mesh(geo, mat); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
  const suit = buildSuit(m.suit, !crew); root.add(suit.mesh, ...suit.bones); const torso = new THREE.Mesh(suit.mesh.geometry);
  const strap = (y, h, out, mat, which = "body") => { const a = [-1, -0.8, 0.8, 1].map((t) => outline(which, y + (t * h) / 2, out + (Math.abs(t) < 1 ? 0.004 : 0))); add(loft(a.map((r) => r.slice().reverse())), mat); };
  strap(1.015, 0.036, 0.004, m.black); { const f = Math.max(...outline("body", 1.015, 0.009).map((p) => p.z)); add(new THREE.BoxGeometry(0.046, 0.03, 0.01).translate(0, 1.015, f), m.bone); }
  { const ell = (y, rx, rz, cz, dip = 0) => Array.from({ length: 44 }, (_, i) => { const a = -(i / 44) * TAU; return V(Math.cos(a) * rx, y - dip * Math.max(0, Math.sin(a)) ** 2, cz + Math.sin(a) * rz); }); add(loft([ell(1.522, 0.098, 0.074, -0.004, 0.034), ell(1.53, 0.083, 0.071, 0.004, 0.03), ell(1.556, 0.0765, 0.071, 0.012, 0.022), ell(1.56, 0.074, 0.0685, 0.012, 0.022), ell(1.556, 0.0715, 0.066, 0.012, 0.022), ell(1.52, 0.07, 0.064, 0.008, 0.02)], false), m.collar); }
  { const zip = [], P = D3(suit.mesh.geometry); for (let i = 0; i <= 18; i++) { const y = 1.04 + i * 0.0255; zip.push(V(0, y, P(0, y) + 0.0015)); } add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(zip), 40, 0.0032, 6), m.black); }
  root.updateMatrixWorld(true); const decal = (map, p, ry, w, h) => { const o = add(new DecalGeometry(torso, p, new THREE.Euler(0, ry, 0), V(w, h, 0.16)), staged(new THREE.MeshStandardMaterial({ map, transparent: true, polygonOffset: true, polygonOffsetFactor: -4, depthWrite: false, roughness: 0.7 }))); o.castShadow = false; };
  decal(markTex(BONE, INK), V(0.092, 1.335, 0.12), 0.25, 0.098, 0.054); decal(numTex(BONE), V(-0.092, 1.335, 0.12), -0.25, 0.082, 0.041); decal(textTex("AHUJA"), V(0.092, 1.285, 0.12), 0.2, 0.115, 0.0216); decal(numTex(BONE), V(0, 1.28, -0.11), Math.PI, 0.24, 0.12);

  const head = new THREE.Group(); head.position.set(0, 1.69, 0.006); root.add(head); const f = crew ? { group: new THREE.Group() } : buildFace(m, light); if (f.still) head.add(f.still); head.add(f.group);
  const HANDS = {}, L1 = 0.282, L2 = 0.282, T1 = J.hip.distanceTo(J.knee), T2 = J.knee.distanceTo(J.ankle); for (const s of [1, -1]) { HANDS[s] = [hand(s, 0.45, m), hand(s, 0.95, m)]; HANDS[s].forEach((h) => root.add(h)); }
  const legs = new THREE.Group(), boots = {}; root.add(legs); for (const s of [1, -1]) { boots[s] = boot(m); legs.add(boots[s]); }
  /** Bend one leg so the foot (sole position, in local space) stays planted. */
  const plant = (s, sole, knee, yaw = 0) => { const h = V(s * J.hip.x, J.hip.y, J.hip.z), { mid, end } = bend(h, sole.clone().add(V(0, 0.14, -0.026)), T1, T2, knee); suit.limb(s, true, h, mid, end); boots[s].position.copy(end).add(V(0, -0.14, 0.026)); boots[s].rotation.set(0, yaw, 0); };
  for (const s of [1, -1]) plant(s, V(s * 0.15, 0, 0.0), V(s * 0.12, 0, 1), s * 0.22);
  const X = V(0, 0, 0), Y = V(0, 0, 0), Z = V(0, 0, 0), mat = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = V(0, 1, 0);
  /** Place one arm: wrist position, finger direction, palm direction, elbow direction, and grip 0..1 */
  const reach = (s, wrist, fingers, palm, pole, grip = 0) => { const sh = V(s * J.shoulder.x, J.shoulder.y + 0.05 * Math.max(0, (wrist.y - 1.5) / 0.5), J.shoulder.z), { mid, end } = bend(sh, wrist, L1, L2, pole); suit.limb(s, false, sh, mid, end); const along = end.clone().sub(mid).normalize(); HANDS[s].forEach((h, i) => { h.visible = (grip > 0.5) === !!i; Y.copy(fingers).normalize(); Z.copy(palm).addScaledVector(Y, -palm.dot(Y)).normalize(); X.crossVectors(Y, Z); h.quaternion.setFromRotationMatrix(mat.makeBasis(X, Y, Z)); h.position.copy(end); h.userData.cuff.quaternion.setFromUnitVectors(UP, X.copy(along).applyQuaternion(Q.copy(h.quaternion).invert())); }); };
  const helmet = crew ? crewHelmet(m) : openHelmet(); if (crew) { helmet.group.position.set(0, 1.675, 0.025); helmet.group.scale.setScalar(0.86); } else helmet.group.scale.setScalar(HELMET); root.add(helmet.group);
  return { root, head, eyes: f.eyes, hair: f.hair, face: f.group, legs, plant, reach, helmet, m, Limb, boot: () => boot(m), hand: (s, c) => hand(s, c, m), sleeve: m.sleeve };
}
