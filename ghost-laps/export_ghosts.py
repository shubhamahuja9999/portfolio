"""Turn the raw recordings for one track into the small file the website would load."""
import json, math, sys
from pathlib import Path
D = Path(__file__).resolve().parent; seed = sys.argv[1]
def lap_time(d):
    """Seconds until the car has gone round the whole track once (nearest-point progress)."""
    t = d["track"]; n = len(t); prev = None; went = 0
    for i, f in enumerate(d["frames"]):
        k = min(range(n), key=lambda j: (t[j][0]-f[0])**2 + (t[j][1]-f[1])**2)
        if prev is not None: went += (k - prev + n // 2) % n - n // 2
        prev = k
        if went >= n - 1: return round((i + 1) / d["fps"], 2)
out = {"source": "RaceMind AI agents, Gymnasium CarRacing-v3", "seed": int(seed), "fps": 25, "agents": {}}
for a, m in (("random", 1000), ("100k", 1000), ("400k", 1000), ("900k", 2000)):
    d = json.loads((D / f"raw/{a}_{seed}_{m}.json").read_text())
    lt = len(d["frames"]) / d["fps"] if d["lap_finished"] else lap_time(d)
    out["track"], out["half_width"] = d["track"], round(d["half_width"], 3)
    n = int((lt or 20) * 50) + 1; f = d["frames"][:n]
    out["agents"][a] = {"lap_seconds": lt, "credited_lap": d["lap_finished"], "x_y_heading": [[round(v, 2) for v in p[:3]] for p in f[::2]]}
    print(a, "lap", lt, "credited", d["lap_finished"], "on tarmac", round(sum(p[4] <= d["half_width"] for p in f) / len(f), 3), "widest", round(max(p[4] for p in f) / d["half_width"], 2), "top speed", max(p[3] for p in f))
p = D / f"ghosts_{seed}.json"; p.write_text(json.dumps(out, separators=(",", ":"))); print(p.name, p.stat().st_size, "bytes; track points", len(out["track"]))
