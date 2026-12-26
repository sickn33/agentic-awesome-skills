"""Teaches a robot that walks to turn, go back and step sideways, and finds how hard it may do each. Then `finish` fills in what the exam leaves open for a gait that walks.
The walk itself was found in learn.py and does not change here."""
from __future__ import annotations

import math
import time

import mujoco
import numpy as np

from .controllers import Own
from .exam import must_lift, spare_weight, stop_and_go, test_ride, weak_copies
from .gait import as_batch, commands, steer_text, steers
from .learn import CMA
from .pose import chained, linked, scissors
from .rules import CTRL_DT, EXAM, WAVES
from .simulation import Sim, Trial, with_play
from .verdict import judge

STEER = dict(sigma=.12, pop=12, worlds=4, seconds=3.0, back=14, turn=10, spot=60, both=40)       # the search: `back` and `turn` are its two rounds; `spot` and `both` those of `pivot`


def steer_basis(robot, gait):
    """The changes to the joint waves that steering is made of: a dozen numbers about feet, not one per joint. The gait already swings
    every foot by some stride at some moment; keep the moment and the lift, and point the stride elsewhere, or move where the foot stands.
    Returns (even, odd), each k x 5 waves x joints. Even ones look the same in the mirror: faster, slower, backwards. Odd ones flip their
    sign in it, so that steering left is the mirror image of steering right. even[0] is `forward`, odd[0] `side`, odd[1] `turn`."""
    m, d, nf, nu = robot.model, mujoco.MjData(robot.model), len(robot.feet), robot.nu
    d.qpos[:] = robot.home
    mujoco.mj_forward(m, d)
    local = [d.xmat[b].reshape(3, 3).T @ (p - d.xpos[b]) for b, p, _ in robot.feet]
    d.qpos[robot.qadr] = np.clip(robot.home[robot.qadr] + np.array(gait["off"]), *robot.range.T)
    linked(m, d.qpos)
    mujoco.mj_forward(m, d)
    J, P = np.zeros((nf, 3, nu)), np.zeros((nf, 3))
    for i, ((b, _, _), v) in enumerate(zip(robot.feet, local)):
        at, lin = d.xpos[b] + d.xmat[b].reshape(3, 3) @ v, np.zeros((3, m.nv))
        mujoco.mj_jac(m, d, lin, None, at, b)
        J[i] = chained(m, lin, d.qpos)[:, robot.dadr]
        P[i] = at - d.subtree_com[robot.root]
    P /= max(np.abs(P[:, :2]).max(), 1e-6)
    own = np.abs(J).max(1) > 1e-6
    single = own.sum(0) == 1                                # a spine moves several feet at once
    own &= single
    inv = []
    for i in range(nf):
        A = J[i] * own[i]
        S = A @ A.T
        inv.append(A.T @ np.linalg.inv(S + (1e-6 * np.trace(S) + 1e-12) * np.eye(3)))
    W = np.array([gait[k] for k in WAVES], float)
    W[0] = 0
    swing = np.stack([W @ (J[i] * own[i]).T for i in range(nf)], 1)                      # wave x foot x (x, y, z)
    late = lambda w: np.stack([w[0], -w[2], w[1], -w[4], w[3]])                              # the same motion a quarter of a period later
    after, spine = late(swing), np.where(single, 0, W)
    x, y, one = P[:, 0], P[:, 1], np.ones(nf)
    left = np.sign(np.round(y, 3))
    X, Y, Z = np.eye(3)

    def move(moves, k, way, share):
        """Each foot's motion along axis k, sent along `way` instead."""
        return sum(np.outer(moves[:, i, k] * share[i], inv[i] @ way) for i in range(nf))

    def shift(h, way, share, size):
        """Wave h of every foot, in body heights."""
        D = np.zeros((5, nu))
        D[h] = sum(inv[i] @ way * share[i] for i in range(nf)) * size * robot.height
        return D

    even = [move(swing, 0, X, one) + spine, spine, move(swing, 2, Z, one), move(swing, 1, Y, one), move(after, 0, X, one), move(after, 2, Z, one),
            move(swing, 0, X, x), move(swing, 2, Z, x), shift(0, X, one, .3), shift(0, Y, left, .3), shift(0, Z, one, .3), shift(0, Z, x, .3)]
    odd = [move(swing, 0, Y, one), move(swing, 0, Y, x) - move(swing, 0, X, y), move(swing, 0, X, y), move(after, 0, Y, one), move(after, 0, Y, x),
           move(after, 0, X, y), move(swing, 2, Z, y), move(swing, 0, Y, np.abs(y)), shift(0, Y, one, .3), shift(0, Y, x, .3), shift(0, Z, y, .3), shift(0, X, y, .3)]
    same, other = (odd, even) if gait.get("mode") == "together" else (even, odd)             # half a step later is the mirror image, or not
    for h in (1, 2):                                        # sway
        same.append(shift(h, Y, one, .15))
        other += [shift(h, Y, left, .15), shift(h, X, one, .15)]
    for j in np.flatnonzero(~single):                       # a spine can bend into the curve
        if robot.twin[j] == j and robot.twin_sign[j] < 0:
            D = np.zeros((5, nu))
            D[0, j] = .3
            odd.append(D)
    return np.array(even), np.array(odd)


def twists(robot, sizes=(.07, .14, .21)):
    """Two legs without a joint that turns them can still turn: slide the feet in opposite directions while both are down. That happens twice
    per step cycle, so it takes the second wave. When exactly both are down depends on the gait: eight moments to choose from."""
    J = [j * (np.abs(j).max(0) > 1e-6) for j in np.array(robot.jac)]
    y = np.sign([p[1] - robot.com0[1] for _, p, _ in robot.feet])
    way = sum(j.T @ np.linalg.solve(j @ j.T + 1e-9 * np.eye(3), np.array([s, 0, 0])) for j, s in zip(J, y)) * robot.height
    out = np.zeros((len(sizes), 8, 5, robot.nu))
    for k, size in enumerate(sizes):
        for i in range(8):
            out[k, i, 3], out[k, i, 4] = way * size * math.cos(i * math.pi / 4), way * size * math.sin(i * math.pi / 4)
    return out.reshape(-1, 5, robot.nu)


def joint_basis(robot, mode, odd):
    """The same two kinds of change, joint by joint: more numbers, more freedom. For two legs, where it matters what the hips and ankles do
    and not only where the foot goes."""
    amp = np.minimum((robot.range[:, 1] - robot.range[:, 0]) / 2, 1.0)
    off = np.minimum(np.minimum(robot.range[:, 1], 1), np.minimum(-robot.range[:, 0], 1)).clip(.1)
    half = np.array([1, -1, -1, 1, 1]) if mode == "alternate" else np.ones(5)
    out = []
    for j, t in enumerate(robot.twin):
        for h in range(5):
            D = np.zeros((5, robot.nu))
            D[h, j] = off[j] * .5 if h == 0 else amp[j] * (.5 if h < 3 else .3)
            if robot.symmetric and mode != "free" and t >= 0:
                f = robot.twin_sign[j] * half[h] * (-1 if odd else 1)
                if t < j or (t == j and f < 0):
                    continue
                D[h, t] = f * D[h, j]
            out.append(D)
    return np.array(out)


def learn_steering(robot, gait, threads=None, seed=77, log=print):
    """Teach a walking robot to go backwards, turn and step sideways, then find how hard it may do each: every command must work, both
    ways, in 16 changed worlds and without cooking a servo. Returns what goes into gait["drive"]."""
    if len(robot.feet) < 2:
        return None
    t0, rng = time.time(), np.random.default_rng(seed)
    tell = lambda text: log(f"  {time.time() - t0:4.0f}s  steering: {text}")
    far = np.abs([p[:2] - robot.com0[:2] for _, p, _ in robot.feet]).max(0)
    wide = far[1] / far.max()
    # no foot can step sideways: these learn to turn by `pivot`, unless the feet stand much further apart along the way than across it. The search takes minutes, and there it found
    # nothing: a dog with .44, a crab with six legs and .56. A dog with .57 learned it with four seeds of four
    flat = bool(scissors(robot) and wide > (.5 if len(robot.feet) == 4 else .65))
    tell("it walks; now it learns to go back, turn and step sideways. Usually half a minute to two minutes, on two legs three to six" + ", with legs that cannot step sideways one to four" * flat)
    even, odd = steer_basis(robot, gait)
    start = np.stack([even[0], odd[0], odd[1]])
    D = start.copy()
    trial, L = Trial(robot, threads), max(robot.height, .05)
    tied = robot.symmetric and gait.get("mode", "free") != "free"
    ahead, legs2 = (1, 0, 0, 1), len(robot.feet) < 4

    def test(sticks, Ds, n, sec, walking):
        """Every stick with its D, in n worlds. walking: it does something else first, and in every world the command comes at another moment of
        the step, because a robot can fall over the change itself: it walks ahead, or stands, or goes the other way. dx, dy and yaw come back
        per second since the command."""
        lead = np.array([50 + int(50 / gait["freq"] * (.618 * i % 1)) for i in range(n)]) if walking else np.zeros(n, int)
        steps = lead.max() + int(round(sec / CTRL_DT))
        G_ = as_batch(gait, len(sticks))
        G_["D"] = np.array(Ds)
        want = np.array(sticks, float)
        other = np.where((want[:, 1:3] != 0).any(1, keepdims=True), want * [1, -1, -1, 1], ahead)
        before = np.stack([np.tile(ahead, (len(want), 1)), np.zeros_like(want), other], 1)[:, np.arange(n) % 3]
        st = np.where((np.arange(steps)[:, None] < lead)[:, None, :, None], before, want[None, :, None])
        worlds_ = np.random.default_rng(rng.integers(1 << 30))
        if walking:                                         # with every fault of the exam, nudge included
            M = trial.rough(G_, steps * CTRL_DT, n, 0, worlds_, sticks=np.broadcast_to(st, (steps, len(sticks), n, 4)), since=lead)
        else:
            M = trial.run(G_, steps * CTRL_DT, n, worlds_, 1.0, drive=commands(st.reshape(steps, -1, 4), steps).reshape(steps, len(sticks), n, 4), since=lead)
        for q in ("dx", "dy", "yaw"):
            M[q] = M[q] / ((steps - lead) * CTRL_DT)
        M["live"] = M["seconds"] / (steps * CTRL_DT)
        return M

    speed = max(float(np.median(test([ahead], [D], 16, 5.0, legs2)["dx"][0])), 1e-6)
    turn_to = math.radians(np.clip(150 * speed / L, 20, 30 if flat else 60))         # what is worth reaching: beyond this it gets no more points

    def value(M, sticks, heat=1.0):
        """Did the body do what the stick said? 1 = fully, minus falling, wandering off and hot servos. One number per stick."""
        st = np.array(sticks)[:, None]
        wv, wy, wr = st[..., 0] * speed * .8, st[..., 1] * speed * .5, st[..., 2] * turn_to * (1 - .6 * np.abs(st[..., 0]))
        got, size = [], []
        for have, want, unit in ((M["dx"], wv, speed), (M["dy"], wy, speed), (M["yaw"], wr, turn_to)):
            asked = np.abs(want) > 1e-9
            curve = (np.abs(st[..., 0]) > 0) & (np.abs(st[..., 2]) > 0) & (unit is not turn_to)       # in a curve x and y are not straight
            f = np.where(asked, np.clip(have / np.where(asked, want, 1), -1, 1), -np.minimum(np.abs(have) / unit, 1.5))
            got.append(np.where(curve, 0, f))
            size.append(np.where(curve, 0, asked))
        idle = .5 * sum(got) if legs2 else 1 + sum(got)     # told to do nothing: a point for doing nothing. On two legs that is no virtue
        f = np.where(sum(size) > 0, sum(got) / np.maximum(1, sum(size)), idle)
        f = f + 2 * M["live"] - 2 - .5 * M["tilt"] - .5 * M["slip"] / L - M["drag"]
        load = M["torque_rms"] / robot.full
        if legs2:                                           # gentle motions fall less often, so here every world counts by itself
            over = np.maximum(0, load - max(.40, robot.max_load + .02))
            f = f - 10 * over.max(2) - 5 * over.mean(2)
            return .6 * f.mean(1) + .4 * f.min(1)
        # heat as the exam below sees it: averaged over the worlds. Judged world by world, standing still would win
        over = np.maximum(0, load.mean(1) - max(.38, robot.max_load + .02))
        return .6 * f.mean(1) + .4 * f.min(1) - heat * 10 * over.max(1) - heat * 5 * over.mean(1)

    def search(jobs, rounds, what):
        """Each job tunes one row of D. Jobs that do not need each other share the simulations."""
        pop, said = 16 if legs2 else STEER["pop"], time.time()
        for j in jobs:
            if not tied:                                    # no mirror to rely on: any change goes, and practise both ways
                j["B"] = np.concatenate([j["B"], even if j["c"] else odd])
                j["sticks"] = j["sticks"] + [(a, -b, -t, g) for a, b, t, g in j["sticks"] if b or t]
            j["x0"] = np.eye(len(j["B"]))[j["start"]]
            if legs2:
                first, j["B"] = D[j["c"]].copy(), joint_basis(robot, gait.get("mode", "free"), j["c"] > 0)
                j["x0"] = np.linalg.lstsq(j["B"].reshape(len(j["B"]), -1).T, first.ravel(), rcond=None)[0]
            j["es"] = CMA(j["x0"], .1 if legs2 else STEER["sigma"], pop, rng)
        for k_ in range(rounds):
            if time.time() - said > 30:                     # nobody should wonder whether it hangs
                said = time.time()
                tell(f"{what}, round {k_} of {rounds}")
            sticks, Ds = [], []
            for j in jobs:
                j["X"] = j["es"].ask()
                for x in j["X"]:
                    E = D.copy()
                    E[j["c"]] = np.tensordot(x, j["B"], 1)
                    sticks += j["sticks"]
                    Ds += [E] * len(j["sticks"])
            f, i = value(test(sticks, Ds, STEER["worlds"], STEER["seconds"], k_ >= .4 * rounds), sticks), 0
            for j in jobs:
                k = len(j["sticks"])
                q = f[i:i + pop * k].reshape(pop, k)
                i += pop * k
                j["es"].tell(j["X"], .5 * q.mean(1) + .5 * q.min(1) - .005 * ((j["X"] - j["x0"]) ** 2).sum(1))
        for j in jobs:
            D[j["c"]] = np.tensordot(j["es"].x, j["B"], 1)

    def pivot(stride, ahead_):
        """For legs that cannot step sideways. With `search` they do not learn to turn: there only what flips in the mirror is free, so the feet push against each other and
        skid, the servos get hot, and standing still wins. Such a body can turn if some feet carry while the others swing around them, and that takes both halves of the wave.
        So the step on the spot, which is walking plus -1 times D[0], and the turn are learned together, joint by joint: first only to turn, while heat counts little, then to
        go back and to walk on as well. It starts with the strides of the left side against those of the right (stride: 1 is the whole one), and the feet of one side
        ahead of the others (in body heights): then two feet across from each other stand side by side, and a line between two such feet can turn without much slipping."""
        mode = gait.get("mode", "free")
        D[2] = (stride * odd[1] + ahead_ / .3 * odd[11]) / wide      # `odd` counts places in shares of the largest one
        B = np.array([[b, 0 * b] for b in joint_basis(robot, mode, False)] + [[0 * b, b] for b in joint_basis(robot, mode, True)])
        x0 = np.linalg.lstsq(B.reshape(len(B), -1).T, D[[0, 2]].ravel(), rcond=None)[0]
        es, said, n = CMA(x0, .15, 20, rng), time.time(), STEER["spot"] + STEER["both"]
        for k_ in range(n):
            if time.time() - said > 30:
                said = time.time()
                tell(f"turning with legs that cannot step sideways, round {k_} of {n}")
            share = (k_ + 1) / max(STEER["spot"], 1)
            sticks = [(0, 0, 1, 1)] + [(1, 0, 1, 1), (-1, 0, 0, 1)] * (share > 1)
            if not tied:
                sticks += [(a, -b, -t, g) for a, b, t, g in sticks if t]
            X, Ds = es.ask(), []
            for x in X:
                E = D.copy()
                E[[0, 2]] = np.tensordot(x, B, 1)
                Ds += [E] * len(sticks)
            f = value(test(sticks * len(X), Ds, STEER["worlds"], STEER["seconds"], share > .4), sticks * len(X), min(1, .2 + share)).reshape(len(X), -1)
            curve = np.array([bool(a and t) for a, _, t, _ in sticks])       # such legs hardly manage one: it must not fall there, but the curve does not decide
            f = .5 * f[:, ~curve].mean(1) + .5 * f[:, ~curve].min(1) + .3 * f[:, curve].sum(1) / max(curve.sum(), 1)
            es.tell(X, f - .002 * ((X - x0) ** 2).sum(1))
        D[[0, 2]] = np.tensordot(es.x, B, 1)

    def strides():
        search([dict(c=0, B=even, start=0, sticks=[(-1, 0, 0, 1), (0, 0, 0, 1)])], STEER["back"] * (3 if legs2 else 1), "going back")
        if legs2 and tied:                                  # which twist turns this gait best?
            sticks, T = [(0, 0, 1, 1), (1, 0, 1, 1)], [start[2], *twists(robot)]
            Ds = [np.stack([D[0], D[1], t]) for t in T for _ in sticks]
            f = value(test(sticks * len(T), Ds, 8, STEER["seconds"], True), sticks * len(T)).reshape(-1, len(sticks))
            D[2] = T[int(np.argmax(f.mean(1) + f.min(1)))]
        search([dict(c=1, B=odd, start=0, sticks=[(0, 1, 0, 1)]), dict(c=2, B=odd, start=1, sticks=[(0, 0, 1, 1), (1, 0, 1, 1)] + [(-1, 0, 1, 1)] * (not legs2))], STEER["turn"] * (4 if legs2 else 1), "turning and stepping sideways")

    def attempt(learn):
        D[:] = start
        learn()
        # how hard may it do each: full strength first, less only if that fails
        n, sec, hot = 32, 5.0, max(.42, robot.max_load + .05)
        out = dict(back=0.0, side=0.0, turn=0.0, back_speed=0.0, side_speed=0.0, turn_rate=0.0, curve_rate=0.0)
        ways = dict(back=[(-1, 0, 0, 1)], side=[(0, 1, 0, 1), (0, -1, 0, 1)], turn=[(0, 0, 1, 1), (0, 0, -1, 1), (1, 0, 1, 1), (1, 0, -1, 1)])
        for scales in ((1,), (.85, .7, .5, .35), (.25, .15)):
            todo = [(k, name) for k in scales for name in ways if not out[name]]
            if not todo:
                break
            sticks, Ds = [ahead], [D]
            for k, name in todo:
                for s in ways[name]:
                    E = D.copy()
                    E[1:] *= k
                    sticks.append((-k, 0, 0, 1) if name == "back" else s)
                    Ds.append(E)
            M, i = test(sticks, Ds, n, sec, True), 1
            load = (M["torque_rms"].mean(1) / robot.full).max(1)
            vx, vy, vr = (np.median(M[q], 1) for q in ("dx", "dy", "yaw"))
            falls = M["fell"].mean(1)
            if tied:                                        # left and right are mirror images: count them together
                falls = np.array([np.mean([falls[l] for l, s in enumerate(sticks) if (s[0], abs(s[1]), abs(s[2])) == (q[0], abs(q[1]), abs(q[2]))
                                           and (Ds[l] == Ds[c]).all()]) for c, q in enumerate(sticks)])
            ok = (falls <= 1 / n) & (load < max(hot, load[0]))      # no hotter than walking ahead in the same worlds
            for k, name in todo:
                js = np.arange(i, i + len(ways[name]))
                i += len(js)
                if out[name] or not ok[js].all():
                    continue
                if name == "back":
                    if -vx[js[0]] > .25 * k * speed:
                        out.update(back=k, back_speed=float(-vx[js[0]]))
                elif name == "side":
                    go = float(min(vy[js[0]], -vy[js[1]]))
                    if go > min(.15 * speed, .04) and np.abs(vx[js]).max() < .8 * go:
                        out.update(side=k, side_speed=go)
                else:
                    rate = np.degrees(vr[js]) * [1, -1, 1, -1]
                    if rate[:2].min() > 4 and rate[2:].min() > (-1 if flat else 2):       # legs that cannot step sideways turn well only on the spot
                        out.update(turn=k, turn_rate=float(rate[:2].min()), curve_rate=float(rate[2:].min()))
        # a hand on the stick also goes back and turns at once: only as far back as that holds
        alone = dict(out, turn=0.0, turn_rate=0.0, curve_rate=0.0)
        if out["back"] and out["turn"]:
            E, shares = D * np.array([1, out["side"], out["turn"]])[:, None, None], (1, .7, .5, .35)
            sticks = [(-out["back"] * k, 0, s, 1) for k in shares for s in (1, -1, 0)]
            M = test(sticks, [E] * len(sticks), n, sec, True)
            falls, vx = M["fell"].mean(1).reshape(-1, 3)[:, :2], -np.median(M["dx"], 1)[2::3]
            fine = [i for i in range(len(shares)) if (falls[i].mean() if tied else falls[i].max()) <= 1 / n and vx[i] > .25 * shares[i] * out["back"] * speed]
            out.update(back=round(out["back"] * shares[fine[0]], 3), back_speed=float(vx[fine[0]])) if fine else out.update(back=0.0, back_speed=0.0)
        if flat and out["turn"]:                            # feet that slip: a turn that makes it fall when the commands change is worse than none. Other worlds than those of the exam
            g = dict(gait, drive=dict(out, waves=(D * np.array([1, out["side"], out["turn"]])[:, None, None]).tolist()))
            loose = Sim(with_play(robot, robot.play, fine=False), threads)
            ride, stops = test_ride(robot, g, threads, seed=41, n=384), [stop_and_go(Own(g), loose, speed, np.random.default_rng(s)) for s in (42, 43, 44)]
            loose.close()
            if ride["upright"] < .95 * ride["rides"] or sum(s["upright"] for s in stops) < .92 * sum(s["worlds"] for s in stops):
                out = alone
        got = [min(out["back_speed"] / speed / .8, 1), min(out["side_speed"] / speed / .5, 1), min(math.radians(out["turn_rate"]) / turn_to, 1)]
        return (sum(g > 0 for g in got), sum(got)), out, D.copy()

    tries = [lambda: pivot(.75, .2), lambda: pivot(.5, .3), strides] if flat else [strides, strides]
    best = attempt(tries[0])
    for learn in tries[1:]:                                 # a direction is missing: one more try from the start
        if best[0][0] == 3 or flat and best[0][0] == 2 and (best[1]["turn_rate"] > 8 or learn is strides):       # side steps are out of the question there
            break
        tell("a direction is missing, one more try")
        best = max(best, attempt(learn), key=lambda b: b[0])
    trial.close()
    _, out, D = best
    D[1] *= out["side"]
    D[2] *= out["turn"]
    if not steers(dict(drive=out)):
        D[:] = 0
    out["waves"], out["seconds"] = np.round(D, 5).tolist(), round(time.time() - t0, 1)
    return out


def ride_it(robot, gait, drive, stop, speed, loose, threads=None):
    """The exam of the steering: random commands, and stop, go and turn. Puts `drive` into the gait and returns result["steering"] and result["stop"]. With legs that cannot
    step sideways the feet slip in a turn; if it falls more often than the exam allows, the turn is taken away again. It should not spoil the verdict of a good walk."""
    while True:
        gait["drive"] = drive
        ride = test_ride(robot, gait, threads)
        turned = stop_and_go(Own(gait), loose, speed, np.random.default_rng(97)) if drive["turn"] else stop
        if not drive["turn"] or not scissors(robot) or min(ride["upright"] / ride["rides"], turned["upright"] / turned["worlds"]) >= EXAM["clean"]:
            return {**{k: v for k, v in drive.items() if k != "waves"}, **ride}, turned
        left = np.array([1, 1, 0]) * bool(drive["back"] or drive["side"])      # no direction left: no steering at all, as `steers` has it
        drive = dict(drive, turn=0.0, turn_rate=0.0, curve_rate=0.0, waves=(np.array(drive["waves"]) * left[:, None, None]).tolist())


def finish(robot, gait, res, threads=None, steer=True, log=print):
    """For a gait that walks: how much more it can carry, and how to steer it. Adds gait["drive"] and fills in `res`."""
    if res["verdict"] == "DOES NOT WALK":
        return
    res["spare_kg"], res["spare_kg_more"], res["spare_check"] = spare_weight(robot, gait, res["speed"], threads)
    loose = Sim(with_play(robot, robot.play, fine=False), threads)
    res["copies"] = weak_copies(robot, Own(gait), loose, res["speed"], np.random.default_rng(98), max(res["load"].values()), robot.supply, (res.get("supply") or {}).get("amps", 0.0))
    if steer:
        drive = learn_steering(robot, gait, threads, log=log)
        if drive:
            res["steering"], res["stop"] = ride_it(robot, gait, drive, res["stop"], res["speed"], loose, threads)
        log("  steering: " + steer_text(res))
    loose.close()
    res.update(judge(robot, res))
    res["must_lift"] = must_lift(robot, res)
