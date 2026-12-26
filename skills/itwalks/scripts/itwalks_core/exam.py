"""Examines a walk: changed worlds, standing, getting up, weak copies of the servos, the battery, load, bumps. It measures; the words for it are in verdict.py.
Every test and its reason: validation/EXAM.md. The search in learn.py never sees these worlds."""
from __future__ import annotations

import copy
import math

import mujoco
import numpy as np

from .basics import Problem, amp, harmless, rnd
from .battery import hangs_on, holding, power_check, power_plan, solve_supply, under_load
from .battery_table import POWER
from .controllers import Own, walker_for
from .gait import as_batch, commands, steers
from .ground import BEGINS, hard_floor
from .pose import chained, coupled, knees, linked, lowest
from .robot import weights
from .rules import CTRL_DT, EXAM, G, OFF
from .servos import KG_CM, bench, by_kind, idle_share, moves, stall_amps, strength_at, volts_limit
from .simulation import Sim, Trial, smaller, with_play, worlds
from .supply import supply_asked
from .verdict import judge

SHOVES = (.1, .2, .3, .4, .6, .8)      # m/s


def hard(walker, sim, n, rng, strength=None, models=None, stick=None, seconds=None, **kw):
    """n worlds with everything wrong at once: friction, weight, weak motors, soft or stiff servos, delay, loose gears (in the model of `sim`), a nudge, noise, a crooked start."""
    E, r = EXAM, sim.r
    st = np.tile(r.start_state(), (n, 1))
    st[:, 1 + r.qadr] += rng.normal(0, E["tilt"], (n, r.nu))
    linked(r.model, st[:, 1:1 + r.model.nq])
    if str(r.terrain).startswith("bumps"):
        st[:, 1 + r.fq] += rng.uniform(-4, -2, n)
        st[:, 2 + r.fq] += rng.uniform(-1, 1, n)
        st[:, 3 + r.fq] += EXAM["bump"]
    begin = rng.integers(*(int(t / CTRL_DT) for t in E["nudge_time"]), n)
    a, k, push = rng.uniform(0, 2 * np.pi, n), int(round(E["nudge_lasts"] / CTRL_DT)), {}
    for i in range(n):
        for j in range(k):
            push.setdefault(int(begin[i]) + j, np.zeros((n, 2)))[i] = E["nudge"] / k * np.array([math.cos(a[i]), math.sin(a[i])])
    W, stiff = models or worlds(r, n, rng, 1.0, strength), 8 / rng.uniform(*E["stiff"], n)
    for m, k in zip(W, stiff):                                      # the search has 8 degrees
        m.actuator_gainprm[:, 0] *= k
        m.actuator_biasprm[:, 1] *= k
        hard_floor(m)
    M = walker.run(sim, n, seconds or E["seconds"], stick, models=W, starts=st, latency=np.arange(n) % E["delay"], push=push, noise=E["noise"], rng=rng, stiff=stiff, **kw)
    # `own`: share of what this very servo can do. `load`: share of what the label says. A servo that is weak because it is warm or the battery
    # is low needs the same current for the same torque, so the label counts for heat; a bad copy needs more, so there its own share counts.
    M["own"] = M["torque_rms"] / r.full
    M["load"] = M["own"] * np.array([m.actuator_forcerange[:, 1] for m in W]) / r.stall
    M["calm"] = M["seconds"] >= begin * CTRL_DT - 1e-6
    return M


def walked(M, speed, height, seconds=None, begins=0.0):
    """Up at the end, and a third of the way it goes in the ideal world. begins: where the ground begins that it has to master."""
    return ~M["fell"] & (M["distance"] > max(.3 * speed * (seconds or EXAM["seconds"]), .25 * height, begins))


def stop_and_go(walker, sim, speed, rng):
    """Walk, stand, walk on, and if it can steer: left, stand, right. The least anybody will do with it."""
    n, ahead, still = EXAM["few"], (1, 0, 0, 1), (0, 0, 0, 0)
    plan = [(ahead, 4.0), (still, 2.5), (ahead, 4.0)] + [((0, 0, 1, 1), 2.5), (still, 1.0), ((0, 0, -1, 1), 2.5)] * walker.turns
    late, ends = rng.integers(0, 50, n), np.cumsum([int(t / CTRL_DT) for _, t in plan])
    stick = np.array([[plan[min(int(np.searchsorted(ends, k - late[i], "right")), len(plan) - 1)][0] for i in range(n)] for k in range(ends[-1] + 50)], float)
    M = hard(walker, sim, n, rng, stick=stick, seconds=len(stick) * CTRL_DT, path=True)
    at = lambda e, back=0: M["path"][np.arange(n), e + late - back - 1]              # x, y, height, heading, up at the end of a part
    fell, when = M["fell"], np.array([np.searchsorted(ends, t / CTRL_DT - late[i] + 1e-6, "right") for i, t in enumerate(M["seconds"])])
    creep = np.hypot(*(at(ends[1]) - at(ends[1], 50))[:, :2].T)                       # m/s, in the last second of standing
    again = (at(ends[2]) - at(ends[1]))[:, 0] > .3 * speed * 3                        # it may take a second to get going
    up = ~fell
    out = dict(worlds=n, upright=int(up.sum()), again=int((again & up).sum()), creep=float(np.median(creep[up])) if up.any() else 0.0, turn_rate=None,
               fell_when={w: int((fell & np.isin(when, k)).sum()) for w, k in (("walking", (0,)), ("stopping", (1,)), ("starting", (2,)), ("turning", (3, 4, 5, 6)))})
    if walker.turns:
        left, right = (np.degrees((at(ends[k]) - at(ends[k], 100))[up, 3]) / 2 for k in (3, 5))
        out["turn_rate"] = float(min(np.median(left), np.median(-right))) if up.any() else 0.0
    return out


def stop_by_itself(walker, sim, rng):
    """A controller with its own clock walks until it stops by itself, and 2.5 s longer. How many of those that came so far are still up then?"""
    n, walks = EXAM["few"], (walker.over - walker.lead) * CTRL_DT
    M = hard(walker, sim, n, rng, seconds=walks + 2.5)
    came = M["seconds"] >= walks - 1e-6
    return dict(at=round(walker.over * CTRL_DT, 1), worlds=n, came=int(came.sum()), upright=int((~M["fell"]).sum()))


def test_ride(robot, gait, threads=None, seed=4242, n=64, seconds=20.0):
    """A child with the remote control: a new random command every 1.5 s, in changed worlds. How many rides end on its feet?"""
    dr, rng = gait["drive"], np.random.default_rng(seed)
    keys = [(1, 0, 0, 1), (0, 0, 0, 0)] + [(-dr["back"], 0, 0, 1)] * (dr["back"] > 0)
    keys += [(v, 0, s, 1) for v in (0, 1) for s in (1, -1)] * (dr["turn"] > 0) + [(0, s, 0, 1) for s in (1, -1)] * (dr["side"] > 0)
    keys += [(-dr["back"], 0, s, 1) for s in (1, -1)] * (dr["back"] > 0 and dr["turn"] > 0)
    steps = int(round(seconds / CTRL_DT))
    pick_ = rng.integers(len(keys), size=(steps // 75 + 1, n))
    stick = np.array(keys, float)[np.repeat(pick_, 75, 0)]
    trial = Trial(robot, threads)
    G_ = as_batch(dict(gait, D=dr["waves"]), n // 4)        # n / 4 rides, each in 4 worlds
    M = trial.run(G_, seconds, 4, rng, 1.0, False, .03, noise=.01, drive=commands(stick[:, :n // 4], steps))
    trial.close()
    return dict(rides=n, upright=int((~M["fell"]).sum()))


def feeding(robot, supply, amps, stand=None):
    """What the walk itself does to its supply. supply: as somebody typed it. amps: what all servos ask for together while it walks at full volts. stand: while it only stands,
    the upper end of what we guess, as `limits` counts it (`holding`); None: the usual share. With so few amps a full battery gives the most volts that a servo has to bear for long.
    Returns what `evaluate` calls out["supply"], and what each servo has left of its strength: [with a poor copy of this supply, with a good one], one number per joint.
    Volts and amps come from `under_load`, the strength at these volts from `strength_at`, and nothing counts as more than the table says."""
    text, sup = supply_asked(supply)
    S = [robot.servos[n] for n in robot.names]
    if robot.amps is None or not all(s.get("volts") for s in S):
        raise Problem("--power needs to know the servos: with --keep-servo nobody knows their volts and amps")
    loose = next((s for s in S if "volts" in s.get("guessed", "")), None)
    if loose:
        raise Problem(f"--power also needs the volts at which the {loose['name']} has its strength: add them to its numbers, like \"20 kg cm, 11.1 rad/s, 68 g, 12 V\"")
    kinds = {s["name"]: s for s in S}
    names = [s["name"] for s in S]
    main = kinds[max(kinds, key=names.count)]
    # several kinds on one supply: as so many of the most common one that ask for the same amps per volt; the weakest skin sets the limit
    each = sum(stall_amps(s)[0] / s["volts"] for s in S) * main["volts"] / robot.nu
    one = main if len(kinds) == 1 else dict(main, name="these servos", amps=each, listed=1e-9, volts_max=min(volts_limit(s)["volts"] for s in kinds.values()))
    u = under_load(sup, one, robot.nu, amps)
    volts, limit = u["range"]["volts"], volts_limit(one)
    # nobody knows well what a servo draws just to turn, and `amps` counts the middle. As in power_check a supply only fails if the lower end is too much for it too
    stalled, idle = float(robot.amps.sum()), np.array([idle_share(s) for s in S]).T @ robot.amps / robot.amps.sum()
    least = stalled * (idle[0] + (1 - idle[0]) * max(0.0, amps / stalled - idle.mean()) / (1 - idle.mean()))
    low = under_load(sup, one, robot.nu, least)
    # Nor does anybody know which copy they have: a converter sold as 3 A gives 1.2 to 2.7 A for long. So a supply gives up for sure only if a good copy gives up too, and else the good end is what that one gives
    sets, b = max(1, robot.nu / sup["per"]) if sup["per"] else 1, sup["between"]
    copy_ = lambda a, which: solve_supply(sup, one, robot.nu / sets, a / sets, which, False, None)
    sure, chance = low["shuts_down"] and copy_(least, 2)["stops"], low["shuts_down"] and not copy_(least, 2)["stops"]
    if chance and copy_(amps, 2)["stops"]:                 # its volts at the full amps, as if it had more in reserve: a stronger one must not come out weaker
        more = dict(sup, source=dict(sup["source"], label=None), between=dict(b, amps=None))
        volts = [volts[0], max(volts[1], min(low["range"]["volts"][1], rnd(solve_supply(more, one, robot.nu / sets, amps / sets, 2, False, None)["volts"])))]
    at_least = np.array([[strength_at(s, v) for s in S] for v in low["range"]["volts"]]).min(1)      # the weakest servo, with a poor and with a good one
    fed = np.array([[min(1.0, strength_at(s, v)) for s in S] for v in volts])
    share = [round(float(x), 2) for x in fed.mean(1)]
    gives_up = [x for x in u["says"] if "switches off" in x]
    # what `limits` calls "do not connect this", and a supply on which the servos do not even start: no walk makes up for it
    check = power_check(sup, one, robot.nu, dict(stand=POWER["shares"]["stand"] * stalled if stand is None else stand, stand_range=[least] * 2, walk=[least, amps], peak=[least, amps]))
    fails = check["dangers"] + (gives_up if sure else []) + ([f"Too few volts: {volts[1]:.1f} V at the servos, even with a good and full one of this supply, is {share[1]:.0%} of their strength. Below half a servo counts as off, because the chip inside stops."]
                                                             if at_least[1] < OFF and not sure else [])
    if fails:
        fails[0] += " " + (check["fix"] or ["Name a stronger supply."])[0]
    # a full battery while the robot stands: the same rule and the same sentence as in `limits`. A little above a limit that we only guess is no news
    high = [x for x in check["fix"] if " when full is over the " in x and limit["basis"] != "estimate"]
    warn, unsure = high, sup["unsure"] + ([] if sure or chance else [x.replace("They ask for", "Perhaps they ask for") + f" It may also be only {amp(least)} A: measure it." for x in gives_up])
    if at_least[0] >= OFF:                                 # whether they switch off rests on the upper end of our guess: count it as weak, not as off
        fed = np.maximum(fed, OFF)
    elif not fails and copy_(least, 0)["stops"] and (copy_(least, 0)["limit"] == "regulator" or sup["source"]["label"]):
        warn = warn + [hangs_on(sup, copy_(least, 0)["limit"] == "regulator", least, amps)]
    elif not fails:
        warn = warn + [f"With a poor or nearly empty one of this supply the servos switch off: it leaves {low['range']['volts'][0]:.1f} V, {at_least[0]:.0%} of the strength, and below half a servo counts as off, because the chip inside stops. Take a stronger one."]
    span = lambda a, b, unit: f"{a:.0f}{unit}" if round(a) == round(b) else f"{a:.0f} to {b:.0f}{unit}"
    says = f"{volts[0]:.1f} to {volts[1]:.1f} V at {round(amps, 2):.1f} A on average while it walks: {span(100 * share[0], 100 * share[1], '%')} of the strength ({sup['read']})"
    only = "" if share[0] >= OFF else "only if the converter gives what its label says" if copy_(amps, 0)["limit"] == "regulator" and copy_(amps, 0)["stops"] else "only with good, full cells" if sup["source"]["cells"] else "only if the supply gives what its label says"      # it goes with the verdict and does not change it
    return dict(text=text, read=sup["read"], volts=volts, amps=round(amps, 2), strength=share, only=only, gives_up=sure, limit=u["limit"], fails=fails, warn=warn, unsure=unsure, says=says), fed


def spare_weight(robot, walker, speed, threads=None, seed=99):
    """How much can be strapped on top of its trunk before it gives up? Every step in worlds with all faults, and the answer once more in new ones.
    speed: without load, m/s. Returns kg, whether it might be more, and how the last check went."""
    walker, E, rng = walker_for(walker), EXAM, np.random.default_rng(seed)
    sim = Sim(with_play(robot, robot.play, fine=False), threads)
    m0, b = robot.model, robot.root
    d = mujoco.MjData(m0)
    d.qpos[:] = robot.home
    mujoco.mj_forward(m0, d)
    top = max(d.geom_xpos[g][2] + (d.geom_xpos[g][2] - lowest(m0, d, g)) for g in range(m0.ngeom) if m0.geom_bodyid[g] == b)
    at = robot.R0.T @ (np.array([*d.xipos[b][:2], top + .02]) - d.xpos[b])         # in the trunk's own frame

    def holds(shares, n):
        W = [m for k in shares for m in worlds(sim.r, n, rng)]
        for i, m in enumerate(W):
            old, more = m.body_mass[b], shares[i // n] * robot.mass
            away = at - m.body_ipos[b]
            m.body_ipos[b] += away * more / (old + more)
            m.body_inertia[b] += old * more / (old + more) * (away @ away)
            m.body_mass[b] = old + more
        M = hard(walker, sim, len(W), rng, models=W)
        ok = walked(M, speed, robot.height).reshape(-1, n)
        half = np.median(M["distance"].reshape(-1, n), 1) >= .5 * speed * E["seconds"]
        heat = M["load"].reshape(-1, n, robot.nu).mean(1).max(1)
        return ok.sum(1), half & (heat <= max(E["warm"], robot.max_load + .03))

    n, check = E["load_worlds"], (0, 0)
    kept, fine = holds(E["loads"], n)
    good = (kept >= n - 1) & fine
    i = len(good) if good.all() else int(np.argmin(good))           # the steps before the first one that fails
    while i:
        kept, fine = holds(E["loads"][i - 1:i], E["load_check"])
        check = (int(kept[0]), E["load_check"])
        if kept[0] >= E["clean"] * check[1] and fine[0]:
            break
        i -= 1
    sim.close()
    return (E["loads"][i - 1] if i else 0.0) * robot.mass, i == len(E["loads"]), dict(walked=check[0], worlds=check[1])


def drawn_into(robot, poses):
    """Which parts of different legs, or of a leg and the trunk, are drawn into each other in one of these poses (qpos), and how deep (m)? The worst pair first.
    Every part that a viewer shows counts, also one that touches nothing in the simulation; a pure collision shape (group 3 and up) does not. Parts that meet at a joint are left
    alone, and so are drawn meshes: MuJoCo measures them as if a cloth were pulled around them."""
    m, d = robot.model, mujoco.MjData(robot.model)
    weld = lambda b: int(m.body_weldid[b])
    up = lambda b: weld(m.body_parentid[b])
    simple = [int(x) for x in (G.mjGEOM_SPHERE, G.mjGEOM_CAPSULE, G.mjGEOM_ELLIPSOID, G.mjGEOM_CYLINDER, G.mjGEOM_BOX)]
    mine = [g for g in range(m.ngeom) if m.body_rootid[m.geom_bodyid[g]] == m.body_rootid[robot.root] and m.geom_type[g] in simple and m.geom_group[g] < 3 and m.geom_rgba[g, 3] > 0]
    at = {g: weld(m.geom_bodyid[g]) for g in mine}

    def limb(b):
        """The first part of its leg, seen from the trunk. 0: it is the trunk."""
        while b and up(b) != weld(robot.root):
            b = up(b)
        return b if b != weld(robot.root) else 0
    leg = {b: 0 if b == weld(robot.root) else limb(b) for b in set(at.values())}
    for a, b in [(m.jnt_bodyid[x], m.jnt_bodyid[y]) for x, y, _ in coupled(m)] + [(m.eq_obj1id[e], m.eq_obj2id[e]) for e in range(m.neq) if m.eq_type[e] != mujoco.mjtEq.mjEQ_JOINT and m.eq_objtype[e] == mujoco.mjtObj.mjOBJ_BODY]:
        a, b = limb(weld(a)), limb(weld(b))                  # rods of one linkage are one leg: they meet at pins
        leg.update({k: b for k, x in leg.items() if a and b and x == a})
    d.qpos[:] = robot.home
    mujoco.mj_forward(m, d)
    hinge = {b: d.xanchor[m.body_jntadr[b]].copy() for b in set(at.values()) | set(map(up, at.values())) if m.body_jntnum[b]}

    def meets(b):
        """The part that this one hangs on. Where several joints sit in one place, as in a hip that turns two ways, all of them are one joint."""
        p = up(b)
        while p and up(p) and b in hinge and p in hinge and p != weld(robot.root) and np.linalg.norm(hinge[p] - hinge[b]) < .005:
            p = up(p)
        return p
    P = np.array([(a, b) for i, a in enumerate(mine) for b in mine[i + 1:] if leg[at[a]] != leg[at[b]] and at[a] not in (up(at[b]), meets(at[b])) and at[b] not in (up(at[a]), meets(at[a]))], int).reshape(-1, 2)
    worst = {}
    for k, q in enumerate(poses):
        d.qpos[:] = q
        mujoco.mj_kinematics(m, d)
        near = np.linalg.norm(d.geom_xpos[P[:, 0]] - d.geom_xpos[P[:, 1]], axis=1) < m.geom_rbound[P[:, 0]] + m.geom_rbound[P[:, 1]]
        for a, b in P[near]:
            deep = -mujoco.mj_geomDistance(m, d, int(a), int(b), .001, None)
            pair = tuple(sorted((at[a], at[b])))
            if deep > max(0, worst.get(pair, (0,))[0]):
                worst[pair] = (float(deep), int(a), int(b), k)
    called = lambda g: m.geom(g).name if m.geom(g).name and not m.geom(g).name.startswith("unnamed") else ""
    part = lambda g: m.body(m.geom_bodyid[g]).name + (f" ({called(g)})" if called(g) and called(g) != m.body(m.geom_bodyid[g]).name else "")
    return [dict(parts=[harmless(part(a), 80), harmless(part(b), 80)], depth=round(x, 4), standing=k == 0) for x, a, b, k in sorted(worst.values(), reverse=True) if x > EXAM["clash"]]


def sinks_in(robot, states):
    """Parts that overlap as drawn do not touch in the simulation. Which of them goes deepest while it walks, and how much deeper than drawn (m)?"""
    m, d, ex = robot.model, mujoco.MjData(robot.model), {frozenset(p) for p in robot.overlaps}
    name = lambda g: m.body(m.geom_bodyid[g]).name
    rods = {int(m.jnt_bodyid[a]) for a, _, _ in coupled(m)}   # they turn on pins inside their neighbours
    P = [(a, b) for a in robot.solid for b in robot.solid if a < b and frozenset((name(a), name(b))) in ex and not rods & {int(m.geom_bodyid[a]), int(m.geom_bodyid[b])}]

    def gaps(q):
        d.qpos[:] = q
        mujoco.mj_kinematics(m, d)
        return np.array([min(0, mujoco.mj_geomDistance(m, d, a, b, .01, None)) for a, b in P])

    if not P:
        return None
    more = gaps(robot.home) - np.min([gaps(s[1:1 + m.nq]) for s in states[::8]], 0)
    k = int(more.argmax())
    return dict(parts=[harmless(name(g)) for g in P[k]], deeper=float(more[k]))


def how_it_walks(robot, states):
    """How the walk of the ideal world looks, for whoever builds it: `lean`, how far the trunk tips on average against standing, degrees, `forward` (nose down) and `left`; and `lifts`, for each foot how high
    its lowest point gets, m: nine tenths of the time it is lower. So one hop does not count, and neither does a foot that shivers. Reported, never judged."""
    m, d, S = robot.model, mujoco.MjData(robot.model), states[int(2 / robot.model.opt.timestep)::4, 1:1 + robot.model.nq]
    up, low = [], []
    for q in S:
        d.qpos[:] = q
        mujoco.mj_kinematics(m, d)
        R = d.xmat[robot.root].reshape(3, 3) @ robot.R0.T
        yaw = math.atan2(R[1, 0], R[0, 0])
        up.append((R[0, 2] * math.cos(yaw) + R[1, 2] * math.sin(yaw), R[1, 2] * math.cos(yaw) - R[0, 2] * math.sin(yaw)))
        low.append([min(lowest(m, d, g) for g in gs) for _, _, gs in robot.feet])
    if not len(S):
        return dict(lean=dict(forward=0.0, left=0.0), lifts={})
    a, b = np.degrees(np.arcsin(np.clip(np.mean(up, 0), -1, 1)))
    return dict(lean=dict(forward=round(float(a), 1), left=round(float(b), 1)), lifts={m.body(f).name: round(float(v), 4) for (f, _, _), v in zip(robot.feet, np.percentile(low, 90, axis=0))})


def typical_fall(robot, walker, sim, n, rng, H, ok):
    """The same worlds once more, to keep one that failed: of those that fell, the one in the middle. rng: as it was before they were drawn."""
    fell = np.flatnonzero(H["fell"])
    i = int(fell[np.argsort(H["seconds"][fell], kind="stable")[len(fell) // 2]]) if len(fell) else int(np.argmin(np.where(ok, np.inf, H["distance"])))
    S = hard(walker, sim, n, rng, record=[i])["states"][0]
    per, end = 4, H["seconds"][i] + 1.5                                    # states per step; and it may lie there for a moment
    return dict(states=S[walker.lead * per:int(walker.lead + end / CTRL_DT) * per], seconds=round(float(H["seconds"][i]), 2), fell=bool(len(fell)), sim_robot=sim.r)


def fold(robot, pose):
    """From standing down until the trunk lies on the floor, feet staying under their places as well as the legs allow.
    Returns the joint poses on the way (first: standing), and whether the trunk got there."""
    m, d, q = robot.model, mujoco.MjData(robot.model), robot.home.copy()
    d.qpos[:] = linked(m, q)
    mujoco.mj_forward(m, d)
    local = [d.xmat[b].reshape(3, 3).T @ (p - d.xpos[b]) for b, p, _ in robot.feet]
    q[robot.qadr] = pose
    where = lambda i: d.xpos[robot.feet[i][0]] + d.xmat[robot.feet[i][0]].reshape(3, 3) @ local[i]
    d.qpos[:] = linked(m, q)
    mujoco.mj_forward(m, d)
    P0 = np.array([where(i) for i in range(len(robot.feet))])
    trunk = [g for g in range(m.ngeom) if m.geom_bodyid[g] == robot.root]
    trunk = [g for g in trunk if g in robot.solid] or trunk
    floor = min(lowest(m, d, g) for g in robot.solid)
    drop = min(lowest(m, d, g) for g in trunk) - floor
    moves = np.array([np.abs(J).max(0) > 1e-6 for J in robot.jac])
    moves &= moves.sum(0) == 1                                      # a joint in the spine moves several feet: leave it alone
    poses, n = [q[robot.qadr].copy()], 24
    for step in range(1, n + 1 if drop > .002 else 1):
        for i, (b, _, _) in enumerate(robot.feet):
            for _ in range(20):
                d.qpos[:] = linked(m, q)
                mujoco.mj_kinematics(m, d)
                mujoco.mj_comPos(m, d)
                p = where(i)
                e = P0[i] + [0, 0, drop * step / n] - p
                if np.abs(e).max() < 1e-4:
                    break
                J = np.zeros((3, m.nv))
                mujoco.mj_jac(m, d, J, None, p, b)
                J = chained(m, J, q)[:, robot.dadr] * moves[i]
                up = J[2] / (J[2] @ J[2] + 1e-6)                    # height first, then sideways with what freedom is left
                rest = J[:2] @ (np.eye(robot.nu) - np.outer(up, J[2]))
                dq = up * e[2]
                dq = dq + (np.eye(robot.nu) - np.outer(up, J[2])) @ rest.T @ np.linalg.solve(rest @ rest.T + 1e-5 * np.eye(2), e[:2] - J[:2] @ dq)
                q[robot.qadr] = np.clip(q[robot.qadr] + np.clip(dq, -.2, .2), *robot.range.T)
        d.qpos[:] = linked(m, q)
        mujoco.mj_forward(m, d)
        short = max(abs(P0[i][2] + drop * step / n - where(i)[2]) for i in range(len(robot.feet)))
        if short > .02 * robot.height + .002 or min(lowest(m, d, g) for g in robot.solid) < floor + drop * step / n - .006:
            return np.array(poses), False                           # out of reach, or a knee is on the floor first
        poses.append(q[robot.qadr].copy())
    return np.array(poses), True


def way_up(robot, pose):
    """Joint targets over time for getting up: slowly out of the lowest pose, and gently into the last. And whether the trunk lies on the floor at first."""
    poses, lies = fold(robot, pose)
    t = np.clip((np.arange(225) * CTRL_DT - .5) / 2.5, 0, 1)
    x = (1 - t * t * (3 - 2 * t)) * (len(poses) - 1)
    return np.stack([np.interp(x, np.arange(len(poses)), c) for c in poses.T], 1), lies


def on_floor(robot, pose):
    """How high the robot's frame is when its joints stand like this and its lowest point is on the floor, m."""
    d, q = mujoco.MjData(robot.model), robot.home.copy()
    q[robot.qadr] = pose
    d.qpos[:] = linked(robot.model, q)
    mujoco.mj_forward(robot.model, d)
    return q[robot.fq + 2] + .001 - min(lowest(robot.model, d, g) for g in robot.solid)


def pose_test(robot, sim, U, floors, shares, n, rng, rise=False, small=False):
    """Moves the joints as U says (targets over time) on every floor and with every share of their strength, n worlds each. -> (held: floors x shares; average torque as a share of
    what such a servo can do: floors x shares x joints; how high it starts, as a share of how high it should end). rise: it gets up. Else it holds still. small: see `smaller`."""
    E, r = EXAM, sim.r
    tall, h = on_floor(robot, U[-1]) + robot.lift, r.home.copy()
    h[r.qadr], h[r.fq + 2] = U[0], on_floor(robot, U[0])
    linked(r.model, h)
    W = []
    for mu in floors:
        for s in shares:
            for m in smaller(r, worlds(r, n, rng, 1.0, (s, s), fed=False), s if small else 1):      # standing asks for few amps: the volts hardly fall, and 70% has a sagging battery in it
                m.geom_friction[:, 0] = mu
                hard_floor(m)
                if not rise:                                  # it holds still
                    m.actuator_forcerange[:] *= robot.firm[:, None]
                    m.actuator_gainprm[:, 0] *= robot.firm
                    m.actuator_biasprm[:, 1] *= robot.firm
                W.append(m)
    script = lambda k, qpos, qvel, alive: np.tile(U[min(k, len(U) - 1)], (len(W), 1))
    script.n = len(W)
    M = sim.run(None, len(U) * CTRL_DT, models=W, starts=np.tile(r.start_state(h), (len(W), 1)), policy=script, path=True, low=-1)
    end = M["path"][:, -1]
    ok = ~M["fell"] & (end[:, 2] >= (E["risen"] if rise else E["held"]) * tall) & (end[:, 4] > E["level"])
    return (ok.reshape(len(floors), len(shares), n).mean(2), (M["torque_rms"] * (1 if rise else robot.firm) / robot.full).reshape(len(floors), len(shares), n, -1).mean(2),
            (h[r.fq + 2] + robot.lift) / tall)


def still(pose):
    """Joint targets for 4 s of standing."""
    return np.tile(pose, (200, 1))


def stand(robot, sim, pose, rng):
    """Does it hold its standing pose, also where the floor does not help? Does it get up by itself? `sim` has the loose gears."""
    E, n, shares = EXAM, EXAM["stand_worlds"], (1.0, EXAM["weak"])
    ok, load, _ = pose_test(robot, sim, still(pose), (E["no_grip"], E["grip"]), shares, n, rng)
    out = dict(held_no_grip=float(ok[0, 0]), held_grip=float(ok[1, 0]), held_no_grip_weak=float(ok[0, 1]), held_grip_weak=float(ok[1, 1]),
               load={a: round(float(v), 2) for a, v in zip(robot.names, load[:, 0].max(0))}, rise=None)
    if len(robot.feet) >= 4:
        U, lies = way_up(robot, pose)
        ok, _, low = pose_test(robot, sim, U, (E["slippery"], E["grippy"]), shares, n, rng, True)
        out["rise"] = dict(from_floor=lies, from_height=round(float(low), 2), slippery=float(ok[0, 0]), grippy=float(ok[1, 0]), slippery_weak=float(ok[0, 1]), grippy_weak=float(ok[1, 1]))
    return out


def weak_copies(robot, walker, sim, speed, rng, load, supply=None, amps=0.0):
    """The same robot with servos that give half of what their label says, and how weak they may be on the bench: `works_down_to`, a share of what the exam counts.
    Such a servo goes through the worlds of the exam as the one of the label does: cold it lifts the share k, warm less, and with a battery (`supply`, `amps`: what the walk asks for with full strength)
    it asks for more amps, because it has less torque for each. It must walk in 90% of them, stand, and stay below half of its own stall torque. load: of the hottest servo with full strength."""
    E, fed, W, no = EXAM, sim.r.fed, [], set()
    M = hard(walker, sim, E["few"], rng, E["copies"])
    out = dict(worlds=E["few"], walked=int(walked(M, speed, robot.height).sum()), hottest=round(float(M["own"].mean(0).max()), 2), works_down_to=None)
    n, low, warm = E["ladder_worlds"], E["strength"][0] if fed is None else E["warmed"], .9 * E["hot"]       # a tenth to spare: who then types in what the servo lifted gets other worlds
    for k in E["ladder"]:
        if supply:
            idle = float((robot.idle * robot.amps).sum())
            told, sim.r.fed = feeding(robot, supply, idle + (amps - idle) / k)
            no |= {k} if told["fails"] else set()
        W += smaller(sim.r, worlds(sim.r, n, rng, 1.0, (low * k, k)), k)
    sim.r.fed = fed
    M = hard(walker, sim, n * len(E["ladder"]), rng, models=W)
    ok = walked(M, speed, robot.height)
    held, hot, _ = pose_test(robot, sim, still(walker.rest(robot, sim)), (E["no_grip"], E["grip"]), E["ladder"], E["stand_worlds"] // 2, np.random.default_rng(95), small=True)
    for i, k in enumerate(E["ladder"]):
        j = slice(i * n, i * n + n)
        if k in no or ok[j].sum() < E["clean"] * n or max(load, M["load"][j].mean(0).max()) / k > warm or held[:, i].min() < E["half"] or hot[:, i].max() > warm:
            break
        out["works_down_to"] = k
    return out


def headings(yaw):
    """How far it has turned by itself after 10 s in the worlds in which it walked, degrees, positive to the left: the middle one, and between which two 8 of 10 lie. yaw: radians."""
    return {k: round(float(v), 1) for k, v in zip(("low", "median", "high"), np.percentile(np.degrees(yaw), (10, 50, 90)))} if len(yaw) else None


def must_lift(robot, r):
    """What a servo must lift on the bench for this walk, for each kind of servo: `grams` at `arm` cm, at `volts`; `counted`: what the exam counted; `tested`: only there if that is what somebody measured on his own. From `weak_copies`: down to that share it still
    passed, and without one it needs all that was counted. Empty for a robot that does not walk. The page: `mustLift` in engine.js."""
    if not r.get("copies") or r["verdict"] == "DOES NOT WALK":
        return []
    out, share = [], r["copies"]["works_down_to"] or 1.0
    for name, _, s, k, listed in by_kind(robot):
        if name != "from model":
            has, arm = moves(s) / k, bench(listed)[1]
            most = bench(has, arm)[0]
            out.append(dict(servo=name, grams=min(most, bench(share * has, arm, True)[0]), arm=arm, **({"volts": s["volts"]} if s.get("volts") else {}), counted=most, share=share, kg_cm=round(share * has / KG_CM, 2), **({"tested": True} if s.get("tested") else {})))
    return out


def evaluate(robot, gait, threads=None, seed=12345, worlds_n=None, payload=True, supply=None):
    """The exam: see EXAM.md. gait: a gait of this tool, or an `Outside` controller. Everything here uses worlds
    the search never saw, and a finer physics too. payload: also weak copies of the servos and how much more it can carry.
    supply: what feeds the servos, in words, like "4 AA NiMH": the amps of this walk pull its volts down, and all worlds get the strength that is left.
    out["_fall"] is not for JSON: None, or dict(states, seconds, fell, sim_robot) of a typical world in which it failed."""
    E, walker, rng, supply = EXAM, walker_for(gait), np.random.default_rng(seed), supply or robot.supply
    robot.fed = None
    sim, loose = Sim(robot, threads), Sim(with_play(robot, robot.play, fine=False), threads)
    out = {}
    M = walker.run(sim, 1, 10.0, record=True)
    whole, states = M["states"][0], M["states"][0][walker.lead * int(round(CTRL_DT / robot.model.opt.timestep)):]
    out["supply"] = None
    if supply:
        out["supply"], robot.fed = feeding(robot, supply, float(M["amps"][0]))
        loose.r.fed = robot.fed
    out["distance_10s"] = float(M["distance"][0])
    out["speed"] = speed = out["distance_10s"] / 10
    out["fell"] = bool(M["fell"][0])
    out["drift"] = float(M["side"][0])
    out["heading_off"] = round(math.degrees(float(M["yaw"][0])), 1)
    out["foot_on_ground"] = M["down"][0].round(2).tolist()
    out["trunk_drags"] = float(M["drag"][0])
    out["slip"] = float(M["slip"][0])
    out["power_w"] = float(M["power"][0])
    out["walk_looks"] = how_it_walks(robot, states)
    out["peak_torque"] = {n: round(float(v), 3) for n, v in zip(robot.names, M["torque_max"][0])}
    fine = robot.model.__copy__()
    fine.opt.timestep, fine.opt.iterations, fine.opt.ls_iterations = .001, 100, 50
    fine.opt.cone = mujoco.mjtCone.mjCONE_ELLIPTIC
    F = walker.run(sim, 1, 10.0, models=[fine])
    out["fine_physics"] = dict(distance=float(F["distance"][0]), fell=bool(F["fell"][0]))
    out["sinks_in"] = sinks_in(robot, states)
    out["knees"] = round(knees(robot, states[::8, 1:1 + robot.model.nq]), 2) if len(robot.feet) > 3 else None
    if not isinstance(robot.source, dict):
        out["drawn_into"] = drawn_into(robot, [robot.home, *states[::40, 1:1 + robot.model.nq]])
    n, before = worlds_n or E["worlds"], copy.deepcopy(rng)
    H = hard(walker, loose, n, rng)
    out["begins"] = begins = 0.0 if robot.terrain == "flat" else BEGINS
    ok = walked(H, speed, robot.height, begins=begins)
    out["_fall"] = None if ok.all() else typical_fall(robot, walker, loose, n, before, H, ok)
    if robot.fed is not None:                               # servos that switch off are counted here, once. The other tests ask something else
        robot.fed = loose.r.fed = np.maximum(robot.fed, OFF)
    out["disturbed"] = dict(worlds=n, walked=int(ok.sum()), calm=int(H["calm"].sum()), fell=int(H["fell"].sum()),
                            median_distance=float(np.median(H["distance"])), worst_distance=float(H["distance"].min()))
    out["heading"] = headings(H["yaw"][ok])
    out["load"] = {a: round(float(v), 2) for a, v in zip(robot.names, np.maximum(M["torque_rms"][0] / robot.full, H["load"].mean(0)))}
    out["rated"] = min((s["rated"] for s in robot.servos.values() if s.get("rated")), default=None)      # what the maker allows for long, where he says it
    out["stop"] = stop_and_go(walker, loose, speed, rng) if walker.stops else None
    if not isinstance(gait, dict):
        out["own_stop"] = stop_by_itself(walker, loose, rng) if walker.over and (walker.over - walker.lead) * CTRL_DT <= 20 else None
        out["not_tested"] = ["stopping on command"] * (not walker.stops) + ["turning"] * (not walker.turns or not walker.stops) + ["getting up (fewer than four feet)"] * (len(robot.feet) < 4)
    if robot.terrain == "flat":
        floor = Sim(with_play(robot.again(f"bumps:{E['bump']}"), robot.play, fine=False), threads)
        floor.r.fed = robot.fed
        B = hard(walker, floor, E["few"], rng)
        floor.close()
        out["bumps"] = dict(height=E["bump"], worlds=E["few"], walked=int(walked(B, speed, robot.height).sum()))
    out["stand"] = stand(robot, loose, walker.rest(robot, sim), rng)
    if supply:                                              # now it is known what it asks for while it stands: how many volts does a full one give then?
        out["supply"] = feeding(robot, supply, float(M["amps"][0]), holding(robot, np.array([out["stand"]["load"][n] for n in robot.names]))[1])[0]
    out["play"] = {}
    for deg in (robot.play, 2 * robot.play):
        worn = Sim(with_play(robot, deg), threads)
        B = walker.run(worn, 3, 10.0, latency=np.arange(3))
        worn.close()
        out["play"][f"{deg:g}"] = 0.0 if B["fell"].any() else float(np.median(B["distance"])) / 10
    # one shove at increasing strength: from 8 sides, each at 4 moments of the step
    out["shove"] = 0.0
    for v in SHOVES:
        k = np.arange(32)
        late, side = 125 + 7 * (k // 8), v * np.stack([np.cos(k * np.pi / 4), np.sin(k * np.pi / 4)], 1)
        S = walker.run(sim, 32, 6.0, push={int(t): side * (late == t)[:, None] for t in set(late)})
        if S["fell"].mean() > .1:
            break
        out["shove"] = v
    if payload:
        out["copies"] = weak_copies(robot, walker, loose, speed, rng, max(out["load"].values()), supply, float(M["amps"][0]))
        out["spare_kg"], out["spare_kg_more"], out["spare_check"] = spare_weight(robot, walker, speed, threads) if not out["fell"] else (0.0, False, None)
    out["power"] = power_plan(robot, float(M["amps"][0]), float(max(M["amps_max"][0], np.median(H["amps_max"]))))
    out["weights"] = weights(robot)
    if isinstance(gait, dict):
        if np.any(gait["fb"]):
            B = hard(Own(dict(gait, fb=np.zeros_like(np.array(gait["fb"])).tolist())), loose, n, rng)
            out["walked_without_sensor"] = int(walked(B, speed, robot.height).sum())
        out["seconds_to_learn"], out["walks_tried"] = gait.get("seconds"), gait.get("evals")
        if payload and steers(gait) and not out["fell"]:        # a gait that `walk` taught to steer: the same rides, and the same warning, as there
            out["steering"] = {**{k: v for k, v in gait["drive"].items() if k != "waves"}, **test_ride(robot, gait, threads)}
    else:
        gait.senses(whole)
        out["needs"] = gait.needs
    loose.close()
    sim.close()
    out["mass"], out["height"], out["length"], out["joints"] = robot.mass, robot.height, max(robot.size, robot.height), robot.nu
    out.update(judge(robot, out))
    if payload:
        out["must_lift"] = must_lift(robot, out)
    return out, states
