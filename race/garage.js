// Scenes 1 to 4. The car sits at the origin, nose towards the door at -Z. g runs 0..1 over the whole opening.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { wheel } from "./car.js";
import { buildDriver, bend, HELMET } from "./driver.js";
import { stage, staged } from "./stage.js";
import { drawMark, drawNumber, tex, FONT, RED, BONE, INK } from "./decals.js";
import { trackXY } from "./path.js";
import { inProject, projectCard } from "./content.js";
const V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (x) => Math.min(1, Math.max(0, x));
export const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t, mixV = (a, b, t) => a.clone().lerp(b, t);

export const COPY = [
  [0, 0.15, `<h1>Shubham Ahuja</h1><p class="big">AI engineer. I build AI agents, then test whether they really work.</p><ul class="proof"><li><b>3</b> live AI apps</li><li><b>2</b> internships</li><li><b>1</b> published paper</li><li><b>5</b> side projects</li></ul><nav><button type="button" data-go="Projects">See my projects</button><a href="/resume">Read my résumé</a></nav>`],
  [0.165, 0.265, "<h2>What I work on</h2><p class=\"big\">Multi-agent systems, LLM apps and reinforcement learning.</p><p>Delhi, India. B.Tech in AI &amp; Data Science, 2023 to 2027.</p>"],
  [0.285, 0.4, inProject("vehicle", "<h2>What is a used car worth, and why?</h2><p>The app prices the car, then shows what pushed the price up or down.</p>")],
  [0.41, 0.545, projectCard("vehicle", "<small>The labels on the car came from one real example in the app, an Audi.</small>")],
];
export const HUD = [[0.7, "Driver", "Ahuja"], [0.712, "Car", "99"], [0.724, "Specialty", "Multi-agent systems, LLMs, reinforcement learning"], [0.74, "Radio check", ""]];
export const RADIO = [[0.745, 0.764, "Engineer", "Radio check, 99."], [0.764, 0.788, "99", "Loud and clear."]];
/** One-off sounds, played as the scroll passes each moment. */
export const CUES = [[0.681, "click"], [0.897, "click"], [0.921, "starter"]]; // visor shuts, wheel locks on, engine starts
const PARTS = [["Newer vehicle", "+£2,687", 1, V(0, 0.68, -1.15)], ["Larger engine", "+£2,082", 1, V(0, 0.72, 0.86)], ["Premium brand", "+£1,813", 1, V(0, 1.02, 1.75)], ["Fuel economy", "−£1,389", -1, V(-0.25, 0.42, 0.42)]];

export function buildGarage(hero, light) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color("#020203"); scene.fog = new THREE.FogExp2("#020203", 0.012);
  const S = (m) => staged(m), std = (o) => S(new THREE.MeshStandardMaterial(o)), basic = (o) => S(new THREE.MeshBasicMaterial(o));
  const add = (g, m, p = scene, shadow = true) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = shadow; p.add(o); return o; };
  const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);

  // --- Room: X -6..6, Z -6.5 (door) .. 7 (back wall)
  const floorT = tex(1024, 1024, (c, w, h) => { c.fillStyle = "#2a2d32"; c.fillRect(0, 0, w, h); for (let i = 0; i < 26000; i++) { c.fillStyle = `rgba(${Math.random() > 0.5 ? "255,255,255" : "0,0,0"},${Math.random() * 0.05})`; c.fillRect(Math.random() * w, Math.random() * h, 2, 2); } });
  floorT.wrapS = floorT.wrapT = THREE.RepeatWrapping; floorT.repeat.set(4, 4);
  const floor = add(new THREE.PlaneGeometry(12, 13.5).rotateX(-Math.PI / 2).translate(0, 0, 0.25), S(new THREE.MeshStandardMaterial({ map: floorT, roughness: 0.34, metalness: 0.15, transparent: !light, opacity: light ? 1 : 0.8 })), scene, false); floor.receiveShadow = true;
  const paintLine = basic({ color: "#7d0b14" }), white = basic({ color: "#77746e" });
  add(mergeGeometries([-1.55, 1.55].map((x) => new THREE.PlaneGeometry(0.07, 7.4).rotateX(-Math.PI / 2).translate(x, 0.003, 0)).concat([-3.7, 3.7].map((z) => new THREE.PlaneGeometry(3.17, 0.07).rotateX(-Math.PI / 2).translate(0, 0.003, z)))), paintLine, scene, false);
  const floorNo = add(new THREE.PlaneGeometry(1.9, 0.95).rotateX(-Math.PI / 2).translate(0, 0.003, -4.75), S(new THREE.MeshBasicMaterial({ map: tex(660, 330, (c) => drawNumber(c, 14, 8, 312, "#8a8780")), transparent: true, depthWrite: false })), scene, false); floorNo.renderOrder = 1;
  const wall = std({ color: "#3a3f47", roughness: 0.75 }), panel = std({ color: "#4a5059", roughness: 0.6 }), steel = std({ color: "#8b9099", roughness: 0.35, metalness: 0.8 }), dark = std({ color: "#0d0e11", roughness: 0.6 }), red = std({ color: "#a80816", roughness: 0.38, metalness: 0.2 });
  add(mergeGeometries([box(0.1, 4.4, 13.6, -6.05, 2.2, 0.25), box(0.1, 4.4, 13.6, 6.05, 2.2, 0.25), box(12.2, 4.4, 0.1, 0, 2.2, 7.05), box(3.1, 4.4, 0.2, -4.55, 2.2, -6.6), box(3.1, 4.4, 0.2, 4.55, 2.2, -6.6), box(6.1, 1, 0.2, 0, 3.9, -6.6), box(12.2, 0.1, 13.6, 0, 4.4, 0.25)]), wall);
  const pan = []; for (const s of [-1, 1]) for (let i = 0; i < 9; i++) pan.push(box(0.05, 1.75, 1.36, s * 5.97, 2.55, -5.6 + i * 1.46)); for (let i = 0; i < 8; i++) pan.push(box(1.4, 1.75, 0.05, -5.18 + i * 1.48, 2.55, 6.97)); add(mergeGeometries(pan), panel);
  add(mergeGeometries([box(0.06, 0.08, 13.4, -5.95, 1.58, 0.25), box(0.06, 0.08, 13.4, 5.95, 1.58, 0.25), box(11.9, 0.08, 0.06, 0, 1.58, 6.95)]), red);
  const truss = []; for (const z of [-3.6, 0.2, 4]) { for (const y of [3.95, 4.25]) for (const d of [-0.12, 0.12]) truss.push(box(12, 0.035, 0.035, 0, y, z + d)); for (let i = 0; i < 30; i++) { const b = new THREE.BoxGeometry(0.02, 0.44, 0.02); b.rotateZ(i % 2 ? 0.85 : -0.85); truss.push(b.translate(-5.8 + i * 0.4, 4.1, z - 0.12)); } } add(mergeGeometries(truss), steel);

  // Tube lights, five rows from the back to the door
  const ROWS = [4.7, 2.4, 0.1, -2.2, -4.5], tubes = ROWS.map((z) => { const m = new THREE.MeshBasicMaterial({ color: 0 }); const o = add(mergeGeometries([-2.7, 2.7].flatMap((x) => [box(2.7, 0.045, 0.07, x, 3.62, z)])), m, scene, false); return { m, o, z }; });
  add(mergeGeometries(ROWS.flatMap((z) => [-2.7, 2.7].map((x) => box(2.9, 0.07, 0.2, x, 3.69, z)))), dark);

  // Back wall sign, visible when the visitor looks around
  const sign = add(new THREE.PlaneGeometry(3.4, 1.87).rotateY(Math.PI).translate(0, 2.7, 6.9), S(new THREE.MeshBasicMaterial({ map: tex(600, 330, (c) => drawMark(c, 12, 8, 312, BONE, RED)), transparent: true })), scene, false); sign.material.color.setScalar(1.25);

  // Benches, drawers, tyre stacks and screens
  const bench = [], tops = [], drawers = [], pulls = []; for (const [x, s] of [[-5.45, 1], [5.45, -1]]) for (let i = 0; i < 4; i++) { const z = -4.2 + i * 1.55 + (s < 0 ? 2.2 : 0); bench.push(box(0.75, 0.86, 1.5, x, 0.45, z)); tops.push(box(0.82, 0.05, 1.54, x, 0.91, z)); for (let k = 0; k < 4; k++) { drawers.push(box(0.02, 0.17, 1.38, x + s * 0.385, 0.18 + k * 0.2, z)); pulls.push(box(0.03, 0.018, 0.5, x + s * 0.402, 0.22 + k * 0.2, z)); } }
  add(mergeGeometries(bench), dark); add(mergeGeometries(tops), steel); add(mergeGeometries(drawers), red); add(mergeGeometries(pulls), steel);
  const tm = { tyre: std({ color: "#131315", roughness: 0.82, side: THREE.DoubleSide }), rim: std({ color: "#2a2c31", roughness: 0.32, metalness: 0.9, side: THREE.DoubleSide }), nut: red, band: basic({ color: "#aaa59b", side: THREE.DoubleSide }), black: std({ color: "#040405", side: THREE.DoubleSide }) };
  const one = wheel(0.355, 0.36, tm, 36), byMat = new Map(); one.updateMatrixWorld(true); one.traverse((o) => { if (o.isMesh) { const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()); byMat.set(o.material, [...(byMat.get(o.material) || []), g]); } });
  const spots = []; for (const [x, z, n] of [[-4.2, 4.3, 4], [-3.35, 4.75, 3], [4.2, -4.6, 4], [4.95, -3.9, 3], [4.6, 5.2, 4]]) for (let i = 0; i < n; i++) spots.push(new THREE.Matrix4().makeRotationZ(Math.PI / 2).setPosition(x, 0.19 + i * 0.365, z));
  for (const [mat, list] of byMat) { const g = mergeGeometries(list), o = new THREE.InstancedMesh(g, mat, spots.length); spots.forEach((m, i) => o.setMatrixAt(i, m)); o.castShadow = o.receiveShadow = true; scene.add(o); }
  const screens = [
    tex(640, 360, (c, w, h) => { c.fillStyle = "#07090d"; c.fillRect(0, 0, w, h); const xs = trackXY.map((p) => p[0]), ys = trackXY.map((p) => p[1]), a = Math.min(...xs), b = Math.max(...ys), k = Math.min(380 / (Math.max(...xs) - a), 270 / (b - Math.min(...ys))); c.beginPath(); trackXY.forEach(([x, y], i) => c[i ? "lineTo" : "moveTo"](40 + (x - a) * k, 60 + (b - y) * k)); c.closePath(); c.strokeStyle = "#e10a1d"; c.lineWidth = 9; c.stroke(); c.fillStyle = BONE; c.font = FONT(30); c.fillText("TRACK 1028", 440, 74); c.font = FONT(24, 600); c.fillText("882 m", 440, 112); }),
    tex(640, 360, (c, w, h) => { c.fillStyle = "#07090d"; c.fillRect(0, 0, w, h); c.fillStyle = BONE; c.font = FONT(38); c.fillText("RACEMIND AI", 40, 74); c.font = FONT(110); c.fillText("598.42", 36, 210); c.font = FONT(26, 600); c.fillStyle = "#b9b4aa"; c.fillText("mean reward, 30 fixed tracks", 40, 262); }),
    tex(640, 360, (c, w, h) => { c.fillStyle = "#07090d"; c.fillRect(0, 0, w, h); drawMark(c, 90, 90, 180, BONE, RED); }),
  ];
  const bezel = [], scr = []; for (const [x, s, z0] of [[-5.88, 1, -3.4], [5.88, -1, -0.6]]) for (let i = 0; i < 3; i++) { const z = z0 + i * 1.42; bezel.push(box(0.05, 0.79, 1.34, x, 2.5, z)); const p = add(new THREE.PlaneGeometry(1.27, 0.715).rotateY((s * Math.PI) / 2).translate(x + s * 0.03, 2.5, z), S(new THREE.MeshBasicMaterial({ map: screens[s > 0 ? 2 - i : i] })), scene, false); p.material.color.setScalar(0.85); scr.push(p); } add(mergeGeometries(bezel), dark);

  // Door: seven slats that rise, with floodlight behind
  const door = new THREE.Group(); scene.add(door); const slats = []; for (let i = 0; i < 7; i++) slats.push(box(6, 0.475, 0.08, 0, 0.245 + i * 0.49, -6.55)); add(mergeGeometries(slats), std({ color: "#565c67", roughness: 0.5, metalness: 0.35 }), door);
  const doorSign = add(new THREE.PlaneGeometry(3.1, 1.55).translate(0, 1.85, -6.5), S(new THREE.MeshStandardMaterial({ map: tex(660, 330, (c) => drawNumber(c, 14, 8, 312, "#c40a1a")), transparent: true, roughness: 0.6 })), door, false);
  const outside = add(new THREE.PlaneGeometry(16, 8).translate(0, 2.5, -10), new THREE.MeshBasicMaterial({ color: 0, map: tex(16, 256, (c) => { const g = c.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, "#5d6f9c"); g.addColorStop(0.55, "#ffffff"); g.addColorStop(0.72, "#8d93a3"); g.addColorStop(1, "#22242a"); c.fillStyle = g; c.fillRect(0, 0, 16, 256); }) }), scene, false);
  const spill = add(new THREE.PlaneGeometry(6, 6).rotateX(-Math.PI / 2).translate(0, 0.006, -3.6), new THREE.MeshBasicMaterial({ color: 0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, map: tex(64, 256, (c) => { const g = c.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, "#fff"); g.addColorStop(1, "#000"); c.fillStyle = g; c.fillRect(0, 0, 64, 256); }) }), scene, false); spill.renderOrder = 2;

  // Lights use the same set as the track, so no material has to be rebuilt between scenes.
  const hemi = new THREE.HemisphereLight("#e8edf8", "#4a423e", 1.5), key = new THREE.DirectionalLight("#fff6ea", 2.1); key.position.set(-3.2, 7, 3.4); key.target.position.set(-0.6, 0, -0.6); key.castShadow = true; key.shadow.mapSize.setScalar(light ? 1024 : 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; Object.assign(key.shadow.camera, { left: -4.5, right: 4.5, top: 4.5, bottom: -4.5, near: 1, far: 16 });
  // The ceiling and tubes sit between the lamp and the car, so only the car and driver cast shadows.
  scene.traverse((o) => { if (o.isMesh) o.castShadow = false; }); scene.add(hemi, key, key.target);

  // Scan light: a thin glowing gate that travels along the car
  const beam = new THREE.Group(); scene.add(beam); const glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.4, 3.7, 4.4) }); add(mergeGeometries([box(2.7, 0.018, 0.018, 0, 1.36, 0), box(0.018, 1.36, 0.018, -1.35, 0.68, 0), box(0.018, 1.36, 0.018, 1.35, 0.68, 0), box(2.7, 0.01, 0.03, 0, 0.012, 0)]), glow, beam, false);
  add(new THREE.PlaneGeometry(2.7, 1.36).translate(0, 0.68, 0), new THREE.MeshBasicMaterial({ color: "#8fb4ff", transparent: true, opacity: 0.09, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }), beam, false);
  const glassU = { lo: { value: 0 }, hi: { value: 0 } };
  const glassMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: glassU, vertexShader: "varying vec3 n,v;varying float z;void main(){vec4 w=modelMatrix*vec4(position,1.);z=w.z;vec4 m=viewMatrix*w;n=normalize(normalMatrix*normal);v=normalize(-m.xyz);gl_Position=projectionMatrix*m;}", fragmentShader: "uniform float lo,hi;varying vec3 n,v;varying float z;void main(){if(z<lo||z>hi)discard;float f=pow(1.-abs(dot(normalize(n),normalize(v))),2.6);float e=smoothstep(.10,.0,hi-z)+smoothstep(.10,.0,z-lo);gl_FragColor=vec4(mix(vec3(.22,.45,.95),vec3(.9,.96,1.),f)*(f*.62+.018)+vec3(.5,.7,1.)*e*.25,1.);}" });
  const glass = { mesh: null, set(geo) { this.mesh = add(geo, glassMat, scene, false); this.mesh.renderOrder = 6; this.mesh.visible = false; } };

  // --- People
  const d = buildDriver({ light }); scene.add(d.root); d.root.traverse((o) => { if (o.isMesh || o.isInstancedMesh) o.castShadow = true; });
  const HOME = V(-1.95, 0, -1.55), FACE = 0.1;
  const stepLeg = new d.Limb(d.sleeve, [0.095, 0.085, 0.074, 0.064, 0.058, 0.054], V(-1, 0, 0)), stepBoot = d.boot(); scene.add(stepLeg.mesh, stepBoot);
  const grips = {}; for (const s of [1, -1]) { const h = (grips[s] = d.hand(s, 1)); h.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, 0, -1).cross(V(s, 0, 0)), V(0, 0, -1), V(s, 0, 0))); h.position.set(-s * 0.148, 0.004, 0.066); const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.043, 0.062, 0.34, 26).translate(0, -0.205, 0), d.m.suit); arm.rotation.z = s * 0.16; h.add(arm); hero.steering.add(h); }
  const startBtn = add(new THREE.CylinderGeometry(0.0085, 0.0085, 0.006, 20).rotateX(Math.PI / 2).translate(0.066, -0.028, 0.013), new THREE.MeshBasicMaterial({ color: "#5a0a0a" }), hero.steering, false);
  const swHome = hero.steering.position.clone();

  // Polished floor: a mirrored copy of the car and lamps, seen faintly through the floor
  let mirror = null; if (!light) { mirror = new THREE.Group(); mirror.scale.y = -1; scene.add(mirror); tubes.forEach((t) => mirror.add(new THREE.Mesh(t.o.geometry, t.m))); const c = hero.car.clone(true); c.traverse((o) => { o.castShadow = false; }); mirror.add(c); mirror.userData.car = c; }

  let boot = 0, head = [0, 0]; const shotFor = (g) => shot(g);
  function pose(g) {
    if (d.root.parent !== scene) scene.add(d.root);
    // Lights: rows come on one by one; the first one flickers.
    const on = ROWS.map((_, i) => ss(0, 1, (g - (-0.03 + i * 0.034)) / 0.012)); const fl = g > 0.002 && g < 0.03 ? 0.35 + 0.65 * (Math.sin(g * 1900) > -0.2) : 1; on[0] *= fl;
    if (boot > 0) on.forEach((v, i) => { on[i] = Math.max(v, ss(i * 0.14, i * 0.14 + 0.3, boot)); }); tubes.forEach((t, i) => t.m.color.setRGB(3.1 * on[i], 3.25 * on[i], 3.6 * on[i])); const lvl = on.reduce((a, b) => a + b, 0) / 5; stage.uDark.value = 0.035; stage.uLit.value = mix(4.6, -9, Math.max(clamp((g + 0.005) / 0.15), clamp(boot))); scene.environmentIntensity = 0.3 + 0.35 * lvl;

    // Scan: glass opens nose to tail, then the paint returns nose to tail.
    const hi = mix(-3.2, 2.9, ss(0.3, 0.4, g)), lo = mix(-3.2, 2.9, ss(0.48, 0.545, g)), scanning = g > 0.3 && g < 0.545;
    stage.uLo.value = scanning ? lo : 0; stage.uHi.value = scanning ? hi : 0; glassU.lo.value = lo; glassU.hi.value = hi; if (glass.mesh) glass.mesh.visible = scanning; hero.guts.visible = scanning;
    beam.visible = (g > 0.298 && g < 0.402) || (g > 0.478 && g < 0.547); beam.position.z = g < 0.45 ? hi : lo;

    // Seat: empty until he drops in
    const seated = g >= 0.873, wheelOn = ss(0.878, 0.898, g), close = g >= 0.873 && g < 0.94; hero.pilot.visible = g >= 0.94; for (const s of [1, -1]) grips[s].visible = close; hero.steering.visible = g >= 0.873 || g < 0.79; hero.hands.visible = g >= 0.94; hero.head.visible = true;
    hero.steering.position.set(0, swHome.y + 0.05 * (seated ? 1 - wheelOn : 0), swHome.z + 0.17 * (seated ? 1 - wheelOn : 0));
    const press = ss(0.912, 0.922, g) * (1 - ss(0.928, 0.936, g)), live = g < 0.79 ? 1 : ss(0.92, 0.924, g); hero.screen.material.color.setScalar(0.03 + live * 1.3); startBtn.material.color.setRGB(0.4 + 3 * live, 0.04, 0.03);
    grips[-1].position.set(0.148 - 0.03 * press, 0.004 - 0.03 * press, 0.066 - 0.004 * press);

    // Driver
    const garage = g < 0.79, climbing = g >= 0.8225 && g < 0.873, r = d.root; r.visible = garage || climbing; stepLeg.mesh.visible = stepBoot.visible = g >= 0.79 && g < 0.8225; const H = d.helmet;
    const inside = g > 0.685 && g < 0.79; d.face.visible = !inside; d.legs.visible = garage; H.group.visible = true; H.chin.visible = !inside; H.glass.opacity = inside ? 0.3 : 0.97; H.glass.depthWrite = !inside;
    if (garage) {
      r.position.copy(HOME); r.rotation.y = FACE; const look = ss(0.1, 0.16, g), front = ss(0.555, 0.6, g), up = ss(0.605, 0.635, g), down = ss(0.638, 0.668, g), shut = ss(0.672, 0.682, g), turn = front * Math.PI * 2 * ss(0.565, 0.615, g);
      const tuck = V(0.3, 1.1, 0.12), hold = V(0, 1.2, 0.34), top = V(0, 2.06, 0.08), worn = V(0, 1.677, 0.03), hp = mixV(mixV(mixV(tuck, hold, front), top, up), worn, down); H.group.position.copy(hp); H.group.rotation.set(0, 0.5 * (1 - front) + turn, -0.25 * (1 - front)); H.open(mix(1, 0, shut)); if (inside) { const c = shotFor(g), a = c.l.clone().sub(c.p).normalize(); H.group.rotation.order = "YXZ"; H.group.rotation.set(-Math.asin(a.y), Math.atan2(a.x, a.z) - FACE, 0); }
      const press2 = clamp((1.98 - hp.y) / 0.2) * (down > 0 ? 1 : 0); d.hair.scale.set(1 - 0.1 * press2, 1 - 0.22 * press2, 1 - 0.1 * press2); d.hair.visible = down < 0.85;
      const rest = 1 - front, drop = ss(0.7, 0.72, g);
      for (const s of [1, -1]) {
        const grip = V(hp.x + s * 0.178 * HELMET, hp.y - 0.035 - 0.05 * up, hp.z + 0.01), relaxed = V(s * 0.3, 0.9, 0.09), under = V(tuck.x + 0.12, tuck.y - 0.1, tuck.z + 0.17), start = s > 0 ? under : relaxed, w = mixV(mixV(start, grip.clone().add(V(s * 0.012, -0.055, 0)), front), relaxed, drop);
        const fRest = s > 0 ? V(-0.55, -0.1, 0.7) : V(-0.12, -1, 0.22), fHold = V(-s * 0.1, 0.95, 0.3), pRest = s > 0 ? V(-0.7, 0.5, -0.6) : V(1, 0, 0.1), pHold = V(-s, 0.05, 0.02);
        d.reach(s, w, mixV(mixV(fRest, fHold, front), V(-s * 0.12, -1, 0.22), drop), mixV(mixV(pRest, pHold, front), V(-s, 0, 0.1), drop), mixV(V(s * 0.7, -0.35, -0.75), V(s * 1, -0.5, -0.1), front * (1 - drop)), 0);
      }
      d.face.rotation.set(mix(0.5, -0.02, look) + 0.12 * front * (1 - up) - 0.16 * up * (1 - down) + (g < 0.27 ? head[1] * 0.12 * look : 0), (g < 0.27 ? head[0] * 0.3 * look : 0), 0); d.eyes.forEach((e) => e.rotation.set(g < 0.27 ? head[1] * 0.15 : 0, g < 0.27 ? head[0] * 0.25 : 0, 0));
    } else if (climbing) {
      // Standing in the cockpit, hands on the halo, then dropping into the seat
      const drop = ss(0.85, 0.87, g); r.rotation.y = Math.PI; r.position.set(0, mix(-0.28, -0.9, drop), mix(0.03, 0.0, drop)); H.group.position.set(0, 1.677, 0.03); H.group.rotation.set(0, 0, 0); H.open(0); d.hair.visible = false; d.face.visible = false;
      for (const s of [1, -1]) { const wx = -s * 0.262, wrist = V(-wx, 0.93 - r.position.y, 0.13 + r.position.z + 0.02); const lift = 1 - ss(0.824, 0.836, g); wrist.y += lift * 0.16; d.reach(s, wrist, V(0, -0.75, 0.6), V(-s * 0.35, -0.6, -0.7), V(s * 1, 0.1, -0.4), 1); }
    }
    if (stepLeg.mesh.visible) { const k = ss(0.793, 0.812, g), sole = V(-0.02, mix(1.12, 0.565, k), mix(0.1, -0.08, k)), ankle = sole.clone().add(V(0, 0.15, 0.03)), hip = V(-0.34, mix(1.75, 1.42, k), 0.2), { mid, end } = bend(hip, ankle, 0.45, 0.4, V(0.35, 0.2, -1)); stepLeg.set(hip, mid, end); stepBoot.position.copy(sole); stepBoot.rotation.set(mix(0.35, 0, k), Math.PI, 0); }

    // Door
    const rise = ss(0.945, 0.99, g); door.position.y = rise * 3.4; const L = rise * 2.2; outside.material.color.setRGB(L * 0.1, L * 0.07, L * 0.13); spill.material.color.setRGB(rise * 0.5, rise * 0.52, rise * 0.58); outside.visible = rise > 0; spill.visible = rise > 0; doorSign.visible = rise < 0.6;
    if (mirror) { const c = mirror.userData.car, src = []; hero.car.traverse((o) => src.push(o)); let i = 0; c.traverse((o) => { const q = src[i++]; if (q) { o.visible = q.visible; o.position.copy(q.position); } }); }
  }

  const eye = () => V(HOME.x, 1.715, HOME.z), SHOTS = [
    [0, 0.1, (g) => { const u = ss(0, 0.1, g); return [V(mix(-1.75, -2.5, u), mix(0.3, 0.62, u), mix(4.0, 2.7, u)), V(mix(-0.1, -0.4, u), mix(0.62, 0.7, u), mix(0.9, -0.4, u)), 42]; }],
    [0.1, 0.27, (g) => { const u = ss(0.1, 0.185, g), k = ss(0.185, 0.27, g); return [V(mix(-2.5, -2.05, u) + k * 0.12, mix(0.62, 1.5, u), mix(2.7, 0.5, u) - k * 0.15), V(mix(-0.4, -2.0, u), mix(0.7, 1.33, u), mix(-0.4, -1.55, u)), mix(42, 36, u), -0.5 * u]; }],
    [0.27, 0.55, (g) => { const u = ss(0.275, 0.54, g), a = mix(0.62, -2.15, u), r = mix(4.7, 4.2, u); return [V(Math.sin(a) * -r, mix(2.75, 0.85, u), -Math.cos(a) * r), V(0, 0.45, 0.1), 42, -0.66]; }, "cut"],
    [0.55, 0.69, (g) => { const u = ss(0.57, 0.655, g), k = ss(0.668, 0.69, g), e = eye(); return [V(mix(-2.0, e.x + 0.02, u), mix(1.52, 1.72, u), mix(0.75, HOME.z + 0.62, u) - k * 0.36), V(e.x + 0.0, mix(1.4, 1.725, u), e.z), mix(36, 34, u), -0.32 * (1 - u)]; }, "cut"],
    [0.69, 0.79, (g) => { const u = ss(0.69, 0.79, g), e = eye(); return [V(e.x, 1.722, e.z), V(mix(-1.35, 0.1, u), mix(1.45, 0.62, u), mix(0.6, -0.1, u)), 74]; }, "cut"],
    [0.79, 0.8225, (g) => { const u = ss(0.79, 0.8225, g); return [V(1.0 - u * 0.12, 1.28, -1.15), V(-0.06, 0.74, -0.1), 38]; }, "cut"],
    [0.8225, 0.848, (g) => { const u = ss(0.8225, 0.848, g); return [V(0.5 - u * 0.15, 1.08, -1.15), V(0.02, 0.86, -0.08), 38]; }, "cut"],
    [0.848, 0.873, () => [V(-1.75, 1.05, -1.75), V(0, 0.83, 0), 34], "cut"],
    [0.873, 0.902, (g) => { const u = ss(0.873, 0.902, g); return [V(0.03, 0.93, -0.02 - u * 0.03), V(0, 0.64, -0.4), 58]; }, "cut"],
    [0.902, 0.94, (g) => { const u = ss(0.902, 0.94, g); return [V(0.02, 0.8 - u * 0.012, -0.215 - u * 0.02), V(0.012, 0.632, -0.42), 48]; }, "cut"],
    [0.94, 1.01, (g) => { const u = ss(0.95, 1, g); return [V(0, 1.1, -0.28 - u * 0.05), V(0, 0.92, -6), 66]; }, "cut"],
  ];
  function shot(g) {
    const i = Math.max(0, SHOTS.findIndex((s) => g < s[1])), A = SHOTS[i]; let [p, l, f, off = 0] = A[2](g); const n = SHOTS[i + 1], w = 0.014;
    if (n && !n[3] && g > A[1] - w) { const u = 0.5 * ss(A[1] - w, A[1] + w, g) * 1, [a, b, c, o = 0] = n[2](g); p.lerp(a, u); l.lerp(b, u); f = mix(f, c, u); off = mix(off, o, u); }
    if (i && !A[3] && g < A[0] + w) { const u = ss(A[0] - w, A[0] + w, g), [a, b, c, o = 0] = SHOTS[i - 1][2](g); p.lerp(a, 1 - u); l.lerp(b, 1 - u); f = mix(f, c, 1 - u); off = mix(off, o, 1 - u); }
    return { p, l, f, off };
  }
  /** Black while the camera passes through the visor, white as the door opens. */
  const veil = (g) => { const b = ss(0.68, 0.688, g) * (1 - ss(0.692, 0.7, g)); return b > 0 ? ["#000", b] : ["#0d0e10", ss(0.975, 0.998, g)]; };
  return { scene, pose, shot, veil, driver: d, boot: (k) => { boot = Math.max(0, k); }, glass, PARTS, tagOn: (g, i) => (g > 0.408 ? 0 : 1) * ss(0.33 + i * 0.0, 0.34, g) * (stage.uHi.value > PARTS[i][3].z + 0.15 ? 1 : 0) * (stage.uLo.value < PARTS[i][3].z ? 1 : 0), setHead: (x, y) => { head = [x, y]; }, leave() { stage.uLo.value = stage.uHi.value = 0; stage.uLit.value = -1e6; stage.uDark.value = 1; hero.guts.visible = false; grips[1].visible = grips[-1].visible = false; hero.pilot.visible = hero.hands.visible = hero.steering.visible = true; hero.steering.position.copy(swHome); hero.screen.material.color.setScalar(1.3); } };
}
