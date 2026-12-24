"""Turn MakeHuman's CC0 body into public/person.bin: head, race-suit body, gloves and lashes.
Run: python -I build_person.py <folder with base.obj and .target files> <output file>"""
import json, sys
import numpy as np

src, out = sys.argv[1:3]
SCALE, GROUND, BACK, HEAD = 0.1035, 8.18, 0.026, np.array([0, 1.69, 0.006])
SHAPE = {  # how strongly each MakeHuman shape is applied
    "caucasian-male-young": .76, "asian-male-young": .18, "african-male-young": .06,
    "universal-male-young-averagemuscle-averageweight": .85, "universal-male-young-maxmuscle-averageweight": .15,
    "head-oval": .55, "head-age-decr": .25, "chin-width-decr": .3, "chin-triangle": .15, "chin-prominent-incr": .2,
    "l-cheek-volume-incr": .3, "r-cheek-volume-incr": .3, "nose-scale-horiz-decr": .15, "nose-point-width-decr": .2,
    "mouth-upperlip-volume-decr": .35, "mouth-lowerlip-volume-decr": .3, "mouth-scale-horiz-incr": .15, "l-eye-height2-incr": .25, "r-eye-height2-incr": .25, "l-eye-scale-incr": .15, "r-eye-scale-incr": .15, "mouth-corner-puller": .62, "neck-scale-horiz-decr": .3,
}
V, F, g = [], {}, None
for line in open(f"{src}/base.obj"):
    p = line.split()
    if not p: continue
    if p[0] == "v": V.append([float(x) for x in p[1:4]])
    elif p[0] == "g": g = p[1]; F.setdefault(g, [])
    elif p[0] == "f": F[g].append([int(x.split("/")[0]) - 1 for x in p[1:]])
V = np.array(V)
for name, k in SHAPE.items():
    for line in open(f"{src}/{name}.target"):
        p = line.split()
        if len(p) == 4 and p[0].isdigit(): V[int(p[0])] += k * np.array([float(x) for x in p[1:]])
W = V * SCALE + np.array([0, GROUND * SCALE, -BACK])
J = lambda n: W[np.unique(F["joint-" + n])].mean(0)
unit = lambda v: v / np.linalg.norm(v)

def pick(faces, keep):
    faces = np.array([f for f in faces if all(keep[i] for i in f)]); ids, inv = np.unique(faces, return_inverse=True)
    return ids, inv.reshape(-1, 4)
def smooth(x, faces, n, k=.5):
    e = np.unique(np.sort(np.concatenate([faces[:, [i, (i + 1) % 4]] for i in range(4)]), axis=1), axis=0); deg = np.bincount(e.ravel(), minlength=len(x))[:, None]
    for _ in range(n): s = np.zeros_like(x); np.add.at(s, e[:, 0], x[e[:, 1]]); np.add.at(s, e[:, 1], x[e[:, 0]]); x = x * (1 - k) + k * s / np.maximum(deg, 1)
    return x
def normals(P, faces):
    n = np.zeros_like(P); c = np.cross(P[faces[:, 2]] - P[faces[:, 0]], P[faces[:, 3]] - P[faces[:, 1]])
    for i in range(4): np.add.at(n, faces[:, i], c)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def seg(p, a, b): t = np.clip((p - a) @ (b - a) / ((b - a) @ (b - a)), 0, 1); return np.linalg.norm(p - a - t[:, None] * (b - a), axis=1)
parts, blob = {}, b""
def put(name, arr, kind):
    global blob
    a = np.asarray(arr); a = np.round(a * 20000).astype("<i2") if kind == "pos" else a.astype({"u2": "<u2", "u1": "u1"}[kind]); blob += b"\0" * (-len(blob) % 4); parts[name] = [kind, len(blob), int(a.size)]; blob += a.tobytes()

# Head and neck
ids, f = pick(F["body"], V[:, 1] > 6.3); put("headP", W[ids] - HEAD, "pos"); put("headF", f, "u2"); print("head", len(ids), len(f))

# Suit: the clothing layer, cut at the neck, wrists and ankles, moved off the body and relaxed so no anatomy shows through
wr, el, sh = J("l-hand"), J("l-elbow"), J("l-shoulder"); hip, kn, an = J("l-upper-leg"), J("l-knee"), J("l-ankle"); an = kn + (an - kn) * (kn[1] - .14) / (kn[1] - an[1])
M = W * [1, 1, 1]; M[:, 0] = np.abs(M[:, 0]); keep = (M[:, 1] < 1.535) & (M[:, 1] > .1) & ~(((M - wr) @ unit(wr - el) > .012) & (M[:, 0] > .4))
ids, f = pick(F["helper-tights"], keep); P = W[ids]; P = smooth(P, f, 5); P = P + normals(P, f) * .0135; print("suit", len(ids), len(f))
B = np.zeros((len(P), 17)); A = P * [1, 1, 1]; A[:, 0] = np.abs(A[:, 0]); left = P[:, 0] > 0
u1, u2 = unit(el - sh), unit(wr - el); s1 = (A - sh) @ u1; arm = ss(-.07, .05, s1) * (1 - ss(.085, .115, np.minimum(seg(A, sh, el), seg(A, el, wr)))); a2 = ss(-.045, .045, (A - el) @ unit(u1 + u2)) * (A[:, 0] > .28)
leg = ss(.045, -.09, A[:, 1] - hip[1] + .35 * np.maximum(0, .1 - A[:, 0])) * (A[:, 0] < .3); l2 = ss(.055, -.055, A[:, 1] - kn[1])
leg = np.where(A[:, 1] < hip[1] - .12, 1, leg) * (arm < .5)
def chain(root, second, base):  # torso, half shoulder, upper, half elbow, lower
    w = {0: 1 - root}; h = 4 * root * (1 - root) * .8; up = root - h / 2; w[0] = w[0] - h / 2; k = 4 * second * (1 - second) * .8; w[base] = h; w[base + 1] = np.maximum(0, up * (1 - second) - k * root / 2); w[base + 2] = k * root; w[base + 3] = np.maximum(0, root * second - k * root / 2); return w
for side, on in ((0, left), (1, ~left)):
    for w, base in ((chain(arm, a2, 1 + side * 8), 0), (chain(leg, l2, 5 + side * 8), 0)):
        for b, v in w.items():
            if b: B[:, b] += np.maximum(0, v) * on
B[:, 0] = np.maximum(0, 1 - B[:, 1:].sum(1)); B = smooth(B, f, 3); B[np.abs(P[:, 0]) < 1e-5] = (B[np.abs(P[:, 0]) < 1e-5])
top = np.argsort(-B, axis=1)[:, :4]; w = np.take_along_axis(B, top, 1); w /= w.sum(1, keepdims=True); put("suitP", P, "pos"); put("suitF", f, "u2"); put("suitI", top, "u1"); put("suitW", np.round(w * 255), "u1")

# Gloves: the real hand, posed relaxed and gripping, in a frame with fingers along +Y and the palm facing +Z
hand = ((W - wr) @ u2 > -.022) & (W[:, 0] > .4); ids, f = pick(F["body"], hand); P = W[ids]; T = lambda i, k: J(f"l-finger-{i}-{k}")
Y = unit(T(3, 1) - wr); side = T(2, 1) - T(5, 1); X = unit(side - Y * (side @ Y)); Z = np.cross(X, Y); bendto = T(3, 4) - T(3, 1); Z = Z if Z @ bendto > 0 else -Z; X = np.cross(Y, Z); R = np.stack([X, Y, Z]); L = (P - wr) @ R.T; tj = {(i, k): R @ (T(i, k) - wr) for i in range(1, 6) for k in range(1, 5)}
d = [np.min([seg(L, np.zeros(3), tj[(i, 1)]) for i in range(2, 6)], axis=0) - .004]; names = [None]
for i in range(1, 6):
    for k in range(1, 4): d.append(seg(L, tj[(i, k)], tj[(i, k + 1)])); names.append((i, k))
B = np.eye(16)[np.argmin(np.array(d), axis=0)]; B = smooth(B, f, 3, .5); L = smooth(L, f, 1, .4); L = L + normals(L, f) * .0022
def rot(ax, a): ax = unit(ax); K = np.array([[0, -ax[2], ax[1]], [ax[2], 0, -ax[0]], [-ax[1], ax[0], 0]]); return np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * K @ K
def pose(curl, thumb):
    Q = np.zeros_like(L) + B[:, :1] * L
    for i in range(1, 6):
        Mx, c = np.eye(3), np.zeros(3)
        for k in range(1, 4):
            o = tj[(i, k)]; dirn = tj[(i, k + 1)] - o; ax = np.cross(dirn, Z) if i > 1 else np.cross(dirn, Z * .75 + unit(tj[(4, 1)] - tj[(1, 1)]) * .65); a = np.radians((thumb if i == 1 else curl)[k - 1]) * (1 + .05 * (i - 3) if i > 1 else 1)
            piv = Mx @ o + c; Mx = Mx @ rot(ax, a); c = piv - Mx @ o; b = names.index((i, k)); Q += B[:, [b]] * (L @ Mx.T + c)
    return Q
print("hand", len(ids), "thumb x", tj[(1, 3)][0].round(3), "length", tj[(3, 4)].round(3)); put("handF", f, "u2"); put("handA", pose((8, 10, 6), (0, 4, 4)), "pos"); put("handB", pose((52, 66, 40), (12, 22, 26)), "pos")

# Lashes: root and tip lines round each lid
lash = []; eye = {s: W[np.unique(F[f"helper-{s}-eye"])].mean(0) for s in "lr"}
for s in "lr":
    for n in (1, 2):
        for q in F[f"helper-{s}-eyelashes-{n}"]:
            q = list(dict.fromkeys(q)); r = sorted(q, key=lambda i: np.linalg.norm(W[i] - eye[s]))
            if len(q) == 4: a, b, c, e = r[0], r[1], r[2], r[3]; c, e = (c, e) if np.linalg.norm(W[c] - W[a]) < np.linalg.norm(W[e] - W[a]) else (e, c); lash.append([W[i] - HEAD for i in (a, b, c, e)])
put("lash", np.array(lash), "pos"); print("lash quads", len(lash))
meta = {"parts": parts, "joints": {k: [round(float(x), 5) for x in v] for k, v in dict(shoulder=sh, elbow=el, wrist=wr, hip=hip, knee=kn, ankle=an, eye=eye["l"] - HEAD).items()}, "eyeR": round(float((V[np.unique(F["helper-l-eye"])][:, 1].max() - V[np.unique(F["helper-l-eye"])][:, 1].min()) / 2 * SCALE), 5)}
h = json.dumps(meta, separators=(",", ":")).encode(); h += b" " * (-(len(h) + 4) % 4); open(out, "wb").write(len(h).to_bytes(4, "little") + h + blob); print(meta["joints"], meta["eyeR"], "bytes", len(h) + len(blob))
