// A small set of sounds, all generated here: a smooth engine, the start lights, a few soft clicks and the crowd at the finish.
// Nothing hisses or hums in the background, and everything fades to silence when the visitor stops.
const TOPS = [20, 30, 40, 51, 63, 75, 87, 101]; // top speed of each gear, m/s
export function gearbox(v) { let g = TOPS.findIndex((t) => v < t); if (g < 0) g = 7; return { gear: g + 1, rpm: Math.max(4300, (v / TOPS[g]) * 12200) }; }

export class Sound {
  constructor(ctx) {
    const c = (this.c = ctx), G = (v, to) => { const g = c.createGain(); g.gain.value = v; if (to) g.connect(to); return g; }, F = (type, f, q, to) => { const x = c.createBiquadFilter(); x.type = type; x.frequency.value = f; x.Q.value = q; if (to) x.connect(to); return x; }; this.G = G; this.F = F;
    const guard = c.createDynamicsCompressor(); guard.threshold.value = -14; guard.knee.value = 18; guard.ratio.value = 4; guard.attack.value = 0.01; guard.release.value = 0.25; guard.connect(c.destination); this.out = guard;
    this.master = G(0, guard); this.muffle = F("lowpass", 7000, 0.5, this.master);
    // A short, dark room so that sounds have space round them
    const n = Math.floor(c.sampleRate * 1.1), ir = c.createBuffer(2, n, c.sampleRate); let s = 1; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647) * 2 - 1;
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let low = 0; for (let i = 0; i < n; i++) { const t = i / n; low += (rnd() - low) * (0.3 - 0.24 * t); d[i] = low * (1 - t) ** 3; } }
    const room = c.createConvolver(); room.buffer = ir; room.connect(G(0.4, this.muffle)); this.send = G(0.3, room);
    const len = c.sampleRate * 4; this.air = c.createBuffer(1, len, c.sampleRate); { const d = this.air.getChannelData(0); for (let i = 0; i < len; i++) d[i] = rnd(); }

    // Engine: rounded waves, two slightly apart on each side, with no distortion. The filter opens a little with the throttle.
    const wave = c.createPeriodicWave(new Float32Array(9), new Float32Array([0, 1, 0.52, 0.36, 0.17, 0.12, 0.06, 0.04, 0.02]));
    this.eng = G(0); this.pan = c.createStereoPanner(); this.eng.connect(this.pan); this.pan.connect(this.muffle); this.pan.connect(this.send);
    this.tone = F("lowpass", 500, 0.3); this.tone2 = F("lowpass", 900, 0.3, this.eng); this.tone.connect(this.tone2); const merge = c.createChannelMerger(2); merge.connect(this.tone);
    this.osc = [[1, 0.34, -5, 0], [1, 0.34, 5, 1], [0.5, 0.3, 3, 0], [0.5, 0.3, -3, 1]].map(([r, g, cents, side]) => { const o = c.createOscillator(), a = G(g); o.setPeriodicWave(wave); o.detune.value = cents; o.connect(a); a.connect(merge, 0, side); o.start(); return { o, r }; });
    const sway = c.createOscillator(), depth = G(4); sway.frequency.value = 5.3; sway.connect(depth); this.osc.forEach(({ o }) => depth.connect(o.detune)); sway.start();
  }
  volume(v, t = this.c.currentTime) { this.master.gain.setTargetAtTime(v, t, 0.15); }
  engine(rpm, throttle, gain, pan = 0, doppler = 1, t = this.c.currentTime) {
    const f = (rpm / 38) * doppler; for (const { o, r } of this.osc) o.frequency.setTargetAtTime(f * r, t, 0.07);
    const open = 380 + 1150 * throttle * (rpm / 12000); this.tone.frequency.setTargetAtTime(open, t, 0.09); this.tone2.frequency.setTargetAtTime(open * 1.7, t, 0.09);
    this.eng.gain.setTargetAtTime(gain, t, gain > 0.002 ? 0.12 : 0.25); this.pan.pan.setTargetAtTime(Math.max(-0.5, Math.min(0.5, pan * 0.6)), t, 0.12);
  }
  /** A clean note with a soft start and end. */
  note(f, g, d, t, bendTo = f) { const o = this.c.createOscillator(), a = this.G(0, this.muffle); a.connect(this.send); o.frequency.setValueAtTime(f, t); if (bendTo !== f) o.frequency.exponentialRampToValueAtTime(bendTo, t + d); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + 0.008); a.gain.exponentialRampToValueAtTime(0.0004, t + d); a.gain.linearRampToValueAtTime(0, t + d + 0.02); o.connect(a); o.start(t); o.stop(t + d + 0.03); }
  /** Filtered air: used only for short clicks and the crowd. */
  puff(f, g, d, t, rise = 0.004, q = 0.7) { const n = this.c.createBufferSource(), a = this.G(0, this.muffle), hi = this.F("lowpass", f * 1.5, 0.3, a), x = this.F("bandpass", f, q, hi); a.connect(this.send); n.buffer = this.air; n.loop = true; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + rise); a.gain.exponentialRampToValueAtTime(0.0004, t + d); a.gain.linearRampToValueAtTime(0, t + d + 0.03); n.connect(x); n.start(t, Math.random() * 3); n.stop(t + d + 0.05); }
  play(name, t = this.c.currentTime + 0.005) {
    ({
      click: () => { this.note(190, 0.1, 0.09, t, 120); this.puff(1100, 0.09, 0.045, t); }, // visor, wheel, jacks
      starter: () => this.note(70, 0.12, 0.5, t, 115),
      red: () => this.note(440, 0.075, 0.32, t),
      go: () => { this.note(660, 0.07, 0.5, t); this.note(880, 0.05, 0.6, t + 0.01); },
      ping: () => { this.note(784, 0.06, 0.5, t); this.note(1175, 0.045, 0.7, t + 0.1); },
      cheer: () => { this.puff(620, 0.16, 3.4, t, 0.7, 0.5); this.puff(980, 0.07, 2.8, t + 0.15, 0.8, 0.6); },
    })[name]?.();
  }
}
