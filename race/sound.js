// Every sound is generated here; there are no audio files. Works live and in an OfflineAudioContext for testing.
const TOPS = [20, 30, 40, 51, 63, 75, 87, 101]; // top speed of each gear, m/s
export function gearbox(v) { let g = TOPS.findIndex((t) => v < t); if (g < 0) g = 7; return { gear: g + 1, rpm: Math.max(4300, (v / TOPS[g]) * 12200) }; }

export class Sound {
  constructor(ctx) {
    const c = (this.c = ctx), G = (v, to) => { const g = c.createGain(); g.gain.value = v; if (to) g.connect(to); return g; }; this.G = G;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 6; comp.attack.value = 0.004; comp.release.value = 0.18; comp.connect(c.destination); this.out = comp;
    this.master = G(0, comp); this.muffle = c.createBiquadFilter(); this.muffle.type = "lowpass"; this.muffle.frequency.value = 18000; this.muffle.connect(this.master); this.radioBus = G(0.8, this.master);
    const len = c.sampleRate * 2, b = (this.noiseBuf = c.createBuffer(1, len, c.sampleRate)), d = b.getChannelData(0); let s = 1; for (let i = 0; i < len; i++) { s = (s * 16807) % 2147483647; d[i] = (s / 2147483647) * 2 - 1; }
    this.noise = c.createBufferSource(); this.noise.buffer = b; this.noise.loop = true; this.noise.start();

    // Engine: a V6 fires three times per turn, so the main note is rpm / 20. Half and odd multiples give it the rasp.
    this.pre = G(0.34); const shape = c.createWaveShaper(), k = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = (i / 511.5) - 1; k[i] = Math.tanh(x * 2.6) * 0.8; } shape.curve = k; shape.oversample = "2x";
    this.tone = c.createBiquadFilter(); this.tone.type = "lowpass"; this.tone.Q.value = 0.8; const body = c.createBiquadFilter(); body.type = "peaking"; body.frequency.value = 780; body.gain.value = 5; body.Q.value = 0.9; const rumble = c.createBiquadFilter(); rumble.type = "highpass"; rumble.frequency.value = 70;
    this.eng = G(0); this.pan = c.createStereoPanner(); this.pre.connect(shape); shape.connect(this.tone); this.tone.connect(body); body.connect(rumble); rumble.connect(this.eng); this.eng.connect(this.pan); this.pan.connect(this.muffle);
    this.osc = [[0.5, 0.5, 0], [0.5, 0.3, 9], [1, 0.55, 0], [1, 0.35, -8], [1.5, 0.2, 4], [2.5, 0.1, 0]].map(([r, g, det]) => { const o = c.createOscillator(); o.type = "sawtooth"; o.detune.value = det; o.connect(G(g, this.pre)); o.start(); return { o, r }; });
    this.grit = c.createBiquadFilter(); this.grit.type = "bandpass"; this.grit.Q.value = 0.8; this.gritG = G(0, this.pre); this.noise.connect(this.grit); this.grit.connect(this.gritG);

    // Steady beds, each with its own level
    this.bed = {}; const nz = (name, type, f, q, to = this.muffle) => { const x = c.createBiquadFilter(); x.type = type; x.frequency.value = f; x.Q.value = q; const g = G(0, to); this.noise.connect(x); x.connect(g); return (this.bed[name] = { g, x }); };
    nz("crowd", "bandpass", 720, 0.5); nz("wind", "bandpass", 420, 0.4); nz("breath", "bandpass", 950, 1.1, this.master); nz("room", "lowpass", 180, 0.3); nz("door", "lowpass", 130, 1);
    const hum = (name, type, f, to = this.muffle) => { const o = c.createOscillator(); o.type = type; o.frequency.value = f; const g = G(0, to); o.connect(g); o.start(); return (this.bed[name] = { g, o }); };
    hum("tube", "triangle", 100); hum("scan", "sine", 440); this.gPan = c.createStereoPanner(); this.gPan.connect(this.muffle); hum("ghost", "triangle", 120, this.gPan);
  }
  level(name, v, t = this.c.currentTime, tau = 0.12) { this.bed[name].g.gain.setTargetAtTime(v, t, tau); }
  volume(v, t = this.c.currentTime) { this.master.gain.setTargetAtTime(v, t, 0.08); }
  engine(rpm, throttle, gain, pan = 0, doppler = 1, t = this.c.currentTime) {
    const f = (rpm / 20) * doppler, k = 0.035; for (const { o, r } of this.osc) o.frequency.setTargetAtTime(f * r, t, k);
    this.tone.frequency.setTargetAtTime(420 + (rpm / 12000) * (900 + 4200 * throttle), t, k); this.grit.frequency.setTargetAtTime(Math.min(6000, f * 2.2), t, k); this.gritG.gain.setTargetAtTime(0.12 + 0.3 * throttle, t, k);
    this.eng.gain.setTargetAtTime(gain, t, 0.05); this.pan.pan.setTargetAtTime(Math.max(-0.8, Math.min(0.8, pan)), t, 0.06);
  }
  /** Short sounds */
  tick(f = 1800, g = 0.3, d = 0.03, type = "square", t = this.c.currentTime, to = this.muffle) { const o = this.c.createOscillator(), a = this.G(0, to); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, f * 0.5), t + d); a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(0.0008, t + d); o.connect(a); o.start(t); o.stop(t + d + 0.02); }
  burst(f = 1200, g = 0.4, d = 0.09, q = 1, t = this.c.currentTime, to = this.muffle) { const n = this.c.createBufferSource(), x = this.c.createBiquadFilter(), a = this.G(0, to); n.buffer = this.noiseBuf; x.type = "bandpass"; x.frequency.value = f; x.Q.value = q; a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(0.0008, t + d); n.connect(x); x.connect(a); n.start(t, Math.random()); n.stop(t + d + 0.02); }
  play(name, t = this.c.currentTime) {
    ({ lamp: () => { this.tick(2400, 0.1, 0.02, "square", t); this.burst(3200, 0.25, 0.05, 2, t); }, clunk: () => { this.tick(130, 0.5, 0.12, "sine", t); this.burst(700, 0.45, 0.08, 1, t); }, soft: () => { this.tick(90, 0.45, 0.14, "sine", t); this.burst(420, 0.35, 0.12, 0.8, t); }, snap: () => { this.burst(2600, 0.55, 0.045, 1.4, t); this.tick(420, 0.3, 0.05, "triangle", t); }, wheel: () => { this.burst(1900, 0.5, 0.04, 2, t); this.burst(1200, 0.55, 0.06, 2, t + 0.09); this.tick(180, 0.4, 0.09, "sine", t + 0.09); }, starter: () => { for (let i = 0; i < 7; i++) this.tick(150 + i * 14, 0.22, 0.05, "sawtooth", t + i * 0.065); this.burst(300, 0.6, 0.35, 0.6, t + 0.47); }, red: () => this.tick(620, 0.16, 0.14, "sine", t), cheer: () => { this.burst(900, 0.5, 2.6, 0.4, t); this.burst(1500, 0.28, 2.2, 0.5, t + 0.15); }, whoosh: () => this.burst(600, 0.5, 0.6, 0.6, t), alarm: () => { this.tick(740, 0.2, 0.16, "square", t); this.tick(520, 0.2, 0.2, "square", t + 0.17); }, ping: () => { this.tick(1560, 0.2, 0.4, "sine", t); this.tick(2340, 0.08, 0.3, "sine", t + 0.04); }, gun: () => { for (let k = 0; k < 4; k++) for (let i = 0; i < 9; i++) { this.burst(2100 + k * 130, 0.16, 0.028, 1.5, t + k * 0.022 + i * 0.034); this.tick(260 + i * 34 + k * 9, 0.05, 0.03, "sawtooth", t + k * 0.022 + i * 0.034); } } })[name]?.();
  }
  /** Team radio: a two-note open, a little static under the line, a click to close. */
  radio(length = 1.6, t = this.c.currentTime) { const r = this.radioBus; this.tick(980, 0.16, 0.07, "sine", t, r); this.tick(1310, 0.16, 0.08, "sine", t + 0.09, r); this.burst(2100, 0.07, length, 0.7, t + 0.18, r); this.tick(760, 0.1, 0.05, "sine", t + 0.2 + length, r); }
}
