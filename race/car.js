// Car 99: an original 2026-style single-seater, modelled in code.
// Units are metres. The nose points to -Z, wheels touch y = 0.
import * as THREE from "three";
import { DecalGeometry } from "three/examples/jsm/geometries/DecalGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { markTex, numTex, textTex, tex, drawMark, BONE, INK, RED } from "./decals.js";
import { staged } from "./stage.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;

/** Skin a list of closed point rings. */
export function loft(rings, caps = true) {
  const n = rings[0].length, pos = [], idx = [];
  rings.forEach((r) => r.forEach((p) => pos.push(p.x, p.y, p.z)));
  for (let i = 0; i < rings.length - 1; i++)
    for (let j = 0; j < n; j++) {
      const a = i * n + j, b = i * n + ((j + 1) % n), c = a + n, d = b + n;
      idx.push(a, b, c, b, d, c);
    }
  if (caps) for (const [i, flip] of [[0, true], [rings.length - 1, false]]) {
    const o = pos.length / 3, m = rings[i].reduce((s, p) => s.add(p), V(0, 0, 0)).divideScalar(n);
    rings[i].forEach((p) => pos.push(p.x, p.y, p.z)); pos.push(m.x, m.y, m.z);
    for (let j = 0; j < n; j++) { const a = o + j, b = o + ((j + 1) % n); flip ? idx.push(b, a, o + n) : idx.push(a, b, o + n); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

/** Body from cross-sections [z, x, y, halfWidth, up, down, squareness], smoothed between stations. */
function bodyMesh(st, steps = 70, n = 44, warp) {
  const spl = (k, t) => {
    const f = t * (st.length - 1), i = Math.min(st.length - 2, Math.floor(f)), u = f - i;
    const p0 = st[Math.max(0, i - 1)], p1 = st[i], p2 = st[i + 1], p3 = st[Math.min(st.length - 1, i + 2)];
    if (k === 0) return p1[0] + (p2[0] - p1[0]) * u;
    const dz = p2[0] - p1[0], m1 = i ? (p2[k] - p0[k]) / (p2[0] - p0[0]) : (p2[k] - p1[k]) / dz;
    const m2 = i < st.length - 2 ? (p3[k] - p1[k]) / (p3[0] - p1[0]) : (p2[k] - p1[k]) / dz;
    const a = u * u, b = a * u;
    return (2 * b - 3 * a + 1) * p1[k] + (b - 2 * a + u) * dz * m1 + (3 * a - 2 * b) * p2[k] + (b - a) * dz * m2;
  };
  const rings = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, [z, x, y, w, up, dn, q] = [0, 1, 2, 3, 4, 5, 6].map((k) => spl(k, t)), r = [];
    for (let j = 0; j < n; j++) {
      const a = (j / n) * TAU, c = Math.cos(a), s = Math.sin(a), e = 2 / q;
      const p = V(x + w * Math.sign(c) * Math.abs(c) ** e, y + (s > 0 ? up : dn) * Math.sign(s) * Math.abs(s) ** e, z);
      r.push(warp ? warp(p) : p);
    }
    rings.push(r);
  }
  return loft(rings);
}

/** Wing element: an aerofoil section swept across x. */
function wingMesh({ half, chord, y, z, ang, thick = 0.1, n = 36 }) {
  const rings = [];
  for (let i = 0; i <= n; i++) {
    const u = (i / n) * 2 - 1, a = ang(Math.abs(u)), c = chord(Math.abs(u)), r = [];
    for (let j = 0; j < 20; j++) {
      const th = (j / 20) * TAU, k = (1 - Math.cos(th)) / 2;
      const h = thick * c * 1.4 * Math.sqrt(k) * (1 - k) * (th < Math.PI ? 1 : -1) - 0.1 * c * 4 * k * (1 - k);
      const zz = k * c, yy = h;
      r.push(V(u * half, y(Math.abs(u)) + yy * Math.cos(a) + zz * Math.sin(a), z(Math.abs(u)) + zz * Math.cos(a) - yy * Math.sin(a)));
    }
    rings.push(r);
  }
  return loft(rings.reverse());
}
export function plate(pts, thick, bevel = 0.006) { // outline in (z, y), thickness along x
  const s = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 8 });
  g.translate(0, 0, -thick / 2); g.rotateY(-Math.PI / 2); return g;
}
export function strut(a, b, w = 0.05, t = 0.016) {
  const d = b.clone().sub(a), g = new THREE.CylinderGeometry(1, 1, d.length(), 10);
  g.scale(t, 1, w / 2);
  g.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize())));
  g.translate(...a.clone().add(b).multiplyScalar(0.5).toArray()); return g;
}

// Livery: satin racing red over black, a slanted bone band on the engine cover, and bone-and-yellow lines
export const PAINT = "#c9030f", SUN = "#ffc400";
function paint() {
  const m = new THREE.MeshPhysicalMaterial({ color: PAINT, roughness: 0.4, metalness: 0.2, clearcoat: 0.75, clearcoatRoughness: 0.16, envMapIntensity: 1.05 });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vCar;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvCar = position;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vCar;
      float band(float v, float a, float b) { float w = fwidth(v) + 0.0005; return smoothstep(a - w, a + w, v) * (1.0 - smoothstep(b - w, b + w, v)); }`)
      .replace("#include <color_fragment>", `#include <color_fragment>
        { float ax = abs(vCar.x), z = vCar.z, y = vCar.y; vec3 ink = vec3(0.010, 0.011, 0.013), bone = vec3(0.62, 0.60, 0.55), sun = vec3(1.0, 0.55, 0.0);
        float edge = mix(0.17, 0.345, smoothstep(-2.6, -0.5, z)) + 0.15 * smoothstep(0.2, 1.9, z) - 0.05 * exp(-pow((z + 0.1) / 0.45, 2.0)), over = y - edge;
        diffuseColor.rgb = mix(diffuseColor.rgb, bone, band(over, 0.0, 0.016)); diffuseColor.rgb = mix(diffuseColor.rgb, sun, band(over, 0.025, 0.034)); diffuseColor.rgb = mix(diffuseColor.rgb, ink, band(over, -9.0, 0.0));
        float up = smoothstep(0.50, 0.505, y - 0.12 * smoothstep(0.9, 1.6, z) * -1.0) * step(ax, 0.215) * step(0.28, z), k = z + 0.85 * (y - 0.73);
        diffuseColor.rgb = mix(diffuseColor.rgb, bone, up * band(k, 0.70, 1.35)); diffuseColor.rgb = mix(diffuseColor.rgb, ink, up * band(k, 1.35, 1.40)); diffuseColor.rgb = mix(diffuseColor.rgb, sun, up * band(k, 1.40, 1.425)); diffuseColor.rgb = mix(diffuseColor.rgb, ink, up * band(k, 0.65, 0.70));
        float v = z + ax * 1.7, nose = step(z, -1.9) * step(0.012, over - 0.034); diffuseColor.rgb = mix(diffuseColor.rgb, bone, nose * band(v, -2.40, -2.33)); diffuseColor.rgb = mix(diffuseColor.rgb, sun, nose * band(v, -2.305, -2.28)); diffuseColor.rgb *= mix(0.42, 1.0, smoothstep(0.05, 0.40, y)); }`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        totalEmissiveRadiance += vec3(0.42, 0.55, 0.85) * pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 4.0) * 0.13;`);
  };
  return m;
}

export function wheel(R, W, mats, seg = 56) {
  const g = new THREE.Group(), h = W / 2, ri = R * 0.66;
  const prof = [[ri, -h * 0.86], [R * 0.8, -h], [R * 0.93, -h * 0.97], [R * 0.985, -h * 0.84], [R, -h * 0.6], [R, h * 0.6], [R * 0.985, h * 0.84], [R * 0.93, h * 0.97], [R * 0.8, h], [ri, h * 0.86]];
  const tyre = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), seg); tyre.rotateZ(-Math.PI / 2);
  g.add(new THREE.Mesh(tyre, mats.tyre));
  const rim = new THREE.LatheGeometry([[ri, -h * 0.86], [ri * 0.97, -h * 0.8], [ri * 0.95, h * 0.8], [ri, h * 0.86]].map(([r, y]) => new THREE.Vector2(r, y)), 48); rim.rotateZ(-Math.PI / 2);
  g.add(new THREE.Mesh(rim, mats.rim));
  for (const side of [-1, 1]) {
    const x = side * h;
    const band = new THREE.RingGeometry(R * 0.83, R * 0.865, 64, 1, 0.35, Math.PI - 0.7), b2 = band.clone().rotateZ(Math.PI);
    for (const b of [band, b2]) { b.rotateY(side * Math.PI / 2); b.translate(x * 1.004, 0, 0); g.add(new THREE.Mesh(b, mats.band)); }
    const back = new THREE.CircleGeometry(ri * 0.96, 48); back.rotateY(side * Math.PI / 2); back.translate(x * 0.55, 0, 0); g.add(new THREE.Mesh(back, mats.black));
    const spokes = [];
    for (let i = 0; i < 12; i++) {
      const s = new THREE.BoxGeometry(0.016, ri * 0.82, 0.026); s.translate(0, ri * 0.55, 0); s.rotateX((i / 12) * TAU); s.translate(x * 0.68, 0, 0); spokes.push(s);
    }
    g.add(new THREE.Mesh(mergeGeometries(spokes), mats.rim));
    const nut = new THREE.CylinderGeometry(0.036, 0.05, 0.06, 6); nut.rotateZ(Math.PI / 2); nut.translate(x * 0.74, 0, 0); g.add(new THREE.Mesh(nut, mats.nut));
  }
  return g;
}

export const helmetTex = () => tex(1024, 512, (c, w, h) => {
  c.fillStyle = RED; c.fillRect(0, 0, w, h); c.fillStyle = INK; c.fillRect(0, 0, w, 120); c.fillRect(0, 400, w, 112);
  c.fillStyle = BONE; c.fillRect(0, 120, w, 12); c.fillRect(0, 388, w, 12);
  for (const x of [0, 512]) drawMark(c, x + 192, 205, 95, BONE, INK);
});

/** detail 1 = hero car, lower = lighter copy for the ghosts */
export function buildCar(detail = 1) {
  const D = (n) => Math.max(8, Math.round(n * detail));
  const body = (st, steps, n, warp) => bodyMesh(st, D(steps), D(n), warp), wing = (o) => wingMesh({ ...o, n: D(30) });
  const tube = (pts, r, seg = 60, closed = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed), D(seg), r, detail < 1 ? 6 : 10, closed);
  const car = new THREE.Group(), red = paint();
  const mats = {
    carbon: new THREE.MeshPhysicalMaterial({ color: "#0b0c0e", roughness: 0.42, metalness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.25, side: THREE.DoubleSide }),
    solid: new THREE.MeshPhysicalMaterial({ color: PAINT, roughness: 0.4, metalness: 0.2, clearcoat: 0.75, clearcoatRoughness: 0.16, side: THREE.DoubleSide }),
    bone: new THREE.MeshPhysicalMaterial({ color: BONE, roughness: 0.4, clearcoat: 1 }),
    black: new THREE.MeshStandardMaterial({ color: "#040405", roughness: 0.95, side: THREE.DoubleSide }),
    tyre: new THREE.MeshStandardMaterial({ color: "#131315", roughness: 0.82, side: THREE.DoubleSide }),
    rim: new THREE.MeshStandardMaterial({ color: "#2a2c31", roughness: 0.32, metalness: 0.9, side: THREE.DoubleSide }),
    nut: new THREE.MeshStandardMaterial({ color: SUN, roughness: 0.3, metalness: 0.7 }),
    band: new THREE.MeshBasicMaterial({ color: "#d8141f", side: THREE.DoubleSide }),
    visor: new THREE.MeshPhysicalMaterial({ color: "#08090c", roughness: 0.05, metalness: 0.6, clearcoat: 1, iridescence: 1, iridescenceIOR: 1.8 }),
    light: new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 0.15, 0.1) }),
  };
  const add = (g, m, p = car) => { const o = new THREE.Mesh(g, m); o.castShadow = true; o.receiveShadow = true; p.add(o); return o; };

  // --- Nose and survival cell; the cockpit opening is pressed into the top surface.
  const tub = add(body([
    [-2.74, 0, 0.205, 0.075, 0.03, 0.03, 2.2], [-2.6, 0, 0.225, 0.115, 0.05, 0.045, 2.4], [-2.2, 0, 0.3, 0.14, 0.085, 0.075, 2.7],
    [-1.7, 0, 0.385, 0.175, 0.125, 0.12, 3], [-1.1, 0, 0.45, 0.225, 0.155, 0.19, 3.2], [-0.6, 0, 0.465, 0.29, 0.175, 0.27, 3.3],
    [-0.1, 0, 0.455, 0.335, 0.19, 0.3, 3.2], [0.4, 0, 0.45, 0.34, 0.2, 0.3, 3], [1, 0, 0.43, 0.27, 0.2, 0.27, 2.7], [1.6, 0, 0.38, 0.16, 0.16, 0.2, 2.4], [2.05, 0, 0.34, 0.08, 0.1, 0.1, 2.2],
  ], 100, 64, (p) => {
    const d = Math.hypot(p.x / 0.235, (p.z + 0.2) / 0.47);
    if (p.y > 0.45 && d < 1) p.y = Math.max(0.3, p.y - 0.34 * Math.min(1, (1 - d) * 7)); return p;
  }), red);
  const inside = new THREE.CircleGeometry(1, 48); inside.rotateX(-Math.PI / 2); inside.scale(0.215, 1, 0.44); inside.translate(0, 0.56, -0.2); add(inside, mats.black);
  const rim = []; for (let i = 0; i < 40; i++) { const a = (i / 40) * TAU, z = -0.2 + 0.47 * Math.sin(a); rim.push(V(0.238 * Math.cos(a), 0.628 + 0.02 * Math.sin(a), z)); }
  add(tube(rim, 0.031, 120, true), mats.black);
  // Headrest
  add(tube([V(-0.2, 0.66, -0.12), V(-0.205, 0.69, 0.08), V(-0.13, 0.71, 0.25), V(0, 0.715, 0.29), V(0.13, 0.71, 0.25), V(0.205, 0.69, 0.08), V(0.2, 0.66, -0.12)], 0.048, 60), mats.black);

  for (const s of [-1, 1]) add(new THREE.SphereGeometry(0.048, 14, 10).translate(s * 0.2, 0.66, -0.12), mats.black);

  // --- Airbox and engine cover
  const cover = add(body([
    [0.27, 0, 0.83, 0.115, 0.125, 0.13, 2.3], [0.4, 0, 0.8, 0.145, 0.165, 0.22, 2.3], [0.75, 0, 0.7, 0.17, 0.235, 0.25, 2.2],
    [1.2, 0, 0.58, 0.16, 0.26, 0.2, 2.1], [1.7, 0, 0.47, 0.105, 0.2, 0.14, 2], [2.15, 0, 0.4, 0.05, 0.1, 0.08, 2],
  ], 70, 48), red);
  const intake = new THREE.CircleGeometry(1, 40); intake.rotateY(Math.PI); intake.scale(0.092, 0.1, 1); intake.translate(0, 0.83, 0.262); add(intake, mats.black);
  add(tube(Array.from({ length: 28 }, (_, i) => V(0.105 * Math.cos((i / 28) * TAU), 0.83 + 0.115 * Math.sin((i / 28) * TAU), 0.265)), 0.012, 80, true), mats.bone);
  const fin = add(plate([[0.95, 0.76], [1.05, 0.88], [1.35, 0.9], [2.02, 0.84], [2.08, 0.5], [1.7, 0.6]], 0.008, 0.004), red);
  // Roll-hoop camera
  const cam = new THREE.CapsuleGeometry(0.028, 0.24, 6, 14); cam.rotateZ(Math.PI / 2); cam.translate(0, 1.0, 0.42); add(cam, mats.carbon);

  // --- Sidepods with undercut
  const pods = [-1, 1].map((s) => {
    const pod = add(body([
      [-0.42, s * 0.46, 0.5, 0.2, 0.095, 0.1, 3.4], [-0.3, s * 0.48, 0.49, 0.235, 0.125, 0.135, 3.4], [0.1, s * 0.5, 0.455, 0.26, 0.15, 0.2, 3.2],
      [0.6, s * 0.46, 0.405, 0.25, 0.16, 0.23, 3], [1.1, s * 0.35, 0.335, 0.2, 0.15, 0.2, 2.7], [1.55, s * 0.22, 0.27, 0.12, 0.11, 0.13, 2.4], [1.95, s * 0.12, 0.23, 0.05, 0.06, 0.07, 2.1],
    ], 80, 44, (p) => { const k = Math.max(0, 0.36 - p.y); p.x -= s * k * 0.55 * Math.min(1, Math.max(0, (1.3 - p.z))); return p; }), red);
    const mouth = new THREE.ShapeGeometry(new THREE.Shape().absellipse(0, 0, 0.165, 0.068, 0, TAU)); mouth.rotateY(Math.PI); mouth.translate(s * 0.47, 0.5, -0.426); add(mouth, mats.black);
    // Mirror
    add(strut(V(s * 0.3, 0.6, -0.5), V(s * 0.6, 0.74, -0.52), 0.035, 0.008), mats.carbon);
    const mir = new THREE.CapsuleGeometry(0.045, 0.13, 6, 16); mir.rotateZ(Math.PI / 2); mir.scale(1, 0.75, 0.7); mir.translate(s * 0.65, 0.765, -0.52); add(mir, mats.solid);
    return pod;
  });

  // --- Floor, plank edge, diffuser
  const plan = new THREE.Shape(); plan.moveTo(-0.3, 1); plan.quadraticCurveTo(-0.55, 0.85, -0.72, 0.55); plan.lineTo(-0.76, -0.9); plan.quadraticCurveTo(-0.7, -1.15, -0.48, -1.35); plan.lineTo(-0.48, -2.1); plan.lineTo(0.48, -2.1); plan.lineTo(0.48, -1.35); plan.quadraticCurveTo(0.7, -1.15, 0.76, -0.9); plan.lineTo(0.72, 0.55); plan.quadraticCurveTo(0.55, 0.85, 0.3, 1);
  const floor = new THREE.ExtrudeGeometry(plan, { depth: 0.02, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2 }); floor.rotateX(-Math.PI / 2); floor.translate(0, 0.06, 0); add(floor, mats.carbon);
  for (const s of [-1, 1]) {
    add(plate([[-0.55, 0.07], [-0.5, 0.2], [-0.25, 0.22], [0.55, 0.13], [0.75, 0.07]], 0.008, 0.002).translate(s * 0.74, 0, 0), mats.carbon);
    for (let i = 0; i < 3; i++) add(plate([[-1.0, 0.08], [-0.94, 0.2 - i * 0.02], [-0.7, 0.23 - i * 0.02], [-0.6, 0.08]], 0.006, 0.002).translate(s * (0.36 + i * 0.12), 0, i * 0.05), mats.carbon);
    for (let i = 0; i < 3; i++) add(plate([[1.6, 0.08], [2.12, 0.08], [2.12, 0.3]], 0.006, 0.002).translate(s * (0.12 + i * 0.13), 0, 0), mats.carbon);
  }
  const diff = new THREE.PlaneGeometry(0.94, 0.58); diff.rotateX(-Math.PI / 2 + 0.4); diff.translate(0, 0.19, 1.86); add(diff, mats.carbon);

  // --- Front wing
  const fw = (i) => ({ half: 0.93, chord: (u) => (i ? 0.17 : 0.27) * (1 - 0.18 * u), y: (u) => 0.1 + i * 0.05 + 0.035 * Math.exp(-u * u * 14) + 0.03 * u * u, z: (u) => -2.86 + i * 0.17 + 0.2 * u * u, ang: (u) => 0.1 + i * 0.2 - 0.05 * u, thick: i ? 0.07 : 0.1 });
  add(wing(fw(0)), mats.solid); add(wing(fw(1)), mats.carbon); add(wing(fw(2)), mats.carbon);
  for (const s of [-1, 1]) {
    add(plate([[-2.72, 0.05], [-2.66, 0.16], [-2.4, 0.27], [-2.18, 0.27], [-2.16, 0.06]], 0.01, 0.004).translate(s * 0.935, 0, 0), mats.carbon);
    add(plate([[-2.72, 0.11], [-2.66, 0.23], [-2.5, 0.25], [-2.52, 0.12]], 0.012, 0.003).translate(s * 0.085, 0, 0), mats.carbon);
  }

  // --- Rear wing
  const rw = (i) => ({ half: 0.545, chord: () => (i ? 0.17 : 0.27), y: (u) => 0.83 + i * 0.055 - 0.02 * u ** 4, z: () => 2.12 + i * 0.235, ang: () => 0.2 + i * 0.5, thick: 0.1 });
  add(wing(rw(0)), mats.carbon); add(wing(rw(1)), mats.solid);
  const plates = [];
  for (const s of [-1, 1]) {
    plates.push(add(plate([[2.06, 0.7], [2.05, 0.93], [2.12, 0.985], [2.56, 0.985], [2.58, 0.8], [2.5, 0.66]], 0.012, 0.004).translate(s * 0.555, 0, 0), mats.solid));
    add(plate([[2.12, 0.36], [2.07, 0.7], [2.5, 0.66], [2.36, 0.36]], 0.01, 0.003).translate(s * 0.553, 0, 0), mats.carbon);
    add(tube([V(s * 0.07, 0.42, 2.0), V(s * 0.07, 0.72, 1.98), V(s * 0.07, 0.93, 2.1), V(s * 0.07, 0.87, 2.24)], 0.014, 30), mats.carbon);
  }
  add(wing({ half: 0.5, chord: () => 0.14, y: (u) => 0.42 - 0.05 * Math.exp(-u * u * 20), z: () => 2.2, ang: () => 0.35, thick: 0.09 }), mats.carbon);
  const crash = new THREE.CapsuleGeometry(0.05, 0.3, 6, 16); crash.rotateX(Math.PI / 2); crash.translate(0, 0.34, 2.2); add(crash, mats.carbon);
  const rain = add(new THREE.BoxGeometry(0.07, 0.11, 0.02).translate(0, 0.34, 2.42), mats.light); rain.castShadow = false;
  for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.012, 0.14, 0.012).translate(s * 0.555, 0.86, 2.592), mats.light);
  const ex = new THREE.CylinderGeometry(0.052, 0.058, 0.2, 24, 1, true); ex.rotateX(Math.PI / 2); ex.translate(0, 0.5, 2.16); add(ex, mats.rim);

  // --- Halo
  add(tube([V(-0.27, 0.64, 0.33), V(-0.275, 0.75, 0.16), V(-0.262, 0.835, -0.1), V(-0.18, 0.865, -0.36), V(0, 0.872, -0.47), V(0.18, 0.865, -0.36), V(0.262, 0.835, -0.1), V(0.275, 0.75, 0.16), V(0.27, 0.64, 0.33)], 0.027, 110), mats.carbon);
  add(tube([V(0, 0.868, -0.46), V(0, 0.8, -0.55), V(0, 0.61, -0.72)], 0.021, 24), mats.carbon);

  // --- Driver and steering wheel (pilot and hands can be hidden while the seat is empty)
  const pilot = new THREE.Group(); car.add(pilot); const hands = new THREE.Group();
  const suit = new THREE.SphereGeometry(1, 28, 18); suit.scale(0.205, 0.11, 0.12); suit.translate(0, 0.61, 0.02); add(suit, mats.solid, pilot);
  const head = new THREE.Group(); head.position.set(0, 0.775, -0.02); pilot.add(head);
  const hTex = helmetTex();
  const helmet = new THREE.SphereGeometry(0.135, 48, 32); helmet.scale(0.93, 1, 1.12);
  add(helmet, new THREE.MeshPhysicalMaterial({ map: hTex, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.04 }), head);
  const chin = new THREE.SphereGeometry(0.1, 28, 18); chin.scale(0.95, 0.62, 0.9); chin.translate(0, -0.075, -0.07); add(chin, mats.solid, head);
  const visor = new THREE.SphereGeometry(0.1375, 40, 14, Math.PI * 1.5 - 1.18, 2.36, 1.2, 0.56); visor.scale(0.935, 1, 1.125); add(visor, mats.visor, head);
  const sw = new THREE.Group(); sw.position.set(0, 0.63, -0.42); sw.rotation.x = -0.35; car.add(sw); sw.add(hands);
  add(new THREE.BoxGeometry(0.2, 0.1, 0.022), mats.carbon, sw);
  for (const s of [-1, 1]) { const gr = new THREE.CapsuleGeometry(0.017, 0.09, 6, 12); gr.translate(s * 0.115, 0, 0); add(gr, mats.black, sw); const gl = new THREE.SphereGeometry(0.036, 14, 10); gl.translate(s * 0.118, 0, 0.015); add(gl, mats.solid, hands); }
  const dash = tex(256, 128, (c) => { c.fillStyle = "#050608"; c.fillRect(0, 0, 256, 128); c.font = '800 88px "Saira Variable",Arial'; c.fillStyle = "#f4f0e8"; c.textAlign = "center"; c.fillText("99", 128, 94); for (let i = 0; i < 10; i++) { c.fillStyle = i < 6 ? "#26d07c" : "#ff2a3c"; c.fillRect(14 + i * 23, 6, 17, 10); } });
  const scr = add(new THREE.PlaneGeometry(0.1, 0.052).translate(0, 0.012, 0.0125), new THREE.MeshBasicMaterial({ map: dash }), sw); scr.castShadow = false;

  // --- Wheels, brake drums and suspension
  const wheels = [], FZ = -1.72, RZ = 1.68;
  for (const s of [-1, 1]) {
    for (const [z, x, R, W, front] of [[FZ, 0.795, 0.35, 0.29, true], [RZ, 0.765, 0.355, 0.385, false]]) {
      const pivot = new THREE.Group(); pivot.position.set(s * x, R, z); car.add(pivot);
      const spin = wheel(R, W, mats, D(56)); spin.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); pivot.add(spin);
      wheels.push({ pivot, spin, R, front });
      const hx = s * (x - W * 0.35), ix = s * (front ? 0.17 : 0.11), iy = front ? 0.45 : 0.36;
      for (const [hy, y2, za] of [[R + 0.12, iy + 0.03, front ? 0.24 : -0.34], [R - 0.13, iy - 0.14, front ? 0.28 : -0.4]]) {
        add(strut(V(hx, hy, z), V(ix, y2, z - 0.1)), mats.carbon); add(strut(V(hx, hy, z), V(ix, y2, z + za)), mats.carbon);
      }
      add(strut(V(hx, R - 0.1, z), V(ix, iy + 0.07, z + (front ? 0.08 : -0.1)), 0.03, 0.012), mats.carbon);
      const vane = plate([[z - 0.17, R + 0.1], [z - 0.06, R + 0.19], [z + 0.14, R + 0.17], [z + 0.19, R - 0.16], [z - 0.12, R - 0.2]], 0.01, 0.003); vane.translate(s * (x - W / 2 - 0.02), 0, 0); add(vane, mats.carbon);
    }
  }

  if (detail < 1) return { car };
  // --- Decals, projected onto the real surfaces
  car.updateMatrixWorld(true);
  const decal = (mesh, map, p, rot, size) => {
    const m = new THREE.MeshPhysicalMaterial({ map, transparent: true, polygonOffset: true, polygonOffsetFactor: -4, depthWrite: false, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.08 });
    const o = new THREE.Mesh(new DecalGeometry(mesh, p, rot, size), m); o.userData.decal = true; o.receiveShadow = true; car.add(o);
  };
  const nine = numTex(BONE), nineRed = numTex("#b8030d"), sa = markTex(BONE, INK);
  decal(tub, nine, V(0, 0.55, -1.42), new THREE.Euler(-Math.PI / 2, 0, Math.PI), V(0.3, 0.15, 0.3));
  decal(tub, sa, V(0, 0.44, -1.98), new THREE.Euler(-Math.PI / 2, 0, Math.PI), V(0.21, 0.115, 0.3));
  const names = ["PYTHON", "CREWAI", "NEXT.JS", "MCP"].map((s) => textTex(s));
  [-1, 1].forEach((s, i) => {
    const e = new THREE.Euler(0, (s * Math.PI) / 2, 0);
    decal(cover, nineRed, V(s * 0.17, 0.73, 1.02), e, V(0.5, 0.25, 0.3));
    decal(pods[i], textTex("AHUJA"), V(s * 0.72, 0.47, 0.32), e, V(0.86, 0.16, 0.34));
    decal(pods[i], names[i], V(s * 0.6, 0.41, 1.0), e, V(0.4, 0.075, 0.4));
    decal(tub, names[2 + i], V(s * 0.3, 0.5, -0.86), e, V(0.36, 0.0675, 0.3));
    decal(fin, sa, V(s * 0.01, 0.77, 1.72), e, V(0.24, 0.13, 0.02));
  });
  const ahuja = textTex("AHUJA");
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.124), new THREE.MeshStandardMaterial({ map: ahuja, transparent: true, depthWrite: false, emissive: "#ffffff", emissiveMap: ahuja, emissiveIntensity: 0.35, roughness: 0.5 }));
  sign.position.set(0, 0.922, 2.462); sign.rotation.x = 0.62; sign.userData.decal = true; car.add(sign);
  plates.forEach((m, i) => decal(m, sa, V((i ? 1 : -1) * 0.565, 0.82, 2.33), new THREE.Euler(0, (i ? 1 : -1) * Math.PI / 2, 0), V(0.32, 0.174, 0.03)));

  // Machinery under the skin, seen only during the scan
  const guts = new THREE.Group(), metal = new THREE.MeshStandardMaterial({ color: "#a9b0bb", roughness: 0.32, metalness: 0.85 }), dark = new THREE.MeshStandardMaterial({ color: "#30343c", roughness: 0.5, metalness: 0.6 }), hot = new THREE.MeshStandardMaterial({ color: "#c0561f", roughness: 0.35, metalness: 0.8 }), cell = new THREE.MeshStandardMaterial({ color: "#1d5fae", roughness: 0.4, metalness: 0.3 });
  const G = (g, m, x = 0, y = 0, z = 0) => add(g.translate(x, y, z), m, guts);
  G(new THREE.BoxGeometry(0.3, 0.2, 0.52), dark, 0, 0.32, 0.86);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const z = 0.7 + i * 0.16; const c = new THREE.CylinderGeometry(0.052, 0.06, 0.17, 20); c.rotateZ(-s * 0.75); G(c, metal, s * 0.1, 0.46, z); const pipe = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(s * 0.14, 0.4, z), V(s * 0.26, 0.38, z + 0.03), V(s * 0.23, 0.32, z + 0.2), V(s * 0.09, 0.42, 1.3)]), 24, 0.017, 8); add(pipe, hot, guts); }
  G(new THREE.CapsuleGeometry(0.055, 0.34, 8, 18).rotateX(Math.PI / 2), metal, 0, 0.6, 0.86);
  G(new THREE.TorusGeometry(0.075, 0.036, 14, 30), hot, 0, 0.46, 1.34); G(new THREE.CylinderGeometry(0.06, 0.09, 0.34, 20).rotateX(Math.PI / 2), metal, 0, 0.34, 1.5);
  G(new THREE.BoxGeometry(0.2, 0.2, 0.36), dark, 0, 0.3, 1.32); G(new THREE.CylinderGeometry(0.018, 0.018, 1.2, 12).rotateZ(Math.PI / 2), metal, 0, 0.355, 1.68);
  G(new THREE.CapsuleGeometry(0.17, 0.16, 8, 24).scale(1.15, 1, 0.75), cell, 0, 0.4, 0.42);
  for (let i = 0; i < 4; i++) G(new THREE.BoxGeometry(0.42, 0.07, 0.085), i % 2 ? dark : metal, 0, 0.16, 0.24 + i * 0.1);
  for (const s of [-1, 1]) { for (let i = 0; i < 7; i++) G(new THREE.BoxGeometry(0.2, 0.2, 0.008).rotateY(s * 0.5), metal, s * 0.46, 0.42, -0.05 + i * 0.03); add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(s * 0.42, 0.45, 0.15), V(s * 0.34, 0.44, 0.45), V(s * 0.16, 0.4, 0.7)]), 24, 0.026, 10), dark, guts); }
  for (const s of [-1, 1]) G(new THREE.CylinderGeometry(0.014, 0.014, 0.5, 10).rotateX(Math.PI / 2), metal, s * 0.1, 0.4, -1.6); G(new THREE.BoxGeometry(0.2, 0.08, 0.2), dark, 0, 0.4, -1.72); G(new THREE.CylinderGeometry(0.012, 0.012, 1.1, 10).rotateX(Math.PI / 2), metal, 0, 0.45, -1.05);
  batch(guts); guts.visible = false; car.add(guts); [metal, dark, hot, cell].forEach((m) => staged(m));
  scr.material.color.setScalar(1);
  car.traverse((o) => { if (o.isMesh && !o.material.userData.staged && o.material.type !== "ShaderMaterial") { let q = o, inWheel = false; while (q) { if (wheels.some((w) => w.pivot === q)) inWheel = true; q = q.parent; } o.userData.wheel = inWheel; } });
  const shared = new Map(); // wheels stay solid during the scan, so they get their own copies of the materials
  car.traverse((o) => { if (!o.isMesh || !o.userData.wheel) return; if (!shared.has(o.material)) shared.set(o.material, staged(o.material.clone())); o.material = shared.get(o.material); });
  car.traverse((o) => { if (o.isMesh && !o.userData.wheel) staged(o.material, { scan: true }); });
  batch(car); batch(head); wheels.forEach((w) => batch(w.spin));
  return { car, wheels, head, pilot, hands, guts, screen: scr, steering: sw, mats };
}

/** Join a group's own meshes that share a material, so the car needs far fewer draw calls. */
function batch(group) {
  const by = new Map();
  for (const o of [...group.children]) if (o.isMesh && !o.userData.decal && !o.material.map) by.set(o.material, [...(by.get(o.material) || []), o]);
  for (const [m, list] of by) {
    if (list.length < 2) continue;
    const g = mergeGeometries(list.map((o) => { const s = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, b = new THREE.BufferGeometry(); for (const k of ["position", "normal"]) b.setAttribute(k, s.getAttribute(k)); return b; }));
    list.forEach((o) => group.remove(o)); const j = new THREE.Mesh(g, m); j.castShadow = !m.isMeshBasicMaterial; j.receiveShadow = true; group.add(j);
  }
}

/** One merged mesh of the whole car, for the see-through ghosts. */
export function ghostGeometry(car) {
  car.updateMatrixWorld(true); const list = [];
  car.traverse((o) => {
    if (!o.isMesh || o.userData.decal) return;
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    const b = new THREE.BufferGeometry(); b.setAttribute("position", g.getAttribute("position").clone()); b.setAttribute("normal", g.getAttribute("normal").clone());
    b.applyMatrix4(o.matrixWorld); list.push(b);
  });
  return mergeGeometries(list);
}
