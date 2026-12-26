"""Print files without a CAD program: solids, servo pockets, horn seats, closed STL files, weights, clashes. Needs only numpy. Millimetres and degrees.

    import sys; sys.path.insert(0, "/path/to/skills/itwalks/scripts")
    import solid as s
    m = s.servo("MG90S")                                            # shaft: the z axis. Ears: they rest on z = 0. The long end of the case points to -x
    plate = s.box((-24, -10, -4), (13, 10, 0), round=1) - m.pocket()
    limb = s.rod((0, 0, m.low + 2), (45, 0, m.low + 2), 6) & s.box((-9, -9, m.low), (60, 9, m.low + 4))
    limb = limb - m.seat()                                          # the arm of the horn points to +x
    print(s.clash(limb, plate + m.body, range(-60, 61, 10)))        # [] is good: [(degrees, mm3), ...] where they share space
    plate.save("print/plate.stl", down="-z")                        # which side lies on the bed. Prints size, grams, what hangs over
    m.test_piece().save("print/TEST_FIRST.stl")
    s.picture("look.png", plate, m.body, limb, m.horn())            # look at it, always

Run it:  python parts.py      or      uv run --with numpy==2.4.6 parts.py
A solid is a function that gives the distance to its surface, negative inside, so everything mixes: a + b, a - b, a & b (what both share), a.blend(b, 4) (a soft joint).
A whole robot with 8 servos, print files and robot.xml from one script: ../examples/pup/parts.py
"""
import json
import math
import re
import struct
import zlib
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
STEP = .4                                   # mm between the points at which a part is looked at; flat faces and sharp edges stay exact
BED = (220, 220, 250)                       # a common printer


# ------------------------------------------------------------------ solids

def _v(p):
    return np.array(p, float)


def _axis(name):
    return "xyz".index(name[-1]), -1.0 if name[0] == "-" else 1.0


class Solid:
    def __init__(self, f, lo, hi):
        self.f, self.lo, self.hi = f, _v(lo), _v(hi)               # f(points) -> distances; lo, hi: a box around it, may be too big

    def __add__(self, o):
        return Solid(lambda p: np.minimum(self.f(p), o.f(p)), np.minimum(self.lo, o.lo), np.maximum(self.hi, o.hi))

    def __sub__(self, o):
        return Solid(lambda p: np.maximum(self.f(p), -o.f(p)), self.lo, self.hi)

    def __and__(self, o):
        lo = np.maximum(self.lo, o.lo)
        return Solid(lambda p: np.maximum(self.f(p), o.f(p)), lo, np.maximum(lo, np.minimum(self.hi, o.hi)))

    def blend(self, o, k):
        """Both, with a soft joint about k mm wide: a muscle on a thigh, a snout on a head."""
        def f(p):
            a, b = self.f(p), o.f(p)
            return np.minimum(a, b) - np.maximum(k - np.abs(a - b), 0) ** 2 / (4 * k)
        return Solid(f, np.minimum(self.lo, o.lo) - k / 4, np.maximum(self.hi, o.hi) + k / 4)

    def grow(self, d):
        """Bigger by d on every side, outer corners become round. For the play around something: thing.grow(.3)."""
        return Solid(lambda p: self.f(p) - d, self.lo - d, self.hi + d)

    def hollow(self, wall):
        return Solid(lambda p: (lambda d: np.maximum(d, -d - wall))(self.f(p)), self.lo, self.hi)

    def _place(self, R, t):                                         # x -> R x + t
        c = np.array([[(self.lo, self.hi)[i >> k & 1][k] for k in range(3)] for i in range(8)]) @ R.T + t
        return Solid(lambda p: self.f((p - t) @ R), c.min(0), c.max(0))

    def move(self, x=0, y=0, z=0):
        return self._place(np.eye(3), _v((x, y, z)))

    def turn(self, axis, degrees, at=(0, 0, 0)):
        """About a line through `at`, right hand rule: turn("z", 90) takes x to y."""
        k, sign = _axis(axis)
        c, n, R = math.cos(math.radians(degrees)), sign * math.sin(math.radians(degrees)), np.eye(3)
        a, b = (k + 1) % 3, (k + 2) % 3
        R[a, a], R[b, b], R[a, b], R[b, a] = c, c, -n, n
        return self._place(R, _v(at) - R @ _v(at))

    def mirror(self, axis="y"):
        s = np.ones(3)
        s[_axis(axis)[0]] = -1
        return self._place(np.diag(s), np.zeros(3))

    def mesh(self, step=STEP, off=.03):
        """Closed triangles. off: how far (mm) a triangle may leave the surface so that flat places need few of them."""
        return _mesh(self, step, off)

    def grams(self, skin=.9, infill=.15, density=1.24):
        """What a printer makes of it: a solid skin (two walls of 0.45) and infill inside. Small robot parts are nearly all skin: 0.8 to 1.2 g per cm3. density: PLA 1.24, PETG 1.27, TPU 1.2."""
        on, h = _voxels(self, .3, pad=4)
        n, core = np.ceil(skin / h).astype(int), on.copy()
        for i in range(-n[0], n[0] + 1):
            for j in range(-n[1], n[1] + 1):
                for k in range(-n[2], n[2] + 1):
                    if 0 < np.linalg.norm((i, j, k) * h) <= skin + 1e-6:
                        core &= np.roll(on, (i, j, k), (0, 1, 2))
        return float(density * 1e-3 * h.prod() * (on.sum() - (1 - infill) * core.sum()))

    def save(self, path, down="-z", step=STEP, quiet=False, **print_like):
        """Writes an STL as it lies on the bed. down: the side of the part that lies on it, as -z, +x, ... Returns and prints the facts."""
        k, sign = _axis(down)
        a, b = (k + 1) % 3, (k + 2) % 3
        R = np.zeros((3, 3))                                        # rows: what becomes x, y, z on the bed
        R[2, k] = -sign
        R[(0, 1) if sign < 0 else (1, 0), (a, b)] = 1
        m = self.mesh(step)
        V = m.V @ R.T
        m = Mesh(V - [*(V.min(0) + V.max(0))[:2] / 2, V[:, 2].min()], m.F)
        path = Path(path)
        path.parent.mkdir(parents=True, exist_ok=True)
        m.write(path)
        n, A = m.normals()
        z = m.V[m.F][:, :, 2]
        facts = dict(file=str(path), size=np.ptp(m.V, axis=0).round(1).tolist(), triangles=len(m.F), open_edges=m.open_edges(), pieces=m.pieces(), cm3=round(m.volume() / 1000, 2),
                     grams=round(self.grams(**print_like), 1), on_bed_mm2=round(A[(z.max(1) < .05) & (n[:, 2] < -.9)].sum()),
                     lifted_mm2=round(A[(n[:, 2] < -.999) & (z.min(1) > .05) & (z.max(1) < .35)].sum()), hangs_mm2=round(A[(n[:, 2] < -.72) & (z.min(1) > .3)].sum()))
        if not quiet:
            x, y, h = facts["size"]
            print(f"{path.name:<22}{x:6.1f} x {y:.1f} x {h:.1f} mm {facts['grams']:6.1f} g {facts['cm3']:7.2f} cm3 {len(m.F):7d} triangles, {facts['on_bed_mm2']} mm2 on the bed, {facts['hangs_mm2']} mm2 hang over"
                  + (f"  NOT CLOSED: {facts['open_edges']} open edges" if facts["open_edges"] else "") + (f"  {facts['pieces']} LOOSE PIECES" if facts["pieces"] > 1 else "")
                  + (f"  NOT FLAT BELOW: {facts['lifted_mm2']} mm2 stay up to 0.3 mm above the bed. Cut the flat side last, after blend()" if facts["lifted_mm2"] > 5 else "")
                  + ("  TOO BIG for a bed of 220 x 220 x 250" if (np.sort([x, y]) > np.sort(BED[:2])).any() or h > BED[2] else ""))
        return facts


def box(a, b, round=0):
    """From corner a to the opposite corner b."""
    lo, hi = np.minimum(_v(a), _v(b)), np.maximum(_v(a), _v(b))
    c, half = (lo + hi) / 2, (hi - lo) / 2 - round

    def f(p):
        q = np.abs(p - c) - half
        return np.sqrt((np.maximum(q, 0) ** 2).sum(-1)) + np.minimum(q.max(-1), 0) - round
    return Solid(f, lo, hi)


def ball(at, r):
    """r: a number, or three for an egg."""
    at, r3 = _v(at), np.broadcast_to(_v(r), 3)
    if np.ndim(r) == 0:
        return Solid(lambda p: np.sqrt(((p - at) ** 2).sum(-1)) - r, at - r, at + r)

    def f(p):
        a, b = np.sqrt((((p - at) / r3) ** 2).sum(-1)), np.sqrt((((p - at) / r3 ** 2) ** 2).sum(-1))
        return np.where(b > 1e-9, a * (a - 1) / np.maximum(b, 1e-9), -r3.min())
    return Solid(f, at - r3, at + r3)


def rod(a, b, r, r2=None):
    """A ball of radius r at a, one of radius r2 at b, and a skin pulled tight around both."""
    a, b, r2 = _v(a), _v(b), r if r2 is None else r2
    long = np.linalg.norm(b - a)
    if long <= abs(r - r2):
        return ball(a, r) if r > r2 else ball(b, r2)                # one swallows the other
    way, n = (b - a) / long, (r - r2) / long
    m = math.sqrt(1 - n * n)

    def f(p):
        y = (p - a) @ way
        x = np.sqrt(np.maximum(((p - a) ** 2).sum(-1) - y * y, 0))
        k = m * y - n * x
        return np.where(k < 0, np.hypot(x, y) - r, np.where(k > m * long, np.hypot(x, y - long) - r2, m * x + n * y - r))
    return Solid(f, np.minimum(a - r, b - r2), np.maximum(a + r, b + r2))


def cylinder(a, b, r, round=0):
    """Flat ends, from the middle of one end to the middle of the other, in any direction. A hole is a cylinder that you take away: let it stick out at both ends."""
    a, b = _v(a), _v(b)
    long = np.linalg.norm(b - a)
    d = (b - a) / long

    def f(p):
        t = (p - a) @ d
        x, y = np.sqrt(np.maximum(((p - a) ** 2).sum(-1) - t * t, 0)) - r + round, np.abs(t - long / 2) - long / 2 + round
        return np.hypot(np.maximum(x, 0), np.maximum(y, 0)) + np.minimum(np.maximum(x, y), 0) - round
    e = r * np.sqrt(np.maximum(1 - d * d, 0))
    return Solid(f, np.minimum(a, b) - e, np.maximum(a, b) + e)


def prism(points, lo, hi, axis="z", round=0):
    """A flat drawing with a thickness from lo to hi. The points are (x, y) for axis z, (x, z) for y, (y, z) for x. round: its rims; .grow(r) also rounds the corners."""
    P, k = _v(points), _axis(axis)[0]
    o = [i for i in range(3) if i != k]
    a, b = np.zeros(3), np.zeros(3)
    a[o], b[o], a[k], b[k] = P.min(0), P.max(0), lo, hi

    def f(p):
        u, v = p[:, o[0]], p[:, o[1]]
        d, s = np.full(len(p), np.inf), np.ones(len(p))
        for q, r in zip(P, np.roll(P, 1, 0)):
            e, x, y = r - q, u - q[0], v - q[1]
            t = np.clip((x * e[0] + y * e[1]) / max(e @ e, 1e-12), 0, 1)
            d = np.minimum(d, (x - e[0] * t) ** 2 + (y - e[1] * t) ** 2)
            up, low, left = v >= q[1], v < r[1], e[0] * y > e[1] * x
            s = np.where((up & low & left) | ~(up | low | left), -s, s)
        x, y = s * np.sqrt(d) + round, np.maximum(lo - p[:, k], p[:, k] - hi) + round
        return np.hypot(np.maximum(x, 0), np.maximum(y, 0)) + np.minimum(np.maximum(x, y), 0) - round
    return Solid(f, a, b)


def ngon(n, flats, at=(0, 0)):
    """Points for prism(). The bed of an M3 nut: prism(ngon(6, 6.1), 0, 2.6)."""
    r = flats / 2 / math.cos(math.pi / n)
    return [(at[0] + r * math.cos(2 * math.pi * i / n), at[1] + r * math.sin(2 * math.pi * i / n)) for i in range(n)]


# ------------------------------------------------------------------ do they meet?

def _chunks(f, p, n=150_000):
    return np.concatenate([f(p[i:i + n]) for i in range(0, len(p), n)]) if len(p) else np.zeros(0)


def _voxels(s, step, pad=0):
    """Which cells of a grid have their middle inside? Blocks far outside are not looked at. -> (cells, size of a cell)"""
    n = np.maximum(np.ceil((s.hi - s.lo) / step - 1e-6).astype(int), 1)
    h, B, nb = (s.hi - s.lo) / n, 8, -(-n // 8)
    C = np.stack(np.meshgrid(*map(np.arange, nb), indexing="ij"), -1).reshape(-1, 3) * B
    C = C[_chunks(s.f, s.lo + (C + B / 2) * h) < B / 2 * step * 3 ** .5 * 1.1]
    cell = np.stack(np.meshgrid(*[np.arange(B)] * 3, indexing="ij"), -1).reshape(-1, 3)
    I = (C[:, None] + cell).reshape(-1, 3)
    I = I[(I < n).all(1)]
    on = np.zeros(nb * B + 2 * pad, bool)
    on[tuple((I[_chunks(s.f, s.lo + (I + .5) * h) < 0] + pad).T)] = True
    return on, h


def shared(a, b, step=.4):
    """How many mm3 two placed solids have in common. 0 is what you want; parts that only touch have 0."""
    both = a & b
    if (both.hi <= both.lo).any():
        return 0.0
    on, h = _voxels(both, step)
    return float(on.sum() * h.prod())


def clash(moving, still, degrees, axis="z", at=(0, 0, 0), more_than=1.0):
    """Turn one part about the shaft (`axis` through `at`) and list where it cuts into the other: [(degrees, mm3)]. Take the whole travel, not only the ends."""
    found = [(d, round(shared(moving.turn(axis, d, at), still), 1)) for d in degrees]
    return [x for x in found if x[1] > more_than]


# ------------------------------------------------------------------ servos

def _table(text, first, second):
    rows = [[c.strip() for c in line.strip().strip("|").split("|")] for line in text.splitlines() if line.startswith("|")]
    i = next(i for i, r in enumerate(rows) if r[0] == first and r[1].startswith(second))
    out = []
    for r in rows[i + 2:]:
        if len(r) != len(rows[i]) or r[0] in ("Servo", "Horn"):
            break
        out.append(r)
    return out


def _beside(name):
    return next((p for p in (HERE.parent / "references" / name, HERE / name) if p.exists()), None)


def sizes():
    """The two tables in references/print.md: {servo: numbers}, {horn: numbers}. The only place where they are written down."""
    path = _beside("print.md")
    if path is None:
        raise FileNotFoundError("solid.py reads the servo sizes from print.md: keep it in ../references or next to solid.py")
    text, num = path.read_text(encoding="utf-8"), lambda c: [float(x) for x in re.findall(r"\d+(?:\.\d+)?", c)]
    servos, horns = {}, {}
    for names, case, ear, thick, over, holes, wide, shaft, tip in _table(text, "Servo", "case"):
        (L, W, H), h = num(case), num(holes)
        for n in names.replace("~", "").split(","):
            servos[n.strip()] = dict(L=L, W=W, H=H, ear=num(ear)[0], ear_thick=num(thick)[0], over=num(over)[0], holes=h[0], across=h[1] if len(h) > 1 else 0, hole=num(wide)[0], shaft=num(shaft)[0], tip=num(tip)[0])
    for name, length, at_shaft, at_tip, thick, above, hub in _table(text, "Horn", "length"):
        horns[name] = dict(length=num(length)[0], wide=num(at_shaft)[0], end=num(at_tip)[0], thick=num(thick)[0], above=num(above)[0], hub=num(hub)[0])
    return servos, horns


class Servo:
    """The shaft is the z axis, the ears rest on z = 0, the case hangs below and its long end points to -x. Turn and move what it gives, all pieces alike.
    low: where the inner face of the limb on its horn belongs. top: the outer face of the horn. bottom: the underside of the case. grams: its weight."""

    def __init__(self, name, gap=.3, **yours):
        """yours: what you measured, by the names in sizes(): servo("MG90S", ear=18.9, length=14.2)."""
        servos, horns = sizes()
        key = next((n for n in servos if n.lower() == name.lower()), None)
        if key is None:
            raise KeyError(f"no sizes for {name!r}, only for {', '.join(servos)}. Take the drawing of its maker: servo('MG90S', L=.., W=.., H=.., ear=.., ...) with every number of sizes()")
        self.name, self.gap, self.small = key, gap, servos[key]["across"] == 0
        self.size = z = servos[key] | horns["plastic arm" if self.small else "round metal"]
        if set(yours) - set(z):
            raise KeyError(f"unknown: {', '.join(set(yours) - set(z))}. There are {', '.join(z)}")
        z.update(yours)
        self.mid = z["shaft"] - z["L"] / 2                          # x of the middle of the case
        self.bottom, self.top = -z["ear"], z["tip"] - z["ear"] + z["above"]
        self.low = self.top - (z["thick"] if self.small else 1.0)       # an arm lies in the limb, a round horn only 1 mm deep, to find the middle
        known = _beside("servos.json")                              # a copy without it: a usual weight
        weights = {x["name"]: x["mass"] for x in json.loads(known.read_text(encoding="utf-8"))["servos"]} if known else {}
        self.grams = 1000 * weights.get(key, .0134 if self.small else .055)

    def _screws(self, r, slot, lo, hi):
        z, out = self.size, None
        for i in (1, -1):
            for y in {z["across"] / 2, -z["across"] / 2}:
                x = self.mid + i * z["holes"] / 2
                h = box((x - slot, y - r, lo), (x + slot, y + r, hi)) + cylinder((x - slot, y, lo), (x - slot, y, hi), r) + cylinder((x + slot, y, lo), (x + slot, y, hi), r)
                out = h if out is None else out + h
        return out

    @property
    def body(self):
        """The servo itself, without its horn: for the clash check, and to look at."""
        z, y = self.size, self.size["W"] / 2
        up = z["H"] - z["ear"]
        lid = max(z["ear_thick"] + .5, up - 5) if self.small else up            # small ones: the box ends about 5 below the gear tower
        s = box((self.mid - z["L"] / 2, -y, self.bottom), (self.mid + z["L"] / 2, y, lid)) + box((self.mid - z["over"] / 2, -y, 0), (self.mid + z["over"] / 2, y, z["ear_thick"]))
        if self.small:
            s = s + cylinder((0, 0, 0), (0, 0, up), y - .3) + cylinder((-y, 0, 0), (-y, 0, up), 3)
        return s - self._screws(z["hole"] / 2, 0, -1, z["ear_thick"] + 1) + cylinder((0, 0, 0), (0, 0, z["tip"] - z["ear"]), 2.4 if self.small else 3)

    def pocket(self, up=60, screw=None, slot=.4, cable=True):
        """Take this away from a plate or a block whose face is z = 0: the case and the ears with play, the way in from above, the screw holes, a notch for the cable to pass.
        screw: the diameter, 1.6 for the screws of small servos, 3.6 for M3 through large ones. slot: play of the holes along the case, since copies differ."""
        z, g, y = self.size, self.gap, self.size["W"] / 2 + self.gap
        s = box((self.mid - z["L"] / 2 - g, -y, self.bottom - g), (self.mid + z["L"] / 2 + g, y, up)) + box((self.mid - z["over"] / 2 - g - .5, -y, 0), (self.mid + z["over"] / 2 + g + .5, y, up))
        if cable:                                                   # flat cable of three wires, at the short side next to the shaft
            a, b, d = (2, y, 1.6) if self.small else (-2.3, 2.3, 2.2)      # beside the one screw hole, or between the two
            s = s + box((0, a, self.bottom - g), (z["shaft"] + d, b, up))
        return s + self._screws((screw or (1.6 if self.small else 3.6)) / 2, slot, -12 if self.small else -25, 1)

    def cable(self, length=20):
        """The way out for the cable, low on the short side next to the shaft. Take it away where a wall stands there."""
        w = 2.5 if self.small else 4
        return box((self.size["shaft"] - 1, -w, self.bottom - self.gap), (self.size["shaft"] + length, w, self.bottom + (5 if self.small else 8)))

    def _outline(self, g, lo, hi):
        """The horn seen from above, with play g, from height lo to hi."""
        z, r, e = self.size, self.size["wide"] / 2 + g, self.size["end"] / 2 + g
        if self.small:
            arm, far = rod((0, 0, 0), (z["length"] - z["end"] / 2, 0, 0), r, e), z["length"] + g
        else:
            arm, r, far = rod((0, 0, 0), (1e-6, 0, 0), z["length"] + g), z["length"] + g, z["length"] + g
        return Solid(lambda p: np.maximum(arm.f(p * [1, 1, 0]), np.maximum(lo - p[:, 2], p[:, 2] - hi)), (-r, -r, lo), (far, r, hi))

    def horn(self, degrees=0):
        """The horn: the plastic arm from the bag for small servos, a round metal one for large ones."""
        z, lo = self.size, self.top - self.size["thick"]
        return (self._outline(0, lo, self.top) + cylinder((0, 0, z["H"] - z["ear"] + .3), (0, 0, lo + .1), z["hub"] / 2)).turn("z", degrees)

    def seat(self, degrees=0, through=30):
        """Take this away from the limb that sits on the horn, with its inner face at z = low: the bed of the horn, open towards the servo, its screws, and the way for the screwdriver."""
        z = self.size
        s = self._outline(self.gap, 0, self.top + (.1 if self.small else 0)) + cylinder((0, 0, 0), (0, 0, self.top + through), 2.75 if self.small else 4.2)
        for x, y in ((7, 0), (9.5, 0), (12, 0)) if self.small else [(z["end"] / 2 * math.cos(a), z["end"] / 2 * math.sin(a)) for a in (math.pi * (i / 2 + .25) for i in range(4))]:
            s = s + cylinder((x, y, 0), (x, y, self.top + through), .6 if self.small else 1.8)
        return s.turn("z", degrees)

    def test_piece(self, plate=None):
        """What to print first: one pocket with its ears and one seat for the horn, exactly as in the real parts."""
        t, z = plate or (4 if self.small else 5), self.size
        half, y = z["over"] / 2 + 3, z["W"] / 2 + 3.5
        r = z["wide"] / 2 + 3.5 if self.small else z["length"] + 3
        lying = (box((-r, -r, self.low), (z["length"] + 4 if self.small else r, r, self.low + t)) - self.seat()).turn("x", 180).move(0, y + r - 1, self.low)
        return box((self.mid - half, -y, -t), (self.mid + half, y, 0)) - self.pocket() + lying


def servo(name, gap=.3, **yours):
    """A servo by its name in the table of references/print.md. gap: play on every side; the person's test piece decides whether it is right."""
    return Servo(name, gap, **yours)


# ------------------------------------------------------------------ meshes

class Mesh:
    def __init__(self, V, F):
        self.V, self.F = V, F

    def normals(self):
        a, b, c = self.V[self.F].transpose(1, 0, 2)
        n = np.cross(b - a, c - a)
        s = np.linalg.norm(n, axis=1)
        return n / np.maximum(s, 1e-30)[:, None], s / 2

    def volume(self):
        a, b, c = self.V[self.F].transpose(1, 0, 2)
        return float(np.einsum("ij,ij->", a, np.cross(b, c)) / 6)

    def open_edges(self):
        """Edges that do not belong to exactly two triangles, in opposite directions, with the numbers as they stand in the file. 0: closed."""
        _, i = np.unique(self.V.astype("<f4"), axis=0, return_inverse=True)
        F, n = i.reshape(-1)[self.F], len(self.V)
        a, b = F.ravel(), np.roll(F, -1, 1).ravel()
        k, c = np.unique(a * n + b, return_counts=True)
        return int((c > 1).sum() + (~np.isin(k, b * n + a)).sum())

    def pieces(self):
        """How many separate parts. The inner skin of a hollow is none: seen from outside its volume is negative."""
        at = np.arange(len(self.V))
        while True:
            low = at[self.F].min(1)
            new = at.copy()
            np.minimum.at(new, self.F.ravel(), np.repeat(low, 3))
            new = new[new]
            if (new == at).all():
                a, b, c = (self.V - self.V.mean(0))[self.F].transpose(1, 0, 2)
                return int((np.bincount(at[self.F[:, 0]], np.einsum("ij,ij->i", a, np.cross(b, c))) > 0).sum())
            at = new

    def strays(self, part, more_than=.25):
        """Which share of the surface lies further than this (mm) from the part that was meshed? A wall thinner than about 1.7 steps gets grooves and holes."""
        t = self.V[self.F]
        off = np.max([np.abs(_chunks(part.f, x)) for x in (t.mean(1), *((t[:, i] + t[:, i - 1]) / 2 for i in range(3)))], 0)
        area = self.normals()[1]
        return float(area[off > more_than].sum() / area.sum())

    def cuts(self, start, way):
        """Where a line enters and leaves the part: distances from `start` along `way`. The width of a pocket, a hole, a wall: measure what will be printed."""
        s, w = _v(start), _v(way) / np.linalg.norm(way)
        s = s + np.cross(w, [.3, .5, .7]) * 1e-5                     # not exactly through an edge
        a, b, c = self.V[self.F].transpose(1, 0, 2)
        e, g = b - a, c - a
        h = np.cross(w, g)
        d = np.einsum("ij,ij->i", e, h)
        d = np.where(np.abs(d) < 1e-12, np.inf, d)
        u = np.einsum("ij,ij->i", s - a, h) / d
        q = np.cross(s - a, e)
        v = q @ w / d
        t = np.einsum("ij,ij->i", g, q) / d
        return np.sort(t[(u >= 0) & (v >= 0) & (u + v <= 1) & np.isfinite(d)])

    def write(self, path):
        n, _ = self.normals()
        r = np.zeros(len(self.F), [("n", "<f4", 3), ("v", "<f4", (3, 3)), ("a", "<u2")])
        r["n"], r["v"] = n, self.V[self.F]
        Path(path).write_bytes(b"itwalks solid.py, millimetres".ljust(80) + struct.pack("<I", len(r)) + r.tobytes())


def _loops():
    """For each of the 256 ways in which the corners of a cell can be inside: which of its 12 edges belong to the same sheet of surface? Two sheets in one cell get a point each, so that
    thin walls and narrow gaps stay closed. Edge 4 a + i + 2 j runs along axis a, at i and j on the next two axes; corner x + 2 y + 4 z."""
    ends = []
    for a in range(3):
        for j in range(2):
            for i in range(2):
                low = i << (a + 1) % 3 | j << (a + 2) % 3
                ends.append((low, low | 1 << a))
    faces = [[c for c in range(8) if c >> a & 1 == s] for a in range(3) for s in range(2)]
    T = np.full((256, 12), -1)
    for m in range(1, 255):
        up = {e: e for e, (p, q) in enumerate(ends) if (m >> p & 1) != (m >> q & 1)}

        def root(e):
            while up[e] != e:
                e = up[e]
            return e
        for face in faces:
            on = [e for e in up if ends[e][0] in face and ends[e][1] in face]
            pairs = [on] if len(on) == 2 else [[e for e in on if c in ends[e]] for c in face if m >> c & 1] if on else []
            for p, q in pairs:
                up[root(p)] = root(q)
        names = sorted({root(e) for e in up})
        for e in up:
            T[m, e] = names.index(root(e))
    return np.array(ends), T


_ENDS, _LOOPS = _loops()
_RING = np.array([2, 3, 1, 0])               # order of the four cells around an edge, by i + 2 j


def _mesh(s, step, off):
    for shift in (.137, .291, .413, .617, .733, .871):               # another grid if two edges of the part meet in one point of this one
        m = _surface(s, step, shift)
        if off:
            m = _thin(m, off)
        if m.open_edges() == 0:
            break
    return m


def _surface(s, h, shift, wide=.9):
    """Dual contouring: where the surface crosses the edges of a grid we ask for its place and its direction, and put one point in every cell where these planes meet. Edges stay sharp."""
    o = s.lo - h * (1 + shift)
    n = np.ceil((s.hi - o) / h).astype(np.int64) + 2
    C = np.stack(np.meshgrid(*[np.arange(0, k, 16) for k in n], indexing="ij"), -1).reshape(-1, 3)
    for size in (16, 8, 4, 2, 1):
        if size < 16:
            C = (C[:, None] + size * (np.arange(8)[:, None] >> np.arange(3) & 1)).reshape(-1, 3)
        C = C[np.abs(_chunks(s.f, o + (C + size / 2) * h)) < size * h * wide]         # .9 > half the diagonal: no cell with surface is lost
    if not len(C):
        raise ValueError("nothing is left of this part: look at its corners and at what you take away")
    n = n + 20
    key = lambda c: (c[..., 0] * n[1] + c[..., 1]) * n[2] + c[..., 2]
    K = key(C[:, None] + (np.arange(8)[:, None] >> np.arange(3) & 1))
    k, at = np.unique(K, return_inverse=True)
    at = at.reshape(K.shape)
    P = np.stack([k // (n[1] * n[2]), k // n[2] % n[1], k % n[2]], -1)
    d = _chunks(s.f, o + P * h)
    form = ((d[at] < 0) << np.arange(8)).sum(1)
    loop = _LOOPS[form]
    cell, e = np.nonzero(loop >= 0)                                 # every crossed edge, once for each of its four cells
    low, high = at[cell, _ENDS[e, 0]], at[cell, _ENDS[e, 1]]
    edge, first, back = np.unique(low * 3 + e // 4, return_index=True, return_inverse=True)
    if len(back) != 4 * len(edge):                                  # a function that grows faster than the distance: look at more cells
        if wide > 5:
            raise ValueError("this is not a distance function: from one point to another it may change by no more than the way between them")
        return _surface(s, h, shift, 4 * wide)
    p0, d0, d1, way = o + P[low[first]] * h, d[low[first]], d[high[first]], np.eye(3)[e[first] // 4]
    a, b, inside = np.zeros(len(edge)), np.ones(len(edge)), d0 < 0
    for _ in range(3):                                              # the exact place of the crossing
        t = a + (b - a) * np.clip(d0 / np.where(d0 == d1, 1, d0 - d1), 0, 1)
        x = _chunks(s.f, p0 + t[:, None] * h * way)
        same = (x < 0) == inside
        a, d0, b, d1 = np.where(same, t, a), np.where(same, x, d0), np.where(same, b, t), np.where(same, d1, x)
    X = p0 + (a + (b - a) * np.clip(d0 / np.where(d0 == d1, 1, d0 - d1), 0, 1))[:, None] * h * way
    N = sum(q * _chunks(s.f, X + 1e-3 * q)[:, None] for q in np.array([(1, 1, 1), (1, -1, -1), (-1, 1, -1), (-1, -1, 1)]))
    N /= np.maximum(np.linalg.norm(N, axis=1), 1e-12)[:, None]
    name, v = np.unique(cell * 4 + loop[cell, e], return_inverse=True)
    add = lambda w: np.stack([np.bincount(v, x, len(name)) for x in w.reshape(len(v), -1).T], -1)
    X, N, count = X[back], N[back], np.bincount(v)[:, None]
    mid = add(X) / count
    A, r = add(N[:, :, None] * N[:, None]).reshape(-1, 3, 3), add(N * ((X - mid[v]) * N).sum(1)[:, None])
    V = mid + np.linalg.solve(A + .005 * count[:, :, None] * np.eye(3), r[:, :, None])[:, :, 0]
    corner = o + C[name // 4] * h
    V = np.clip(V, corner, corner + h)
    order = np.lexsort((_RING[e % 4], back))
    Q = v[order].reshape(-1, 4)
    Q = np.where(inside[:, None], Q, Q[:, ::-1])
    one, two = (np.abs(_chunks(s.f, (V[Q[:, i]] + V[Q[:, i + 2]]) / 2)) for i in (0, 1))
    Q = np.where((two < one - 1e-9)[:, None], np.roll(Q, -1, 1), Q)                  # the diagonal that lies on the surface
    return _mend(Mesh(V, np.concatenate([Q[:, [0, 1, 2]], Q[:, [0, 2, 3]]])))


def _mend(m):
    """Where two walls meet at a sharp angle, four triangles can share one edge. Two of them, with solid between them, get a point of their own in its middle."""
    N, F, V = len(m.V), m.F.tolist(), list(m.V)
    k, times = np.unique(m.F.ravel() * N + np.roll(m.F, -1, 1).ravel(), return_counts=True)
    bad = {(int(x // N), int(x % N)) for x in k[times > 1]}
    if not bad or len(bad) > 2000:
        return m
    near = np.flatnonzero(np.isin(m.F, [x for e in bad for x in e]).sum(1) > 1).tolist()
    for a, b in {(min(e), max(e)) for e in bad}:
        def third(t, p, q):
            f = F[t]
            return next((f[(i + 2) % 3] for i in range(3) if f[i] == p and f[(i + 1) % 3] == q), None)
        one = [(t, c) for t in near if (c := third(t, a, b)) is not None]
        two = [(t, c) for t in near if (c := third(t, b, a)) is not None]
        if len(one) != 2 or len(two) != 2:
            continue
        e = (V[b] - V[a]) / max(np.linalg.norm(V[b] - V[a]), 1e-12)
        side = lambda c: V[c] - V[a] - (V[c] - V[a]) @ e * e
        (t, c), u = one[0], side(one[0][1])
        w = np.cross(e, u)
        r, g = min(two, key=lambda x: math.atan2(-side(x[1]) @ w, side(x[1]) @ u) % (2 * math.pi))
        mid = len(V)
        V.append((V[a] + V[b]) / 2)
        F[t], F[r] = [a, mid, c], [b, mid, g]
        near += [len(F), len(F) + 1]
        F += [[mid, b, c], [mid, a, g]]
    return Mesh(np.array(V), np.array(F))


def _thin(m, tol, rounds=80):
    """Fewer triangles where the part is flat or straight. A point slides into a neighbour if all planes that ever met in it stay within tol; many points at once, never two that touch."""
    V, F, N = m.V, m.F, len(m.V)
    rng, tries = np.random.default_rng(0), np.zeros(N, int)
    n, _ = m.normals()
    plane = np.concatenate([n, -np.einsum("ij,ij->i", n, V[F[:, 0]])[:, None]], 1)
    KK = (plane[:, :, None] * plane[:, None]).reshape(-1, 16)
    Q = np.stack([np.bincount(F.ravel(), np.repeat(KK[:, i], 3), N) for i in range(16)], -1).reshape(-1, 4, 4)
    V1 = np.concatenate([V, np.ones((N, 1))], 1)
    for _ in range(rounds):
        a, b, c = F.ravel(), np.roll(F, -1, 1).ravel(), np.roll(F, -2, 1).ravel()
        order = np.argsort(a * N + b)
        a, b, c = a[order], b[order], c[order]
        keys, deg = a * N + b, np.bincount(a, minlength=N)
        start = np.cumsum(deg) - deg
        v = np.flatnonzero((deg > 2) & (tries < 8))
        if not len(v):
            break
        u = np.full(N, -1)
        u[v] = b[start[v] + (rng.random(len(v)) * deg[v]).astype(int)]
        w = V1[u[v]]
        fits = np.einsum("ij,ijk,ik->i", w, Q[v] + Q[u[v]], w) < tol * tol
        tries[v[~fits]] += 1
        u[v[~fits]] = -1
        i = np.flatnonzero(u[a] >= 0)                               # triangles (a, b, c) around the points that want to go to u
        A, B, C_, U = a[i], b[i], c[i], u[a[i]]
        stays = (B != U) & (C_ != U)
        old, new = np.cross(V[B] - V[A], V[C_] - V[A]), np.cross(V[B] - V[U], V[C_] - V[U])
        s, lo = np.linalg.norm(new, axis=1), np.linalg.norm(old, axis=1)
        long = np.maximum(((V[B] - V[U]) ** 2).sum(1), ((V[C_] - V[U]) ** 2).sum(1))
        bad = stays & (((old * new).sum(1) < .9 * s * lo) | (s < .02 * long))
        k = np.minimum(np.searchsorted(keys, U * N + B), len(keys) - 1)
        joined = (keys[k] == U * N + B) & (B != U)
        no = (np.bincount(A, bad, N) > 0) | (np.bincount(A, joined, N) != 2)
        lost = np.flatnonzero((u >= 0) & no)
        tries[lost] += 1
        u[lost] = -1
        rank = np.where(u >= 0, rng.random(N), -1)
        beaten = np.zeros(N, bool)
        beaten[a[rank[b] > rank[a]]] = True
        u[beaten] = -1
        i = (u[A] >= 0) & ~joined & (B != U)                        # edges that this makes: never the same one twice
        e = np.minimum(U, B)[i] * N + np.maximum(U, B)[i]
        _, back, times = np.unique(e, return_inverse=True, return_counts=True)
        u[A[i][times[back] > 1]] = -1
        v = np.flatnonzero(u >= 0)
        if not len(v):
            continue
        np.add.at(Q, u[v], Q[v])
        to = np.arange(N)
        to[v] = u[v]
        tries[u[v]] = 0
        F = to[F]
        F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 2] != F[:, 0])]
    used, F = np.unique(F, return_inverse=True)
    return Mesh(V[used], F.reshape(-1, 3))


# ------------------------------------------------------------------ look at it

COLORS = ("#e8a33d", "#2f4b7c", "#f6ead2", "#5b8e7d", "#bc4b51", "#8cb369", "#7d6b91", "#9aa0a6")


def picture(path, *parts, turn=-55, tilt=25, width=800, colors=COLORS):
    """A PNG of placed solids, each in its own color. turn: 0 looks along -x, from the front; -90 from the right; tilt: 90 from above, -90 from below. To see a pocket, cut the part open first."""
    lo, hi = np.min([q.lo for q in parts], 0), np.max([q.hi for q in parts], 0)
    a, b = math.radians(turn), math.radians(tilt)
    back = _v((math.cos(a) * math.cos(b), math.sin(a) * math.cos(b), math.sin(b)))                # from the part to the eye
    right = _v((-math.sin(a), math.cos(a), 0))
    up = np.cross(back, right)
    c, half = (lo + hi) / 2, (hi - lo) / 2
    w, h, deep = (np.abs(d) @ half + 3 for d in (right, up, back))
    k, f = 2 * w / width, lambda p: np.min([q.f(p) for q in parts], 0)
    nx, ny = -(-width // 16), int(2 * h / k) // 16 + 1
    far = np.zeros((ny, nx))
    for q in (16, 4, 1):                                            # first for whole blocks of the picture, as far as the block is free, then finer
        far = np.repeat(np.repeat(far, 1 if q == 16 else 4, 0), 1 if q == 16 else 4, 1)
        x, y = np.meshgrid((np.arange(far.shape[1]) + .5) * q * k - w, h - (np.arange(far.shape[0]) + .5) * q * k)
        P, shape, far, room = c + x.reshape(-1, 1) * right + y.reshape(-1, 1) * up + deep * back, far.shape, far.ravel(), 0 if q == 1 else .75 * q * k
        on = np.flatnonzero(far < 2 * deep)
        for _ in range(90):
            d = _chunks(f, P[on] - far[on, None] * back) - room
            far[on] += np.maximum(d, 0 if room else .02)
            on = on[(d > .02) & (far[on] < 2 * deep)]
            if not len(on):
                break
        far = far.reshape(shape)
    far = far.ravel()
    hit = np.flatnonzero(far < 2 * deep)
    X = P[hit] - far[hit, None] * back
    N = sum(q * _chunks(f, X + .02 * q)[:, None] for q in np.array([(1, 1, 1), (1, -1, -1), (-1, 1, -1), (-1, -1, 1)]))
    N /= np.maximum(np.linalg.norm(N, axis=1), 1e-12)[:, None]
    rgb = np.array([[int(q[i:i + 2], 16) for i in (1, 3, 5)] for q in colors], float)
    light = .35 + .5 * np.maximum(N @ (back * .5 + up * .7 - right * .5), 0) + .15 * np.maximum(N @ back, 0)
    img = np.full((len(P), 3), 246.0)
    img[hit] = np.minimum(rgb[np.argmin([_chunks(q.f, X) for q in parts], 0) % len(rgb)] * light[:, None] * 1.1, 255)
    img = img.reshape(*shape, 3).astype(np.uint8)
    chunk = lambda name, data: struct.pack(">I", len(data)) + name + data + struct.pack(">I", zlib.crc32(name + data))
    raw = np.concatenate([np.zeros((len(img), 1), np.uint8), img.reshape(len(img), -1)], 1).tobytes()
    Path(path).write_bytes(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", shape[1], shape[0], 8, 2, 0, 0, 0)) + chunk(b"IDAT", zlib.compress(raw, 6)) + chunk(b"IEND", b""))


# ------------------------------------------------------------------ the same parts in robot.xml

class Look:
    """The printed parts in robot.xml, so that the 3D page and the video show them: coarse meshes in `folder`, next to robot.xml.
    They are drawn (group 2) and touch nothing. What touches the floor is a simple shape with group="3", which the page then hides."""

    def __init__(self, folder="mesh"):
        self.folder, self.names = Path(folder), {}

    @property
    def assets(self):
        """For <asset>."""
        return "\n".join(f'<mesh name="{n}" file="{self.folder.name}/{n}.stl" scale=".001 .001 .001" inertia="exact"/>' for n in self.names)

    def geom(self, name, part, grams, color="#e9c46a", step=.8):
        """A <geom> for the body that it moves with. The part must be drawn in the frame of that body, in mm. The same name twice is the same mesh. step: halved where a thin slanted wall would get grooves."""
        if name not in self.names:
            self.folder.mkdir(parents=True, exist_ok=True)
            for fine in (step, step / 2):
                m = part.mesh(fine, off=.1)
                if m.strays(part) < .01:
                    break
            m.write(self.folder / f"{name}.stl")
            self.names[name] = len(m.F)
        rgb = " ".join(f"{int(color[i:i + 2], 16) / 255:.3f}" for i in (1, 3, 5))
        return f'<geom type="mesh" mesh="{name}" mass="{grams / 1000:.5f}" rgba="{rgb} 1" contype="0" conaffinity="0" group="2"/>'
