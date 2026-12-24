// The start: hold to rev, release when the lights go out. Pure timing logic, no drawing. Times are in ms.
// Nobody gets stuck: doing nothing for 6 s, or scrolling on, starts the race anyway.
export class Launch {
  constructor(random = Math.random) { this.random = random; this.phase = "idle"; this.best = null; this.result = null; }
  get waiting() { return ["armed", "hold", "out", "auto"].includes(this.phase); }
  get active() { return this.waiting || this.phase === "go"; }
  arm(now) { this.phase = "armed"; this.t = now; this.result = null; this.lamps = 0; this.short = false; }
  press(now) { if (this.phase !== "armed") return; this.phase = "hold"; this.t = now; this.outAt = now + 3000 + 700 + this.random() * 1700; }
  release(now) {
    if (this.phase === "hold") { if (now - this.t < 450) { this.phase = "armed"; this.t = now; this.lamps = 0; this.short = true; } else this.go(now, { jump: true }); }
    else if (this.phase === "out") { const s = Math.max(0, now - this.t0) / 1000; this.best = Math.min(this.best ?? 9, s); this.go(now, { time: s }); }
  }
  go(now, result) { this.phase = "go"; this.t = now; this.result = result; this.lamps = 0; }
  cancel() { this.phase = "idle"; this.lamps = 0; }
  tick(now) {
    const e = now - this.t;
    if (this.phase === "armed" && e > 6000) { this.phase = "auto"; this.t = now; }
    else if (this.phase === "auto") { this.lamps = Math.min(5, Math.floor(e / 320) + 1); if (e > 2300) this.go(now, { auto: true }); }
    else if (this.phase === "hold") { this.lamps = e < 400 ? 0 : Math.min(5, Math.floor((e - 400) / 650) + 1); if (now >= this.outAt) { this.phase = "out"; this.t0 = now; this.lamps = 0; } }
    else if (this.phase === "out" && now - this.t0 > 2500) this.go(now, { late: true });
  }
}
