"""The search for a gait: tries thousands, keeps the best, in worse and worse worlds. The search never sees the worlds of the exam;
`practise` takes the exam once, when it is over. Steering comes after that, in steering.py."""
from __future__ import annotations

import math
import time

import numpy as np

from .basics import Problem
from .exam import evaluate
from .gait import FootLayout, Layout, as_batch, seeds
from .rules import EXAM, SIGNALS, WAVES
from .simulation import Trial

PACE, HEAT = 8.0, 14.0      # how much the search values speed, and cool motors
WARM = 60.0                 # what a servo costs whose average load is above max_load, per unit of stall torque
FALL = 3.0                  # what a fall costs once the faults come in, on top of the way it did not go
# The rounds after the first: up to which share of the budget, how many ideas are still in, how bad the faults are (1 = the exam),
# seconds, and how many worlds as drawn, flat with all faults, and with bumps.
ROUNDS = dict(two=((.45, 3, .7, 5.0, 0, 2, 2), (1.0, 2, 1.25, 5.0, 1, 3, 3)),
              more=((.5, 3, .7, 4.0, 1, 2, 0), (1.0, 2, 1.25, 5.0, 1, 3, 1)))


def score(r, M, seconds, heat=1.0):
    """Meters per second in body lengths, minus falling, drifting, wobbling and waste."""
    L = max(r.height, .05)
    v = M["distance"] / seconds / L
    pace = PACE * M["distance"] / seconds / math.sqrt(9.81 * L)     # Froude: comparable for any size
    live = M["seconds"] / seconds
    going = np.clip(v / .5, 0, 1)           # staying up only counts on the way somewhere
    lazy = np.maximum(0, .2 - M["down"]).mean(1) + np.maximum(0, M["down"] - .9).mean(1) if M["down"].size else 0
    cot = M["power"] / (r.mass * 9.81 * np.maximum(M["distance"] / np.maximum(M["seconds"], .1), .05))
    return (pace * np.where(v > 0, live, 1) + live * (.2 + going) - .5 * M["side"] / seconds / L - .4 * M["turn"]
            - 1.0 * M["tilt"] - .5 * M["slip"] / L - 1.0 * M["drag"] - 3 * lazy - .02 * np.minimum(cot, 20)
            - heat * HEAT * np.maximum(0, M["torque_rms"] / r.full - r.max_load).max(1)
            - heat * HEAT / 2 * np.maximum(0, M["torque_rms"] / r.full - r.max_load).mean(1))


def flat_score(robot, M, *how):
    P, n = M["distance"].shape
    return score(robot, {k: v.reshape(P * n, *v.shape[2:]) for k, v in M.items()}, *how).reshape(P, n)


class CMA:
    """Covariance matrix adaptation evolution strategy (Hansen's tutorial, active-free version)."""

    def __init__(self, x, sigma, pop, rng):
        n = len(x)
        self.x, self.sigma, self.n, self.pop, self.rng = x.copy(), sigma, n, pop, rng
        mu = pop // 2
        w = math.log(mu + .5) - np.log(np.arange(1, mu + 1))
        self.w, self.mu = w / w.sum(), mu
        me = self.me = 1 / (self.w ** 2).sum()
        self.cs, self.cc = (me + 2) / (n + me + 5), (4 + me / n) / (n + 4 + 2 * me / n)
        self.c1 = 2 / ((n + 1.3) ** 2 + me)
        self.cmu = min(1 - self.c1, 2 * (me - 2 + 1 / me) / ((n + 2) ** 2 + me))
        self.d = 1 + 2 * max(0, math.sqrt((me - 1) / (n + 1)) - 1) + self.cs
        self.C, self.ps, self.pc = np.eye(n), np.zeros(n), np.zeros(n)
        self.B, self.D, self.g = np.eye(n), np.ones(n), 0
        self.chi = math.sqrt(n) * (1 - 1 / (4 * n) + 1 / (21 * n * n))
        self.best = (-np.inf, x.copy())

    def ask(self):
        z = self.rng.normal(size=(self.pop, self.n))
        self.Y = z * self.D @ self.B.T
        X = self.x + self.sigma * self.Y
        return X

    def tell(self, X, f):
        o = np.argsort(-f)
        if f[o[0]] > self.best[0]:
            self.best = (float(f[o[0]]), X[o[0]].copy())
        y = self.Y[o[:self.mu]]
        yw = self.w @ y
        self.x = self.x + self.sigma * yw
        self.g += 1
        Ci = self.B @ (yw @ self.B / self.D)
        self.ps = (1 - self.cs) * self.ps + math.sqrt(self.cs * (2 - self.cs) * self.me) * Ci
        h = np.linalg.norm(self.ps) / math.sqrt(1 - (1 - self.cs) ** (2 * self.g)) < (1.4 + 2 / (self.n + 1)) * self.chi
        self.pc = (1 - self.cc) * self.pc + h * math.sqrt(self.cc * (2 - self.cc) * self.me) * yw
        self.C = ((1 - self.c1 - self.cmu) * self.C + self.c1 * np.outer(self.pc, self.pc)
                  + self.cmu * (y.T * self.w) @ y)
        self.sigma *= math.exp(min(.6, self.cs / self.d * (np.linalg.norm(self.ps) / self.chi - 1)))
        if self.g % max(1, int(1 / (10 * self.n * (self.c1 + self.cmu)))) == 0:
            self.C = (self.C + self.C.T) / 2
            w, self.B = np.linalg.eigh(self.C)
            self.D = np.sqrt(np.clip(w, 1e-12, None))


def pick(gaits, i):
    return {k: v[i:i + 1] for k, v in gaits.items()}


def effort(robot):
    """How many walks to try. Two legs are harder than four."""
    return 24000 if len(robot.feet) < 4 else 10000


def train(robot, budget=None, feedback=True, seed=0, threads=None, start=None, log=print, f_max=3.0, pool=None):
    """Search in three rounds: many ideas briefly in the ideal world, the best three longer with faults, then the last two with every fault
    of the exam, somewhat worse than there. Which of them wins is settled in worlds that none of them has seen.
    pool: a list that gets the gaits worth a second look: the one it began with, the best before the last round, and the winner. See `keep_best`."""
    budget = budget or effort(robot)
    rng = np.random.default_rng(seed)
    trial = Trial(robot, threads)
    t0 = time.time()
    isl = [dict(label=l, lay=lay, es=CMA(x, .35 if isinstance(lay, FootLayout) else .25, 16, rng))
           for l, lay, x in seeds(robot, feedback, f_max)]
    if not isl:
        raise Problem("no feet on the floor and no spine to ripple: nothing to walk with")
    if start is not None:
        lay = Layout(robot, start["mode"], feedback)
        x = lay.encode(*(np.array(start[k]) for k in ("off", "sin", "cos", "sin2", "cos2", "fb")), start["freq"], f_max)
        isl = [dict(label="previous gait", lay=lay, es=CMA(x, .12, 24, rng))] + isl[:4]
    hist, evals = [], 0

    def step(group, seconds, much, tight, flat, bumpy, heat):
        nonlocal evals
        Xs = [g["es"].ask() for g in group]
        ex = [g["lay"].expand(X, f_max) for g, X in zip(group, Xs)]
        pack = {k: np.concatenate([e[k] for e in ex]) for k in ex[0]}
        P, nw = len(pack["freq"]), tight + flat + bumpy
        if not much:
            f = score(robot, trial.sims[0].run(pack, seconds), seconds, heat)[:, None]
        else:
            M = trial.rough(pack, seconds, flat, bumpy, rng, much, tight)
            f = flat_score(robot, M, seconds, heat) - FALL * M["fell"]
        f = .6 * f.mean(1) + .4 * f.min(1)
        if much:                                    # heat once more as the exam counts it, over all worlds: only a gait that is too hot pays
            f = f - WARM * np.maximum(0, (M["torque_rms"] * M["strength"]).mean(1) / robot.full - robot.max_load).max(1)
        reg = .002 * np.concatenate([(X[:, :-1] ** 2).sum(1) for X in Xs])
        f = f - reg
        evals += P * nw
        i = 0
        for g, X in zip(group, Xs):
            g["es"].tell(X, f[i:i + len(X)])
            g["f"] = .7 * g.get("f", f[i:i + len(X)].max()) + .3 * f[i:i + len(X)].max()
            i += len(X)
        hist.append((round(time.time() - t0, 2), float(max(g["f"] for g in group))))

    def until(share, *how):
        """Counted in walks, not seconds, so a slow computer takes longer but finds the same gait."""
        step(*how)
        while evals < share * budget:
            step(*how)

    legs2 = len(robot.feet) < 4                     # two legs often fall late: watch them for longer
    until(.2 if legs2 else .25, isl, 6.0 if legs2 else 3.0, 0, 1, 0, 0, .3)
    for last, (share, keep, much, seconds, *n) in enumerate(ROUNDS["two" if legs2 else "more"]):
        isl.sort(key=lambda g: -g["f"])
        log(f"  {time.time() - t0:4.0f}s  tried {evals} walks; best ideas: " + ", ".join(f"{g['label']} ({g['f']:.2f})" for g in isl[:3]))
        isl = isl[:keep]
        for i, g in enumerate(isl):
            g.pop("f")
            g["es"].sigma = max(g["es"].sigma, .12)
            if last and pool is not None:
                pool.append(dict({k: v[0].tolist() for k, v in g["lay"].expand(g["es"].x, f_max).items()}, mode=g["lay"].mode, idea=g["label"]))
            if start is not None:                               # a score from an easier round would stay the best one for ever
                g["es"].best = (-np.inf, g["es"].x.copy())
            if last and isinstance(g["lay"], FootLayout):       # from feet to single joints: same gait, more freedom
                e = g["lay"].expand(g["es"].x, f_max)
                lay = Layout(robot, g["lay"].mode, feedback)
                x = lay.encode(*(e[k][0] for k in ("off", "sin", "cos", "sin2", "cos2", "fb")), e["freq"][0], f_max)
                isl[i] = dict(label=g["label"], lay=lay, es=CMA(x, .06, 20, rng))
        until(share, isl, seconds, much, *n, 1.0)
    # the search mean and the best sample of every finalist
    cand = [(g, g["lay"].expand(x, f_max)) for g in isl for x in (g["es"].x, g["es"].best[1])]
    ex = {k: np.concatenate([e[k] for _, e in cand]) for k in cand[0][1]}
    found = choose(trial, ex, np.random.default_rng([seed, 1]))
    trial.close()
    w = max(range(len(cand)), key=lambda i: found[i][taste(robot, start)])
    g, best = cand[w][0], found[w]
    gait = {k: v[0].tolist() for k, v in pick(ex, w).items()}
    gait.update(score=best["score"], mode=g["lay"].mode, idea=g["label"], evals=evals, seconds=round(time.time() - t0, 1), history=hist, chosen=best)
    log(f"  {time.time() - t0:4.0f}s  done, {evals} walks tried; took '{g['label']}': in new worlds {best['flat']:.0%} kept walking"
        + (f", {best['bumps']:.0%} with bumps" if robot.terrain == "flat" else ""))
    if pool is not None:
        pool.append(gait)
    return gait


def taste(robot, start):
    """How finalists are compared. `rank` is what the results in validation/ and README.md were made with; `like` is the better question, see `choose`."""
    return "like" if start is not None or robot.supply else "rank"


def choose(trial, G_, rng, flat=40, bumpy=24, seconds=8.0):
    """Every gait in the same new worlds, as bad as the exam's but not the exam's. One dict per gait: the shares that kept walking, the
    hottest servo, and a rank. sturdy: nothing here says that the exam will go wrong."""
    r, E = trial.robot, EXAM
    I = trial.sims[0].run(G_, seconds)
    v = I["distance"] / seconds
    M = trial.rough(G_, seconds, flat, bumpy, rng)
    ok = ~M["fell"] & (M["distance"] > np.maximum(.3 * v[:, None] * seconds, .25 * r.height))
    a, b, f = ok[:, :flat].mean(1), ok[:, flat:].mean(1), flat_score(r, M, seconds)
    f = f.mean(1) + f.min(1)
    hot = np.maximum(I["torque_rms"], (M["torque_rms"] * M["strength"])[:, :flat].mean(1)) / r.full       # as the exam counts heat: see `hard`
    pace = np.minimum(v, np.median(M["distance"][:, :flat], 1) / seconds) / np.maximum(E["slow"][0], E["slow"][1] * max(r.size, r.height))
    warm = max(E["warm"], r.max_load + .03)                 # who asks for a hot sprint with --max-load gets one
    # sure of 90% in the exam needs a little more here; above that, the better walk wins
    slides = np.maximum(I["slip"] / np.maximum(v, .02) - .3, 0) + np.maximum(I["drag"] - .04, 0)      # just inside what `judge` puts up with
    rank = 10 * np.minimum(a, .97) + 10 * np.minimum(b, .97) - 100 * np.maximum(0, hot.max(1) - warm) - 20 * slides + 5 * np.minimum(pace, 1) + f
    fine = (a >= .95) & (b >= .95) & (hot.max(1) < warm) & (slides == 0) & (pace > 1)
    # the same without `f`, where the worst of 64 worlds outweighs nine of ten that walk, and a careful gait beats one that is as sturdy and twice as fast: what the exam asks, then the faster one
    typical = np.minimum(v, np.median(M["distance"][:, :flat], 1) / seconds)
    like = rank - f + 3 * fine + 2 * np.clip(typical / max(typical[fine].max() if fine.any() else typical.max(), 1e-6), 0, 1)
    return [dict(rank=round(float(rank[i]), 3), like=round(float(like[i]), 3), sturdy=bool(fine[i]), flat=round(float(a[i]), 3), bumps=round(float(b[i]), 3), hottest=round(float(hot[i].max()), 2),
                 score=round(float(f[i]), 3)) for i in range(len(v))]


def keep_best(robot, pool, seed, threads=None):
    """The best of these gaits in as many new worlds as the exam has, the same for all. A longer search is not always a better one: its last round is somewhat harder than the
    exam and teaches care, which costs speed, and the last step may lose what an earlier one had."""
    trial = Trial(robot, threads)
    found = choose(trial, {k: np.concatenate([as_batch(g)[k] for g in pool]) for k in (*WAVES, "fb", "freq")}, np.random.default_rng([seed, 2]), EXAM["worlds"], EXAM["few"])
    trial.close()
    w = max(range(len(pool)), key=lambda i: found[i]["like"])
    return w, found[w]


def practise(robot, walks, feedback, seed=0, threads=None, start=None, once=False, log=print):
    """Learn, then take the exam once. Whether to try again is decided on the selection worlds of `choose`: the exam's own worlds are drawn
    only at the end, so no gait can be picked because it was lucky there. A gait that is not sturdy gets up to two more tries, the last one
    twice as long; the sturdiest wins. What comes back is never worse in such worlds than `start` or than what the search had before its last round."""
    n, best, spent, tried, pool = walks or effort(robot), None, 0, 0, []
    if start is not None:
        pool.append({k: start[k] for k in (*WAVES, "fb", "freq", "mode")} | ({} if feedback else dict(fb=np.zeros((robot.nu, len(SIGNALS))).tolist())) | dict(idea="the gait you gave", chosen={}, history=[]))
    for k in range(1 if once else 3):
        gait = train(robot, n * (2 if k == 2 else 1), feedback, seed + 1000 * k, threads, start, log=log, pool=pool)
        c, spent, tried = gait["chosen"], spent + gait["seconds"], tried + gait["evals"]
        if best is None or c[taste(robot, start)] > best["chosen"][taste(robot, start)]:
            best = gait
        if pool and (start is not None or not c["sturdy"] and (once or k == 2)):
            w, c = keep_best(robot, pool, seed, threads)
            best = {**gait, **pool[w], "score": c["score"], "chosen": c}
            log(f"  best of {len(pool)} in {EXAM['worlds']} new worlds: '{best['idea']}'" + (", as it was" if start is not None and not w else ""))
        if c["sturdy"]:
            break
        if not once and k < 2:
            log("  not sturdy enough yet; trying again")
    best.update(seconds=round(spent, 1), evals=tried)       # all tries together: that is how long it took
    return best, *evaluate(robot, best, threads, payload=False)
