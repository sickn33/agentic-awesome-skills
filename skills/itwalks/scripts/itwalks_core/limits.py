"""How heavy a robot may be on its servos, and which servos are worth a try. Only standing is simulated, nothing learns, so it takes seconds. Also the amps before any training.
It never says that a robot walks: that needs `walk`. The words for the answer are in cmd_limits.py."""
from __future__ import annotations

import copy
import math

import mujoco
import numpy as np

from .basics import Problem, rnd
from .battery import cells_for, holding, power_check
from .body import leg_length, longer_legs
from .exam import on_floor, stand, way_up
from .ground import hard_floor
from .robot import Robot, weights
from .robot_json import with_servo
from .rules import CTRL_DT, EXAM, OFF
from .servo_table import SERVOS
from .servos import idle_share, moves, stall_amps
from .simulation import Sim, with_play

# border: standing load up to which a race is worth the time, from training 64 robots: references/limits.md. The rest is how finely to look.
LIMITS = dict(border=.37, copies=(1.0, .7, .5, .3), legs=(.6, .8, 1.0, 1.2, 1.4, 1.6), step=1.4, fine=1.02, load_fine=1.1, rounds=12)
# Average torque of all servos as a share of what they have, over a walk and at its hardest moment: the middle 80% of those walks of the 64 that passed the exam.
QUICK = dict(walk=(.14, .22), peak=(.24, .43), walks=51, bodies=8)


class Scales:
    """One body at any total weight: extra or missing weight goes into the trunk, without building the model again. It stands as the robot of
    that weight would: the heavier, the closer the feet (`_ease`)."""

    def __init__(self, robot, threads=None):
        self.r, self.loose = robot, with_play(robot, robot.play, fine=False)
        self.sim, m = Sim(self.loose, threads), robot.model
        self.trunk = weights(robot)["trunk"]
        self.bare = robot.mass - self.trunk                 # servos and legs: nothing lighter can exist
        on = [(robot.servos[n]["mass"], m.body_pos[m.jnt_bodyid[m.joint(n).id]]) for n in robot.names if m.body_parentid[m.jnt_bodyid[m.joint(n).id]] == robot.root]
        b, own = m.body_mass[robot.root], sum(x for x, _ in on)
        self.at = (b * m.body_ipos[robot.root] - sum((x * p for x, p in on), np.zeros(3))) / (b - own) if b - own > 1e-6 else m.body_ipos[robot.root].copy()
        self.known = {}

    def close(self):
        self.sim.close()

    def _weigh(self, model, more):
        m, b = model.__copy__(), self.r.root
        old = m.body_mass[b]
        m.body_ipos[b] = (old * m.body_ipos[b] + more * self.at) / (old + more)
        m.body_inertia[b] *= (old + more) / old              # not exact, and nothing that stands notices
        m.body_mass[b] = old + more
        mujoco.mj_setConst(m, mujoco.MjData(m))
        return m

    def weigh(self, total, strength=1.0):
        """(robot, its model with loose gears) at this total weight, kg. Weaker servos ask for closer feet too."""
        key = round(total, 6), strength
        if key not in self.known:
            more = max(total, self.bare + 1e-4) - self.r.mass
            r = copy.copy(self.r)
            r.model, r.home, r.eased = self._weigh(self.r.model, more), self.r.drawn.copy(), 0.0
            r.mass, r.full = self.r.mass + more, self.r.full * strength
            d = mujoco.MjData(r.model)
            r._ease(r.model, d)
            d.qpos[:] = r.home
            mujoco.mj_forward(r.model, d)
            r._feet(r.model, d)                              # where they stand now: getting up asks for it
            self.known[key] = r, self._weigh(self.loose.model, more)
        return self.known[key]

    def test(self, jobs, seconds=4.0, rise=False):
        """jobs: (total weight, strength). The exam's test of standing in one world each, without its random weights: 4 s on a floor without grip and on
        one with grip. rise: its test of getting up instead, into the pose of full strength. Per job: did it hold on both, or get up on one of them, because who says
        "it cannot" must be sure; and the average torque of every servo as a share of what it has left."""
        E, W, starts, way, tall = EXAM, [], [], [], []
        for total, s in jobs:
            r, model = self.weigh(total, 1.0 if rise else s)
            U, h = way_up(r, r.home[r.qadr])[0] if rise else r.home[r.qadr][None], self.loose.home.copy()
            h[self.loose.qadr], h[self.loose.fq + 2] = U[0], on_floor(r, U[0])
            k = np.full(self.r.nu, s) if rise else s * self.r.firm
            for mu in (E["slippery"], E["grippy"]) if rise else (E["no_grip"], E["grip"]):
                m = model.__copy__()
                m.actuator_forcerange[:] *= k[:, None]
                m.actuator_gainprm[:, 0] *= k
                m.actuator_biasprm[:, 1] *= k
                m.geom_friction[:, 0] = mu
                hard_floor(m)
                W.append(m), starts.append(self.loose.start_state(h)), way.append(U), tall.append(r.home[r.fq + 2] + r.lift)
        policy = lambda k, qpos, qvel, alive: np.array([U[min(k, len(U) - 1)] for U in way])
        policy.n = len(W)
        M = self.sim.run(None, len(way[0]) * CTRL_DT if rise else seconds, models=W, starts=np.array(starts), policy=policy, path=True, low=-1)
        end = M["path"][:, -1]
        ok = ~M["fell"] & (end[:, 2] >= E["risen" if rise else "held"] * np.array(tall)) & (end[:, 4] > E["level"])
        ok &= M["drag"] < .5                                 # a low trunk that lies on the floor: then the floor carries it, whatever it weighs
        ok = ok.reshape(-1, 2)
        return ok.any(1) if rise else ok.all(1), (M["torque_rms"] * (1 if rise else self.r.firm) / self.r.full).reshape(len(jobs), 2, -1).max(1)

    def limit(self, strength=1.0, near=()):
        """(heaviest total weight that holds, heaviest that is worth a race) at this strength, kg; None if even the bare servos and legs are too much.
        near: weights to look at first. Each round adds a few weights where the answer still lies between two that are far apart."""
        L, seen, tell = LIMITS, {}, lambda todo: sorted({round(max(x, self.bare + 1e-4), 6) for x in todo} - set(seen))
        todo = tell(near) or tell(self.bare * L["step"] ** k for k in range(9))
        between = lambda a, b, n: [a * (b / a) ** (i / (n + 1)) for i in range(1, n + 1)]
        for _ in range(L["rounds"]):
            for total, ok, load in zip(todo, *self.test([(x, strength) for x in todo])):
                seen[total] = bool(ok), float(load.max())
            at = sorted(seen)
            sinks = next((x for x in at if not seen[x][0]), None)
            up = [x for x in at if seen[x][0] and (sinks is None or x < sinks)]
            cool = [x for x in up if seen[x][1] <= L["border"]]
            todo = []
            if not up:                                       # too heavy: look below, down to the bare servos and legs
                if at[0] <= self.bare + 2e-4:
                    return None, None
                todo += [self.bare, *between(self.bare, at[0], 3)]
            elif sinks is None:
                todo += [at[-1] * L["step"] ** k for k in (1, 2, 3)]
            elif sinks / up[-1] > L["fine"]:
                todo += between(up[-1], sinks, 3)
            over = next((x for x in at if cool and x > cool[-1]), None)
            if up and not cool and up[0] > self.bare + 2e-4:
                todo += [self.bare, *between(self.bare, up[0], 2)]
            elif cool and over and over / cool[-1] > L["load_fine"]:
                todo += between(cool[-1], over, 2)
            todo = tell(todo)
            if not todo:
                break
        if not cool:
            return up[-1], None
        if over is None or not seen[over][0]:                # it sinks before the load gets too high
            return up[-1], cool[-1]
        a, b = seen[cool[-1]][1], seen[over][1]
        return up[-1], cool[-1] + (over - cool[-1]) * (L["border"] - a) / (b - a)


def short_list(robot, most=8, threads=None):
    """Which servos to try first, of the many in the table: those that people really use (`seen`; three times for the kind the robot has, because a bus servo needs another
    board) and that hold this robot without overheating while it only stands, at most `most`, from weak to strong. Also the best known one that does not, weaker than all of
    them, to show where the limit is. The page: `shortlist` in engine.js."""
    bus = bool(robot.servos[robot.names[0]].get("bus"))
    names, good, weak = sorted(SERVOS, key=lambda n: (-SERVOS[n]["seen"] * (3 if bool(SERVOS[n].get("bus")) == bus else 1), moves(SERVOS[n]))), [], []
    for n in names:
        if len(good) >= most:
            break
        r = Robot(robot.source, robot.terrain, n)                            # with the weight of these servos
        if isinstance(r.source, dict):
            sc = Scales(r, threads)
            ok, load = sc.test([(r.mass, 1.0)])
            sc.close()
            fine = ok[0] and load[0].max() <= EXAM["hot"]
        else:                                                                # a file without our drawing: the exam's own test
            sim = Sim(with_play(r, r.play, fine=False), threads)
            s = stand(r, sim, r.home[r.qadr], np.random.default_rng(5))
            sim.close()
            fine = min(s["held_no_grip"], s["held_grip"]) >= EXAM["half"] and max(s["load"].values()) <= EXAM["hot"]
        (good if fine else weak).append(n)
    good.sort(key=lambda n: moves(SERVOS[n]))
    below = next((n for n in weak if not good or moves(SERVOS[n]) < moves(SERVOS[good[0]])), None)
    return good, below


def like_posts(out):
    """Its legs stand like posts, so its servos carry next to nothing, however heavy it gets: Sesame is such a robot. Then its limits say nothing about the servos. `posts` in ask.js.
    With the foot right under the hip, as in an Otto, the search for the limit runs off to tons: 50 times its own weight is no work of a servo."""
    m = out["max_kg"]
    return bool(m["race"] and (m["race"] > .95 * m["holds"] or m["holds"] > 50 * out["mass"]) and out["load"] < .05)


def limits_say(r, out, bare, strength=1.0):
    """The answer in plain sentences. holds and race are limits of standing: no sentence may promise a walk. strength: what a weak supply leaves the servos."""
    kg = lambda x: f"{x:.2f} kg" if x < 10 else f"{x:.1f} kg"
    n, m, cm = f"{r.nu} {out['servo']}" if out["servo"] in SERVOS else f"{r.nu} servos ({out['servo']})", out["max_kg"], f"{out['leg'] * 100:.0f} cm"
    n += "" if strength == 1 else f", with {strength:.0%} of their torque,"
    if m["holds"] is None:
        return [f"{n} cannot hold up this robot with {cm} legs, however light its body is: servos and legs alone weigh {kg(bare)}. Shorter legs or stronger servos."]
    first = f"In simulation {n} hold this robot up to {kg(m['holds'])} in all with {cm} legs. Yours, at {kg(r.mass)}, " + dict(
        sinks="is too heavy: its legs give way.", doubtful="stands, but has little left for walking.", race="has enough left to make a race worthwhile.")[out["level"]]
    says = [first]
    if out["posts"]:
        return ["Its legs stand like posts, so its servos carry almost nothing while it stands. That says little about how heavy it may be, and nothing about walking."] + (
            ["It cannot get up by itself: lift it onto its feet, also after every fall."] if out["gets_up"] is False else [])
    if out["gets_up"] is False and out["level"] != "sinks":  # None: on two or three feet it is balance that decides
        says.append("It holds this pose, but it cannot get up by itself: lift it onto its feet, also after every fall.")
    if out["level"] == "doubtful" and out["load"] > EXAM["hot"]:
        says.append(f"Just standing, its hardest-working servo ({out['joint']}) takes {out['load']:.0%} of its strength. More than half makes a servo too hot if it stands for long, in bad cases within a few minutes.")
    if m["race"] is None:
        says.append("Even with an empty body it would have too little left for walking. Shorter legs or stronger servos.")
    elif out["level"] != "race":
        says.append(f"For a race it should weigh {kg(m['race'])} or less, or get shorter legs or stronger servos.")
    return says


def limits(robot, servo_name=None, legs=None, threads=None, progress=None, strength=1.0):
    """How heavy may this robot be on these servos? Only its standing is simulated, nothing learns. robot: a robot.json as a dict, or a Robot made of one.
    legs: leg lengths for the chart, m. progress: called with the answer so far, the point for this robot first. strength: the share of their torque that a weak
    supply leaves the servos (limits_fed works it out); it changes `level`, `load` and `says`, not the limits. The keys: references/limits.md. It never says that a
    robot walks."""
    source = robot.source if isinstance(robot, Robot) else robot
    if not isinstance(source, dict):
        raise Problem("limits needs a robot.json: in a MuJoCo or URDF file it is not clear what is leg, servo or trunk. Use `check` or `walk` for it")
    source = with_servo(source, servo_name or getattr(robot, "servo_name", None)) if servo_name or isinstance(robot, Robot) and robot.servo_name else source
    r = Robot(source)
    if len(r.feet) < 2:
        raise Problem("fewer than two feet reach the floor, so there is nothing that could carry it")
    L, own, kg = LIMITS, leg_length(source), lambda x: None if x is None else round(x, 3)
    sc = Scales(r, threads)
    ok, load = sc.test([(r.mass, strength)])
    holds, race = sc.limit()
    h, q = (holds, race) if strength == 1 else sc.limit(strength)
    k, name = int(load[0].round(4).argmax()), max(r.names, key=lambda n: [r.servos[m]["name"] for m in r.names].count(r.servos[n]["name"]))
    level = "sinks" if not ok[0] or h is None else "race" if q and r.mass <= q else "doubtful"
    s, gets_up = r.servos[name], None
    if len(r.feet) >= 4:                                     # with a tenth to spare: the exam wants nine of ten changed copies to get up
        gets_up = bool(ok[0] and sc.test([(r.mass, .9 * strength)], rise=True)[0][0])
    out = dict(servo=s["name"], basis=s.get("basis", "yours"), mass=kg(r.mass), leg=round(own, 4), level=level, load=round(float(load[0, k]), 3), joint=r.names[k], gets_up=gets_up,
               max_kg=dict(holds=kg(holds), race=kg(race)), copies=[dict(strength=1, holds=kg(holds), race=kg(race))], chart=[])
    out["posts"] = like_posts(out)
    out["says"] = limits_say(r, dict(out, max_kg=dict(holds=kg(h), race=kg(q))), sc.bare, strength)
    here = dict(leg=round(own, 4), holds=kg(holds), race=kg(race), bare=kg(sc.bare))
    tell = lambda: progress and progress(copy.deepcopy(out))
    tell()
    near = lambda h, q, x: [v * x * y for v in (h, q) if v for y in (.85, 1.0, 1.18)]
    for weak in L["copies"][1:]:
        a, b = sc.limit(weak, near(holds, race, weak)) if holds else (None, None)
        out["copies"].append(dict(strength=weak, holds=kg(a), race=kg(b)))
    tell()
    sc.close()
    want = sorted(legs or [own * x for x in L["legs"]])
    for side in ([x for x in want if x > own * 1.001], [x for x in want if x < own * .999][::-1]):
        h, q, last = holds, race, own
        for x in side:                                       # outwards from this robot: the neighbor tells where to look
            other = Scales(Robot(longer_legs(source, x / own)), threads)
            a, b = other.limit(1.0, near(h, q, last / x))
            other.close()
            # the pose changes in steps, so a longer leg can come out a little stronger than a shorter one. Never promise that
            pick = (lambda new, old: None if None in (new, old) else min(new, old)) if x > own else (lambda new, old: max(new or 0, old or 0) or None)
            h, q = pick(a, h), pick(b, q)
            out["chart"].append(dict(leg=round(x, 4), holds=kg(h), race=kg(q), bare=kg(other.bare)))
            last = x
            tell()
    out["chart"] = sorted(out["chart"] + [here] * (not legs or any(abs(x / own - 1) <= .001 for x in want)), key=lambda c: c["leg"])
    tell()
    return out


def quick_power(robot, servo_name=None, threads=None):
    """Amps before any training. Standing is simulated; walking is an estimate from the walks behind QUICK: how hard servos worked there, as a share of their strength."""
    source = robot.source if isinstance(robot, Robot) else robot
    r = robot if isinstance(robot, Robot) and not servo_name else Robot(source, servo_name=servo_name)
    volts = {r.servos[n].get("volts") for n in r.names}
    if r.amps is None or len(volts) != 1 or None in volts:
        return None
    v, stalled, least, most = volts.pop(), float(r.amps.sum()), *np.array([idle_share(r.servos[n]) for n in r.names]).T
    amps = lambda idle, share: float((r.amps * (idle + (1 - idle) * share)).sum())
    sc = Scales(r, threads)
    ok, load = sc.test([(r.mass, 1.0)])
    sc.close()
    few, stand = holding(r, load[0])                         # it only holds: nothing turns. Count with the upper end, as for walking
    walk, peak = ([round(max(amps(i, x), low), 2) for i, x, low in zip((least, most), QUICK[k], (few, stand))] for k in ("walk", "peak"))
    regulator = min(max(peak[1], walk[1] / .7, .55 * stalled), stalled)      # as `need` in power_check: the hardest moment, walking on a BEC that gives 70% of its label, all servos starting at once
    regulator = math.ceil(regulator) if regulator > 2 else math.ceil(regulator * 2) / 2
    notes = [f"An estimate. The shares for walking come from {QUICK['walks']} trained walks of {QUICK['bodies']} robots in simulation; nobody measured a real one."]
    if any(stall_amps(r.servos[n])[1] for n in r.names):
        notes.append("No believable stall current is listed for this servo, so that is an estimate too.")
    if not ok[0]:
        notes.append("It cannot stand on these servos, so the figures for standing and walking mean little.")
    return dict(volts=v, stand=round(stand, 2), stand_range=[round(few, 2), round(stand, 2)], walk=walk, peak=peak, stall=round(stalled, 1), regulator=regulator, cells=cells_for(v), notes=notes)


def for_count(quick, k):
    """quick_power() of a body for k times as many servos. `forCount` in web/ask.js."""
    if not quick or k == 1:
        return quick
    x = lambda v: rnd(v * k)
    walk, peak, stall = [x(v) for v in quick["walk"]], [x(v) for v in quick["peak"]], quick["stall"] * k
    need = min(max(peak[1], walk[1] / .7, .55 * stall), stall)
    return {**quick, "stand": x(quick["stand"]), "stand_range": [x(v) for v in quick["stand_range"]], "walk": walk, "peak": peak, "stall": x(quick["stall"]),
            "regulator": math.ceil(need - 1e-9) if need > 2 else math.ceil(2 * need - 1e-9) / 2}


def holds_at(copies, share, what="holds"):
    """The heaviest total that holds with this share of the strength (what="race": that is worth a race), from the copies of limits(): straight lines between
    them, and below the weakest one down to nothing."""
    at = sorted([(c["strength"], c[what] or 0.0) for c in copies] + [(0.0, 0.0)])
    return float(np.interp(share, *zip(*at)))


def fed_level(out, stand, walk, level=None):
    """The level if so much of the strength is left while it stands, and while it walks. "drops": it stands, and goes down when it walks.
    level: what the simulation says about standing with `stand`, where that was asked; else the limits of the copies tell."""
    carries = lambda share, what="holds": share > 0 and holds_at(out["copies"], share, what) * 1.001 >= out["mass"]
    level = level or ("sinks" if not carries(stand) else "race" if carries(stand, "race") else "doubtful")
    if level != "sinks" and walk < .97 * stand and not carries(walk):
        return "drops"
    return "doubtful" if level == "race" and not carries(walk, "race") else level


def with_supply(out, check):
    """Servos and supply together. out: limits() at the strength that is left while it stands, check: power_check. The lower end of the amps decides, the upper end only warns.
    level: sinks, drops, doubtful or race; alone: the same if the volts did not fall; bad_example and good_example: with a poor and with a very good supply of this name.
    The page does the same sum: `judge` in web/ask.js."""
    # below half of its strength a servo counts as off, because the chip inside stops: hexapods with 18 strong servos on 4 AA went down in the forum too. Half is our choice
    alive = lambda strength: 0.0 if strength < OFF else min(1.0, strength)
    left = lambda x: 0.0 if x["shuts_down"] else alive(x["strength"])                       # a supply that gives up leaves nothing: the servos reset
    level = "sinks" if not left(check["stand"]) else fed_level(out, left(check["stand"]), left(check["walk"]), out["level"])
    level = "drops" if check["peak"]["shuts_down"] and level != "sinks" else "doubtful" if level == "race" and check["verdict"] == "no" else level
    ends, rank = [fed_level(out, *(alive(c[k]["range"]["strength"][i]) for k in ("stand", "walk"))) for c, i in ((check["most"], 0), (check, 1))], ["sinks", "drops", "doubtful", "race"].index
    return dict(level=level, alone=fed_level(out, 1, 1), bad_example=min(level, ends[0], key=rank), good_example=max(level, ends[1], key=rank))


def limits_fed(robot, supply, legs=None, threads=None, progress=None, count=None):
    """limits() on a battery, together with quick_power(). supply: from find_supply. Amps pull the volts down, a servo loses strength with its volts, and the robot
    sinks. Standing asks for few amps and walking for many, so one that stands can still go down. Two keys more than limits(): `power` and `supply`. `max_kg`,
    `copies` and `chart` stay what the servos hold when the volts do not fall. count: how many servos this supply feeds, if there is one for each half of them."""
    r = robot if isinstance(robot, Robot) else Robot(robot)
    power, names = quick_power(r, threads=threads), [r.servos[n]["name"] for n in r.names]
    if not power:
        return dict(limits(r, None, legs, threads, progress), power=None, supply=dict(read=supply["read"], unsure=supply["unsure"], verdict=None))
    s = r.servos[r.names[names.index(max(names, key=names.count))]]
    fed_power = for_count(power, (count or r.nu) / r.nu)
    c = power_check(supply, s, count or r.nu, fed_power)
    out = limits(r, None, legs, threads, progress, min(1.0, c["stand"]["strength"]))
    told = lambda x, k: None if x["shuts_down"] else x["range"][k]           # when it gives up, nobody knows the volts
    moment = lambda x: dict(amps=x["amps"], limit=x["limit"], shuts_down=x["shuts_down"], volts=told(x, "volts"), strength=told(x, "strength"), minutes=told(x, "minutes"))
    fed = with_supply(out, c)
    out.update(level="sinks" if fed["level"] == "drops" else fed["level"], power=power, supply=dict(
        read=supply["read"], kind=supply["source"]["kind"], unsure=c["unsure"], others=[x["read"] for x in supply["others"]], verdict=c["verdict"],
        gives_up=c["why"] if any(c[k]["shuts_down"] for k in ("stand", "walk", "peak")) else None, perhaps=c["why"].startswith("Perhaps enough"), asks=fed_power["walk"], dangers=c["dangers"], fix=c["fix"], **fed,
        stand=moment(c["stand"]), walk=moment(c["walk"]), peak=moment(c["peak"]), most={k: moment(x) for k, x in c["most"].items()}, start_up=moment(c["start_up"]), all_stalled=moment(c["all_stalled"])))
    return out
