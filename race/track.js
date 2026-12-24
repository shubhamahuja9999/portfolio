import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { at, curvature, distToTrack, HALF, LEN, FINISH } from "./path.js";
import { tex, FONT, drawMark, drawNumber, BONE, INK, RED } from "./decals.js";
import { NOISE } from "./person.js";
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

/** Flat ribbon from lateral a to b (left is +), with uv = (across, metres / uvLen). */
function ribbon(a, b, y, uvLen, from = 0, to = LEN, step = 2, skip) {
  const pos = [], uv = [], idx = [], n = Math.ceil((to - from) / step);
  for (let i = 0; i <= n; i++) {
    const s = from + ((to - from) * i) / n, fa = typeof a === "function" ? a(s) : a, fb = typeof b === "function" ? b(s) : b;
    const q = at(s), p = q.p.clone().addScaledVector(q.left, fa), r = q.p.clone().addScaledVector(q.left, fb);
    pos.push(p.x, y, p.z, r.x, y, r.z); uv.push(0, s / uvLen, 1, s / uvLen);
    if (i < n && !(skip && skip(s))) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.setAttribute("normal", new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); return g;
}
const wrap = (t, x = 1, y = 1) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x, y); return t; };
const speckle = (c, w, h, base, amt, n) => { c.fillStyle = base; c.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { const v = rnd(); c.fillStyle = v > 0.5 ? `rgba(255,255,255,${amt * rnd()})` : `rgba(0,0,0,${amt * 2 * rnd()})`; c.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2); } };

/** Asphalt with real grain: procedural noise for colour, relief and shine, and wet patches that reflect. */
function wetAsphalt(m, mirror) {
  if (!mirror) return m; // basic graphics chips keep the plain painted surface
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vW;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvW = (modelMatrix * vec4(position, 1.0)).xyz;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vW;\n${NOISE}`)
      .replace("#include <color_fragment>", `#include <color_fragment>
        float px = length(fwidth(vW.xz)), near = 1.0 - smoothstep(0.015, 0.09, px), grit = vn(vec3(vW.xz * 34.0, 3.0)), wet = smoothstep(0.54, 0.68, 0.7 * vn(vec3(vW.xz * 0.23, 1.0)) + 0.3 * vn(vec3(vW.xz * 0.9, 7.0)));
        diffuseColor.rgb *= mix(1.0, 0.7 + 0.6 * grit, near) * (0.85 + 0.3 * vn(vec3(vW.xz * 0.6, 5.0))) * mix(1.0, 0.5, wet);
        ${"float low = pow(1.0 - clamp(normalize(cameraPosition - vW).y, 0.0, 1.0), 2.0); diffuseColor.a = 1.0 - (0.14 + 0.5 * wet) * (0.4 + 0.6 * low);"}`)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(0.82 - 0.25 * grit * near, 0.2, wet);")
      .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\nnormal = bumped(normal, -vViewPosition, (0.006 * grit * (1.0 - wet) + 0.0012 * vn(vec3(vW.xz * 5.0, 9.0)) * wet) * near);")
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n{ float c = 1.0 - abs(2.0 * vn(vec3(vW.xz * 3.2, 11.0)) - 1.0), d = 1.0 - abs(2.0 * vn(vec3(vW.xz * 4.1 + 20.0, 13.0)) - 1.0); totalEmissiveRadiance += vec3(0.30, 0.36, 0.46) * pow(c * d, 9.0) * wet * near * 0.35; }");
  };
  m.customProgramCacheKey = () => "asphalt"; return m;
}
export function buildTrack(scene, light = false) {
  const root = new THREE.Group(); scene.add(root);
  // Ground layers are painted in order without depth writes, so they never flicker against each other.
  const layer = (g, m, order) => { Object.assign(m, { depthWrite: false, side: THREE.DoubleSide, transparent: !light && order > 2 }); const o = new THREE.Mesh(g, m); o.renderOrder = -20 + order; o.receiveShadow = true; o.frustumCulled = false; root.add(o); return o; };

  const grass = wrap(tex(512, 512, (c, w, h) => { speckle(c, w, h, "#10180f", 0.07, 30000); }), 160, 160);
  layer(new THREE.PlaneGeometry(2400, 2400).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: grass }), 0);
  const run = wrap(tex(256, 256, (c, w, h) => speckle(c, w, h, "#24272b", 0.1, 9000)), 3, 1);
  layer(ribbon(-13.5, 11, 0, 8), new THREE.MeshLambertMaterial({ map: run }), 1);
  const asphalt = wrap(tex(1024, 1024, (c, w, h) => {
    speckle(c, w, h, "#1d1e21", 0.11, 60000);
    const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(0.45, "rgba(0,0,0,.42)"); g.addColorStop(0.85, "rgba(0,0,0,.35)"); g.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = "#8d8a84"; c.fillRect(10, 0, 13, h); c.fillRect(w - 23, 0, 13, h);
  }));
  layer(ribbon(HALF, -HALF, 0, 13), wetAsphalt(new THREE.MeshStandardMaterial({ map: asphalt, roughness: 0.62, metalness: 0.05, envMapIntensity: light ? 0.75 : 0.5 }), !light), 3);

  // Kerbs where the track bends
  const kerb = wrap(tex(64, 256, (c) => { c.fillStyle = "#c9091b"; c.fillRect(0, 0, 64, 128); c.fillStyle = "#a5a29b"; c.fillRect(0, 128, 64, 128); }));
  const bend = (s) => { let m = 0; for (let k = -14; k <= 14; k += 7) m = Math.max(m, Math.abs(curvature(s + k))); return m; };
  for (const side of [1, -1]) layer(ribbon(side * HALF, side * (HALF + 1.15), 0, 3, 0, LEN, 1.5, (s) => bend(s) < 0.012), new THREE.MeshStandardMaterial({ map: kerb, roughness: 0.55 }), 4);

  // Start/finish line and grid boxes
  const lit = { emissive: "#ffffff", emissiveIntensity: 0.25 }, chq = tex(512, 64, (c) => { for (let i = 0; i < 32; i++) for (let j = 0; j < 4; j++) { c.fillStyle = (i + j) % 2 ? "#a5a29b" : "#0b0b0c"; c.fillRect(i * 16, j * 16, 16, 16); } });
  layer(ribbon(HALF - 0.3, -HALF + 0.3, 0, 1, FINISH, FINISH + 1.4, 0.7), new THREE.MeshStandardMaterial({ map: wrap(chq), emissiveMap: chq, ...lit, roughness: 0.7 }), 5);
  const white = new THREE.MeshStandardMaterial({ color: "#7d7a75", roughness: 0.8, envMapIntensity: 0.3 });
  for (let i = 0; i < 5; i++) for (const lat of [4, 0, -4]) {
    const s0 = 2.95 - i * 9 - (lat ? 0 : 4.5) * (i ? 1 : 0); if (i === 0 && lat === -4) continue;
    layer(ribbon(lat - 1.25, lat + 1.25, 0, 1, s0, s0 + 0.16, 0.16), white, 5);
    for (const e of [-1.25, 1.17]) layer(ribbon(lat + e, lat + e + 0.08, 0, 1, s0 - 1.6, s0, 1.6), white, 5);
  }

  // Outer wall with team boards (outside of the lap is always the right-hand side)
  const boards = wrap(tex(4096, 160, (c, w, h) => {
    const items = ["RACEMIND AI", "@", "CREWAI", "PYTHON", "#", "NEXT.JS", "LLMs + AGENTS", "@"], bw = w / items.length;
    items.forEach((t, i) => { const red = i % 2; c.fillStyle = red ? RED : INK; c.fillRect(i * bw, 0, bw, h);
      if (t === "@") drawMark(c, i * bw + bw / 2 - 105, 22, 114, BONE, INK); else if (t === "#") drawNumber(c, i * bw + bw / 2 - 114, 22, 114, BONE);
      else { c.fillStyle = BONE; c.font = FONT(84); c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(t, i * bw + bw / 2, h / 2 + 6, bw - 50); } });
  }));
  const W = -13, pos = [], uv = [], idx = [], n = Math.round(LEN / 2);
  for (let i = 0; i <= n; i++) { const s = (LEN * i) / n, p = at(s, W).p; pos.push(p.x, 0, p.z, p.x, 1.15, p.z); uv.push(-s / 48, 0, -s / 48, 1); if (i < n && distToTrack(p) > 11) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
  const wg = new THREE.BufferGeometry(); wg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); wg.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); wg.setIndex(idx); wg.computeVertexNormals();
  root.add(new THREE.Mesh(wg, new THREE.MeshStandardMaterial({ map: boards, roughness: 0.55, side: THREE.DoubleSide, emissive: "#ffffff", emissiveMap: boards, emissiveIntensity: 0.16 })));

  // Catch fence posts, flood towers and their pools of light
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  const inst = (g, m, list) => { const o = new THREE.InstancedMesh(g, m, list.length); list.forEach((x, i) => o.setMatrixAt(i, x)); o.instanceMatrix.needsUpdate = true; o.frustumCulled = false; root.add(o); return o; };
  const steel = new THREE.MeshStandardMaterial({ color: "#3a3d43", roughness: 0.5, metalness: 0.7 });
  const place = (s, lat, y, face = 0) => { const a = at(s, lat, y); return m4.clone().compose(a.p, q.clone().setFromAxisAngle(up, Math.atan2(a.left.x, a.left.z) + face), new THREE.Vector3(1, 1, 1)); };
  const posts = []; for (let s = 0; s < LEN; s += 6) if (distToTrack(at(s, -13.4).p) > 11) posts.push(place(s, -13.4, 2));
  inst(new THREE.CylinderGeometry(0.04, 0.04, 4, 6), steel, posts);
  const tw = [], lamps = [], pools = [];
  const pool = tex(256, 256, (c) => { const g = c.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, "rgba(255,255,255,.95)"); g.addColorStop(0.35, "rgba(255,255,255,.4)"); g.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = g; c.fillRect(0, 0, 256, 256); });
  for (let s = 8; s < LEN - 10; s += 34) { if (distToTrack(at(s, -18).p) < 14) continue; tw.push(place(s, -18, 9)); lamps.push(place(s, -17.4, 18)); pools.push(place(s, -2, 0)); }
  inst(new THREE.CylinderGeometry(0.14, 0.24, 18, 8), steel, tw);
  const lampG = mergeGeometries([-1.6, -0.55, 0.55, 1.6].flatMap((x) => [0, 0.95].map((y) => new THREE.BoxGeometry(0.85, 0.7, 0.2).rotateX(0.5).translate(x, y, 0))));
  inst(lampG, new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 5.2, 5.8) }), lamps);
  const pl = inst(new THREE.PlaneGeometry(38, 34).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: pool, color: new THREE.Color(0.085, 0.09, 0.105), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), pools); pl.renderOrder = -10;

  // Volumetric light: a soft cone of haze under every floodlight
  if (!light) { const cone = inst(new THREE.CylinderGeometry(1.6, 9.5, 18, 28, 1, true).translate(0, -9, 5), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: "varying vec3 n,v,w;varying float y;void main(){vec4 a=instanceMatrix*vec4(position,1.);w=a.xyz;y=uv.y;vec4 m=modelViewMatrix*a;v=-m.xyz;n=normalMatrix*mat3(instanceMatrix)*normal;gl_Position=projectionMatrix*m;}",
    fragmentShader: `varying vec3 n,v,w;varying float y;${NOISE.split("vec3 bumped")[0]}void main(){float e=pow(abs(dot(normalize(n+1e-5),normalize(v))),2.5),h=.55+.6*vn(w*.22);gl_FragColor=vec4(vec3(.62,.72,1.)*e*h*pow(clamp(y,0.,1.),1.7)*.075*smoothstep(3.,16.,length(v)),1.);}` }), lamps); cone.renderOrder = 7; }

  // Grandstands with crowds beside the grid and along the long straight
  const conc = new THREE.MeshStandardMaterial({ color: "#23252a", roughness: 0.9 }), crowd = [], steps = [], roofs = [], strips = [];
  for (const [from, to] of [[-52, 46], [135, 300], [610, 690]]) for (let s = from; s < to; s += 4) {
    if (distToTrack(at(s, -30).p) < 26) continue;
    for (let r = 0; r < 8; r++) { steps.push(place(s, -21 - r * 1.1, 0.8 + r * 0.32)); for (let k = 0; k < 5; k++) if (rnd() > 0.18) { const a = at(s + k * 0.8 - 1.6 + rnd() * 0.3, -21 - r * 1.1, 1.95 + r * 0.64); crowd.push(m4.clone().compose(a.p, q, new THREE.Vector3(1, 0.85 + rnd() * 0.3, 1))); } }
    roofs.push(place(s, -26, 10)); strips.push(place(s, -21.2, 9.8));
  }
  const st = []; steps.forEach((x, i) => { const r = i % 8, a = x.clone(); a.scale(new THREE.Vector3(1, 1.6 + r * 0.64, 1)); a.elements[13] = (1.6 + r * 0.64) / 2; st.push(a); });
  inst(new THREE.BoxGeometry(4.3, 1, 1.1), conc, st);
  inst(new THREE.BoxGeometry(4.3, 0.18, 11.5).rotateX(0.07), steel, roofs);
  inst(new THREE.BoxGeometry(4.3, 0.08, 0.12), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 0.12, 0.16) }), strips);
  const cr = inst(mergeGeometries([new THREE.CylinderGeometry(0.2, 0.15, 0.5, 6, 1), new THREE.IcosahedronGeometry(0.115, 0).translate(0, 0.4, 0)].map((g) => { const b = g.index ? g.toNonIndexed() : g; b.computeVertexNormals(); return b; })), new THREE.MeshLambertMaterial(), crowd);
  const pal = ["#6d0a13", "#570810", "#75716a", "#15181e", "#3c0a0f", "#454850", "#1f2736"].map((x) => new THREE.Color(x)); crowd.forEach((_, i) => cr.setColorAt(i, pal[Math.floor(rnd() * pal.length)]));

  // Start gantry with the five lights
  const gan = new THREE.Group(), ga = at(17); gan.position.copy(ga.p); gan.rotation.y = Math.atan2(-ga.dir.x, -ga.dir.z); root.add(gan);
  const box = (w, h, d, x, y, z, m = steel) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; gan.add(o); return o; };
  for (const x of [-9, 9]) box(0.5, 7.4, 0.5, x, 3.7, 0); box(18.5, 1.5, 0.6, 0, 7.1, 0, new THREE.MeshStandardMaterial({ color: "#0c0d10", roughness: 0.5 }));
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(18.4, 1.4), new THREE.MeshBasicMaterial({ map: tex(2048, 156, (c, w, h) => { c.fillStyle = INK; c.fillRect(0, 0, w, h); c.fillStyle = RED; c.fillRect(0, h - 12, w, 12); drawMark(c, 60, 26, 96, BONE, RED); drawNumber(c, w - 250, 26, 96, BONE); }) })); sign.position.set(0, 7.1, 0.32); gan.add(sign);
  const lights = []; for (let i = 0; i < 5; i++) { const x = (i - 2) * 1.35; box(1.05, 2, 0.4, x, 5.6, 0.1, new THREE.MeshStandardMaterial({ color: "#08080a", roughness: 0.6 })); const m = new THREE.MeshBasicMaterial({ color: "#1a0505" }); for (const y of [5.15, 6.05]) { const d = new THREE.Mesh(new THREE.CircleGeometry(0.33, 28), m); d.position.set(x, y, 0.31); gan.add(d); } lights.push(m); }

  // Distant hills, so the horizon is not a ruler-straight line
  { const c = at(LEN * 0.45, 0).p, pos = [], idx = [], n = 180; for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, h = 13 + 9 * Math.sin(a * 3 + 1) + 6 * Math.sin(a * 7 + 2) + 2.5 * Math.sin(a * 23), R = 620; pos.push(c.x + Math.cos(a) * R, -2, c.z + Math.sin(a) * R, c.x + Math.cos(a) * R, Math.max(5, h * 1.5), c.z + Math.sin(a) * R); if (i < n) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const o = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: "#07080d", side: THREE.DoubleSide, fog: false })); o.frustumCulled = false; root.add(o); }

  // Sky
  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, vertexShader: "varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec3 d; float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.2)))*43758.5);} void main(){vec3 n=normalize(d);float y=max(n.y,0.);
      vec3 c=mix(vec3(.075,.027,.036),vec3(.014,.017,.036),smoothstep(0.,.16,y));c=mix(c,vec3(.004,.005,.013),smoothstep(.12,.6,y)); vec2 g=vec2(atan(n.z,n.x)*160.,n.y*160.);float s=h(floor(g));float r=length(fract(g)-.5);
      c+=step(.988,s)*smoothstep(.22,.0,r)*smoothstep(.12,.4,y)*.7; gl_FragColor=vec4(c,1.);}` }));
  sky.renderOrder = -50; sky.frustumCulled = false; scene.add(sky);
  return { lights, sky };
}
