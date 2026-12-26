"""Battery and servos together: volts and amps have to fit, then it says how much strength is left, for how long, and what is dangerous.
The servos are not simulated here. under_load and power_check say the same as web/power.js in the browser: when you change one, change the other. The keys of their
answers are explained at the top of that file."""
from __future__ import annotations

import math
import re

import numpy as np

from .basics import amp, digits, rnd, say
from .battery_table import POWER
from .servos import idle_share, stall_amps, strength_at, volts_limit
from .supply import find_supply, supply_asked

# Holding is not lifting: friction in the gears helps. A servo that holds the share x of the most it can lift takes from hold[0] * x to hold[1] * x of its stall current,
# by what others measured, and `rest` without load. The upper end counts: 1 is as if friction did not help at all, and some servos come close to it after they have lifted.
HOLD = dict(pwm=(.3, 1.0), bus=(.15, .7), rest=.01)
PACKS = (.5, 1.0, 1.5, 2.2, 3.3, 5.0, 8.0)      # Ah, common sizes
C_RATE = 15.0               # a small lithium pack gives this many times its capacity in amps for a moment, whatever the label promises
# Volts per cell, while it walks, at which the sketch stops. Below that a rechargeable cell is harmed; the others have little left to give. The usual figures, not measured by us
EMPTY = {"lipo": 3.3, "li-ion": 3.3, "life": 2.8, "nimh": 1.0, "nicd": 1.0, "alkaline": .9, "9v": 6.5}
FUSES = 3, 5, 7.5, 10, 15, 20, 25, 30, 40        # blade fuses that every car shop has
MUCH = 1.2                                      # above the limit by this much is a danger; below it it is outside the data sheet: a warning
REGULATORS = 3, 5, 8, 10, 15, 20, 25, 30, 40, 60                    # amps on the label of converters that shops have


def cells_for(volts):
    """Lithium cells in series: even an empty pack must be above what the regulator needs."""
    return next(c for c in range(2, 20) if 3.3 * c > volts + .7)


def divider(full):
    """Battery volts for each volt at the Arduino's pin, so that a full battery (so many volts) gives less than 3.3 V: safe for every board."""
    return next(k for k in range(2, 30) if full / k < 3.2)


def named_supply(text):
    """What --power named, for whoever has to buy and wire it. None: nothing was named.
    name, way: in words. lithium: it can burn. straight: no regulator between. cells: None for an adapter or a power bank. low: volts at which the sketch stops. full: volts when charged."""
    sup = supply_asked(text)[1]
    if not sup:
        return None
    s, b = sup["source"], sup["between"]
    name, way = sup["read"].split(", ", 1)
    n, each = s["cells"], EMPTY.get(s["kind"])
    return dict(name=name, way=way, kind=s["kind"], size=s["size"], cells=n, each=each, low=round(n * each, 1) if n else 0.0, empty=s["volts"][0], full=s["volts"][1], lithium=s["kind"] in ("lipo", "li-ion", "life"),
                between=b, straight=b["kind"] not in ("buck", "bec", "boost"), sup=sup)


def power_plan(robot, amps, amps_max):
    """What the servos draw while they walk, and what has to feed them. None for a robot with its own motors.
    Nobody agrees what a cheap servo draws just to turn, so currents come as a range; regulator and battery are chosen for its upper end.
    `amps` is motor current. A servo that pushes slowly takes less than that from its supply, so this errs on the safe side."""
    if robot.amps is None:
        return None
    volts = {robot.servos[n].get("volts") for n in robot.names}
    if len(volts) != 1 or None in volts:
        return None
    v = volts.pop()
    stalled = float(robot.amps.sum())
    idle = np.array([idle_share(robot.servos[n]) for n in robot.names]).T @ robot.amps / stalled        # least, most
    mid = idle.mean()
    span = lambda a: [round(float(stalled * (i + (1 - i) * max(0, a / stalled - mid) / (1 - mid))), 2) for i in idle]
    walking, peak = span(amps), span(amps_max)
    top = max(amps_max, peak[1])
    need = min(max(top, walking[1] / .7, .55 * stalled), stalled)      # as quick_power
    need = math.ceil(need) if need > 2 else math.ceil(need * 2) / 2
    cells = cells_for(v)
    from_pack = lambda a: v * a / .85 + 1.5                         # regulator losses, and a small computer
    watts, hardest = from_pack(amps), from_pack(top) / (3.3 * cells)        # the pack gives most amps when nearly empty
    grams = lambda ah: 3.7 * cells * ah / 130 * 1000 + 10           # 130 Wh per kg, and the leads
    packs = [dict(mah=int(round(ah * 1000)), grams=int(round(grams(ah), -1)), minutes=int(round(.8 * 3.7 * cells * ah / watts * 60)),
                  c=round(hardest / ah, 1)) for ah in PACKS if hardest / ah <= C_RATE]
    ten = max(watts / 6 / .8 / (3.7 * cells), hardest / C_RATE)     # Ah for ten minutes that can also give the peak
    return dict(volts=v, walking=round(float(amps), 2), peak=round(float(amps_max), 2), walking_range=walking, peak_range=peak, all_stalled=round(stalled, 1), regulator=need, cells=cells,
                watts=round(watts, 1), battery_peak=round(hardest, 1), packs=packs, ten_minutes=dict(mah=int(round(ten * 1000, -1)), grams=int(round(grams(ten), -1))),
                estimated=any(stall_amps(robot.servos[n])[1] for n in robot.names))


def holding(robot, load):
    """Least and most amps of all servos together while the robot only stands. load: per joint, average torque as a share of its stall torque."""
    hold = np.array([HOLD["bus" if robot.servos[n].get("bus") else "pwm"] for n in robot.names]).T
    return [float((robot.amps * (HOLD["rest"] + h * load)).sum()) for h in hold]


def wire_ohms(awg, meters):
    """There and back."""
    w = POWER["wires"]["awg"].get(str(awg))
    return 2 * meters * w[0] if w else None


def meet(volts, ohms, want, g):
    """A source with fixed volts and a resistance into servos. want: amps; g: amps per volt of all servos when blocked."""
    if volts <= 0:
        return 0, 0
    v = volts - ohms * want
    if want <= g * v:
        return v, want                          # enough for what they ask
    low = volts / (1 + ohms * g)                # the servos push with all they have at these volts
    return low, g * low


def set_to(sup, servo):
    """Volts behind the regulator. Not said: as in the servo table, or a little less where the battery is too low for that."""
    v, s = min(servo["volts"], volts_limit(servo)["volts"]), sup["source"]
    return sup["between"]["volts"] or (v if sup["between"]["kind"] == "boost" or not s["cells"] else min(v, max(s["volts_mid"] - 1.6, .8 * v)))


def solve_supply(sup, servo, count, amps, which, moment, wires):
    """One example of the supply. which: 0 bad and nearly empty, 1 middle, 2 good and full."""
    s, b = sup["source"], sup["between"]
    kind, g = POWER["between"].get(b["kind"]), count * stall_amps(servo)[0] / servo["volts"]
    want = min(amps, g * servo["volts"])
    lead = wires and wire_ohms(wires["awg"], wires["meters"])
    wire = (lead + .01 if lead else POWER["wires"]["usual"]["ohms"][2 - which]) + (POWER["between"]["breadboard"]["ohms"][2 - which] if "breadboard" in (b["kind"], b.get("also")) else 0)
    open_, inner = [s["volts"][0], s["volts_mid"], s["volts"][1]][which], [s["ohms_range"][1], s["ohms"], s["ohms_range"][0]][which]
    own = POWER["supplies"].get(s["kind"])
    cap = math.inf if not own or not s["label"] else s["label"] * own["burst"] if moment else [s["amps_range"][0], s["amps_max"], s["amps_range"][1]][which]
    limit, stops = None, False
    if not kind or not kind.get("efficiency") and b["kind"] != "arduino":                 # straight, or only through wires
        volts, flow = meet(open_, inner + wire, want, g)
        out = flow
        if flow > cap:
            limit = "battery"
            if flow > 1.1 * cap:
                stops, flow, out, volts = True, cap, cap, min(volts, cap / g)
    else:
        put, drop = set_to(sup, servo), kind["drop"][2 - which]
        most = b["amps"] * b["count"] * (kind["burst"] if moment else kind["true"][which]) if b["amps"] else math.inf
        volts, flow = meet(put, wire, want, g)
        if flow > most:
            limit = "regulator"
            if flow > 1.1 * most:
                stops, flow, volts = True, most, min(volts, most / g)
        # the battery side: a converter turns watts into watts, the Arduino's own regulator only burns the rest
        usb, watts = b["kind"] == "arduino" and not s["cells"], (volts + wire * flow) * flow / (kind["efficiency"] or 1)
        root = open_ * open_ - 4 * inner * watts
        out = flow if b["kind"] == "arduino" else (open_ - math.sqrt(root)) / (2 * inner) if root > 0 else math.inf
        level = math.inf if usb else 0 if out == math.inf else open_ - inner * out
        if not usb and b["kind"] != "boost" and level < put + drop or out == math.inf:
            if b["kind"] == "boost":
                flow = open_ * open_ / (4 * inner) * kind["efficiency"] / put
                volts, out, limit, stops = min(volts, flow / g), open_ / (2 * inner), "battery", True
            else:                               # too few volts at the input: the output follows the battery down
                v, i = meet(open_ - drop, inner + wire, want, g)
                if v < volts:
                    if v < .95 * volts:
                        limit = "regulator" if open_ < put + drop else "battery"
                    volts, flow = v, min(flow, i)
                out = min(flow, open_ / (2 * inner))
        if out > cap:
            limit = "battery"
            if out > 1.1 * cap:
                stops, flow = True, flow * cap / out
                volts, out = min(volts, flow / g), cap
    volts = max(0, volts)
    strength = strength_at(servo, volts)
    if not limit and strength < .9:
        limit = "wires" if wire * flow > .1 * servo["volts"] and wire > inner else "battery" if inner * out > .06 * open_ else None
    return dict(volts=volts, strength=strength, amps=flow, out=out, limit=limit, stops=stops, open=open_)


def lasts(s, out, which):
    """Minutes at this many amps out of the battery."""
    c = POWER["cells"].get(s["type"])
    if not c and not (s["kind"] == "powerbank" and s["mah"]) or not out > 0:
        return None
    if not c:
        return s["mah"] * POWER["supplies"]["powerbank"]["yield"] * [.7, 1, 1.1][which] / 1000 / out * 60
    i, spread = out / s["parallel"], [.6, 1, 1.25][which]
    if c.get("ah"):                             # measured: how much is left of the cell at this current
        t = c["ah"]
        above = next((k for k, row in enumerate(t) if row[0] >= i), None)
        k = max(0, min(len(t) - 2, len(t) - 2 if above is None else above - 1))
        a, b = t[k], t[k + 1]
        return min(3, a[1] * (i / a[0]) ** (math.log(b[1] / a[1]) / math.log(b[0] / a[0]))) / i * 60 * spread
    mah = c["mah"] if s["type"] == "li-ion false" else min(s["mah"] or c["mah"], math.inf if c.get("per_ah") else c["true_mah"])
    return .8 * mah / 1000 / i * 60 * (spread if s["mah"] else [.4, 1, 2][which])


def under_load(sup, servo, count, amps, moment=False, wires=None):
    """Volts at the servos when all of them together ask for so many amps, and what share of their strength is left. A motor's current follows its torque, so we
    look for the point where volts and amps fit together. range: a bad and a good example of the same supply; print that, one number is too exact.
    shuts_down: more is asked than it can give. Then nobody knows the volts. moment: for a tenth of a second. wires: dict(awg, meters), one way."""
    s, groups = sup["source"], max(1, count / sup["per"]) if sup["per"] else 1            # every group has its own supply
    bad, mid, good = (solve_supply(sup, servo, count / groups, amps / groups, k, moment, wires) for k in range(3))
    vmax, straight = volts_limit(servo)["volts"], sup["between"]["kind"] in ("straight", "breadboard")
    high = good["volts"] if straight else sup["between"]["volts"] or 0
    over, much = high > 1.03 * vmax, high > MUCH * vmax
    time = [None if mid["stops"] else lasts(s, x["out"], k) for k, x in enumerate((bad, mid, good))]
    short = lambda m: None if m is None else rnd(m, 1) if m < 10 else rnd(m, 0)
    limit, says = "over-voltage" if much else mid["limit"] or ("over-voltage" if over else None), []
    most = bool(s["amps_max"] and mid["out"] > s["amps_max"] * 1.05 and s["cells"])
    if over:
        says.append(f"Up to {say(high)} V reach the servo. {'It is made for' if much else 'Its limit is'} {say(vmax)} V at most.")
    if mid["stops"]:
        says.append(f"They ask for {amp(min(amps, count * stall_amps(servo)[0]))} A. The {'regulator' if limit == 'regulator' else 'supply'} gives about {amp(mid['amps'] * groups)} A, "
                    "then it limits or switches off and the servos reset.")
    elif limit == "regulator":
        says.append("The battery has too few volts for this regulator: it needs about 1.5 V more than it gives." if mid["volts"] < .97 * set_to(sup, servo) else "The regulator works at its limit and gets hot.")
    elif limit == "battery":
        says.append(f"Under this load the battery falls from {say(mid['open'])} to {say(max(0, mid['open'] - s['ohms'] * mid['out']))} V.")
    elif limit == "wires":
        says.append(f"The wires and contacts eat {say(mid['open'] - mid['volts'])} V.")
    if most and not moment:
        says.append(f"{amp(mid['out'] * groups)} A is more than this battery gives for long.")
    if not mid["stops"]:
        says.append(f"About {say(mid['volts'])} V at the servos, {say(100 * mid['strength'], 0)}% of the strength in our table.")
    pair = lambda k: [rnd(min(bad[k], mid[k])), rnd(max(good[k], mid[k]))]
    return dict(volts_at_servo=rnd(mid["volts"]), strength=rnd(mid["strength"]), amps=rnd(mid["amps"] * groups), battery_amps=rnd(mid["out"] * groups),
                limit=limit or ("battery" if most and not moment else None), shuts_down=mid["stops"], minutes=short(time[1]),
                range=dict(volts=pair("volts"), strength=pair("strength"), minutes=None if time[0] is None else [short(min(time)), short(max(time))]), says=says)


def real_robots(servo, count):
    """At most two robots that people built with servos like these, the nearest in number, and what they run on: from power.json. None for bus servos."""
    group = None if servo.get("bus") else "micro" if servo.get("class") in ("9g", "mini") or servo["mass"] < .03 else "standard" if servo["torque"] < 1.3 else "strong"
    near = [r for r in POWER["real"]["robots"] if r["group"] == group and r["n"] <= 2 * count and count <= 2 * r["n"]]
    return sorted(near, key=lambda r: (abs(r["n"] - count), r["servo"] != servo.get("name")))[:2]


def power_check(sup, servo, count, quick=None):
    """Does this supply feed so many servos? quick: from quick_power. verdict: ok, tight, no, danger. fix: what helps, best first; battery safety is always among
    the first two."""
    stall, share = count * stall_amps(servo)[0], POWER["shares"]
    q = quick or dict(stand=share["stand"] * stall, walk=[x * stall for x in share["walk"]], peak=[x * stall for x in share["peak"]])
    high_peak = (q.get("peak") or q["walk"])[1]
    stand, walk = under_load(sup, servo, count, q["stand"]), under_load(sup, servo, count, q["walk"][1])
    start_up, all_stalled, peak = under_load(sup, servo, count, share["start"] * stall, True), under_load(sup, servo, count, math.inf), under_load(sup, servo, count, high_peak, True)
    # Nobody knows the amps of a robot well, so there are two ends. no: too weak even at the lower one. ok: enough at the upper one too. tight: between them
    low = dict(stand=(q.get("stand_range") or [q["stand"]])[0], walk=q["walk"][0], peak=(q.get("peak") or q["walk"])[0])
    least = {k: under_load(sup, servo, count, a, k == "peak") for k, a in low.items()}
    s, b, limit, dangers, fix = sup["source"], sup["between"], volts_limit(servo), [], []
    lithium, regulated, straight = s["kind"] in ("lipo", "li-ion", "life"), b["kind"] in ("buck", "bec", "boost"), b["kind"] in ("straight", "breadboard")
    high, name, sure = s["volts"][1] if straight else b["volts"] or 0, servo.get("name") or "this servo", " (our estimate)" if limit["basis"] == "estimate" else ""
    full, vmax = stand["range"]["volts"][1], limit["volts"]
    # before the robot stands almost nothing flows (5 to 10 mA per servo), and the servos get all volts, from a 9 V block too
    over = high > MUCH * vmax
    a_bit = not over and full > 1.03 * vmax
    if over:
        dangers.append(f"Too many volts: {say(high)} V {'when full' if straight and s['cells'] else 'from the supply' if straight else 'from the regulator'}, and {name} may get {say(vmax)} V at most{sure}. It can burn. Do not connect it like this.")
    in_bread = "breadboard" in (b["kind"], b.get("also"))
    if "arduino" in (b["kind"], b.get("also"), s["kind"]):
        dangers.append(f"Servo current through the Arduino: it gives about {say(POWER['between']['arduino']['amps'])} A, the servos ask for {amp(q['walk'][1])} A and more. "
                       "It resets, and its regulator or the USB port can break.")
    board = POWER["between"]["breadboard"]["amps"]
    if in_bread and q["walk"][1] > board:
        dangers.append(f"A breadboard is good for about {say(board)} A. {amp(q['walk'][1])} A heats its contacts and can melt it.")
    groups = max(1, count / sup["per"]) if sup["per"] else 1
    bears = (1 if s["type"] == "li-ion false" else 1.2) * s["amps_max"] * groups if lithium and s["amps_max"] else math.inf
    warm = walk["battery_amps"] > bears >= least["walk"]["battery_amps"]
    if least["walk"]["battery_amps"] > bears:
        dangers.append(f"Walking pulls {amp(least['walk']['battery_amps'])} A or more out of a battery that is good for about {amp(s['amps_max'] * groups)} A. It gets hot and can swell or burn.")

    down, weak = stand["shuts_down"] or walk["shuts_down"] or peak["shuts_down"], walk["strength"] < .7 or stand["strength"] < .7
    gone = any(x["shuts_down"] for x in least.values())
    fails = gone or least["walk"]["strength"] < .5 or least["stand"]["strength"] < .5           # half: below it a servo counts as off, see with_supply
    unlabeled = not s["cells"] and not s["label"]
    blind = b["amps"] is None and regulated or unlabeled
    at_once = start_up["shuts_down"] or start_up["strength"] < .5
    close = (walk["strength"] < .85 or walk["range"]["strength"][0] < .5 or at_once or a_bit or blind or walk["minutes"] is not None and walk["minutes"] < 5 or walk["limit"] == "battery")
    verdict = "danger" if dangers else "no" if fails else "tight" if down or weak or close else "ok"

    # what helps, best first
    target = min(b["volts"], vmax) if not straight and b["volts"] and not over else min(vmax, servo["volts"] if servo["volts"] >= 6 else 6 if vmax > 6 else 5)
    need, new_pack = max(3, math.ceil(min(max(high_peak, q["walk"][1] / POWER["between"]["bec"]["true"][0], .55 * stall), stall) - 1e-9)), False
    cells = 4 if target > 9 else 3 if target > 6.05 or need > 14 else 2
    reg = f"a BEC or converter that gives {say(target)} V and {need} A for long{' (or two, each for half of the servos, their plus wires not joined)' if need > 10 else ''}"
    meter = " Measure its volts before you connect a servo: new ones can be set to anything."
    lipo = f"a {cells}S LiPo of about {max(1000, math.ceil(need * 1.2 * target / (3.6 * cells) / 10 / .5) * 500)} mAh and {reg}"
    if over and s["kind"] == "9v":
        new_pack = True
        fix.append(f"Do not use a 9 V block for servos: too many volts at rest, far too few amps when they move. Use {lipo}.{meter}")
    elif over and s["amps_max"] and not s["cells"] and s["volts"][1] * s["amps_max"] * .85 < target * high_peak:
        fix.append(f"Use a supply that gives {say(target)} V and {need} A itself.")
    elif over:
        fix.append(f"Put {reg} between {'battery' if s['cells'] else 'supply'} and servos.{meter}")
    if any("Arduino" in d for d in dangers):
        fix.append("Give the servos their own supply. The Arduino shares only ground and signal with them.")
    if in_bread:
        fix.append("Solder thick wires (18 AWG or thicker) or use screw terminals for the servo power. Only signals may go through the breadboard.")
    if not over and (down or weak or walk["limit"] == "battery" or s["kind"] in ("alkaline", "9v")):
        if walk["limit"] == "regulator" and s["cells"] and s["volts_mid"] < (b["volts"] or servo["volts"]) + 1.6 and not walk["shuts_down"]:
            fix.append("Use a battery with one more cell in a row, or a regulator that works with less difference between input and output.")
        elif regulated and "regulator" in (walk["limit"], peak["limit"]):
            fix.append(f"Use {reg}. Count on 40 to 70% of the amps printed on cheap boards.{meter}")
        elif not (s["kind"] == "lipo" and s["cells"] >= cells) or walk["limit"] == "battery":
            new_pack = True
            fix.append(f"Use {lipo}.{meter}")
    if verdict == "tight" and regulated and b["kind"] != "boost" and s["cells"] and s["volts"][0] < (b["volts"] or max(set_to(sup, servo), min(6, vmax))) + 1.5:
        fix.append("One more cell in a row helps: a regulator wants 1.5 to 2 V more at its input than it gives, also when the battery is nearly empty.")
    if s["kind"] == "alkaline" and not over:
        fix.append(f"Quick help: NiMH cells in the same holder. They hold their volts far better, but start at {say(1.4 * s['cells'])} V, not {say(1.6 * s['cells'])}.")
    if blind:
        fix.append(f"Find out how many amps your {'supply' if unlabeled else 'regulator'} gives. You need about {need} A.{meter if regulated and not b['volts'] else ''}")
    if verdict != "ok" and not over and start_up["limit"] and at_once:
        fix.append("Start the servos one after another, 0.1 to 0.2 s apart, and feed the Arduino from its own supply, with ground joined, so that it does not reset.")
    if a_bit:
        fix.append(f"Up to {say(full)} V when full is over the {say(vmax)} V limit of {name}{sure}. It can run hot and fail early. A regulator avoids it.")
    # the page shows two or three lines, and the battery is what can start a fire: always among them, also when it is us who say "use a LiPo"
    if lithium or new_pack or s["type"].endswith(" sub-C"):
        through = not straight or over or new_pack
        amps = high_peak / groups * (target / ((3.75 * cells if new_pack else s["volts_mid"]) * .85) if through else 1)
        fuse, type_ = next((f for f in FUSES if f >= 1.5 * amps), None), "lipo" if new_pack else s["kind"]
        wire = next((g for g in (22, 20, 18, 16, 14, 12) if POWER["wires"]["awg"][str(g)][1] >= max(fuse or math.inf, 1.25 * high_peak / groups)), None)
        kind = {"lipo": "LiPo", "li-ion": "Li-ion", "life": "LiFe"}.get(type_)
        care = ("A LiPo needs care: " if new_pack else "Battery safety: ") + (f"a fuse of about {say(fuse)} A close to its plus side, power wires of {wire} AWG or thicker" if wire
                                                                             else "split the servos into groups, each with its own fuse and thick wires")
        care += f", stop at {'2.8' if type_ == 'life' else '3.3'} V per cell. Charge it only with a {kind} charger, and stay with it." if kind else ". A short circuit can melt its wires."
        fix.insert(1, care + (" Join packs or cells side by side only when they are the same type and equally full." if s["parallel"] > 1 and not new_pack else ""))

    share_, at, who = say(100 * walk["strength"], 0), f"about {say(walk['volts_at_servo'])} V at the servos", "regulator" if "regulator" in (walk["limit"], peak["limit"]) else "supply"
    if over or dangers and b["kind"] != "straight":
        why = dangers[0] + (" It is also too weak when the robot walks." if over and (down or weak) else "")
    elif least["stand"]["shuts_down"]:
        why = f"The {who} gives up when the robot only stands: the servos ask for {amp(low['stand'])} A or more."
    elif gone:
        why = f"The {who} gives up when the robot walks: the servos ask for {amp(low['walk'] if least['walk']['shuts_down'] else low['peak'])} A or more."
    elif verdict == "tight" and down:
        why = f"Perhaps enough: walking takes {amp(q['walk'][0])} to {amp(q['walk'][1])} A, and this {who} gives about {amp((stand if stand['shuts_down'] else walk if walk['shuts_down'] else peak)['amps'])} A."
    elif dangers:
        why = dangers[0]
    elif weak and not walk["limit"]:
        why = f"Too few volts for {name}: it needs {say(servo['volts'])} V for the strength in our table, and walking leaves {at}, {share_}%."
    elif weak and verdict == "tight":
        why = f"Perhaps enough: walking takes {amp(q['walk'][0])} to {amp(q['walk'][1])} A, and at the upper end {at.replace('at the', 'reach the', 1)}."
    elif weak:
        why = f"This supply is too weak: walking leaves {at}, {share_}% of their strength."
    elif verdict == "ok":
        why = f"Enough: {at} while it walks."
    elif blind and walk["strength"] >= .85:
        why = f"Enough if the {'supply' if unlabeled else 'regulator'} gives {need} A. We do not know that."
    elif walk["strength"] < .85:
        why = f"It is tight: walking leaves {at}, {share_}% of their strength."
    elif at_once:
        why = f"Enough to walk, with {at}, but not when all servos start at once."
    elif a_bit:
        why = f"Enough, with {at}, but {say(full)} V when full is more than {name} should get."
    elif walk["minutes"] is not None and walk["minutes"] < 5:
        why = f"Enough, with {at}, but only for about {say(walk['minutes'], 0)} minutes."
    elif s["cells"]:
        why = f"It works with a good and full battery, with {at}. A weak or empty one is not enough."
    else:
        why = f"Just enough, with {at}, if the supply gives what its label says. Many do not."
    if warm and verdict == "tight":            # no danger, because at the lower end the battery bears it; but fire is worth a sentence
        why += f" Walking may pull {amp(walk['battery_amps'])} A out of a battery that is good for about {amp(s['amps_max'] * groups)} A: feel it after a minute, and stop if it gets warm."
    return dict(least, most=dict(stand=stand, walk=walk, peak=peak), start_up=start_up, all_stalled=all_stalled, verdict=verdict, why=why, dangers=dangers, fix=fix, unsure=sup.get("unsure") or [])


def to_buy(s, power, supply=None):
    """One voltage and one current for the shop. A servo's numbers are for 4.8 V, say, and everybody feeds it 6: say what that changes. The page: `regulator` in ask.js."""
    most, amps = volts_limit(s)["volts"], power["regulator"]
    volts = min(most, s["volts"] if s["volts"] >= 6 else 6 if most > 6 else 5)
    advice = next((m for m in (re.search(r"gives ([\d.]+) V and ([\d.]+) A", x) for x in (supply or {}).get("fix", [])) if m), None)
    if advice:
        volts, amps = float(advice[1]), float(advice[2])
    k = volts / s["volts"]
    more = math.floor(20 * (strength_at(s, volts) - 1) + 1e-9) * 5
    return dict(volts=volts, amps=amps, note=f"At {volts:g} V these servos are about {more}% stronger than at {s['volts']:g} V, and stalled they pull up to {power['stall'] * k:.0f} A." if more > 0 else "")


def minutes_of(few, many):
    """How long it walks, from the upper end of the amps to the lower one: [least, most], or None. few, many: the ranges at the lower and at the upper end."""
    return few and [round((many or few)[0]), round(few[1])]


def supplies_for(s, count, power):
    """Supplies of several kinds for these servos, each put through the same check: for whoever has none yet, or wants no LiPo. The dangerous and the too weak ones are left out."""
    if not power or not s.get("volts"):
        return []
    volts, amps = to_buy(s, power)["volts"], next((a for a in (3, 5, 8, 10, 15, 20, 25, 30, 40, 60) if a >= power["regulator"]), None)
    if not amps:
        return []
    mah = lambda cells: max(1000, math.ceil(amps * 1.2 * volts / (3.6 * cells) / 10 / .5) * 500)       # as in power_check
    bec, rows = f"{volts:g} V {amps} A BEC", []
    for text in (f"3S LiPo {mah(3)} mAh 25C, {bec}", f"2S LiPo {mah(2)} mAh 25C, {bec}", f"2S LiPo {mah(2)} mAh 25C", f"3S LiPo {mah(3)} mAh 25C", f"{1.2 * max(4, round(volts / 1.2)):g} V NiMH pack 3300 mAh, sub-C",
                 f"7.2 V NiMH pack 3300 mAh, sub-C, {bec}", f"9.6 V NiMH pack 3300 mAh, sub-C, {bec}", f"3S LiFe {mah(3)} mAh 20C, {bec}", f"three 18650 25R 2500 mAh, {bec}", f"{volts:g} V {amps} A adapter"):
        sup = find_supply(text)
        c = sup and power_check(sup, s, count, power)
        if c and c["verdict"] in ("ok", "tight"):
            m = minutes_of(c["walk"]["range"]["minutes"], c["most"]["walk"]["range"]["minutes"])
            rows.append(dict(supply=text, verdict=c["verdict"], walks=f"{m[0]} to {m[1]} minutes" if m else "on a cable"))
    return sorted(rows, key=lambda x: x["verdict"] != "ok")[:6]


def hangs_on(sup, regulator, least, amps):
    """That a cheap copy of this converter or adapter gives up and a good one does not, and what to take instead. least, amps: what the walk asks for, at the lower end and in the middle."""
    s, b = sup["source"], sup["between"]
    kind, label = (POWER["between"][b["kind"]], b["amps"] * b["count"]) if regulator else (POWER["supplies"][s["kind"]], s["label"])
    size = lambda share: next((x for x in REGULATORS if x * share >= amps), None)
    ways = [(size(POWER["between"]["bec"]["true"][0]), "BEC")] * regulator + [(size(kind["true"][0]), kind["name"])] * (kind["name"] != "BEC")
    return (f"It hangs on the {kind['name']}: walking takes {amp(least)} A or more, and one that is sold as {digits(label)} A gives {amp(kind['true'][0] * label)} to {amp(kind['true'][2] * label)} A for long. "
            "A cheap one switches off, and the servos with it. " + ("Take " + " or ".join(f"{'an' if n == 8 else 'a'} {n} A {what}" for n, what in ways if n) if any(n for n, _ in ways) else "Take a much stronger one") + ", or measure yours while the robot walks.")


def amps_text(r):
    a, b = (f"{x:.1f}" for x in r)
    return f"about {a} A" if a == b else f"{a} to {b} A"
