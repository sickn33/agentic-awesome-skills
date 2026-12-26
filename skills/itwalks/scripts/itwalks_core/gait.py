"""The gait: a sine per joint and what the motion sensor adds, in few numbers, and the first guesses of the search. Also reads gait.json.
How good a gait is, is found out in simulation.py and exam.py."""
from __future__ import annotations

import json
import math
from pathlib import Path

import mujoco
import numpy as np

from .basics import Problem
from .rules import CTRL_DT, SIGNALS, WAVES

ODD = np.array([-1, 1, -1, -1, 1, -1.0])     # sign of each signal seen in a left-right mirror
MARCH = dict(stride=.3, lift=.4, sway=1.2, crouch=1.0)      # the marching idea for two legs, in the units of FootLayout


class Layout:
    """Maps the few numbers that are searched to every joint's offset, sine, cosine and feedback gains.
    mode 'alternate': the right side does what the left did half a step ago. 'together': both at once.
    'free': no symmetry."""

    def __init__(self, robot, mode, feedback):
        n, self.k = robot.nu, len(SIGNALS)
        self.n, self.mode, self.feedback = n, mode, feedback
        w = 5 + self.k
        rows = []
        amp = np.minimum((robot.range[:, 1] - robot.range[:, 0]) / 2, 1.0)
        off = np.minimum(np.minimum(robot.range[:, 1], 1), np.minimum(-robot.range[:, 0], 1)).clip(.1)
        half = -1 if mode == "alternate" else 1
        done = set()
        for i in range(n):
            if i in done:
                continue
            t, s = robot.twin[i], robot.twin_sign[i]
            tie = mode != "free" and robot.symmetric and t >= 0
            for c in range(w):
                if c >= 5 and not feedback :
                    continue
                v = np.zeros((n, w))
                size = off[i] * .5 if c == 0 else amp[i] * .5 if c < 3 else amp[i] * .3 if c < 5 else .5
                v[i, c] = size
                if tie:
                    f = s if c in (0, 3, 4) else s * half if c < 3 else s * ODD[c - 5]
                    if t == i:
                        if f < 0:
                            continue
                    else:
                        v[t, c] = f * size
                rows.append(v.ravel())
            done.add(i)
            if tie:
                done.add(t)
        self.M = np.array(rows)
        self.dim = len(rows) + 1               # last one is the frequency

    def expand(self, X, f_max):
        X = np.atleast_2d(X)
        W = (X[:, :-1] @ self.M).reshape(len(X), self.n, 5 + self.k)
        f = f_max * (.12 + .88 / (1 + np.exp(-X[:, -1])))
        return dict(off=W[:, :, 0], sin=W[:, :, 1], cos=W[:, :, 2], sin2=W[:, :, 3], cos2=W[:, :, 4], fb=W[:, :, 5:], freq=f)

    def encode(self, off, s, c, s2, c2, fb, freq, f_max):
        w = np.concatenate([np.stack([off, s, c, s2, c2], 1), fb], 1).ravel()
        x = np.linalg.lstsq(self.M.T, w, rcond=None)[0]
        r = np.clip((freq / f_max - .12) / .88, .02, .98)
        return np.append(x, math.log(r / (1 - r)))


class FootLayout:
    """The first, coarse search: a couple of dozen numbers about feet, not joints. How far they step, how high,
    how much the body sways, where they stand, and how they shift when the body tilts. Each leg's Jacobian turns
    a foot motion into joint angles, so any leg works without its own inverse kinematics."""

    def __init__(self, robot, mode, phases, feedback):
        n, self.k = robot.nu, len(SIGNALS)
        self.n, self.mode, self.feedback = n, mode, feedback
        w = 5 + self.k
        h = robot.height
        J = np.array(robot.jac)                             # feet x 3 x joints
        own = (np.abs(J).max(1) > 1e-6).sum(0) == 1         # joints that move exactly one foot
        P = np.array([p for _, p, _ in robot.feet]) - robot.home[robot.fq:robot.fq + 3]
        side = np.where(np.abs(P[:, 1]) < .02 * robot.size, 0, np.sign(P[:, 1]))
        front = P[:, 0] / max(np.abs(P[:, 0]).max(), 1e-6) if np.ptp(P[:, 0]) > .1 * h else np.zeros(len(P))
        inv = []
        for i in range(len(P)):
            Jr = J[i] * own
            lam = (.12 * max(np.linalg.norm(Jr, axis=0).max(), 1e-6)) ** 2
            inv.append(Jr.T @ np.linalg.inv(Jr @ Jr.T + lam * np.eye(3)))
        X, Y, Z = np.eye(3)
        one, rows, x0, self.names = np.ones(len(P)), [], [], []

        def add(start, size, parts, name=""):
            """parts: (column, axis, weight per foot)"""
            v = np.zeros((n, w))
            for col, ax, wt in parts:
                for i in range(len(P)):
                    v[:, col] += inv[i] @ ax * wt[i] * size
            if np.abs(v).max() > 1e-9:
                rows.append(v.ravel())
                x0.append(start)
                self.names.append(name)

        c, s = np.cos(phases), np.sin(phases)
        # with a = wt + phase: x = -stride cos a, z = lift sin a, so the foot is up while it swings forward
        add(1.0, .24 * h, [(2, X, -c), (1, X, s)], "stride")
        add(1.0, .12 * h, [(1, Z, c), (2, Z, s)], "lift")
        add(0, .06 * h, [(2, Z, c), (1, Z, -s)])
        c2, s2 = np.cos(2 * phases), np.sin(2 * phases)
        add(0, .05 * h, [(3, Z, c2), (4, Z, s2)])
        add(0, .05 * h, [(4, Z, c2), (3, Z, -s2)])
        add(0, .06 * h, [(3, X, c2), (4, X, s2)])
        if mode == "alternate" and len(P) < 4:
            add(0, .12 * h, [(1, Y, one * np.sign(c @ side))], "sway")                  # sway: all feet left, then right, once per step cycle
            add(0, .12 * h, [(2, Y, one)])
        add(0, .10 * h, [(0, X, one)])
        add(0, .10 * h, [(0, Y, side)])
        add(0, .10 * h, [(0, Z, one)], "crouch")
        if np.any(front):
            add(0, .08 * h, [(0, Z, front)])
            add(0, .12 * h, [(1, X, s * front), (2, X, -c * front)])
        if feedback:
            for r in (0, 3):                                # angle, then its rate
                add(0, .5 * h, [(5 + r, Y, one)])           # tipping sideways: put the feet there
                add(0, .5 * h, [(5 + r, Z, side)])
                add(0, .5 * h, [(6 + r, X, one)])
                if np.any(front):
                    add(0, .5 * h, [(6 + r, Z, front)])
                add(0, .3 * h, [(7 + r, X, side)])          # turning: longer push on one side
            for col, ax in ((5, X), (6, Y)):                # flat feet: ankles answer body tilt directly
                v = np.zeros((n, w))
                for i, (b, _, _) in enumerate(robot.feet):
                    m = robot.model
                    for j in range(n):
                        if own[j] and m.jnt_bodyid[robot.joint[j]] == b or own[j] and self._ankle(m, robot, j, b):
                            v[j, col] = .5 * robot.axis_world[j] @ ax
                if np.abs(v).max() > 1e-6 and len(P) < 4:
                    rows.append(v.ravel())
                    x0.append(0)
        spare = [j for j in range(n) if not own[j]]
        if spare:                                           # spine, neck, tail: their own sines
            full = Layout(robot, mode if robot.symmetric else "free", False)
            for v in full.M:
                hit = np.unravel_index(np.flatnonzero(v), (n, w))
                if set(hit[0]) <= set(spare) and set(hit[1]) <= {1, 2}:
                    rows.append(v)
                    x0.append(0)
        self.M, self.dim = np.array(rows), len(rows) + 1
        self.x0 = np.array(x0, float)

    @staticmethod
    def _ankle(m, robot, j, b):
        """A joint within 15% of body height of the foot's own joint: a two-axis ankle."""
        k = m.body_parentid[b]
        return m.jnt_bodyid[robot.joint[j]] == k and np.linalg.norm(m.body_pos[b]) < .15 * robot.height

    expand = Layout.expand


def lanes(v, tol):
    """Group positions that are closer than tol; returns the group number of each, in order."""
    o, g, k = np.argsort(v, kind="stable"), np.zeros(len(v), int), 0
    for a, b in zip(o[:-1], o[1:]):
        k += v[b] - v[a] > tol
        g[b] = k
    return g


def foot_mode(robot, P, ph):
    """Which left-right symmetry a phase pattern has."""
    if not robot.symmetric:
        return "free"
    d = []
    for i, p in enumerate(P):
        j = int(np.argmin(np.linalg.norm(P[:, :2] - p[:2] * [1, -1], axis=1)))
        d.append(np.cos(ph[i] - ph[j]))
    return "together" if min(d) > .99 else "alternate" if max(d) < -.99 else "free"


def seeds(robot, feedback, f_max):
    """Starting ideas, one island each: (label, layout, first guess)."""
    F, out = robot.feet, []
    lf = lambda f: math.log(np.clip((f / f_max - .12) / .88, .02, .98) / (1 - np.clip((f / f_max - .12) / .88, .02, .98)))
    if len(F) >= 2:
        P = np.array([p for _, p, _ in F]) - robot.home[robot.fq:robot.fq + 3]
        row, col = lanes(-P[:, 0], .08 * robot.size), lanes(-P[:, 1], .08 * robot.size)
        for c in set(col):                                  # row: how manieth in its own column, front first
            i = np.where(col == c)[0]
            row[i[np.argsort(-P[i, 0], kind="stable")]] = np.arange(len(i))
        nr = row.max() + 1
        pats = {"alternate": math.pi * ((row + col) % 2)}    # chessboard: trot, tripod, or left-right-left
        if nr > 1:
            pats["wave"] = math.pi * col - 2 * math.pi * row / nr * (.5 if nr == 2 else 1)
            pats["bound"] = math.pi * (row % 2)
        else:
            pats["hop"] = np.zeros(len(F))
        pats = {k: (foot_mode(robot, P, ph), ph) for k, ph in pats.items()}
        # slower patterns for small tall robots, faster for low ones: a leg swings like a pendulum
        f0 = np.clip(.5 / math.sqrt(robot.height), .7, .75 * f_max)
        for k, (mode, ph) in pats.items():
            for q in (.8, 1.4) if k == "alternate" else (1.0,):
                lay = FootLayout(robot, mode, ph, feedback)
                if len(lay.M):
                    out.append((f"{k} {q * f0:.1f} Hz", lay, np.append(lay.x0, lf(q * f0))))
        lay = FootLayout(robot, *pats["alternate"], feedback)
        if len(lay.M):
            x = lay.x0.copy()
            x[:1] *= .4
            out.append(("small steps", lay, np.append(x, lf(1.4 * f0))))
        if len(F) < 4 and pats["alternate"][0] == "alternate" and len(lay.M):
            # what people write by hand for two legs: knees bent, the body over one foot, the other one up and a short step ahead
            for q in (.8, 1.1):
                x = lay.x0.copy()
                for name, v in MARCH.items():
                    if name in lay.names:
                        x[lay.names.index(name)] = v
                out.append((f"march {q * f0:.1f} Hz", lay, np.append(x, lf(q * f0))))
    if len(F) < 2:
        d = mujoco.MjData(robot.model)
        d.qpos[:] = robot.home
        mujoco.mj_forward(robot.model, d)
        x = d.xanchor[robot.joint][:, 0]
        x = x - x.min()
        L = max(np.ptp(x), .05)
        z = np.zeros(robot.nu)
        for k in (1.0, 1.6):
            a = 2 * math.pi * k * x / L
            for mode in ("together", "alternate"):
                lay = Layout(robot, mode if robot.symmetric else "free", feedback)
                if lay.dim > 1:
                    out.append((f"ripple x{k:g} {mode}", lay, lay.encode(z, .35 * np.cos(a), .35 * np.sin(a), z, z,
                                                                        np.zeros((robot.nu, len(SIGNALS))), 1.2, f_max)))
    return out


def as_batch(gait, n=1):
    keys = (*WAVES, "fb", "freq") + (("D",) if "D" in gait else ())
    return {k: np.repeat(np.array(gait[k], float)[None], n, 0) for k in keys}


def commands(stick, steps, start=(1, 0, 0, 1)):
    """stick: steps x P x 4 (forward -1..1, side -1..1, turn -1..1, go 0 or 1) -> what `Sim.run` takes. A command takes effect
    over 0.4 s, and a robot that also walks turns less sharply than one that turns on the spot."""
    now, out = np.tile(np.array(start, float), (stick.shape[1], 1)), []
    for want in stick[:steps]:
        now = now + np.clip(want - now, -CTRL_DT / .4, CTRL_DT / .4)
        out.append(np.stack([now[:, 0] - 1, now[:, 1], now[:, 2] * (1 - .6 * np.abs(now[:, 0])), now[:, 3]], 1))
    return np.array(out)


def steers(gait):
    """The steering part of a gait, or None if it has none or no direction worked."""
    d = gait.get("drive")
    return d if d and (d["back"] or d["side"] or d["turn"]) else None


def steer_text(res):
    """What the remote control can do, in words."""
    d = res.get("steering")
    if not d:
        return "only walks forward and stops"
    ways = ((d["back"], f"back {d['back_speed']:.2f} m/s", "go backwards"), (d["side"], f"sideways {d['side_speed']:.2f} m/s", "step sideways"),
            (d["turn"], f"turns {d['turn_rate']:.0f} deg/s" + " on the spot, hardly while it walks" * (d.get("curve_rate", 2) < 2), "turn"))
    cannot = " or ".join(no for ok, _, no in ways if not ok)
    can = ", ".join(yes for ok, yes, _ in ways if ok) or "only walks forward and stops"
    return (can + (f"; it did not learn to {cannot}" if cannot else "") + f"; {d['upright']} of {d['rides']} rides with random commands stayed up"
            + (". Careful: it may fall when the command changes" if d["upright"] < .9 * d["rides"] else ""))


def read_gait(path, robot):
    """A gait.json of this tool for this robot, or a Problem."""
    try:
        gait = json.loads(Path(path).read_text(encoding="utf-8"))
        ok = all(np.shape(gait[k]) == (robot.nu,) for k in WAVES) and np.shape(gait["fb"]) == (robot.nu, len(SIGNALS)) and all(np.isfinite(v).all() for v in as_batch(gait).values()) and gait["freq"] > 0
    except (OSError, ValueError, KeyError, TypeError) as e:
        raise Problem(f"{path}: not a gait.json of this tool: {type(e).__name__}: {e}")
    if not ok:
        raise Problem(f"{path}: this gait is for {np.size(gait['sin'])} joints, the robot has {robot.nu}" if np.size(gait["sin"]) != robot.nu else f"{path}: this gait.json is damaged")
    return dict(gait, mode=gait["mode"] if gait.get("mode") in ("alternate", "together") else "free")
