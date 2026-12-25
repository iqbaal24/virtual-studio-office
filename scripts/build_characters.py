"""Membangun lima karakter manusia (GLB, skinned mesh + klip animasi) untuk Virtual Studio Office.

Tubuh dimodelkan sebagai signed distance field, diubah menjadi mesh, disederhanakan,
diberi bobot rangka, lalu ditulis sebagai glTF binary. Semua karakter memakai rangka
dan klip yang sama sehingga mudah ditambah atau diganti.

Pakai:  pip install numpy scikit-image fast-simplification && npm run characters
"""
import json, struct, sys
from pathlib import Path
import numpy as np
from skimage.measure import marching_cubes
import fast_simplification

OUT = Path(__file__).resolve().parent.parent / 'src' / 'assets' / 'characters'
V = lambda *a: np.array(a, float)

# ───────────────────────── SDF ─────────────────────────
def smin(a, b, k):
    h = np.clip(.5 + .5 * (b - a) / k, 0, 1)
    return b * (1 - h) + a * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
def ell(p, c, r):
    r = np.array(r, float); q = p - np.array(c, float)
    k0 = np.linalg.norm(q / r, axis=-1); k1 = np.linalg.norm(q / (r * r), axis=-1)
    return k0 * (k0 - 1) / np.maximum(k1, 1e-6)
def cone(p, a, b, ra, rb):
    a, b = np.array(a, float), np.array(b, float); ba = b - a
    t = np.clip(((p - a) @ ba) / (ba @ ba), 0, 1)
    return np.linalg.norm(p - a - t[..., None] * ba, axis=-1) - (ra + (rb - ra) * t)
def box(p, c, h, r):
    q = np.abs(p - np.array(c, float)) - (np.array(h, float) - r)
    return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - r
def torus(p, c, R, r, axis=2):
    q = p - np.array(c, float); o = [i for i in range(3) if i != axis]
    return np.hypot(np.hypot(q[..., o[0]], q[..., o[1]]) - R, q[..., axis]) - r

def srgb(h):
    c = np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255
    return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)

# ───────────────────────── Rangka ─────────────────────────
OUTA = np.radians(17)
def joints(sh):
    J = dict(root=V(0, 0, 0), hips=V(0, .90, 0), spine=V(0, 1.02, 0), chest=V(0, 1.17, 0),
             neck=V(0, 1.385, -.005), head=V(0, 1.465, 0), eyes=V(0, 1.566, .10))
    for s, n in ((1, 'L'), (-1, 'R')):
        d = V(s * np.sin(OUTA), -np.cos(OUTA), 0)
        J['upperArm' + n] = V(s * sh, 1.302, 0)
        J['foreArm' + n] = J['upperArm' + n] + d * .262
        J['hand' + n] = J['foreArm' + n] + d * .238
        J['thigh' + n] = V(s * .078, .865, 0)
        J['shin' + n] = V(s * .080, .465, 0)
        J['foot' + n] = V(s * .082, .075, 0)
    return J
PARENT = dict(root=None, hips='root', spine='hips', chest='spine', neck='chest', head='neck', eyes='head',
              upperArmL='chest', foreArmL='upperArmL', handL='foreArmL', upperArmR='chest', foreArmR='upperArmR', handR='foreArmR',
              thighL='hips', shinL='thighL', footL='shinL', thighR='hips', shinR='thighR', footR='shinR')
BONES = list(PARENT)

# ───────────────────────── Mesh per bagian ─────────────────────────
class Char:
    def __init__(s, spec):
        s.spec = spec; s.J = joints(spec['sh']); s.parts = []
        J = s.J; tip = lambda n: J['hand' + n] + (J['hand' + n] - J['foreArm' + n]) / .238 * .09
        s.seg = dict(hips=(V(0, .84, 0), V(0, .98, 0), .115), spine=(V(0, 1.0, 0), V(0, 1.13, 0), .105),
                     chest=(V(0, 1.17, 0), V(0, 1.31, 0), .115), neck=(J['neck'], V(0, 1.45, 0), .05), head=(V(0, 1.50, 0), V(0, 1.65, 0), .12))
        for n in 'LR':
            s.seg |= {'upperArm' + n: (J['upperArm' + n], J['foreArm' + n], .05), 'foreArm' + n: (J['foreArm' + n], J['hand' + n], .04),
                      'hand' + n: (J['hand' + n], tip(n), .03), 'thigh' + n: (J['thigh' + n], J['shin' + n], .07),
                      'shin' + n: (J['shin' + n], J['foot' + n], .05), 'foot' + n: (J['foot' + n], J['foot' + n] + V(0, -.03, .12), .04)}

    def add(s, f, lo, hi, color, bones, res=.009, tris=1500, sig=.022):
        tris = int(tris * .78)
        lo, hi = V(*lo), V(*hi); n = np.ceil((hi - lo) / res).astype(int) + 1
        g = np.stack(np.meshgrid(*[lo[i] + np.arange(n[i]) * res for i in range(3)], indexing='ij'), -1)
        v, t, _, _ = marching_cubes(f(g), 0, spacing=(res,) * 3); v = v + lo
        t = t[:, ::-1]
        if len(t) > tris:
            v, t = fast_simplification.simplify(v.astype(np.float32), t.astype(np.int32), 1 - tris / len(t)); v = v.astype(float)
        e = 1.5e-3
        N = np.stack([f(v + np.eye(3)[i] * e) - f(v - np.eye(3)[i] * e) for i in range(3)], -1)
        N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
        a, b, c = v[t[:, 0]], v[t[:, 1]], v[t[:, 2]]     # arah segitiga keluar
        if (np.cross(b - a, c - a) * N[t[:, 0]]).sum() < 0: t = t[:, ::-1]
        # bobot rangka: softmax atas jarak ke kapsul tulang
        if len(bones) == 1: W = np.ones((len(v), 1))
        else:
            D = np.stack([np.maximum(cone(v, s.seg[k][0], s.seg[k][1], s.seg[k][2], s.seg[k][2]), -.03) for k in bones], 1)
            arm = np.array(['Arm' in k for k in bones]); low = v[:, 1] < 1.21     # badan tidak ikut tertarik saat lengan terangkat
            if arm.any() and not arm.all():
                near = low & (D[:, arm].min(1) < D[:, ~arm].min(1))
                D[np.ix_(low & ~near, arm)] += .25; D[np.ix_(near, ~arm)] += .25
            W = np.exp(-(D - D.min(1, keepdims=True)) / sig)
        col = np.repeat(srgb(color)[None], len(v), 0) if isinstance(color, str) else color(v)
        s.parts.append((v, N, t, col, W, [BONES.index(k) for k in bones]))

    def merge(s):
        P, N, T, C, JI, WW = [], [], [], [], [], []; o = 0
        for v, n, t, c, w, b in s.parts:
            k = min(4, w.shape[1]); idx = np.argsort(-w, 1)[:, :k]
            ww = np.take_along_axis(w, idx, 1); ww /= ww.sum(1, keepdims=True)
            q = np.zeros((len(v), 4), int); q[:, :k] = np.round(ww * 255); q[:, 0] += 255 - q.sum(1)
            j = np.zeros((len(v), 4), int); j[:, :k] = np.array(b)[idx]; j[q == 0] = 0
            P.append(v); N.append(n); T.append(t + o); C.append(c); JI.append(j); WW.append(q); o += len(v)
        return [np.concatenate(x) for x in (P, N, T, C, JI, WW)]

ARMS = ['chest', 'upperArmL', 'foreArmL', 'upperArmR', 'foreArmR']
def build(spec):
    c = Char(spec); J = c.J; g = spec['gender']; sh = spec['sh']; f = g == 'f'
    skin, hair = spec['skin'], spec['hair']
    # kepala + leher
    def skull(p):
        d = smin(ell(p, (0, 1.60, -.004), (.116, .128, .126)), ell(p, (0, 1.522, .022), (.082 if f else .090, .088, .092)), .06)
        return d
    def head(p):
        q = p.copy(); q[..., 0] = np.abs(q[..., 0])
        d = skull(p)
        d = smin(d, ell(p, (0, 1.538, .121), (.0135, .017, .0175)), .018)
        if spec.get('ears', True): d = smin(d, ell(q, (.116, 1.555, -.002), (.013, .030, .020)), .012)
        return smin(d, cone(p, (0, 1.33, -.012), (0, 1.48, -.008), .049 if f else .056, .046 if f else .052), .035)
    c.add(head, (-.15, 1.31, -.15), (.15, 1.75, .165), skin, ['neck', 'head', 'chest'], .0065, 4200, .014)
    def surf(x, y, fn=skull):
        z = np.linspace(.2, 0, 800); d = fn(np.stack([np.full(800, x), np.full(800, y), z], -1)); return z[np.argmax(d < 0)]
    # wajah
    for s in (1, -1):
        ex, ey = s * .043, 1.566; z = surf(ex, ey)
        c.add(lambda p: ell(p, (ex, ey, z - .001), (.0125, .0175, .0065)), (ex - .02, ey - .024, z - .012), (ex + .02, ey + .024, z + .012), '#221a18', ['eyes'], .0022, 260)
        c.add(lambda p: ell(p, (ex + .0045, ey + .007, z + .0045), (.0036, .0042, .003)), (ex - .004, ey, z - .002), (ex + .012, ey + .014, z + .01), '#ffffff', ['eyes'], .0012, 60)
        a, b = V(s * .027, 1.6065, 0), V(s * .045, 1.6105, 0); e = V(s * .063, 1.602, 0)
        for q in (a, b, e): q[2] = surf(q[0], q[1]) + .001
        c.add(lambda p: smin(cone(p, a, b, *((.0028, .0034) if f else (.0040, .0046))), cone(p, b, e, .0034 if f else .0046, .0022), .004), (min(a[0], e[0]) - .01, 1.585, .05), (max(a[0], e[0]) + .01, 1.62, .15), spec.get('brow', hair), ['head'], .002, 260)
        if f:   # bulu mata
            l0, l1 = V(s * (.043 + .010), 1.576, 0), V(s * (.043 + .020), 1.583, 0)
            for q in (l0, l1): q[2] = surf(q[0], q[1]) + .002
            c.add(lambda p: cone(p, l0, l1, .0032, .0012), np.minimum(l0, l1) - .008, np.maximum(l0, l1) + .008, '#221a18', ['eyes'], .0016, 120)
    m = [V(x, 1.4995 + 11 * x * x, 0) for x in np.linspace(-.026, .026, 7)]
    for q in m: q[2] = surf(q[0], q[1]) + .0005
    def mouth(p):
        d = np.full(p.shape[:-1], 9.)
        for a, b in zip(m, m[1:]): d = np.minimum(d, cone(p, a, b, .0036, .0036))
        return d
    c.add(mouth, (-.034, 1.488, .07), (.034, 1.516, .13), spec['lip'], ['head'], .0018, 320)

    H = spec['style']
    def line(p, front=1.655, side=1.560, back=1.475):   # garis rambut: dahi → pelipis → tengkuk
        z = p[..., 2] + .10 * np.abs(p[..., 0]); st = lambda a, b: (lambda k: k * k * (3 - 2 * k))(np.clip((z - a) / (b - a), 0, 1))
        return ((back + (side - back) * st(-.075, -.012) + (front - side) * st(.028, .072)) - p[..., 1]) * .75
    ax = lambda p: np.stack([np.abs(p[..., 0]), p[..., 1], p[..., 2]], -1)
    if H == 'quiff':
        def h(p):
            d = skull(p) - .013; d = smin(d, ell(p, (0, 1.715, .035), (.088, .034, .080)), .045)
            d = smax(d, line(p), .010)
            return smax(d, -ell(ax(p), (.125, 1.54, .008), (.022, .042, .030)), .008)
        c.add(h, (-.15, 1.42, -.16), (.15, 1.78, .16), hair, ['head'], .0065, 2600)
    if H == 'messy':
        def h(p):
            d = skull(p) - .017
            for x, y, z, r in ((-.07, 1.70, .06, .042), (-.025, 1.722, .075, .044), (.03, 1.715, .078, .046), (.075, 1.69, .06, .040), (0, 1.735, 0, .055), (.06, 1.715, -.03, .05), (-.06, 1.715, -.03, .05), (0, 1.69, -.09, .055)):
                d = smin(d, ell(p, (x, y, z), (r, r * .75, r)), .016)
            d = smax(d, line(p, 1.648, 1.550, 1.465), .010)
            return smax(d, -ell(ax(p), (.125, 1.54, .008), (.024, .045, .032)), .008)
        c.add(h, (-.16, 1.44, -.17), (.16, 1.80, .17), hair, ['head'], .0065, 3200)
    if H == 'sidepart':
        def h(p):
            d = skull(p) - .014; d = smin(d, ell(p, (-.030, 1.712, .040), (.088, .036, .078)), .03); d = smin(d, ell(p, (.070, 1.685, .050), (.045, .034, .060)), .02)
            d = smax(d, line(p, 1.650, 1.552, 1.470), .010); part = np.abs(p[..., 0] - .046 - .02 * (p[..., 2] - .05))
            d = np.where(p[..., 2] > -.03, smax(d, -(np.maximum(part - .0045, 1.690 - p[..., 1])), .006), d)
            return smax(d, -ell(ax(p), (.125, 1.54, .008), (.023, .043, .031)), .008)
        c.add(h, (-.16, 1.44, -.17), (.16, 1.79, .17), hair, ['head'], .006, 3000)
    if H == 'beanie':
        def under(p): return smax(smax(smax(skull(p) - .011, line(p, 1.640, 1.548, 1.468), .010), p[..., 1] - 1.66, .006), -ell(ax(p), (.125, 1.54, .008), (.022, .042, .030)), .008)
        c.add(under, (-.15, 1.44, -.16), (.15, 1.70, .16), hair, ['head'], .0065, 1700)
        tilt = lambda p: p[..., 1] - .16 * p[..., 2]
        rib = lambda p: .0016 * np.sin(np.arctan2(p[..., 0], p[..., 2]) * 44)
        c.add(lambda p: smax(smin(skull(p) - .023, ell(p, (0, 1.700, -.030), (.108, .078, .112)), .03), 1.640 - tilt(p), .008), (-.17, 1.58, -.18), (.17, 1.82, .18), spec['hat'], ['head'], .0065, 2400)
        c.add(lambda p: smax(skull(p) - .033 + rib(p), np.abs(tilt(p) - 1.655) - .026, .010), (-.18, 1.56, -.19), (.18, 1.74, .19), spec['hatBand'], ['head'], .005, 3800)
    if H == 'crop':
        def h(p):
            d = skull(p) - .009; d = smax(d, line(p, 1.660, 1.545, 1.49), .006)
            return smax(d, -ell(ax(p), (.125, 1.54, .008), (.022, .042, .030)), .008)
        c.add(h, (-.15, 1.46, -.15), (.15, 1.76, .16), hair, ['head'], .0065, 2200)
        def beard(p):
            d = skull(p) - .007; d = smax(d, p[..., 1] - 1.512 - 1.0 * (np.abs(p[..., 0]) - .062).clip(0), .006); d = smax(d, -p[..., 2] + .012, .01)
            d = smax(d, -ell(p, (0, 1.505, .12), (.031, .013, .05)), .006); return smax(d, -ell(p, (0, 1.548, .13), (.056, .030, .06)), .006)
        c.add(beard, (-.12, 1.40, 0), (.12, 1.57, .15), hair, ['head'], .005, 1800)
    if H == 'ponytail':
        def h(p):
            d = skull(p) - .015; d = smin(d, ell(p, (.03, 1.70, .055), (.085, .034, .065)), .025)
            d = smax(d, line(p, 1.652, 1.530, 1.50), .012)
            return smax(d, -ell(ax(p), (.125, 1.54, .012), (.020, .036, .026)), .008)
        c.add(h, (-.15, 1.46, -.16), (.15, 1.77, .16), hair, ['head'], .0065, 2800)
        c.add(lambda p: smin(smin(ell(p, (0, 1.655, -.165), (.042, .042, .045)), cone(p, (0, 1.64, -.185), (0, 1.52, -.20), .044, .040), .02), cone(p, (0, 1.52, -.20), (.01, 1.40, -.165), .040, .010), .02), (-.07, 1.37, -.26), (.07, 1.72, -.10), hair, ['head'], .007, 1200)
        c.add(lambda p: torus(p, (0, 1.655, -.135), .022, .010), (-.05, 1.61, -.16), (.05, 1.70, -.11), spec['accent'], ['head'], .004, 300)
    if H == 'hijab':
        def hood(p):
            d = skull(p) - .020; d = smin(d, ell(p, (0, 1.63, -.05), (.118, .115, .108)), .03)
            d = smin(d, cone(p, (0, 1.50, -.01), (0, 1.40, .0), .092, .080), .05)
            d = smin(d, ell(p, (0, 1.335, .012), (sh + .028, .072, .122)), .045)
            d = smin(d, ell(p, (.025, 1.27, .075), (.085, .085, .050)), .03)
            fold = .0032 * np.sin(p[..., 1] * 95 + p[..., 0] * 38) * np.clip((1.47 - p[..., 1]) * 12, 0, 1)
            return smax(d + fold, -ell(p, (0, 1.553, .15), (.077, .094, .13)), .012)
        c.add(hood, (-.24, 1.15, -.19), (.24, 1.79, .18), spec['accent'], ['head', 'neck', 'chest'], .0075, 4800, .035)
        c.add(lambda p: smax(skull(p) - .010, -ell(p, (0, 1.545, .15), (.072, .094, .13)), .008), (-.14, 1.45, .0), (.14, 1.75, .16), '#d8c7b4', ['head'], .0065, 900)

    # torso
    waist = .112 if f else .128; ch = .138 if f else .158
    def torso(p, o=0.):
        d = smin(ell(p, (0, 1.225, -.002), (ch, .165, .098)), ell(p, (0, 1.06, 0), (waist, .15, .086)), .06)
        if f: d = smin(d, ell(ax(p), (.055, 1.225, .062), (.055, .052, .042)), .035)
        d = smin(d, ell(p, (0, .93, -.002), (.142 if f else .138, .095, .102)), .05)
        d = smin(d, cone(ax(p), (.03, 1.350, -.008), (sh - .006, 1.302, -.002), .050, .047), .045)
        return d - o
    def sleeve(p, end=1., o=0.):
        r = []
        for n in 'LR':
            A, B, W = J['upperArm' + n], J['foreArm' + n], J['hand' + n]; u = (W - A) / np.linalg.norm(W - A)
            if end >= 1: d = smin(cone(p, A, B, .047, .040), cone(p, B, W, .040, .034), .015); stop = B + (W - B) * .94
            else: d = cone(p, A, A + (B - A) * (end + .2), .050, .052); stop = A + (B - A) * end
            r.append(smax(d - o, (p - stop) @ u, .006))
        return np.minimum(*r)
    T = spec['top']; lo, hi = (-.42, .74, -.17), (.42, 1.45, .19)
    TB = ['hips', 'spine', 'chest', 'neck'] + ARMS[1:]
    collar = lambda d, p, y=1.40, r=.066: smax(d, -ell(p, (0, y + .035, .022), (r, .062, r)), .008)
    def top(p, o=0., end=1., hem=.875, neck=True):
        d = torso(p, o)
        if hem < .87: d = smin(d, cone(p, (0, .93, 0), (0, hem - .03, 0), .128 + o, (.146 if hem > .8 else .160) + o), .05)
        d = smin(smax(d, hem - p[..., 1], .008), sleeve(p, end, o), .030)
        return collar(d, p) if neck else d
    if T == 'blazer':
        c.add(lambda p: smax(smax(smax(torso(p, .001), 1.0 - p[..., 1], .01), -ell(p, (0, 1.435, .022), (.052, .05, .056)), .006), np.maximum(np.abs(p[..., 0]) - .098, -.02 - p[..., 2]), .004), (-.25, .98, -.15), (.25, 1.45, .15), '#f4f3ef', ['spine', 'chest', 'neck', 'upperArmL', 'upperArmR'], .009, 1800)
        def bl(p):
            d = top(p, .012, 1., .83, False)
            w = np.maximum(np.abs(p[..., 0]) - (p[..., 1] - 1.075).clip(0) * .27, .03 - p[..., 2])   # bukaan V
            d = smax(d, -w, .008); d = smax(d, -ell(p, (0, 1.44, -.0), (.074, .07, .074)), .008)
            gap = np.maximum(np.abs(p[..., 0]) - (1.075 - p[..., 1]).clip(0) * .16 - .0005, .03 - p[..., 2]); d = np.where(p[..., 1] < 1.075, smax(d, -gap, .006), d)
            return d
        c.add(bl, lo, hi, spec['topColor'], TB, .0085, 7000)
        for s in (1, -1):       # kerah
            def lap(p):
                x = s * p[..., 0]; y = p[..., 1]; w = (y - 1.085) * .27
                return smax(smax(torso(p, .018), -torso(p, .008), .003), np.maximum(np.maximum(w - .001 - x, x - w - .010 - .030 * np.clip(1 - np.abs(y - 1.27) / .16, 0, 1)), np.maximum(np.maximum(1.10 - y, y - 1.375), .0 - p[..., 2])), .004)
            c.add(lap, (-.14, 1.08, 0), (.14, 1.39, .16), spec['accent'], ['spine', 'chest', 'neck'], .0055, 700)
        c.add(lambda p: ell(p, (.012, 1.052, .1), (.008, .008, .012)), (0, 1.035, .08), (.026, 1.066, .12), '#e8d9b8', ['spine'], .003, 60)
    elif T == 'hoodie':
        c.add(lambda p: top(p, .014, 1., .86, False) , lo, hi, spec['topColor'], TB, .0085, 6500)
        c.add(lambda p: smax(smin(torus(p * V(1, 1, 1), (0, 1.385, -.012), .082, .030, 1), ell(p, (0, 1.345, -.098), (.092, .070, .046)), .03), -ell(p, (0, 1.44, .02), (.058, .07, .06)), .01), (-.14, 1.24, -.17), (.14, 1.45, .13), spec['accent'], ['chest', 'neck'], .0075, 1800)
        c.add(lambda p: smax(smax(torso(p, .021), -torso(p, .006), .004), box(p, (0, .985, .09), (.085, .055, .09), .02), .008), (-.1, .92, 0), (.1, 1.05, .16), spec['accent'], ['hips', 'spine'], .006, 700)
        for s in (1, -1): c.add(lambda p: cone(p, (s * .028, 1.35, .118), (s * .031, 1.245, .124), .0035, .0035), (s * .03 - .012, 1.235, .10), (s * .03 + .012, 1.36, .14), '#f1efe9', ['chest'], .003, 120)
    elif T == 'sweater':
        c.add(lambda p: top(p, .011, 1., .865), lo, hi, spec['topColor'], TB, .0085, 6500)
        c.add(lambda p: smin(torus(p, (0, 1.378, -.004), .070, .0125, 1), torus(p, (0, 1.386, -.006), .064, .010, 1), .006), (-.11, 1.34, -.11), (.11, 1.42, .11), spec['accent'], ['chest', 'neck'], .005, 1100)
    elif T == 'polo':
        c.add(lambda p: top(p, .006, .62, .86), lo, hi, spec['topColor'], TB, .0085, 5200)
        c.add(lambda p: smax(smax(cone(p, (0, 1.34, -.004), (0, 1.44, -.012), .086, .058), -cone(p, (0, 1.34, -.004), (0, 1.44, -.012), .076, .048), .003), np.maximum(p[..., 1] - 1.405 + .25 * p[..., 2], 1.352 - p[..., 1]), .004), (-.12, 1.33, -.12), (.12, 1.45, .1), spec['accent'], ['chest', 'neck'], .005, 900)
    elif T == 'tunic':
        c.add(lambda p: top(p, .009, 1., .70), (-.42, .66, -.22), (.42, 1.45, .22), spec['topColor'], ['hips', 'spine', 'chest', 'thighL', 'thighR'] + ARMS[1:], .009, 6500, .04)
    elif T == 'jacket':
        c.add(lambda p: smax(smax(collar(torso(p, .001), p, 1.40, .064), .885 - p[..., 1], .008), np.maximum(np.abs(p[..., 0]) - .098, -.02 - p[..., 2]) - np.clip(1.0 - p[..., 1], 0, 1) * 8, .004), (-.24, .86, -.16), (.24, 1.45, .19), spec['accent'], ['hips', 'spine', 'chest', 'neck', 'upperArmL', 'upperArmR'], .0085, 2600)
        def jk(p):
            d = top(p, .015, 1., .945, False); w = np.maximum(np.abs(p[..., 0]) - .048 - (p[..., 1] - 1.05).clip(0) * .10, .02 - p[..., 2])
            return smax(smax(d, -w, .010), -ell(p, (0, 1.44, 0), (.078, .07, .078)), .01)
        c.add(jk, lo, hi, spec['topColor'], TB, .0085, 6200)
        c.add(lambda p: smax(smax(smax(cone(p, (0, 1.33, -.004), (0, 1.43, -.014), .104, .070), -cone(p, (0, 1.33, -.004), (0, 1.43, -.014), .093, .059), .003), p[..., 2] - .058, .01), np.maximum(p[..., 1] - 1.405, 1.335 - p[..., 1]), .004), (-.14, 1.32, -.14), (.14, 1.43, .09), spec['topColor'], ['chest', 'neck'], .006, 900)

    # lengan bawah (kulit), tangan
    for n, s in (('L', 1), ('R', -1)):
        A, B, W = J['upperArm' + n], J['foreArm' + n], J['hand' + n]; u = (W - B) / np.linalg.norm(W - B)
        if T == 'polo':
            c.add(lambda p: smin(cone(p, A + (B - A) * .45, B, .040, .036), cone(p, B, W, .037, .027), .012), np.minimum(A, W) - .06, np.maximum(A, W) + .06, skin, ['upperArm' + n, 'foreArm' + n], .008, 900)
            if n == 'L': c.add(lambda p: smax(cone(p, W - u * .035, W - u * .012, .0335, .0325), -cone(p, W - u * .06, W, .02, .02), .002), W - .06, W + .05, '#23262b', ['foreArmL'], .0045, 400)
        side = np.cross(u, V(0, 0, 1)); side /= np.linalg.norm(side); fw = V(0, 0, 1); inn = V(-s * np.cos(OUTA), -np.sin(OUTA), 0)
        def hand(p):
            c0 = W + u * .043
            q = p - c0; loc = np.stack([q @ inn, q @ u, q @ fw], -1)
            d = box(loc, (0, 0, 0), (.0135, .036, .034), .013); d = smin(d, cone(p, W - u * .012, W + u * .02, .024, .023), .02)
            for i, z in enumerate((-.025, -.0085, .0085, .025)):
                L = (.036, .045, .049, .044)[i]; a = c0 + u * .030 + fw * z; b = a + u * L * .55 + inn * .003; e = b + u * L * .5 + inn * .012
                d = smin(d, smin(cone(p, a, b, .0088, .0082), cone(p, b, e, .0082, .0072), .004), .005)
            t0 = c0 - u * .02 + fw * .024; t1 = t0 + u * .022 + fw * .022 + inn * .008
            return smin(d, smin(cone(p, t0, t1, .0115, .0098), cone(p, t1, t1 + u * .026 + fw * .004, .0098, .0085), .004), .010)
        e = W + u * .13; c.add(hand, np.minimum(W, e) - .055, np.maximum(W, e) + .06, skin, ['hand' + n], .0042, 1300)

    # celana, sepatu
    q = lambda p: ax(p)
    slim = 0 if g == 'm' else -.004
    def pants(p):
        a = q(p); wide = spec.get('wide', 0)
        d = smin(cone(a, (.074, .865, 0), (.080, .465, .004), .082 + slim, .058 + slim + wide), cone(a, (.080, .465, .004), (.082, .06, 0), .058 + slim + wide, .046 + slim + wide * 1.4), .02)
        d = smin(d, ell(p, (0, .915, -.004), (.138, .085, .101)), .035)
        return smax(smax(d, .062 - p[..., 1], .006), p[..., 1] - .985, .006)
    c.add(pants, (-.2, .04, -.14), (.2, 1.0, .14), spec['pants'], ['hips', 'thighL', 'shinL', 'thighR', 'shinR'], .009, 4600)
    for n, s in (('L', 1), ('R', -1)):
        x = s * .084
        def shoe(p, o=0.):
            d = smin(ell(p, (x, .036, .075), (.043, .040, .078)), ell(p, (x, .044, -.022), (.037, .046, .045)), .03)
            return smin(d, cone(p, (x, .07, -.012), (x, .088, -.012), .037, .036), .02) - o
        c.add(lambda p: smax(shoe(p), .016 - p[..., 1], .004), (x - .07, 0, -.09), (x + .07, .14, .18), spec['shoe'], ['foot' + n], .006, 900)
        c.add(lambda p: smax(smax(shoe(p, .004), p[..., 1] - .020, .003), .001 - p[..., 1], .003), (x - .07, -.01, -.09), (x + .07, .04, .18), spec['sole'], ['foot' + n], .005, 420)

    # aksesori
    if spec.get('glasses'):
        def gl(p):
            a = ax(p); z = .1255; e = a - V(.044, 1.565, 0)
            r = np.maximum(np.abs(np.linalg.norm(e[..., :2] / V(1.08, .92), axis=-1) - .027) - .0024, np.abs(a[..., 2] - z + a[..., 0] * a[..., 0] * 3.2 - .004) - .0026)
            br = cone(a, (0, 1.571, z + .003), (.018, 1.570, z + .001), .0024, .0024)
            return np.minimum(np.minimum(r, br), cone(a, (.073, 1.570, z - .012), (.1235, 1.572, -.005), .0026, .0026))
        c.add(gl, (-.14, 1.52, -.02), (.14, 1.61, .15), spec['glasses'], ['head'], .0026, 2600)
    if spec.get('headphones'):
        def hp(p):
            a = ax(p); q = p - V(0, 1.565, -.012); r = np.hypot(q[..., 0] / .93, q[..., 1])
            band = np.maximum(np.abs(r - .158) - .006, np.abs(q[..., 2]) - .013); band = np.maximum(band, -q[..., 1]) - .002
            return band
        c.add(hp, (-.18, 1.55, -.05), (.18, 1.75, .03), '#23272e', ['head'], .0055, 900)
        c.add(lambda p: smin(ell(ax(p), (.139, 1.555, -.012), (.022, .042, .036)), ell(ax(p), (.150, 1.555, -.012), (.012, .030, .026)), .006), (-.18, 1.49, -.06), (.18, 1.62, .04), spec['headphones'], ['head'], .0055, 1100)
    if spec.get('lanyard'):
        c.add(lambda p: box(p, (0, 1.10, .099 if not f else .108), (.027, .038, .003), .003), (-.04, 1.05, .08), (.04, 1.15, .13), '#fafafa', ['spine'], .004, 200)
    return c

SPECS = [
    dict(id='manager', gender='m', sh=.164, skin='#d9a27c', hair='#1f1917', lip='#a4604f', style='quiff', top='blazer', topColor='#27406b', accent='#1d3154', pants='#5b5f68', shoe='#5a3a28', sole='#2b1d16'),
    dict(id='designer', gender='m', sh=.160, skin='#e8b996', hair='#4a2f22', lip='#b56a58', style='sidepart', top='sweater', topColor='#c9796a', accent='#b8675a', pants='#3f4656', shoe='#f2efe9', sole='#d9b48f'),
    dict(id='frontend', gender='m', sh=.158, skin='#e3b088', hair='#2a1d18', lip='#b36a56', style='messy', top='hoodie', topColor='#2f8f83', accent='#277a70', pants='#2f3a4f', shoe='#f4f4f2', sole='#ffffff', headphones='#f0b429'),
    dict(id='backend', gender='m', sh=.167, skin='#a9714b', hair='#17120f', lip='#7c4636', style='crop', top='polo', topColor='#e9e6df', accent='#31353c', pants='#6b5a47', shoe='#2f3339', sole='#e8e8e6', glasses='#1c1d20'),
    dict(id='creator', gender='m', sh=.162, skin='#d59f78', hair='#2b1d18', lip='#a8604c', style='beanie', hat='#d9503f', hatBand='#c24434', top='jacket', topColor='#5f86b8', accent='#f3c14b', pants='#e6dfd2', shoe='#d9503f', sole='#ffffff'),
]

# ───────────────────────── Animasi ─────────────────────────
def R(ax, a):
    c, s = np.cos(a), np.sin(a)
    return np.array({'x': [[1, 0, 0], [0, c, -s], [0, s, c]], 'y': [[c, 0, s], [0, 1, 0], [-s, 0, c]], 'z': [[c, -s, 0], [s, c, 0], [0, 0, 1]]}[ax], float)
def E(x=0, y=0, z=0): return R('y', y) @ R('x', x) @ R('z', z)
def axang(u, a):
    u = u / np.linalg.norm(u); K = np.array([[0, -u[2], u[1]], [u[2], 0, -u[0]], [-u[1], u[0], 0]]); return np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * K @ K
def quat(m):
    t = np.trace(m)
    if t > 0: s = np.sqrt(t + 1) * 2; q = [(m[2, 1] - m[1, 2]) / s, (m[0, 2] - m[2, 0]) / s, (m[1, 0] - m[0, 1]) / s, s / 4]
    else:
        i = int(np.argmax(np.diag(m))); j, k = (i + 1) % 3, (i + 2) % 3; s = np.sqrt(1 + m[i, i] - m[j, j] - m[k, k]) * 2
        q = [0] * 4; q[i] = s / 4; q[j] = (m[j, i] + m[i, j]) / s; q[k] = (m[k, i] + m[i, k]) / s; q[3] = (m[k, j] - m[j, k]) / s
    return np.array(q) / np.linalg.norm(q)
def frame(d, n):
    d = d / np.linalg.norm(d); n = n - d * (n @ d); n /= np.linalg.norm(n); return np.stack([d, n, np.cross(d, n)], 1)
def ik(a, t, l1, l2, pole, d1, d2, nrest):
    v = t - a; L = min(np.linalg.norm(v), (l1 + l2) * .998); u = v / np.linalg.norm(v)
    ca = np.clip((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), -1, 1); p = pole - u * (pole @ u); p /= np.linalg.norm(p)
    e = a + u * ca * l1 + p * np.sqrt(1 - ca * ca) * l1; w = a + u * L; n = np.cross(e - a, w - e)
    if np.linalg.norm(n) < 1e-6: n = np.cross(e - a, -p)
    return frame(e - a, n) @ frame(d1, nrest).T, frame(w - e, n) @ frame(d2, nrest).T, e, w

def solve(J, P):
    """Pose tingkat tinggi (pinggul, target tangan/kaki) → rotasi lokal tiap tulang."""
    W, pos = {'root': np.eye(3)}, {'root': V(0, 0, 0)}
    hp = J['hips'] + P.get('hip', V(0, 0, 0)); pos['hips'] = hp; W['hips'] = P.get('hipsR', np.eye(3))
    for b, k in (('spine', 'spineR'), ('chest', 'chestR'), ('neck', 'neckR'), ('head', 'headR'), ('eyes', None)):
        par = PARENT[b]; pos[b] = pos[par] + W[par] @ (J[b] - J[par]); W[b] = W[par] @ (P.get(k, np.eye(3)) if k else np.eye(3))
    for n, s in (('L', 1), ('R', -1)):
        ua, fa, ha = 'upperArm' + n, 'foreArm' + n, 'hand' + n
        for b in (ua, 'thigh' + n): pos[b] = pos[PARENT[b]] + W[PARENT[b]] @ (J[b] - J[PARENT[b]])
        d = (J[fa] - J[ua]); d = d / np.linalg.norm(d)
        hd = P['hand' + n]; tgt, pole = hd[0], hd[1]; pro = hd[2] if len(hd) > 2 else 0.; bend = hd[3] if len(hd) > 3 else 0.
        A, B, e, w = ik(pos[ua], tgt, .262, .238, pole, d, d, V(-1, 0, 0)); W[ua], W[fa] = A, B
        f = w - e; f /= np.linalg.norm(f)
        Hw = axang(f, s * pro) @ B
        W[ha] = axang(np.cross(f, V(0, 1, 0)) + 1e-9, bend) @ Hw
        th, sn, ft = 'thigh' + n, 'shin' + n, 'foot' + n
        t, kp, pitch = P['foot' + n]; yaw = P.get('footYaw', .12) * s
        A, B, e, w = ik(pos[th], t, .4002, .3903, kp, J[sn] - J[th], J[ft] - J[sn], V(1, 0, 0)); W[th], W[sn] = A, B; W[ft] = E(pitch, yaw)
    return {b: (W[PARENT[b]].T @ W[b] if PARENT[b] else W[b]) for b in BONES}, hp

def clips(J, sh):
    D = np.pi / 180; tau = 2 * np.pi; sin, cos = np.sin, np.cos
    kn = V(0, .3, 1)
    stand = lambda dx=.012: {'foot' + n: (V(s * (.095 + dx), .075, .0), V(s * .12, 0, 1), 0.) for n, s in (('L', 1), ('R', -1))}
    sit = lambda z=.40, dx=.02: {'foot' + n: (V(s * (.10 + dx), .078, z), V(s * .10, 1, .5), 0.) for n, s in (('L', 1), ('R', -1))}
    SITY = -.335   # tinggi pinggul duduk ≈ 0.565 m
    el = lambda s, o=.35: V(s * o, -.6, -.7)
    def side(n, s, ph, p): return (V(s * (sh + .10), .845, .035) + p, V(s * .25, 0, -1), .25)
    def idle(t):
        b = sin(tau * t); w = sin(tau * t)
        return dict(hip=V(.010 * w, -.012 - .002 * b, 0), hipsR=E(0, 0, -.02 * w), spineR=E(.01 + .008 * b, 0, .02 * w), chestR=E(-.01 - .012 * b, .03 * sin(tau * t), 0),
                    headR=E(.02, .16 * sin(tau * t) * abs(sin(tau * t)), 0), handL=side('L', 1, 0, V(0, .004 * b, 0)), handR=side('R', -1, 0, V(0, .004 * b, 0)), **stand())
    def walk(t):
        P = dict(hip=V(.012 * sin(tau * t), -.030 + .014 * cos(2 * tau * t), 0), hipsR=E(.04, .10 * cos(tau * t), .02 * sin(tau * t)), spineR=E(.03, -.08 * cos(tau * t)), chestR=E(0, -.10 * cos(tau * t)), headR=E(-.04, .07 * cos(tau * t)))
        for n, s, o in (('L', 1, 0.), ('R', -1, .5)):
            u = (t + o) % 1; S = .27
            if u < .56: k = u / .56; z = S - 2 * S * k; y = 0; pt = (-.28 * (1 - k / .15) if k < .15 else (.42 * ((k - .7) / .3) if k > .7 else 0.)); y = .035 * max(0, (k - .7) / .3)
            else: k = (u - .56) / .44; e = k * k * (3 - 2 * k); z = -S + 2 * S * e; y = .035 * (1 - k) + .085 * sin(np.pi * k); pt = .42 * (1 - k) ** 1.5 - .28 * k * k
            P['foot' + n] = (V(s * .072, .075 + y, z - .01), V(s * .03, 0, 1), pt)
            a = -cos(tau * (t + o) + .15); P['hand' + n] = (V(s * (sh + .075), .875 + .035 * a * a, .03 + .20 * a), V(s * .3, 0, -1), .25)
        return P
    def seated(b, lean=.06, look=.12, **k):
        return dict(hip=V(0, SITY, 0), spineR=E(lean + .008 * b), chestR=E(lean * .6 - .012 * b), neckR=E(.04), headR=E(look), **sit()) | k
    hy = .800
    def tap(t, f, p): return .011 * max(0, sin(tau * (f * t + p)))
    def typing(t):
        b = sin(tau * t); k = lambda s, p: (V(s * .092 + .016 * sin(tau * 3 * t + p), hy + tap(t, 13 if s > 0 else 11, p), .335 + .010 * sin(tau * 2 * t + p)), el(s), 1.45, -.10)
        return seated(b, look=.10, handL=k(1, 0), handR=k(-1, 2)) | dict(headR=E(.10 + .025 * sin(tau * 2 * t), .10 * sin(tau * t)))
    def database(t):   # mengetik, sesekali menopang dagu sambil membaca log
        w = np.clip((sin(tau * t) - .25) * 3, 0, 1); w = w * w * (3 - 2 * w); q = 1 - w
        a = V(-.095 + .02 * sin(tau * 3 * t), hy + q * tap(t, 12, 0), .335); c = V(-.035, 1.045, .20)
        return seated(sin(tau * t), .06 + .07 * w, .10 - .02 * w, handL=(V(.10, hy + q * tap(t, 14, .3), .335), el(1), 1.45, -.10), handR=(a * q + c * w, el(-1, .5), 1.45 * q + .4 * w, -.10 * q)) | dict(headR=E(.08, -.08 * w))
    def design(t):     # tangan kanan menggambar di tablet, tangan kiri shortcut
        a = tau * t; p = V(-.17 + .055 * sin(3 * a), hy + .005 + .014 * max(0, sin(5 * a)), .345 + .035 * sin(4 * a + 1))
        return seated(sin(a), .10, .20, handR=(p, el(-1, .5), .85, -.12), handL=(V(.16, hy + tap(t, 4, 0), .33), el(1), 1.45, -.10)) | dict(headR=E(.16 + .10 * sin(a), -.08 - .06 * sin(a), .05))
    def edit(t):       # mouse + timeline, kepala berpindah antar layar
        a = tau * t; g = np.tanh(3 * sin(a))
        return seated(sin(a), .05, .1, handR=(V(-.20 + .035 * sin(3 * a), hy, .34 + .025 * sin(2 * a)), el(-1, .5), 1.45, -.10), handL=(V(.09, hy + tap(t, 6, 0), .335), el(1), 1.45, -.10)) | dict(headR=E(.08, .24 * g), chestR=E(.03, .06 * g))
    def game(t):       # tangan kiri di WASD, tangan kanan menggerakkan mouse dengan cepat
        a = tau * t; f = np.tanh(3 * sin(2 * a)); j = sin(9 * a) * .5 + sin(14 * a + 1) * .5
        return seated(sin(a), .13, .02, handL=(V(.13 + .012 * sin(5 * a), hy + .012 * max(0, sin(22 * a)), .345 + .010 * sin(7 * a)), el(1), 1.45, -.10),
                      handR=(V(-.20 + .045 * f + .018 * j, hy, .35 + .022 * sin(6 * a)), el(-1, .5), 1.45, -.10)) | dict(chestR=E(.06, .04 * f, .035 * sin(3 * a)), headR=E(-.02 + .02 * j, .07 * f, .05 * sin(3 * a)))
    def manage(t):     # trackpad + gestur/menunjuk
        a = tau * t; w = np.clip(sin(a) * 2.2 - .6, 0, 1); w = w * w * (3 - 2 * w); q = 1 - w
        L = V(.10, hy + q * tap(t, 9, 0), .335) * q + V(.25, 1.02 + .025 * sin(5 * a), .32) * w
        return seated(sin(a), .05, .14, handL=(L, el(1, .5), 1.45 * q + .1 * w, -.10 * q + .5 * w), handR=(V(-.11 + .02 * sin(2 * a), hy + q * tap(t, 7, .4), .335), el(-1), 1.45, -.10)) | dict(headR=E(.14 * q - .02, .28 * w))
    def sitidle(t):
        b = sin(tau * t); return seated(b, .0, .02, handL=(V(.105, .635, .235), el(1, .7), 1.3, -.1), handR=(V(-.105, .635, .235), el(-1, .7), 1.3, -.1)) | dict(headR=E(.02, .22 * sin(tau * t)))
    def listen(t):     # duduk rapat
        a = tau * t; w = np.clip(sin(2 * a) * 1.8 - .7, 0, 1); q = 1 - w
        return seated(sin(a), .05, .02, handL=(V(.10, hy - .005, .32) * q + V(.20, .95 + .02 * sin(6 * a), .33) * w, el(1, .5), 1.4 * q + .2 * w, .3 * w - .1), handR=(V(-.07, hy - .005, .31), el(-1, .5), 1.4, -.1)) | dict(headR=E(.02 + .04 * sin(4 * a) * q, .20 * cos(a)))
    def relax(t):      # bersandar di sofa
        a = tau * t; b = sin(a)
        P = dict(hip=V(0, SITY - .055, -.02), hipsR=E(-.16), spineR=E(-.10 + .008 * b), chestR=E(.02 - .012 * b), neckR=E(.10), headR=E(.10, .25 * sin(a)),
                 handL=(V(.13, .60, .20), el(1, .8), 1.3, -.1), handR=(V(-.11, .60, .22), el(-1, .8), 1.3, -.1), **sit(.46, .03)); return P
    def present(t):
        a = tau * t; k = .5 + .5 * sin(a); m = .5 + .5 * sin(2 * a + 1)
        return dict(hip=V(.012 * sin(a), -.012, 0), spineR=E(.02, .05 * sin(a)), chestR=E(-.01, .08 * sin(a)), headR=E(.02, .22 * sin(a + .6)),
                    handL=(V(.34 + .06 * k, 1.06 + .10 * k, .22), V(.5, -1, -.3), .1, .3), handR=(V(-.19 - .07 * m, 1.00 + .08 * m, .29), V(-.5, -1, -.4), .2, .2), **stand(.02))
    def drink(t):
        a = tau * t; w = np.clip(sin(a) * 2.4 - 1.1, 0, 1); w = w * w * (3 - 2 * w); q = 1 - w
        return dict(hip=V(.012 * sin(a), -.012, 0), spineR=E(-.02 * w), chestR=E(-.03 * w), headR=E(-.10 * w + .03, .22 * sin(2 * a) * q), handL=side('L', 1, 0, V(0, 0, 0)),
                    handR=(V(-.13, 1.09, .27) * q + V(-.045, 1.435, .185) * w, V(-.6, -1, -.2), .1, .0), **stand())
    return dict(idle=(idle, 5), walk=(walk, .92), type=(typing, 4), database=(database, 8), design=(design, 6), edit=(edit, 6), game=(game, 5), manage=(manage, 7), sit=(sitidle, 6), listen=(listen, 9), relax=(relax, 7), present=(present, 5), drink=(drink, 7))

# ───────────────────────── GLB ─────────────────────────
class Glb:
    def __init__(s): s.b = bytearray(); s.views = []; s.acc = []
    def put(s, a, dt, typ, target=None, norm=False, mm=False):
        a = np.ascontiguousarray(a, dtype=dt)
        while len(s.b) % 4: s.b += b'\0'
        v = dict(buffer=0, byteOffset=len(s.b), byteLength=a.nbytes)
        if target: v['target'] = target
        s.b += a.tobytes(); s.views.append(v)
        c = dict(bufferView=len(s.views) - 1, componentType={'f4': 5126, 'u2': 5123, 'u1': 5121, 'i2': 5122}[dt], count=len(a), type=typ)
        if norm: c['normalized'] = True
        if mm: a2 = a.reshape(len(a), -1); c['min'] = a2.min(0).tolist(); c['max'] = a2.max(0).tolist()
        s.acc.append(c); return len(s.acc) - 1

def export(spec):
    c = build(spec); P, N, T, C, JI, WW = c.merge(); assert len(P) < 65536, len(P); g = Glb(); J = c.J
    attr = dict(POSITION=g.put(P, 'f4', 'VEC3', 34962, mm=True), NORMAL=g.put(N, 'f4', 'VEC3', 34962),
                COLOR_0=g.put(np.concatenate([np.round(C * 65535), np.full((len(C), 1), 65535)], 1), 'u2', 'VEC4', 34962, True),
                JOINTS_0=g.put(JI, 'u1', 'VEC4', 34962), WEIGHTS_0=g.put(WW, 'u1', 'VEC4', 34962, True))
    idx = g.put(T.reshape(-1), 'u2', 'SCALAR', 34963)
    ibm = np.stack([np.eye(4) for _ in BONES]); ibm[:, :3, 3] = -np.stack([J[b] for b in BONES])
    im = g.put(ibm.transpose(0, 2, 1).reshape(-1, 16), 'f4', 'MAT4')
    nodes = [dict(name=b, translation=(J[b] - (J[PARENT[b]] if PARENT[b] else 0)).tolist()) for b in BONES]
    for i, b in enumerate(BONES):
        ch = [j for j, x in enumerate(BONES) if PARENT[x] == b]
        if ch: nodes[i]['children'] = ch
    nodes.append(dict(name=spec['id'], mesh=0, skin=0)); anims = []
    for name, (fn, dur) in clips(J, spec['sh']).items():
        fps = 24 if name in ('type', 'walk', 'database', 'manage', 'edit', 'game') else 12
        n = int(round(dur * fps)); ts = np.arange(n + 1) / n; Q = {b: [] for b in BONES}; H = []
        for t in ts:
            r, h = solve(J, fn(t % 1 if t < 1 else 0.)); H.append(h)
            for b in BONES: Q[b].append(quat(r[b]))
        ti = g.put(ts * dur, 'f4', 'SCALAR', mm=True); S, Ch = [], []
        for b in BONES:
            if b in ('root', 'eyes'): continue
            q = np.array(Q[b])
            for i in range(1, len(q)):
                if q[i] @ q[i - 1] < 0: q[i] = -q[i]
            Ch.append(dict(sampler=len(S), target=dict(node=BONES.index(b), path='rotation')))
            S.append(dict(input=ti, output=g.put(np.round(q * 32767), 'i2', 'VEC4', norm=True), interpolation='LINEAR'))
        Ch.append(dict(sampler=len(S), target=dict(node=1, path='translation'))); S.append(dict(input=ti, output=g.put(np.array(H), 'f4', 'VEC3'), interpolation='LINEAR'))
        anims.append(dict(name=name, samplers=S, channels=Ch))
    while len(g.b) % 4: g.b += b'\0'
    js = dict(asset=dict(version='2.0', generator='virtual-studio-office/build_characters.py'), scene=0, scenes=[dict(nodes=[0, len(nodes) - 1])], nodes=nodes,
              meshes=[dict(name=spec['id'], primitives=[dict(attributes=attr, indices=idx, material=0)])], materials=[dict(name='karakter', pbrMetallicRoughness=dict(baseColorFactor=[1, 1, 1, 1], metallicFactor=0, roughnessFactor=.72))],
              skins=[dict(joints=list(range(len(BONES))), inverseBindMatrices=im, skeleton=0)], animations=anims, accessors=g.acc, bufferViews=g.views, buffers=[dict(byteLength=len(g.b))])
    j = json.dumps(js, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
    blob = struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(j) + 8 + len(g.b)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(g.b), 0x004E4942) + bytes(g.b)
    OUT.mkdir(parents=True, exist_ok=True); (OUT / f"{spec['id']}.glb").write_bytes(blob)
    print(f"{spec['id']:9s} {len(T):6d} segitiga  {len(P):6d} verteks  {len(blob) // 1024} KB")

if __name__ == '__main__':
    pick = sys.argv[1:]
    for s in SPECS:
        if not pick or s['id'] in pick: export(s)
