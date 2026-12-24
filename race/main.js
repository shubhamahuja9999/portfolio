import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { buildCar, ghostGeometry } from "./car.js";
import { buildTrack } from "./track.js";
import { at, ghosts, heroPose, trackXY, T_MAX, GHOST_END, FINISH } from "./path.js";
import { inProject, projectCard, preloadPictures, BOARDS, CERTS } from "./content.js";
import { Launch } from "./launch.js";
import { Sound, gearbox } from "./sound.js";
import { addWall, addBoards, addQuests, buildData, buildPit, buildPodium, lateTime, setFound, T_WALL, trophyAt, LATE_COPY, LATE_CUES } from "./finale.js";
import { loadPerson } from "./person.js";
import { buildGarage, CUES, COPY as GCOPY, HUD, RADIO } from "./garage.js";

const $ = (s) => document.querySelector(s), lamps = [...document.querySelectorAll("#load span")];
const step = async (i) => { performance.mark("step" + i); lamps[i].classList.add("on"); await new Promise((r) => setTimeout(r, 30)); };
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, phone = matchMedia("(max-width: 700px)").matches;
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

await Promise.all([document.fonts.load('italic 800 40px "Saira Variable"'), document.fonts.load('800 40px "Saira Variable"')]); await step(0);

const renderer = new THREE.WebGLRenderer({ canvas: $("#gl"), powerPreference: "high-performance", antialias: false });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
// Integrated and phone graphics start in a lighter mode; everything else starts at full quality.
const gpu = (() => { const g = renderer.getContext(), e = g.getExtension("WEBGL_debug_renderer_info"); return e ? String(g.getParameter(e.UNMASKED_RENDERER_WEBGL)) : ""; })();
const light = phone || (/Intel|Mali|Adreno|SwiftShader/i.test(gpu) && !/Arc/i.test(gpu));
const person = loadPerson(); person.catch(() => {}); // handled where it is awaited
const scene = new THREE.Scene(); scene.fog = new THREE.FogExp2("#0d0a10", 0.0032);
const camera = new THREE.PerspectiveCamera(40, 1, 0.08, 1500);

// Reflections: a dark studio with long light strips, like a floodlit night circuit.
{ const s = new THREE.Scene(); s.background = new THREE.Color("#07080c");
  const strip = (w, h, d, x, y, z, i, c = "#ffffff") => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i) })); o.position.set(x, y, z); s.add(o); };
  strip(1.1, 0.2, 16, -5, 6, 0, 16, "#eaf1ff"); strip(1.1, 0.2, 16, 5, 6, 0, 16, "#eaf1ff"); strip(9, 0.2, 0.8, 0, 7, -6, 12); strip(0.3, 1, 14, -10, 1.8, 0, 3, "#ffb9a8"); strip(0.3, 1, 14, 10, 1.8, 0, 3, "#b8ccff"); strip(40, 0.1, 40, 0, -2, 0, 0.05);
  const p = new THREE.PMREMGenerator(renderer); scene.environment = p.fromScene(s, 0.025).texture; scene.environmentIntensity = 0.8; }
const hemi = new THREE.HemisphereLight("#8fa3cf", "#1a1210", 0.55); scene.add(hemi);
const key = new THREE.DirectionalLight("#fff4e6", 2.3); key.castShadow = true; key.shadow.mapSize.setScalar(light ? 1024 : 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.shadow.radius = 2.5;
Object.assign(key.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 50 }); scene.add(key, key.target);
await step(1);

const { lights, sky } = buildTrack(scene, light), wall = addWall(scene, light), boards = addBoards(scene), quests = addQuests(scene); await step(2);
const hero = buildCar(); const heroRoot = new THREE.Group(); heroRoot.add(hero.car); scene.add(heroRoot); await step(3);
await person; const garage = buildGarage(hero, light); garage.scene.environment = scene.environment;

// Soft contact shadow
const blob = new THREE.CanvasTexture(Object.assign(document.createElement("canvas"), { width: 128, height: 256 }));
{ const c = blob.image.getContext("2d"); c.filter = "blur(14px)"; c.fillStyle = "#000"; c.fillRect(28, 34, 72, 188); }
const contact = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 7).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blob, transparent: true, opacity: 0.9, depthWrite: false })); contact.renderOrder = -5; contact.position.y = 0.002; heroRoot.add(contact);

// --- Planar reflection: an upside-down copy of the car, seen through the wet patches of the track
const puddle = light ? null : new THREE.Group(); if (puddle) { puddle.scale.y = -1; const c = hero.car.clone(true); c.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = false; o.renderOrder = -18.5; } }); /* after the ground, before the asphalt */ puddle.add(c); scene.add(puddle); puddle.userData.car = c; }
function reflect() { if (!puddle) return; puddle.position.copy(heroRoot.position); puddle.rotation.y = heroRoot.rotation.y; const src = []; hero.car.traverse((o) => src.push(o)); let i = 0; puddle.userData.car.traverse((o) => { const q = src[i++]; if (q) { o.visible = q.visible; o.position.copy(q.position); o.quaternion.copy(q.quaternion); } }); }

// --- Ghosts: see-through cars on their recorded lines
const INFO = { "400k": ["#ff5a64", "AI after 400K steps"], "900k": ["#58b7ff", "AI after 900K steps (published)"], "100k": ["#ffb01f", "AI after 100K steps"], random: ["#b9c0cc", "Untrained AI"] };
const gGeo = ghostGeometry(buildCar(0.42).car), G = {}; garage.glass.set(gGeo);
const partTags = garage.PARTS.map(([a, b, s]) => { const t = document.createElement("div"); t.className = "part"; t.style.color = s > 0 ? "#3ddc84" : "#ff6b74"; t.innerHTML = `<b>${b}</b> ${a}`; $("#tags").append(t); return t; });
for (const [k, [col, name]] of Object.entries(INFO)) {
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(col) }, o: { value: 1 } },
    vertexShader: "varying vec3 n,v;void main(){vec4 m=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-m.xyz);gl_Position=projectionMatrix*m;}",
    fragmentShader: "uniform vec3 c;uniform float o;varying vec3 n,v;void main(){float f=pow(1.-abs(dot(normalize(n),normalize(v))),2.2);gl_FragColor=vec4(mix(c,vec3(1.),f*.45)*(f*1.15+.045)*o,1.);}" });
  const pre = new THREE.MeshBasicMaterial({ colorWrite: false }), o = new THREE.Group(), a = new THREE.Mesh(gGeo, pre), b = new THREE.Mesh(gGeo, mat);
  a.renderOrder = 5; b.renderOrder = 6; mat.depthFunc = THREE.LessEqualDepth; o.add(a, b); scene.add(o);
  const tag = document.createElement("div"); tag.textContent = name; tag.style.color = col; $("#tags").append(tag);
  G[k] = { o, mat, tag, tagW: 0, ...ghosts[k] };
}

// --- Launch smoke: every puff is a pure function of time, so scrolling back rewinds it.
const PUFF = phone ? 70 : 150; const sg = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1));
{ const a = new Float32Array(PUFF * 4), p = new Float32Array(PUFF * 3); for (let i = 0; i < PUFF; i++) { const t = (i / PUFF) * 1.7, h = heroPose(t), side = i % 2 ? 1 : -1, l = new THREE.Vector3(h.dir.z, 0, -h.dir.x), q = h.p.clone().addScaledVector(h.dir, -1.8).addScaledVector(l, side * 0.78); a.set([t, Math.random(), Math.random(), side], i * 4); p.set([q.x, 0.15, q.z], i * 3); }
  sg.setAttribute("a", new THREE.InstancedBufferAttribute(a, 4)); sg.setAttribute("p", new THREE.InstancedBufferAttribute(p, 3)); sg.instanceCount = PUFF; }
const smoke = new THREE.Mesh(sg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 } },
  vertexShader: "attribute vec4 a;attribute vec3 p;uniform float t;varying vec2 u;varying float o;void main(){float g=t-a.x;u=uv-.5;o=g<0.?0.:smoothstep(0.,.12,g)*(1.-smoothstep(.5,2.6,g))*.085;float s=.5+max(g,0.)*1.7;vec3 q=p+vec3((a.y-.5)*g*1.6,g*(.35+a.z*.5),(a.z-.5)*g*1.6);vec4 m=viewMatrix*vec4(q,1.);m.xy+=(uv-.5)*s;gl_Position=projectionMatrix*m;if(o<=0.)gl_Position=vec4(2.);}",
  fragmentShader: "varying vec2 u;varying float o;void main(){float d=smoothstep(.5,.05,length(u));gl_FragColor=vec4(vec3(.62,.6,.62),d*o);}" })); smoke.frustumCulled = false; smoke.renderOrder = 8; scene.add(smoke);

// --- Picture finishing
const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: light ? 2 : 4 });
const composer = new EffectComposer(renderer, target); composer.renderTarget1.samples = 0; // only the 3D image needs anti-aliasing
 const stagePass = new RenderPass(garage.scene, camera); composer.addPass(stagePass);
const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.3, 0.5, 1.15); composer.addPass(bloom);
{ const full = bloom.setSize.bind(bloom); bloom.setSize = (w, h) => full(w * (light ? 0.4 : 0.6), h * (light ? 0.4 : 0.6)); }
const rush = new ShaderPass({ defines: { TAPS: light ? 5 : 9 }, uniforms: { tDiffuse: { value: null }, k: { value: 0 }, g: { value: 0 }, t: { value: 0 } }, vertexShader: "varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}",
  fragmentShader: "uniform sampler2D tDiffuse;uniform float k,g,t;varying vec2 u;float h(float x){return fract(sin(x*12.9898+floor(t)*4.13)*43758.5453);}void main(){vec2 d=u-vec2(.5,.52);float r=smoothstep(.16,.75,length(d));vec3 c=texture2D(tDiffuse,u).rgb;if(g>.001){vec2 q=u;float s=floor(u.y*24.+h(3.)*6.);q.x+=(h(s)-.5)*g*.22*step(.5,h(s+7.));vec2 o=vec2(.016*g,0.);c=vec3(texture2D(tDiffuse,q+o).r,texture2D(tDiffuse,q).g,texture2D(tDiffuse,q-o).b);}else if(k*r>.001){for(int i=1;i<TAPS;i++)c+=texture2D(tDiffuse,u-d*r*k*float(i)/float(TAPS)).rgb;c/=float(TAPS);}c*=1.-.42*smoothstep(.45,.95,length(d));gl_FragColor=vec4(c,1.);}" });
composer.addPass(rush); composer.addPass(new OutputPass());
let dirty = true, ratio = Math.min(devicePixelRatio, phone ? 1.35 : light ? 1 : 1.75);
const fullRatio = ratio; let good = 0;
function resize() { const w = innerWidth, h = innerHeight; camera.aspect = w / h; renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); composer.setPixelRatio(ratio); composer.setSize(w, h); camera.updateProjectionMatrix(); dirty = true; }
addEventListener("resize", resize); resize();

// --- Scroll to race time. The first quarter is the grid; the lap is slowed so each moment can be read.
const P0 = 0.2, P1 = 0.95;
const TT = [[0, 0], [0.15, 2.3], [0.235, 3.3], [0.385, 6], [0.573, 8.2], [0.8, T_WALL]];
const raceTime = (p) => { if (p > 0.8) return lateTime(Math.max(1, p), T_MAX); const x = Math.min(1, Math.max(0, (p - P0) / (P1 - P0))); for (let i = 0; i < TT.length - 1; i++) if (x <= TT[i + 1][0]) { const [a, b] = TT[i], [c, d] = TT[i + 1]; return b + ((d - b) * (x - a)) / (c - a); } return T_MAX; };

const COPY = [
  [0, 0.085, "<h2>Race the AI I trained.</h2><p>You drive the red car. Your rival is the see-through one: a neural network that taught itself to race.</p>"],
  [0.095, 0.19, "<h2>Its lap is real.</h2><p>Every see-through car replays a lap my AI actually drove in testing.</p>"],
  [0.235, 0.33, "<h2>At first it could barely move.</h2><p>Untrained, it never reaches the first corner.</p>"],
  [0.345, 0.485, "<h2>Then it found the throttle. Too much of it.</h2><p>After 100,000 practice steps: flat out, then off the track.</p>"],
  [0.5, 0.588, "<h2>Then, one perfect lap.</h2><p>After 400,000 steps: a clean lap in 14.5 seconds.</p>"],
  [0.6, 0.69, "<h2>But one lap proves nothing.</h2><p>So I tested it on 30 tracks. The fast one averaged 386. The steady one averaged 598.42. I published the steady one.</p>"],
  [0.702, 0.795, projectCard("racemind", "<small>Baseline 95% CI 544.78 to 652.05.</small>")],
  ...LATE_COPY,
];

// --- Shots. Each returns a camera position, a look-at point and a lens.
const v = (x, y, z) => new THREE.Vector3(x, y, z);
const rel = (h, f, l, y) => { const left = v(h.dir.z, 0, -h.dir.x); return h.p.clone().addScaledVector(h.dir, f).addScaledVector(left, l).setY(y); };
const gPose = (k, p) => { const q = G[k].at(raceTime(p)); return { p: q.p, dir: v(-Math.sin(q.yaw), 0, -Math.cos(q.yaw)) }; };
const SHOTS = [
  [0, 0.09, (h, p) => { const u = ss(0, 0.09, p), a = 2.55 - u * 1.75, r = 5.6 - u * 0.5; return [rel(h, Math.cos(a) * r, Math.sin(a) * r, 0.75 + u * 0.55), rel(h, -0.1, 0, 0.5), 38]; }],
  [0.09, 0.15, (h, p) => { const u = ss(0.09, 0.15, p); return [rel(h, 7.9 - u * 0.8, -1.2 - u * 0.5, 1.2), rel(h, 0, -1.1, 0.5), 42]; }],
  [0.15, 0.246, (h, p) => { const u = ss(0.15, 0.2, p), k = ss(0.2, 0.24, p); return [rel(h, -7.2 - k * 1.1, -0.4 + k * 0.3, 1.3 - k * 0.25), rel(h, 9, 1.4 - k * 0.8, 1.4 + (1 - u) * 0.9 - k * 0.5), 48 + k * 16]; }],
  [0.246, 0.3, (h, p) => { const u = ss(0.225, 0.29, p), r = G.random.at(raceTime(p)).p.setY(0.5); return [at(-7.5, -3.6 - u * 0.6, 1.2).p, at(16, 2.5, 1).p.lerp(r, 0.25 + u * 0.35), 48]; }, "static"],
  [0.3, 0.375, (h) => [rel(h, -16, 4, 15), rel(h, 9, -1, 0), 46], "cut"],
  [0.375, 0.475, (h, p) => { const t = raceTime(p), g = G["100k"].at(t).p, a = G["100k"].at(5.15).p, b = G["100k"].at(4.95).p, d = a.clone().sub(b).normalize(); return [a.clone().addScaledVector(d, 9).add(v(d.z * -5, 1.5, d.x * 5)), g.setY(0.6), 30 - 8 * (1 - ss(3.4, 5, t))]; }, "static"],
  [0.475, 0.565, (h) => [rel(h, 2.4, 6.2, 1.25), rel(h, 1.8, -2.5, 0.55), 46], "cut"],
  [0.565, 0.605, (h) => [rel(h, -0.3, 0, 1.12), rel(h, 14, -0.6, 0.2), 68], "cut"],
  [0.605, 0.625, (h) => [rel(h, 7.6, 1.3, 0.85), rel(h, -1, 1.5, 0.6), 44], "cut"],
  [0.625, 0.79, (h, p) => { const u = ss(0.625, 0.79, p), g = gPose("900k", p); return [rel(g, 6.6 - u * 1.4, 3.6, 1.3), rel(g, 0, 1.5, 0.45), 44]; }, "cut"],
  [0.79, 1, (h) => [rel(h, -8.2, 1.4, 2.4), rel(h, 9, -1.2, 0.5), 50], "cut"],
  [1, 1.27, (h, p) => { const u = ss(1, 1.27, p); return [rel(h, -3.4 + u, -4.4, 1.05), rel(h, 0.9, 6.5, 1.75), 56]; }, "cut"],
  [1.27, 1.565, (h, p) => { const u = ss(1.27, 1.565, p); return [at(588.5 - u * 2.5, 14.6 - u * 0.5, 2.75).p, at(574, 9.6, 1.35).p, 50]; }, "static"],
  [1.565, 2, (h, p) => { const u = ss(1.565, 2, p); return [at(633.5 - u * 1.2, 17.8 - u * 0.7, 2.6).p, at(637.6 - u * 0.8, 9, 2.0).p, 52]; }, "static"],
  [2, 2.99, (h, p) => { const k = calm ? 0 : ss(2.02, 2.1, p) * 0.05; return [rel(h, -0.3, k * Math.sin(p * 900), 1.12 + k * Math.sin(p * 1300)), rel(h, 14, -0.6, 0.2), 68]; }, "cut"],
  [2.99, 5, (h, p) => { const u = (p - 4) * 6; return [rel(h, -7.6, 0.5 + 0.25 * Math.sin(u), 1.0), rel(h, 15, -0.4, 3.0), 58]; }, "cut"],
  [5, 5.42, () => { const f = at(FINISH + 5, 9.3, 1.1); return [f.p, null, 33]; }, "static"],
  [5.42, 6.01, (h, p) => { const u = ss(5.42, 6, p), a = 1.15 - u * 0.55; return [rel(h, Math.cos(a) * 6.4, Math.sin(a) * 6.4, 1.2), rel(h, 0, 0, 0.5), 38]; }, "cut"],
  [6.01, 9.01, (h) => [rel(h, -8.4, 2.6, 1.9), rel(h, 14, innerWidth < innerHeight ? -4.6 : -0.4, 3.1), 50], "static"],
];
const finishLook = at(FINISH - 3, 1, 0.6).p;
function shot(p, h) {
  const i = Math.max(0, SHOTS.findIndex((s) => p < s[1])), S = SHOTS[i]; let [pos, look, fov] = S[2](h, p);
  if (!look) look = h.p.clone().setY(0.6).lerp(finishLook, ss(5.2, 5.42, p) * 0.5);
  const next = SHOTS[i + 1], w = 0.012;
  if (next && !next[3] && p > S[1] - w) { const u = ss(S[1] - w, S[1] + w, p), [a, b, c] = next[2](h, p); pos.lerp(a, u); look.lerp(b, u); fov += (c - fov) * u; }
  if (i && !S[3] && p < S[0] + w) { const u = ss(S[0] - w, S[0] + w, p), [a, b, c] = SHOTS[i - 1][2](h, p); pos.lerp(a, 1 - u); look.lerp(b, 1 - u); fov += (c - fov) * (1 - u); }
  return [pos, look, fov, S[3] === "static"];
}

// --- Track map
const xs = trackXY.map((q) => q[0]), ys = trackXY.map((q) => q[1]), mx = Math.min(...xs), my = Math.max(...ys), ms = Math.min(200 / (Math.max(...xs) - mx), 150 / (my - Math.min(...ys)));
const mp = (x, z) => [(10 + (x - mx) * ms).toFixed(1), (10 + (my + z) * ms).toFixed(1)];
const loop = `M${trackXY.map(([x, y]) => mp(x, -y)).join("L")}Z`;
// Scenes in story order, used by the arrow keys: [name, where a jump lands, where the section begins]
const STOPS = [["Garage", -1, -1], ["Vehicle Console", -0.708, -0.73], ["Cockpit", -0.21, -0.45], ["The start", 0.006, 0], ["RaceMind AI", 0.71, 0.2], ["Anomaly Detection", 2.7, 2], ["Side quests", 8.1, 8], ["Upthrust", 1.06, 1], ["Bonami", 1.62, 1.56], ["Skills", 3.1, 3], ["Journey", 4.04, 4], ["Certificates", 6.3, 6], ["Contact", 7.6, 7]];
// The line at the top of every scene: what this is, its name, and what the picture means
const CONTEXT = {
  Garage: ["Welcome", "Shubham Ahuja, AI engineer", "A race weekend in my garage. Each stop shows one part of my work."],
  "Vehicle Console": ["Project 1 of 3", "Vehicle Intelligence Console", "My app that prices used cars. The labels show what moved this car's price."],
  Cockpit: ["Project 2 of 3", "RaceMind AI", "Suiting up to race an AI driver I trained."],
  "The start": ["Project 2 of 3", "RaceMind AI", "Red car: you. See-through car: the AI I trained."],
  "RaceMind AI": ["Project 2 of 3", "RaceMind AI", "Each see-through car is my AI after a different amount of practice."],
  "Anomaly Detection": ["Project 3 of 3", "Anomaly Detection Pipeline", "Each dot is a location report. Our system finds the one that is wrong."],
  "Side quests": ["Side quests", "Qualifying lap", "Smaller projects from my GitHub. Each big screen is one of them."],
  Upthrust: ["Internship 1 of 2", "Upthrust.io", "The three stands are the three AI agent systems I built there."],
  Bonami: ["Internship 2 of 2", "Bonami Software", "The wall shows client issues going from open to done."],
  Skills: ["Skills", "What I work with", "Each tyre carries one group of skills."],
  Journey: ["Journey", "2023 to today", "Each bridge over the track is one milestone."],
  Certificates: ["Certificates", "Research, certificates and hackathons", "Each stand holds one achievement."],
  Contact: ["Contact", "Let's talk", "Send a message, or take my résumé."],
};
const CHAPTER = { Driver: "Who I am", Projects: "Three live apps", "Side quests": "Five smaller projects", Internships: "Two teams, 2025 and 2026", Skills: "What I work with", Journey: "2023 to today", Certificates: "Research and awards", Contact: "Let's talk" };
const NS = STOPS.length;
// What visitors choose from: [sign, scenes it covers, where a click lands (or a board that opens), sign position on the map panel]
const SIGNS = [["Driver", ["Garage"], -1, 340, 152], ["Projects", ["Vehicle Console", "Cockpit", "The start", "RaceMind AI", "Anomaly Detection"], "board", 200, 86], ["Side quests", ["Side quests"], "board", 236, 176], ["Internships", ["Upthrust", "Bonami"], "board", 152, 148], ["Skills", ["Skills"], 3.1, 142, 230], ["Journey", ["Journey"], 4.04, 212, 230], ["Certificates", ["Certificates"], 6.3, 256, 262], ["Contact", ["Contact"], 7.6, 338, 208]];
const signOf = (scene) => SIGNS.findIndex((x) => x[1].includes(scene));
$("#map").innerHTML = `<path d="${loop}" class="road"/>${STOPS.map(([n], i) => `<path d="${loop}" class="seg s${signOf(n)}" data-go="${SIGNS[signOf(n)][0]}" pathLength="${NS}" stroke-dasharray="1.02 ${NS}" stroke-dashoffset="${-i}"/>`).join("")}<g class="me"><path d="M-11 -2.2L-4 -3.4L4 -4.4L9 -3L9 3L4 4.4L-4 3.4L-11 2.2Z"/><path class="tyres" d="M-8.5 -6.2h4.6v3h-4.6zM-8.5 3.2h4.6v3h-4.6zM4 -7.2h5.4v3.4h-5.4zM4 3.8h5.4v3.4h-5.4z"/></g>`;
$("header svg").innerHTML = '<path fill="#f4f0e8" d="M40.55 0L110.8 0L104.9 22L42.9 22L38.35 39L86.35 39L96.6 53L87.75 86L70 100L0 100L5.9 78L67.9 78L72.45 61L24.45 61L14.2 47L23.04 14ZM90 100L150.8 0L178.8 0L186 100L162 100L156.76 30L114 100Z"/><path fill="#e10a1d" d="M125 100L148.18 62L151 100Z"/>';

let still = false, look = false, inGarage = null; const orbit = new OrbitControls(camera, document.body); orbit.enabled = false; orbit.enableDamping = true; orbit.minDistance = 2.2; orbit.maxDistance = 14; orbit.maxPolarAngle = 1.52; orbit.enablePan = false;
document.body.style.touchAction = "pan-y";
$("#look").onclick = () => { look = !look; dirty = true; document.body.classList.toggle("look", look); document.body.style.touchAction = look ? "none" : "pan-y"; orbit.enabled = look; if (look) { orbit.target.copy(heroRoot.position).setY(0.5); camera.clearViewOffset(); orbit.maxDistance = inGarage ? 5.4 : mode === "track" ? 14 : 7; camera.position.copy(inGarage ? v(3.5, 1.7, -3.3) : mode !== "track" ? v(-3.6, 1.7, mode === "podium" ? 3.4 : -4.4) : rel(pose, 3.6, 3.8, 1.5)); } };

let w = 0, p = 0, goal = 0, pose = heroPose(0), copyI = -2, last = performance.now(), slow = 0, frames = 0; const sampled = [];
let speed = 0, drive = 0, held = 0; // held: 1 while a drive key is down, -1 for reverse
const read = () => { goal = scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight); }; addEventListener("scroll", read, { passive: true }); read(); w = goal;
const tmp = v(0, 0, 0);

const RACE_RADIO = []; // team radio is kept to the helmet scene, so nothing competes with the project text
function say(line) { $("#radio").innerHTML = line ? `<b>${line[2]}</b> ${line[3]}` : ""; }

// --- Hold to launch
const PIN = 0.186, launch = new Launch(); let lastP = 0, armedAt = 0, revs = 0, shown = "", resultAt = 0;
function pinTo(x) { if (launch.phase === "armed" && armedAt < launch.t) armedAt = launch.t; w = goal = toW(x); speed = 0; scrollTo(0, w * (document.documentElement.scrollHeight - innerHeight)); }
const TEXT = { armed: ["Hold to build revs", phone ? "Press and hold anywhere. Let go when the lights go out." : "Hold the mouse or the space bar. Let go when the lights go out."], hold: ["Wait for it", "Let go when all five lights go out."], out: ["Go!", "Let go!"], auto: ["Here we go", "Lights out in a moment."] };
function showLaunch(now) {
  const on = launch.waiting; document.body.classList.toggle("launching", on);
  revs += ((launch.phase === "hold" || launch.phase === "out" ? 0.86 + 0.09 * Math.sin(now * 0.011) : 0.12) - revs) * 0.09; $("#revs i").style.transform = `scaleX(${revs.toFixed(3)})`;
  const key = on ? launch.phase + (launch.short ? "s" : "") : ""; if (key !== shown) { shown = key; if (on) { const [a, b] = launch.short && launch.phase === "armed" ? ["Keep holding", TEXT.armed[1]] : TEXT[launch.phase]; $("#launch h2").textContent = a; $("#launch p").textContent = b; } }
  if (launch.result && launch.phase === "go" && resultAt !== launch.t) {
    resultAt = launch.t; const r = launch.result, best = launch.best !== null && r.time !== undefined && launch.best < r.time ? ` Your best is ${launch.best.toFixed(3)} s.` : "";
    $("#result").innerHTML = r.auto ? "" : `<b>${r.jump ? "Jump start" : r.late ? "Still there?" : r.time.toFixed(3) + " s"}</b><span>${r.jump ? "We'll let that one go." : r.late ? "The lights went out a while ago." : "Your reaction time." + best}</span><button type="button">Try again</button>`; const b = $("#result button"); if (b) b.onclick = () => { $("#result").innerHTML = ""; launch.phase = "idle"; lastP = 0; pinTo(0.176); goal = toW(PIN + 0.0005); scrollTo(0, goal * (document.documentElement.scrollHeight - innerHeight)); dirty = true; };
  }
  if ($("#result").innerHTML && launch.phase === "done" && (p > 0.42 || p < 0.15)) $("#result").innerHTML = "";
}
const holdable = (e) => launch.waiting && !look && !e.target.closest?.("header, a, #result, #track, #list");
addEventListener("pointerdown", (e) => { if (e.button === 0 && holdable(e)) { launch.press(performance.now()); swipe = e.clientY; } });
addEventListener("pointerup", () => launch.release(performance.now())); addEventListener("pointercancel", () => launch.release(performance.now())); addEventListener("blur", () => launch.release(performance.now()));
let swipe = 0; addEventListener("pointermove", (e) => { if (e.pointerType === "touch" && launch.phase === "hold" && swipe - e.clientY > 90) launch.go(performance.now(), { auto: true }); }, { passive: true });
addEventListener("contextmenu", (e) => { if (launch.waiting) e.preventDefault(); });
addEventListener("keyup", (e) => { if (e.code === "Space") launch.release(performance.now()); });

// --- Sound: off until the visitor asks for it
let sound = null, soundOn = false, heard = { w: 0, t: 0, now: 0, gear: 1, shift: 0, move: 0, dist: 0, quiet: 0, lamps: 0, phase: "", done: false };
$("#sound").onclick = async () => {
  if (!sound) sound = new Sound(new (window.AudioContext || window.webkitAudioContext)());
  soundOn = !soundOn; $("#sound").setAttribute("aria-label", soundOn ? "Sound is on" : "Sound is off"); $("#sound").setAttribute("aria-pressed", soundOn);
  if (soundOn) { await sound.c.resume(); heard.w = w; heard.now = 0; sound.volume(0.6); } else { sound.volume(0); setTimeout(() => { if (!soundOn) sound.c.suspend(); }, 350); }
};
document.addEventListener("visibilitychange", () => { if (sound && soundOn) document.hidden ? sound.c.suspend() : sound.c.resume(); });
const ear = new THREE.Vector3(), side = new THREE.Vector3();
function listen(now) { // runs every frame, even when the picture is still
  if (!soundOn || inGarage === null || now - heard.now < 28) return; const h = heard, // 30 updates a second is plenty; the sound engine glides between them
    dt = Math.min(0.1, (now - h.now) / 1000 || 0.016); h.now = now; const P = toP(w), g = P + 1, was = toP(h.w);
  h.quiet = Math.abs(w - h.w) > 1e-6 || launch.waiting ? 0 : h.quiet + dt; const awake = 1 - ss(0.8, 2.6, h.quiet); // silence soon after the visitor stops
  if (P > was && P - was < 0.06) for (const [x, name] of [...CUES.map(([x, n]) => [x - 1, n]), ...LATE_CUES]) if (was < x && P >= x) sound.play(name);
  if (inGarage) {
    const blip = ss(0.93, 0.936, g) * (1 - ss(0.94, 0.955, g)); sound.engine(4300 + 2600 * blip, 0.25 + 0.5 * blip, ss(0.927, 0.932, g) * (0.11 + 0.06 * blip) * awake); h.move = 0;
  } else if (mode !== "track") {
    const away = mode === "pit" ? ss(3.92, 3.99, P) : 0; sound.engine(4300 + 6000 * away, 0.2 + 0.6 * away, away * 0.2 * awake); h.t = raceTime(P); h.move = 0;
  } else {
    const t = raceTime(p), rate = Math.min(1, Math.abs(t - h.t) / dt / 0.7); h.move += (rate - h.move) * Math.min(1, dt * (rate > h.move ? 5 : 2.5)); if (launch.phase === "go") h.move = 1;
    ear.copy(pose.p).sub(camera.position); const d = ear.length(), dop = THREE.MathUtils.clamp(1 - ((d - h.dist) / dt) / 340, 0.88, 1.12); h.dist = d; side.setFromMatrixColumn(camera.matrixWorld, 0); const pan = d < 2 ? 0 : ear.normalize().dot(side) * 0.8, near = 1 / (1 + Math.max(0, d - 5) / 22);
    let rpm, thr, vol; const box = gearbox(pose.speed); if (box.gear !== h.gear) { if (box.gear > h.gear && t > 0.3) h.shift = 0.07; h.gear = box.gear; } h.shift -= dt;
    if (launch.waiting) { rpm = 4300 + 5600 * Math.max(0, revs - 0.12) / 0.8; thr = 0.25 + revs * 0.55; vol = 0.11 + revs * 0.1; }
    else if (t <= 0) { rpm = 4300; thr = 0.2; vol = 0.1 * awake; }
    else { const slip = t < 0.9 ? 10200 - 2600 * t : 0; rpm = 4300 + (Math.max(box.rpm, slip) - 4300) * h.move; thr = h.shift > 0 ? 0.2 : t > GHOST_END ? 0.15 : 0.7 * h.move + 0.1; vol = (0.05 + 0.15 * h.move) * awake; }
    sound.engine(rpm, thr, vol * near, pan, launch.waiting || Math.abs(t - h.t) > 0.4 ? 1 : 1 + (dop - 1) * h.move);
    if (launch.phase !== h.phase && launch.phase === "go") sound.play("go"); if (launch.lamps > h.lamps) sound.play("red"); h.phase = launch.phase; h.lamps = launch.lamps; if (t >= GHOST_END && h.t < GHOST_END && t - h.t < 0.6) sound.play("cheer"); h.t = t;
  }
  h.w = w;
}

// The page is a row of sections. P is the story position: -1..0 garage, 0..0.8 race, then one whole number per section:
// 1 pit wall, 2 fault, 3 pit stop, 4 boards, 5 finish, 6 trophies, 7 contact.
const SEG = [1150, 1000, 380, 260, 340, 500, 160, 420, 150, 480], SUM = SEG.reduce((a, b) => a + b, 0); $("#scroll").style.height = SUM + 100 + "vh";
const LENGTH = SUM / 100, PACE = 1.15; // whole story in screens, and top speed in screens a second
const ORDER = [0, 1, 3, 9, 2, 4, 5, 6, 7, 8]; // the third project is told before the internships, then the side quests (9), so each kind of work stays together
const EDGE = ORDER.reduce((a, i) => [...a, a.at(-1) + SEG[i] / SUM], [0]);
function toP(w) { let j = EDGE.findIndex((e) => w < e) - 1; if (j < 0) j = SEG.length - 1; const i = ORDER[j], u = Math.min(1, Math.max(0, (w - EDGE[j]) / (EDGE[j + 1] - EDGE[j]))); return i === 0 ? u - 1 : i === 1 ? u * 0.8 : i - 1 + Math.min(u, 0.99999); }
function toW(p) { const i = p < 0 ? 0 : p < 0.8 ? 1 : Math.min(SEG.length - 1, Math.floor(Math.max(1, p)) + 1), u = i === 0 ? p + 1 : i === 1 ? p / 0.8 : Math.max(1, p) - (i - 1), j = ORDER.indexOf(i); return EDGE[j] + u * (EDGE[j + 1] - EDGE[j]); }
const modeOf = (p) => (p < 0 ? "garage" : p >= 8 ? "track" : p >= 2.2 && p < 3 ? "data" : p >= 3 && p < 4 ? "pit" : p >= 6 ? "podium" : "track");
let mode = null; const late = {};
/** The later scenes are built after the page has opened, or at once if the visitor jumps ahead. */
function need(m) {
  if (late[m]) return late[m];
  const x = (late[m] = m === "data" ? buildData(hero, light) : m === "pit" ? buildPit(hero, light) : buildPodium(hero, garage.driver, light, () => (dirty = true))); x.scene.environment = scene.environment; x.scene.environmentIntensity = 0.75; return x;
}
const veil = (c, o) => { const e = $("#veil"); e.style.background = c; e.style.opacity = o; };
function enter(m) {
  const g = m === "garage", home = g ? garage.scene : m === "track" ? scene : need(m).scene; if (mode === "garage" && !g) garage.leave();
  mode = m; inGarage = g; formOn = false; $("#contact").classList.remove("on"); $("#contact").inert = true; document.body.classList.toggle("garage", g); document.body.classList.toggle("nomap", m !== "track"); stagePass.scene = home; home.add(heroRoot); contact.material.opacity = g ? 0.6 : 0.9; contact.visible = m !== "data"; rush.uniforms.g.value = 0;
  hero.car.position.set(0, 0, 0); for (const x of hero.wheels) x.pivot.visible = m !== "pit"; hero.pilot.visible = hero.hands.visible = m !== "podium" || g; if (look) $("#look").click();
  if (m !== "track") { heroRoot.position.set(0, 0, 0); heroRoot.rotation.y = 0; hero.car.rotation.set(0, 0, 0); hero.steering.rotation.z = hero.head.rotation.y = 0; hero.car.position.y = 0; launch.cancel(); $("#result").innerHTML = ""; document.body.classList.remove("launching"); lastP = 0; for (const x of hero.wheels) { x.pivot.rotation.y = 0; x.spin.rotation.x = 0.4; } }
  if (m === "podium") { heroRoot.position.set(0.9, 0, -2.7); heroRoot.rotation.y = Math.PI / 2 - 0.12; }
  Object.values(G).forEach((x) => (x.tag.style.opacity = 0)); partTags.forEach((x) => (x.style.opacity = 0)); $("#hud").innerHTML = ""; $("#radio").innerHTML = ""; hudN = radioN = -1; copyI = -2; bloom.strength = m === "track" || m === "data" ? 0.3 : 0.22;
}
let hudN = -1, radioN = -1;
const place = (el, pos, on) => { tmp.copy(pos).project(camera); const ok = on && tmp.z < 1 && Math.abs(tmp.x) < 0.98 && Math.abs(tmp.y) < 0.95; el.style.opacity = ok ? 1 : 0; if (ok) el.style.transform = `translate(${((tmp.x + 1) / 2) * innerWidth}px,${((1 - tmp.y) / 2) * innerHeight}px) translate(-50%,-100%)`; };
function setCopy(list, x) { const i = list.findIndex(([a, b]) => x >= a && x < b); if (i === copyI) return; copyI = i; const el = $("#copy"); el.style.opacity = 0; document.body.classList.remove("reading"); if (i >= 0) setTimeout(() => { if (copyI === i) { el.innerHTML = list[i][2]; el.style.opacity = 1; document.body.classList.toggle("reading", !!el.querySelector(innerWidth < 701 ? ".card, .job" : ".card")); } }, calm ? 0 : 160); else setTimeout(() => { if (copyI === i) el.innerHTML = ""; }, 400); }
let bootT = 0;
function opening(g, raw) {
  const nowT = performance.now(); if (!bootT) bootT = nowT; const boot = calm ? 1 : Math.min(1, (nowT - bootT - 350) / 2200); garage.boot(boot); if (boot < 1) dirty = true;
  garage.pose(g); const tall = innerWidth < innerHeight;
  if (look) { orbit.target.set(0, 0.5, 0); orbit.update(); camera.fov = tall ? 60 : 42; camera.clearViewOffset(); }
  else {
    const s = garage.shot(g); if (tall && g >= 0.27 && g < 0.55) s.p.sub(s.l).multiplyScalar(1.22).add(s.l); camera.position.copy(s.p); camera.lookAt(s.l); camera.fov = tall ? Math.min(84, s.f * 1.42) : s.f;
    // Slide the picture so the subject sits beside the text (above it on phones)
    camera.aspect = innerWidth / innerHeight; const o = s.off || 0; if (Math.abs(o) > 0.01) camera.setViewOffset(innerWidth, innerHeight, tall ? 0 : o * innerWidth * 0.34, tall ? -o * innerHeight * (g < 0.27 ? 0.13 : 0.24) : 0, innerWidth, innerHeight); else camera.clearViewOffset();
  }
  camera.updateProjectionMatrix(); camera.updateMatrixWorld(); rush.uniforms.k.value = 0;
  partTags.forEach((t, i) => place(t, garage.PARTS[i][3], !look && garage.tagOn(g, i) > 0.5));
  setCopy(GCOPY, g); const [c, o] = garage.veil(g); veil(c, look ? 0 : o);
  const h = g > 0.695 && g < 0.79 && !look ? HUD.filter((x) => g >= x[0]).length : 0; if (h !== hudN) { hudN = h; $("#hud").innerHTML = HUD.slice(0, h).map(([, a, b]) => `<p><span>${a}</span>${b ? `<b>${b}</b>` : ""}</p>`).join(""); }
  const r = look ? -1 : RADIO.findIndex((x) => g >= x[0] && g < x[1]); if (r !== radioN) { radioN = r; say(r < 0 ? null : RADIO[r]); }
  $("#hint").style.opacity = g < 0.035 && !look ? 1 : ""; draw(raw);
}
function special(P, now, raw) {
  const S = need(mode), u = mode === "data" ? (P - 2.2) / 0.8 : mode === "pit" ? P - 3 : P - 6, tall = innerWidth < innerHeight; if (S.pose(u, now)) dirty = true;
  if (S.setPx) S.setPx(ratio * innerHeight / 810);
  if (look) { orbit.target.set(heroRoot.position.x, 0.6, heroRoot.position.z); orbit.update(); camera.fov = tall ? 60 : 42; }
  else {
    const s = S.shot(u); if (tall) s.p.sub(s.l).multiplyScalar(mode === "podium" ? 1.12 : 1.22).add(s.l); camera.position.copy(s.p); camera.lookAt(s.l); camera.fov = tall ? Math.min(84, s.f * 1.3) : s.f; camera.aspect = innerWidth / innerHeight;
    if (Math.abs(s.off) > 0.01) camera.setViewOffset(innerWidth, innerHeight, tall ? 0 : s.off * innerWidth * 0.34, tall ? -s.off * innerHeight * 0.34 : 0, innerWidth, innerHeight); else camera.clearViewOffset();
  }
  camera.updateProjectionMatrix(); camera.updateMatrixWorld(); rush.uniforms.k.value = 0; rush.uniforms.g.value = calm ? 0 : mode === "data" ? 1 - ss(0, 0.06, u) : 0; rush.uniforms.t.value = P * 260;
  const white = mode === "data" ? ss(0.975, 1, u) : mode === "pit" ? Math.max(1 - ss(0, 0.035, u), ss(0.975, 1, u)) : 0; if (mode === "podium") veil("#000", 1 - ss(0, 0.05, u)); else veil("#0d0e10", look ? 0 : white);
  setCopy(COPY, P); radioLine(P); $("#hint").style.opacity = ""; const form = mode === "podium" && P > 7.42 && !look; if (form !== formOn) { formOn = form; $("#contact").classList.toggle("on", form); $("#contact").inert = !form; }
  draw(raw);
}
let formOn = false; $("#contact").inert = true;
const radioLine = (P) => { const i = look ? -1 : RACE_RADIO.findIndex((x) => P >= x[0] && P < x[1]); if (i !== radioN) { radioN = i; say(i < 0 ? null : RACE_RADIO[i]); } };
function jump(x) { if (look) $("#look").click(); w = toW(x); speed = 0; lastP = 0; launch.phase = x > PIN ? "done" : "idle"; scrollTo(0, w * (document.documentElement.scrollHeight - innerHeight)); read(); dirty = true; }

// The wheel moves the story by a small, even amount and never queues up more than about a screen.
addEventListener("wheel", (e) => {
  if (e.ctrlKey || look || $("#viewer").open || board.open || e.target.closest?.("#contact, #list")) return; e.preventDefault();
  const px = Math.max(-160, Math.min(160, e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? innerHeight : 1))) * 0.75, max = document.documentElement.scrollHeight - innerHeight, here = w * max, leash = innerHeight * 0.95;
  scrollTo(0, Math.max(0, Math.min(max, Math.max(here - leash, Math.min(here + leash, scrollY + px))))); read();
}, { passive: false });
const goTo = (name) => jump(STOPS.find((x) => x[0] === name)[1]);

// The circuit is the menu: a few signs stand round it, and car 99 drives along it as the story moves on.
const road = $("#map .road"), me = $("#map .me"), roadLength = road.getTotalLength(), onRoad = (f) => road.getPointAtLength(Math.min(1, Math.max(0, f)) * roadLength), begins = STOPS.map((x) => toW(x[2]));
const lapAt = (v) => { let i = NS - 1; while (i && v < begins[i] - 1e-6) i--; return (i + (v - begins[i]) / ((begins[i + 1] ?? 1) - begins[i])) / NS; }; // every scene gets an equal stretch of track
$("#stops").innerHTML = SIGNS.map(([n, , , x, y], i) => `<button type="button" data-go="${n}" style="left:${x}px;top:${y}px" class="s${i}">${n}</button>`).join("");
$("#list").innerHTML = SIGNS.map(([n], i) => `<li class="s${i}"><button type="button" data-go="${n}">${n}</button></li>`).join("");
const point = (n) => { const sign = SIGNS.some((x) => x[0] === n) ? n : SIGNS[signOf(n)]?.[0]; for (const el of document.querySelectorAll("#stops [data-go], #map [data-go]")) el.classList.toggle("lit", el.dataset.go === sign); $("#track").classList.toggle("aim", !!sign); };
// Boards: all projects, or both internships, side by side
const board = $("#board"), openBoard = (n) => { const [t, sub, html] = BOARDS[n]; held = 0; board.className = `s${SIGNS.findIndex((x) => x[0] === n)}`; $("#board h2").textContent = t; $("#board header p").textContent = sub; $("#board ol").innerHTML = html; $("#board .more").hidden = n !== "Projects"; board.setAttribute("aria-label", t); if (!board.open) board.showModal(); board.scrollTop = 0; };
board.addEventListener("click", (e) => { const go = e.target.closest("[data-scene]")?.dataset.scene; if (e.target.closest(".more")) openBoard("Side quests"); else if (go) { board.close(); goTo(go); } else if (e.target === board || e.target.closest(".shut")) board.close(); });
for (const box of ["#track", "#list"]) { $(box).addEventListener("pointerover", (e) => point(e.target.dataset.go || "")); $(box).addEventListener("pointerleave", () => point("")); $(box).addEventListener("focusin", (e) => point(e.target.dataset.go || "")); $(box).addEventListener("focusout", () => point("")); }
const menu = (on) => { document.body.classList.toggle("menu", on); $("#menu").setAttribute("aria-expanded", on); };
$("#menu").onclick = () => menu(!document.body.classList.contains("menu"));
for (const el of [$("#stops"), $("#list"), $("#map"), $("#copy")]) el.addEventListener("click", (e) => { const n = e.target.closest("[data-go]")?.dataset.go; if (!n) return; menu(false); const to = SIGNS.find((x) => x[0] === n)[2]; if (to === "board") openBoard(n); else jump(to); point(""); document.activeElement?.blur?.(); });
let hereNow = "", tracked = -1;
function track() {
  if (Math.abs(w - tracked) < 1e-5) return; tracked = w; const q = onRoad(lapAt(w)), P = toP(w); const q2 = onRoad(Math.min(0.9999, lapAt(w)) + 0.004), q1 = onRoad(lapAt(w) - 0.004); me.setAttribute("transform", `translate(${q.x.toFixed(2)} ${q.y.toFixed(2)}) rotate(${((Math.atan2(q2.y - q1.y, q2.x - q1.x) * 180) / Math.PI + 180).toFixed(1)}) scale(1.25)`);
  let i = NS - 1; while (i && w < begins[i] - 0.0008) i--; const now = STOPS[i][0];
  if (now !== hereNow) {
    const sign = SIGNS[signOf(now)][0], before = hereNow && SIGNS[signOf(hereNow)][0], [kind, title, note] = CONTEXT[now]; hereNow = now; $("#here").textContent = now;
    $("#crumb").className = `s${signOf(now)}`; $("#crumb").innerHTML = `<span>${kind}</span><b>${title}</b><p>${note}</p>`; document.body.classList.toggle("intro", now === "Garage");
    if (before && before !== sign && !calm && !look) { const e = $("#wipe"); e.className = `s${signOf(now)}`; e.innerHTML = `<div><b>${sign}</b><span>${CHAPTER[sign]}</span></div>`; void e.offsetWidth; e.classList.add("go"); }
    for (const b of document.querySelectorAll("#stops button, #list button")) b.toggleAttribute("aria-current", b.dataset.go === sign); document.querySelectorAll("#map .seg").forEach((b, k) => { b.classList.toggle("past", k < i); b.classList.toggle("now", k === i); });
  }
  $("#clock").textContent = mode === "track" && P > 0.2 && P < 0.8 ? `Lap ${Math.min(raceTime(P), GHOST_END).toFixed(1)} s` : "";
}

// Keys: hold Space (or the down arrow) to drive, up to reverse, left and right to change scene.
const DRIVE = { Space: 1, ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1 };
addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || $("#viewer").open || board.open || e.target.closest?.("input, textarea")) return;
  if (e.code === "Space" && e.target.closest?.("button, a")) return;
  if (launch.waiting && e.code === "Space") { e.preventDefault(); held = 0; if (!e.repeat || (launch.phase === "armed" && performance.now() - armedAt > 900)) launch.press(performance.now()); return; }
  if (e.code in DRIVE) { e.preventDefault(); if (!look) { held = DRIVE[e.code]; dirty = true; } return; }
  if (e.repeat) return;
  if (e.code === "ArrowRight") { e.preventDefault(); jump(STOPS.find((x) => toW(x[1]) > w + 0.002)?.[1] ?? 7.6); }
  else if (e.code === "ArrowLeft") { e.preventDefault(); jump([...STOPS].reverse().find((x) => toW(x[1]) < w - 0.005)?.[1] ?? -1); }
  else if (e.code === "KeyM") $("#sound").click();
  else if (e.code === "KeyL" || (e.code === "Escape" && look)) $("#look").click();
  else if (e.code === "Escape") menu(false);
});
addEventListener("keyup", (e) => { if (e.code in DRIVE) held = 0; }); addEventListener("blur", () => (held = 0));
addEventListener("touchmove", () => menu(false), { passive: true });

// Certificates open full size
for (const box of [$("#copy"), board]) box.addEventListener("click", (e) => { const id = e.target.closest?.("[data-cert]")?.dataset.cert; if (!id) return; const i = $("#viewer img"); i.src = `/certificates/${id}.webp`; i.alt = CERTS[id]; $("#viewer p").textContent = CERTS[id]; $("#viewer").showModal(); });
$("#viewer").addEventListener("click", (e) => { if (e.target === $("#viewer") || e.target.closest("button")) $("#viewer").close(); });

// Tap the odd point out, or tap a trophy
addEventListener("pointerdown", (e) => {
  if (look || e.target.closest?.("header, a, button, #contact, dialog")) return; const near = (q) => { tmp.copy(q).project(camera); return tmp.z < 1 ? Math.hypot(((tmp.x + 1) / 2) * innerWidth - e.clientX, ((1 - tmp.y) / 2) * innerHeight - e.clientY) : 1e9; };
  if (mode === "data" && !late.data.found() && toP(w) > 2.3 && toP(w) < 2.62 && near(late.data.bad) < 34) { late.data.find(); setFound(); if (sound && soundOn) sound.play("ping"); const el = $("#copy"); copyI = -3; el.innerHTML = "<h2>You found it.</h2><p>Before the system did. Keep scrolling.</p>"; el.style.opacity = 1; copyI = COPY.findIndex(([a, b]) => toP(w) >= a && toP(w) < b); dirty = true; }
  if (mode === "podium" && toP(w) < 7) { const i = late.podium.cups.findIndex((c) => near(tmp2.copy(c.position).setY(1.22)) < 70); if (i >= 0) { late.podium.spin(i); if (sound && soundOn) sound.play("ping"); const at = toW(trophyAt(i)); scrollTo({ top: at * (document.documentElement.scrollHeight - innerHeight), behavior: "auto" }); dirty = true; } }
}); const tmp2 = v(0, 0, 0);
$("#copy").addEventListener("pointerover", (e) => { const c = e.target.dataset?.ch; if (c) point(c); }); $("#copy").addEventListener("pointerout", () => point(""));
$("#copy").addEventListener("click", (e) => { const c = e.target.dataset?.ch; if (c) goTo(c); });

// Contact: posts to the portfolio's own /api/contact. It never claims success unless the server confirms it.
$("#contact form").addEventListener("submit", async (e) => {
  e.preventDefault(); const f = e.target, b = f.querySelector("button"), note = $("#note"); if (b.disabled) return; b.disabled = true; b.textContent = "Sending"; note.textContent = "";
  let ok = false; try { const r = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(Object.fromEntries(new FormData(f))) }); ok = r.ok && (await r.json()).success === true; } catch {}
  b.disabled = false; b.textContent = "Send message"; if (ok) f.reset(); note.innerHTML = ok ? "<b>Engineer</b> Copy that. Message received." : "<b>Engineer</b> We lost you there. Try again, or email Shubham directly."; if (sound && soundOn) sound.play("ping");
});
$("#again").onclick = () => jump(-1);

function draw(raw) {
  track();
  composer.readBuffer = composer.renderTarget2; composer.writeBuffer = composer.renderTarget1; composer.render(); frames++;

  // If the machine struggles, soften the picture within half a second; once it has recovered, sharpen it again slowly.
  if (raw < 400) sampled.push(raw);
  if (sampled.length >= 24) {
    const m = [...sampled].sort((x, y) => x - y)[12]; sampled.length = 0; window.__ms = m; if (document.visibilityState !== "visible" || frames < 60) return;
    if (m > 34) { good = 0; if (ratio <= 0.76) bloom.enabled = rush.enabled = false; if (ratio > 0.6) { ratio = Math.max(0.6, ratio * 0.76); resize(); } }
    else if (m > 24) { good = 0; if (++slow > 1 && ratio > 0.6) { slow = 0; ratio = Math.max(0.6, ratio * 0.88); resize(); } }
    else if (m < 18 && (ratio < fullRatio || !bloom.enabled) && ++good > 14) { good = 0; if (!bloom.enabled) bloom.enabled = rush.enabled = true; else { ratio = Math.min(fullRatio, ratio * 1.15); resize(); } }
  }
  if (frames === 2) { lamps.forEach((l) => l.classList.add("on")); setTimeout(() => $("#load").classList.add("done"), 250); preloadPictures(); }
}
addEventListener("pointermove", (e) => { if (!inGarage || toP(w) > -0.73 || e.pointerType === "touch") return; garage.setHead((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1); dirty = true; }, { passive: true });

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000), raw = now - last; last = now;
  // Travel: a soft spring towards where the visitor scrolled, with a speed limit so a hard flick never skips a scene.
  // Driving by key: pulls away gently, cruises slowly, and slows again while there is something to read.
  if (held && !launch.active) {
    const cruise = $("#copy").querySelector(".card, .job, .certs, .skills") ? 0.36 : 0.62; // screens a second
    drive += (held * cruise - drive) * Math.min(1, dt * 3.5); goal = Math.max(0, Math.min(1, Math.max(w - 0.4 / LENGTH, Math.min(w + 0.4 / LENGTH, goal + (drive * dt) / LENGTH))));
    scrollTo(0, goal * (document.documentElement.scrollHeight - innerHeight)); dirty = true;
  } else drive = 0;
  const far = Math.abs(goal - w) * LENGTH; if (calm) w = goal;
  else { const top = ((PACE + Math.max(0, far - 1.2) * 0.9) / LENGTH), h = Math.min(dt, 0.05); speed += (30 * (goal - w) - 11 * speed) * h; speed = Math.max(-top, Math.min(top, speed)); const was = goal - w; w += speed * h; if ((goal - w) * was < 0 || (Math.abs(goal - w) < 5e-5 && Math.abs(speed) < 4e-4)) { w = goal; speed = 0; } }
  const P = toP(w), here = modeOf(P); if (here !== mode) enter(here); if (here === "garage") return opening(P + 1, raw); if (here !== "track") { p = P; lastP = P; return special(P, now, raw); }
  p = P; rush.uniforms.g.value = calm ? 0 : ss(2.02, 2.2, p) * (p < 2.21 ? 1 : 0); rush.uniforms.t.value = p * 260; veil("#0d0e10", p >= 8 ? Math.max(1 - ss(8, 8.02, p), ss(8.985, 9, p)) : p > 5.9 ? ss(5.95, 6, p) : p >= 4 ? 1 - ss(4, 4.03, p) : p >= 2 ? 1 - ss(2, 2.03, p) : p >= 1 ? Math.max(1 - ss(1, 1.035, p), ss(1.98, 2, p)) : Math.max(1 - ss(0, 0.012, p), ss(0.79, 0.8, p)));
  // --- The start. The page waits here until the visitor launches, or moves on.
  const goalP = toP(goal);
  if (launch.phase === "done" && p < 0.1) launch.phase = "idle";
  if (launch.phase === "idle" && !look && lastP < PIN && p >= PIN) { if (goalP < 0.36) { launch.arm(now); pinTo(PIN); } else launch.phase = "done"; }
  if (launch.waiting) {
    const drift = goalP - PIN;
    if (launch.phase === "armed" || launch.phase === "auto") { if (now - armedAt < 700) { if (Math.abs(drift) > 0.0005) pinTo(PIN); } else if (drift < -0.012) launch.cancel(); else if (drift > 0.03) launch.go(now, { auto: true }); } else if (Math.abs(drift) > 0.0005) pinTo(PIN);
    if (launch.waiting) { launch.tick(now); p = PIN; dirty = true; }
  }
  if (launch.phase === "go") { const e = (now - launch.t) / 1000, t = e - 0.1; p = t < 0 ? PIN + (P0 - PIN) * (e / 0.1) : P0 + (P1 - P0) * 0.15 * (t / 2.3); if (t >= 2.3) launch.phase = "done"; pinTo(p); dirty = true; }
  lastP = p; showLaunch(now);
  const t = raceTime(p); pose = heroPose(t);
  heroRoot.position.copy(pose.p); heroRoot.rotation.y = pose.yaw;
  const a = heroPose(Math.min(T_MAX, t + 0.12)), b = heroPose(Math.max(0, t - 0.12)), acc = (a.speed - b.speed) / 0.24, turn = Math.atan2(Math.sin(a.yaw - b.yaw), Math.cos(a.yaw - b.yaw)) / 0.24;
  const buzz = launch.phase === "hold" || launch.phase === "out" ? revs * 0.0022 : 0; hero.car.position.y = buzz * Math.sin(now * 0.19); hero.car.rotation.x = THREE.MathUtils.clamp(acc * 0.00018, -0.012, 0.012) + (t > 0 && t < 1.6 ? 0.012 * Math.sin((t / 1.6) * Math.PI) : 0); hero.car.rotation.z = THREE.MathUtils.clamp(turn * 0.012, -0.02, 0.02);
  const steer = pose.speed < 3 ? 0 : THREE.MathUtils.clamp(turn * 0.16, -0.3, 0.3); hero.steering.rotation.z = steer * 3; hero.head.rotation.y = steer * 0.7;
  for (const w of hero.wheels) { if (w.front) w.pivot.rotation.y = steer; w.spin.rotation.x = -(pose.s / w.R) % (Math.PI * 2); }

  reflect(); const main = G["400k"].at(t).p;
  for (const [k, g] of Object.entries(G)) {
    const q = g.at(t); g.o.position.copy(q.p); g.o.rotation.y = q.yaw; g.pos = q.p;
    // All recordings start on the same spot, so the others fade in once they have separated.
    let o = k === "400k" ? 1 : ss(3.5, 8, q.p.distanceTo(main)); if (k === "400k") o *= 1 - ss(GHOST_END + 0.5, GHOST_END + 1.6, t);
    o *= ss(0.03, 0.05, p) * (1 - ss(0.79, 0.8, p)); // the AI drivers appear only inside their own project
    g.vis = o; g.mat.uniforms.o.value = o; g.o.visible = o > 0.01;
  }
  // Five lights: on one at a time, then out
  const live = launch.active, n = live ? launch.lamps : Math.floor(ss(0, 1, (p - 0.13) / 0.055) * 5.001), out = live ? launch.phase === "go" : p >= P0 - 0.003 || launch.phase === "idle"; lights.forEach((m, i) => (!out && (live || p > 0.125) && i < n ? m.color.setRGB(7, 0.25, 0.2) : m.color.set("#1a0505")));
  wall.update(p, pose.p); boards.update(p); quests.update(p); smoke.material.uniforms.t.value = t; key.target.position.copy(pose.p); key.position.copy(pose.p).add(tmp.set(-9, 17, 8)); sky.position.copy(camera.position);

  if (look) { orbit.target.copy(heroRoot.position).setY(0.5); orbit.update(); camera.fov = innerWidth < innerHeight ? 58 : 38; }
  else { const [c, l, f, st] = shot(p, pose); still = st; if (innerWidth < innerHeight && c.distanceTo(l) < 10) c.sub(l).multiplyScalar(1.32).add(l); /* tall screens step back so the car fits */ camera.position.copy(c); if (!calm && !still && pose.speed > 5) camera.position.y += Math.sin(t * 61) * 0.00012 * pose.speed; camera.lookAt(l); camera.fov = innerWidth < innerHeight ? Math.min(82, f * 1.55) : f; }
  camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  rush.uniforms.k.value = look || calm || still ? 0 : Math.min(0.11, pose.speed * 0.0013);

  for (const g of Object.values(G)) { tmp.copy(g.pos).setY(1.45).project(camera); const d = camera.position.distanceTo(g.pos), show = g.vis > 0.5 && tmp.z < 1 && Math.abs(tmp.x) < 1 && Math.abs(tmp.y) < 0.9 && d < 170 && d > 3 && !look && p > 0.09; g.tag.style.opacity = show ? 1 : 0; if (show) g.tag.style.transform = `translate(${((tmp.x + 1) / 2) * innerWidth}px,${((1 - tmp.y) / 2) * innerHeight}px) translate(-50%,-100%)`; }
  setCopy(COPY, p); if (formOn) { formOn = false; $("#contact").classList.remove("on"); $("#contact").inert = true; }
  radioLine(p);
  $("#hint").style.opacity = ""; camera.clearViewOffset();
  draw(raw);
}
if (location.search.includes("debug")) window.__race = { set: (x) => { scrollTo(0, x * (document.documentElement.scrollHeight - innerHeight)); launch.phase = "done"; read(); w = goal; speed = 0; dirty = true; }, launch, sound: () => sound, where: () => w * LENGTH, stops: STOPS, toP, toW, at: (x) => __race.set(toW(x)), late, info: () => ({ p, t: raceTime(p), speed: pose.speed, ratio, light, ms: window.__ms, tris: renderer.info.render.triangles, calls: renderer.info.render.calls, ghostTris: gGeo.attributes.position.count / 3 }), THREE, scene, camera, heroPose, orbit, composer, renderer, key, ratio: (r) => { ratio = r; resize(); } };
// Draw only while something moves, at 60 to 75 frames a second. Constant redrawing makes laptops hot, and then slow.
renderer.setRenderTarget(composer.renderTarget2); { const c = renderer.compileAsync(garage.scene, camera).catch(() => {}); renderer.setRenderTarget(null); await Promise.race([c, new Promise((r) => setTimeout(r, 6000))]); }
renderer.info.autoReset = false; let idle = false;
renderer.setAnimationLoop((n) => {
  if (n - last < 12.5) return;
  if (!dirty && !look && w === goal && frames > 3) { idle = true; last = n; listen(n); return; }
  if (idle) { last = n - 16; idle = false; }
  dirty = false; renderer.info.reset(); frame(n); const q = performance.now(); listen(n); window.__listen = (window.__listen || 0) + performance.now() - q; window.__drawn = (window.__drawn || 0) + 1;
}); await step(4);
// Prepare the track's materials now, so the garage door opens without a stutter.
setTimeout(() => { renderer.setRenderTarget(composer.renderTarget2); const warm = renderer.compileAsync(scene, camera); renderer.setRenderTarget(null);
  const idle1 = window.requestIdleCallback || ((f) => setTimeout(f, 60)); ["data", "pit", "podium"].forEach((m, i) => setTimeout(() => idle1(() => { const s = need(m).scene; renderer.setRenderTarget(composer.renderTarget2); renderer.compileAsync(s, camera).catch(() => {}); renderer.setRenderTarget(null); }), 900 + i * 700));
  warm.then(() => { if (!inGarage) return; const t = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, samples: light ? 2 : 4 }); renderer.setRenderTarget(t); renderer.render(scene, camera); renderer.setRenderTarget(null); t.dispose(); dirty = true; }).catch(() => {}); }, 500);
