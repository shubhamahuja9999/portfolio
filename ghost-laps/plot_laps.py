"""Draw every recorded agent on the chosen tracks: python plot_laps.py 1028,1009"""
import json, sys
from pathlib import Path
import matplotlib; matplotlib.use("Agg")
import matplotlib.pyplot as plt
D = Path(__file__).resolve().parent
seeds = sys.argv[1].split(","); cols = [("random", 1000), ("100k", 1000), ("400k", 1000), ("900k", 2000)]
fig, ax = plt.subplots(len(seeds), 4, figsize=(16, 4 * len(seeds)), squeeze=False)
for r, s in enumerate(seeds):
    for c, (a, n) in enumerate(cols):
        d = json.loads((D / f"raw/{a}_{s}_{n}.json").read_text()); A = ax[r][c]
        t = d["track"] + d["track"][:1]; L = [p[0] for p in t], [p[1] for p in t]
        A.set_aspect("equal"); A.axis("off"); A.plot(*L, color="#ccc", lw=5, solid_joinstyle="round")
        f = d["frames"]; A.plot([p[0] for p in f[:1000]], [p[1] for p in f[:1000]], color="#e10a1d", lw=1.2)
        A.plot([p[0] for p in f[999:]], [p[1] for p in f[999:]], color="#1565c0", lw=1.2)
        A.plot(f[0][0], f[0][1], "ko", ms=5)
        A.set_title(f"{a}  track {s}  {d['progress']:.0%} of tiles  {len(f)/50:.0f}s  lap={d['lap_finished']}", fontsize=9)
plt.tight_layout(); plt.savefig(D / "laps.png", dpi=75)
