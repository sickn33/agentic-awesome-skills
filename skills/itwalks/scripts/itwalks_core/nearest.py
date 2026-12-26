"""When the answer is no, the nearest yes: what to change, one thing at a time, until the body stands with something left for the walk, or until the battery is enough.
This is the sum of standing. Only `walk` shows that it walks."""
from __future__ import annotations

import argparse
import math
import re
import shlex
import time

import mujoco
import numpy as np

from .basics import Problem, cm, digits, grams
from .battery import REGULATORS, named_supply, power_plan, supplies_for
from .battery_table import POWER
from .body import spread, upper_lower
from .exam import feeding, pose_test, stand, still
from .limits import QUICK
from .load import changed
from .pose import chained, linked, lowest
from .robot import Robot, weights
from .robot_json import with_servo
from .rules import EXAM, OFF
from .servo_table import SERVOS
from .servos import BASIS, moves, volts_limit
from .simulation import Sim, with_play
from .supply import find_supply, read_between, supply_asked, tidy

# load: what the hottest servo may take while it stands, so that a walk has something left; edge: up to here most still walk, but with problems. Both from real searches: EXAM.md, log 25.
# least: legs and feet are not made shorter than this share, or no step is left. belly: m under the trunk. board: kg for the electronics
NEAR = dict(load=.22, edge=.30, least=.55, belly=.012, board=.02)


def near(values, holds):
    """The first of these values that `holds`, if everything behind it does too: halving, so a row of forty takes six tests. If one of them also gets up by itself, the first that does. -> (value, gets up), or
    (None, False) if not even the last one holds."""
    first = halve(values, lambda x: holds(x, False))
    up = None if first is None else halve(values[values.index(first):], lambda x: holds(x, True))
    return (first, False) if up is None else (up, True)


def halve(values, fits):
    if not values or not fits(values[-1]):
        return None
    a, b = 0, len(values) - 1                                # b fits; what lies before a does not
    while a < b:
        k = (a + b) // 2
        a, b = (a, k) if fits(values[k]) else (k + 1, b)
    return values[b]


def firm(robot, threads=None, most=NEAR["load"], rise=False):
    """Does this body pass the exam's test of standing without a remark, with the reserve of NEAR? The same worlds as in `hopeless`. rise: and does it get up by itself, also with warm servos?"""
    E, sim = EXAM, Sim(with_play(robot, robot.play, fine=False), threads)
    if rise:
        st = stand(robot, sim, robot.home[robot.qadr], np.random.default_rng(96))
        held, load = [st[k] for k in ("held_no_grip", "held_grip", "held_no_grip_weak", "held_grip_weak")], max(st["load"].values())
        held += [st["rise"][k] for k in ("slippery", "grippy", "slippery_weak", "grippy_weak")] if st["rise"] else []
    else:
        held, load, _ = pose_test(robot, sim, still(robot.home[robot.qadr]), (E["no_grip"], E["grip"]), (1.0, E["weak"]), E["stand_worlds"], np.random.default_rng(96))
        load = float(load[:, 0].max())
    sim.close()
    return bool(np.min(held) >= E["clean"] and load <= most)


def other(robot, servo_name=None, weigh=None, leg=None, feet=None, stand=None):
    """The same robot with this changed, as `walk` builds it from the command line."""
    if not isinstance(robot.source, dict):
        return Robot(robot.source, robot.terrain, servo_name or robot.servo_name, robot.facts is not None, stand or robot.pose, weigh or robot.weigh)
    source = robot.source
    for s in filter(None, (robot.servo_name, servo_name)):
        source = with_servo(source, s)
    if robot.weighed and (leg or feet):                      # as on the command line: --weigh is the whole robot, whatever its legs
        weigh = weigh or robot.mass
    return Robot(changed(source, None, weigh, leg, feet)[0], robot.terrain)


def belly(robot):
    """How far the trunk is above the floor, m."""
    m, d = robot.model, mujoco.MjData(robot.model)
    d.qpos[:] = robot.home
    mujoco.mj_kinematics(m, d)
    return min((lowest(m, d, g) for g in robot.solid if m.body_weldid[m.geom_bodyid[g]] == m.body_weldid[robot.root]), default=1.0)


def straighter(robot):
    """Standing poses in which the feet come under the hips and the legs get straighter, from the one it has on: {joint: degrees}. For a file, whose legs nobody can shorten from outside."""
    m, d, q, n = robot.model, mujoco.MjData(robot.model), robot.home.copy(), len(robot.feet)
    d.qpos[:] = q
    mujoco.mj_forward(m, d)
    own = np.array([np.abs(J).max(0) > 1e-6 for J in robot.jac])
    own &= own.sum(0) == 1
    if n < 4 or not own.any(1).all():
        return
    local = [d.xmat[b].reshape(3, 3).T @ (p - d.xpos[b]) for b, p, _ in robot.feet]
    P0, A = np.array([p for _, p, _ in robot.feet]), [d.xanchor[robot.joint[np.flatnonzero(o)]] for o in own]
    lift = [a[np.flatnonzero(np.abs(robot.axis_world[np.flatnonzero(o)][:, 2]) < .7)] for a, o in zip(A, own)]      # without a servo that only swings the leg
    if not all(len(x) for x in lift):
        return
    hip = np.array([x[0] for x in lift])
    reach = [sum(np.linalg.norm(b - a) for a, b in zip([*x], [*x[1:], p])) for x, p in zip(lift, P0)]
    up = max(0.0, min(.93 * r - (h - p)[2] for r, h, p in zip(reach, hip, P0)))
    for k in np.arange(1, 11) / 10:
        for _ in range(60):
            d.qpos[:] = linked(m, q)
            mujoco.mj_kinematics(m, d)
            mujoco.mj_comPos(m, d)
            worst = 0.0
            for i, (b, _, _) in enumerate(robot.feet):
                at, J = d.xpos[b] + d.xmat[b].reshape(3, 3) @ local[i], np.zeros((3, m.nv))
                e = P0[i] + k * (hip[i] - P0[i]) * [1, 1, 0] * .9 - [0, 0, k * up] - at
                worst = max(worst, np.abs(e).max())
                mujoco.mj_jac(m, d, J, None, at, b)
                J = chained(m, J, q)[:, robot.dadr] * own[i]
                q[robot.qadr] += np.clip(J.T @ np.linalg.solve(J @ J.T + 1e-6 * np.eye(3), e), -.2, .2)
            q[robot.qadr] = np.clip(q[robot.qadr], *robot.range.T)
            if worst < 2e-4:
                break
        room = np.minimum(q[robot.qadr] - robot.range[:, 0], robot.range[:, 1] - q[robot.qadr])
        if worst > .003 or (room < .1 * np.ptp(robot.range, 1))[own.any(0)].any():
            return                                           # out of reach, or no room left to step
        yield {n: int(round(v)) for n, v in zip(robot.names, np.degrees(q[robot.qadr]))}


def pack_weight(power):
    """What the battery that somebody named weighs, kg, as far as we know it; else 0."""
    got = named_supply(power) if power else None
    if not got or not got["cells"]:
        return 0.0
    if got["size"] in ("AA", "AAA"):
        return got["cells"] * (got["sup"]["source"]["parallel"] or 1) * {"AA": .03, "AAA": .013}[got["size"]]
    mah = got["sup"]["source"]["mah"]
    return got["cells"] * got["sup"]["source"]["volts_mid"] / got["cells"] * mah / 130 / 1000 if mah else 0.0


def nearest(robot, power=None, amps=None, threads=None, load=NEAR["load"], supply=False):
    """What to change, one thing at a time, until the body stands with the reserve of NEAR: less weight, shorter legs or feet closer in, a stronger servo; and another supply (supply=True) for so many
    amps on average. The smallest change of each kind that holds. load: what the hottest servo may take while it stands; None: the body is fine. This is standing, and no walk: only `walk` shows that one.
    -> [dict(change, was, to, short, says, args: for the command line, gets_up: by itself, edge: only at NEAR["edge"])]"""
    dictated, limit = isinstance(robot.source, dict), [load]

    def holds(rise, **k):
        r = other(robot, **k)
        return belly(r) > min(NEAR["belly"], .5 * belly(robot)) and firm(r, threads, limit[0], rise)
    kinds = [lambda: lighter(robot, holds, power), lambda: shorter(robot, holds) if dictated else posed(robot, holds), lambda: stronger(robot, threads, power, limit[0], True), lambda: stronger(robot, threads, power, limit[0], False)]
    rows, t0 = [], time.time()
    for find in kinds if load else ():
        if time.time() - t0 > 60:                            # a file with heavy meshes takes seconds to build, and every try builds it anew
            break
        for limit[0] in dict.fromkeys((load, max(load, NEAR["edge"]))):      # with reserve, else at least at the edge
            row = find()
            if row:
                rows.append(dict(row, edge=limit[0] > load))
                break
    if load and dictated and not rows:
        limit[0] = load
        rows += filter(None, [both(robot, holds, power)])
    if supply and power:
        rows += feeders(robot, power, amps)
    return rows


def weigh_steps(robot, power):
    """Total weights below the one it has, kg, in steps that one can read off a scale, down to a trunk that still carries the battery that was named and a board."""
    kg = weights(robot)
    trunk = kg["trunk"] if kg else float(sum(robot.model.body_mass[b] for b in range(1, robot.model.nbody) if robot.model.body_weldid[b] == robot.model.body_weldid[robot.root]))
    least, step = robot.mass - trunk + max(pack_weight(power) + NEAR["board"], .1 * trunk), .01 if robot.mass < 1 else .02 if robot.mass < 2 else .1
    return [round(k * step, 3) for k in range(math.ceil(robot.mass / step) - 1, math.ceil(least / step) - 1, -1) if k * step < robot.mass - .2 * step], trunk


def lighter(robot, holds, power):
    steps, trunk = weigh_steps(robot, power)
    to, up = near(steps, lambda kg, rise: holds(rise, weigh=kg))
    if to:
        left = trunk + to - robot.mass
        return dict(gets_up=up, change="weight", was=round(robot.mass, 3), to=to, left=round(left, 3), args=dict(weigh=round(1000 * to)),
                    short=f"{grams(to)} in all instead of {grams(robot.mass)}", says=f"{grams(to)} in all instead of {grams(robot.mass)}. That leaves {grams(left)} in the trunk, for frame, battery and boards" + (f" (your battery weighs about {grams(pack_weight(power))})" if pack_weight(power) else ""))


def shorter(robot, holds):
    out = spread(robot.source)
    was = out or upper_lower(robot.source)
    step = .005 if was > .06 else .0025
    to, up = near([round(k * step, 4) for k in range(math.ceil(was / step) - 1, math.floor(NEAR["least"] * was / step), -1) if k * step < was - .2 * step], lambda x, rise: holds(rise, **{"feet" if out else "leg": x}))
    if to:
        return dict(gets_up=up, change="feet" if out else "leg", was=round(was, 4), to=to, args={"feet" if out else "leg": to}, short=f"feet {cm(to)} out instead of {cm(was)}" if out else f"legs of {cm(to)} instead of {cm(was)}",
                    says=(f"feet {cm(to)} out instead of {cm(was)}, along the floor from the servo that lifts the leg. The legs stay as long as they are" if out else f"legs of {cm(to)} instead of {cm(was)}, upper plus lower leg"))


def posed(robot, holds):
    poses = [p for p in straighter(robot) if not any(re.search(r"[,=*?\[\]]", n) for n in p)]
    to, up = near(poses, lambda p, rise: holds(rise, stand=p))
    if to:
        text = ", ".join(f"{n}={v}" for n, v in to.items())
        return dict(gets_up=up, change="pose", was=robot.stands or "", to=text, args=dict(stand=text), short="straighter legs, the feet closer under the hips", says=f"straighter legs, with the feet closer under the hips: {text} degrees, as the joints count them. Look at it with `check` first")


def stronger(robot, threads, power, load, same):
    """The weakest servo that is enough and fits into the same place (same), or that is larger and in the shops for hobby robots. None for a robot with several kinds, or with motors of its own."""
    names = {robot.servos[n]["name"] for n in robot.names}
    s, dictated = robot.servos[robot.names[0]], isinstance(robot.source, dict)
    if len(names) > 1 or s["name"] == "from model" or s.get("gear") or isinstance(robot.servo_name, dict) and "each" in robot.servo_name:
        return None
    big = lambda x: sorted(x["size"])
    alike = lambda x: x["mass"] <= 1.35 * s["mass"] + .002 and all(a <= 1.12 * b + .001 for a, b in zip(big(x), big(s)))
    for n, x in sorted(SERVOS.items(), key=lambda q: moves(q[1])):
        if not moves(x) > 1.05 * moves(s) or bool(x.get("bus")) != bool(s.get("bus")) or n in names or alike(x) != same or x["seen"] < (3 if same else 10) or x["basis"] == "estimate":
            continue
        kg = robot.mass + robot.nu * (x["mass"] - s["mass"])         # a file keeps its weight, whatever servo is named
        try:
            r = other(robot, servo_name=n, weigh=None if dictated or abs(kg / robot.mass - 1) < .02 else round(kg, 3))
        except Problem:                                      # far too heavy for this body
            continue
        if not firm(r, threads, load):
            continue
        size, feed, args = f"larger: {grams(x['mass'])} each, {' x '.join(f'{1000 * v:.0f}' for v in x['size'])} mm", "", dict(servo=n, **({"weigh": round(1000 * r.mass)} if r.weigh or robot.weighed else {}))
        if power:                                            # it asks for its own amps
            amps = float((r.amps * (r.idle + (1 - r.idle) * QUICK["walk"][1])).sum()) if r.amps is not None else 0.0
            f = feeding(r, power, amps)[0]
            if f["fails"] or f["warn"] or f["strength"][0] < .6:
                new = next(iter(feeders(r, power, amps)), None)
                feed = f". It asks for more amps, so it needs another supply too: {new['short']}" if new else ". Your battery is too weak for it, and we found none that is enough"
                args.update(new["args"] if new else {})
        return dict(change="servo", was=s["name"], to=n, gets_up=firm(r, threads, load, True), basis=x["basis"], same_size=same, args=args, short=f"{n} instead of {s['name']}",
                    says=f"{n} instead of {s['name']} ({'about the same size and weight' if same else size}; its strength is {BASIS[x['basis']]}){feed}")
    return None


def both(robot, holds, power):
    """Nothing alone is enough: legs and weight together."""
    out = spread(robot.source)
    was, key, steps = out or upper_lower(robot.source), "feet" if out else "leg", weigh_steps(robot, power)[0]
    ways = [(round(math.floor(was * k / .005) * .005, 4), steps[min(int(len(steps) * j), len(steps) - 1)]) for k, j in ((.85, .5), (.7, .5), (.7, .75), (.55, .75), (.55, .99))] if steps else []
    to, up = near(ways, lambda x, rise: holds(rise, **{key: x[0]}, weigh=x[1]))
    if to:
        return dict(gets_up=up, change="both", was=[round(was, 4), round(robot.mass, 3)], to=[*to], args={key: to[0], "weigh": round(1000 * to[1])},
                    short=f"{'feet ' + cm(to[0]) + ' out' if out else 'legs of ' + cm(to[0])} and {grams(to[1])} in all, both", says=f"no single change is enough, two together are: {'feet ' + cm(to[0]) + ' out' if out else 'legs of ' + cm(to[0])} instead of {cm(was)}, and {grams(to[1])} in all instead of {grams(robot.mass)}")


def feeders(robot, power, amps):
    """A stronger converter for the same battery, and the first ready-made supply that carries these servos."""
    text, sup = supply_asked(power)
    s = robot.servos[robot.names[0]]
    b, volts, rows = sup["between"], sup["between"]["volts"] or min(s["volts"], volts_limit(s)["volts"]), []

    def fine(t, least=.6):
        f = feeding(robot, t, amps)[0]
        return not f["fails"] and not f["warn"] and f["strength"][0] >= least
    if b["kind"] in ("buck", "bec") and sup["source"]["cells"]:
        own = (", ".join(x.strip() for x in text.split(",") if read_between(tidy(x))[0]["kind"] == "straight" and find_supply(x))            # in their words, if the converter stands apart
               or re.sub(r" (?:through|via|with|on|and|to)(?: an?| the)?$", "", re.sub(r"\s+", " ", read_between(tidy(text))[1].replace(",", " ")).strip()))
        n = next((n for least in (.6, 0) for n in REGULATORS if n > (b["amps"] or 0) and fine(f"{own}, {volts:g} V {n} A BEC", least)), None) if find_supply(own) else None
        if n:
            rows.append(dict(change="supply", was=power, to=f"{own}, {volts:g} V {n} A BEC", short=f"a {volts:g} V {n} A BEC", args=dict(power=f"{own}, {volts:g} V {n} A BEC"), says=f"a {volts:g} V converter that really gives {n} A for long, such as a BEC" + (f", instead of {digits(b['amps'])} A" if b["amps"] else "") + ". The battery can stay"))
    elif sup["source"]["kind"] == "alkaline":
        t = f"{sup['source']['cells']} {sup['source']['size']} NiMH"
        if fine(t, 0):
            rows.append(dict(change="supply", was=power, to=t, short=t, args=dict(power=t), says=f"rechargeable NiMH cells in the same holder ({t}): they hold their volts under load"))
    if not rows:
        need, adapter = power_plan(robot, amps, 1.6 * amps), not sup["source"]["cells"]
        ready = [x["supply"] for x in supplies_for(s, robot.nu, dict(need, stand=POWER["shares"]["stand"] * need["all_stalled"], stall=need["all_stalled"], walk=need["walking_range"], peak=need["peak_range"]))] if need else []
        ready = [f"{volts:g} V {n} A adapter" for n in REGULATORS] * adapter + sorted(ready, key=lambda x: ("NiMH" in x) != (sup["source"]["kind"] in ("nimh", "alkaline")))      # what is most like the one they have comes first
        t = next(filter(fine, ready), None)
        if t:
            rows.append(dict(change="supply", was=power, to=t, short=t, args=dict(power=t), says=f"another supply: {t}"))
    return rows


def again(a, **new):
    """The command that was typed, with these options changed: `exam` where the controller still fits the body, else a quick round of `walk`. a: the arguments."""
    judge_ = hasattr(a, "controller") and not {"leg", "feet", "stand"} & set(new)
    val, line = lambda k: new.get(k, getattr(a, k, None)), ["itwalks.py", *(["exam", a.robot, a.controller] if judge_ else ["walk", a.robot])]
    if new.get("servo"):
        a = argparse.Namespace(**{**vars(a), "servos": None, "servo_test": None})
    for k, name in (("servo", "--servo"), ("servos", "--servos"), ("servo_test", "--servo-test"), ("stand", "--stand"), *[("wiring", "--wiring")] * (not new.get("servo")), ("leg", "--leg"), ("feet", "--feet"), ("weigh", "--weigh"), ("power", "--power")):
        if val(k):
            line += [name, f"{val(k):g}" if isinstance(val(k), float) else str(val(k))]
    if getattr(a, "terrain", "flat") != "flat":
        line += ["--terrain", a.terrain]
    line += [f"--{k.replace('_', '-')}" for k in ("imu", "no_imu", *["trust"] * judge_) if getattr(a, k, False)] + ([] if judge_ else ["--walks", "2000", "--no-steer", "--no-video"])
    text = shlex.join(line)
    return text if '"' in text else text.replace("'", '"')


def instead(robot, power=None, threads=None, res=None):
    """The nearest that holds, where body or battery are the reason for a no or for a problem; [] where they are not. res: the exam of its walk, if there is one."""
    first = 0.0 if robot.amps is None else float((robot.amps * (robot.idle + (1 - robot.idle) * sum(QUICK["walk"]) / 2)).sum())
    if res is None:
        amps, load = first, None if firm(robot, threads, EXAM["warm"]) else NEAR["load"]
        weak = bool(power) and robot.amps is not None and bool(feeding(robot, power, float((robot.amps * (robot.idle + (1 - robot.idle) * QUICK["walk"][0])).sum()))[0]["fails"])
    else:
        st, E, fed = res["stand"], EXAM, res.get("supply")
        still_, walks = max(st["load"].values()), max(res["load"].values()) if not res.get("not_tested") else 0         # a stranger's gait may be the reason itself
        sinks = min(st["held_no_grip"], st["held_grip"], st["held_no_grip_weak"], st["held_grip_weak"]) < E["clean"] or still_ > E["warm"]
        load = NEAR["load"] if sinks else min(NEAR["load"], .95 * still_ * E["warm"] / walks) if walks > E["warm"] else None
        amps, weak = fed["amps"] if fed else first, bool(fed) and (bool(fed["fails"]) or fed["strength"][0] < OFF and res["disturbed"]["walked"] < E["clean"] * res["disturbed"]["worlds"])
    return nearest(robot, power, amps, threads, load, weak) if load or weak else []


def nearest_says(rows, a=None):
    """`nearest` in lines, for the screen and the report. a: the arguments of the command, to name the next one."""
    if not rows:
        return ["Nothing that we tried makes this body stand: less weight, shorter or straighter legs, another servo of the table. Start from a smaller robot, or from one with more legs."]
    return ["The nearest that holds, one change at a time. This is only the sum of standing: `walk` has to confirm it." if any(r["change"] != "supply" for r in rows) else "What would feed it, by the same sum of amps:"] + [x for r in rows for x in [f" - {r['says']}." + " This is at the edge: expect problems, such as servos that get too hot." * bool(r.get("edge")) + " It will hardly get up by itself: lift it onto its feet." * (r.get("gets_up") is False)] + ([f"     {again(a, **r['args'])}"] if a else [])]
