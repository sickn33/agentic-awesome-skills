"""What the numbers of the exam mean: WALKS, WALKS, WITH PROBLEMS or DOES NOT WALK, why, and what to change. Also the same in the words of the page and of the reports.
Nothing is simulated here."""
from __future__ import annotations

import re

from .basics import few, grams
from .battery import named_supply
from .pose import SIDEWAYS, SIDEWAYS_URDF, kneels, sideways, stand_so
from .rules import EXAM, OFF
from .servo_table import SERVOS
from .servos import BASIS
from .supply import WORDS

INERTIA = "it rests on our rule for the inertia inside a servo, which no maker states: with twice as much, the hottest servo of one robot in our tests went from 27% to 50%"
UNBUILT = "Simulation. Nobody has built this one yet."
TOO_FAST = "Expect less from a real one: next to films of two robots the simulation was 1.5 times too fast (a spider) and 3 to 6 times (an Otto, whose feet never leave the floor); for a third, a Bittle, it fitted. The spread over the changed worlds does not cover this."


def judge(robot, r):
    """A verdict in words, and what to change. The limits and their reasons: EXAM.md."""
    E, bad, warn = EXAM, list(r.get("impossible", [])), list(robot.doubts)
    D, L, theirs = r["disturbed"], r["length"], "not_tested" in r                # a controller of their own: itwalks cannot search for it
    longer = "make its steps slower and softer." if theirs else "search longer."
    v, share = min(r["speed"], D["median_distance"] / E["seconds"]), lambda k, n: k / max(n, 1)
    if r["fell"]:
        bad.append("It falls over even in the ideal world. Widen the stance, lower the body, enlarge the feet, or " + ("slow its steps down." if theirs else "search longer (--walks 60000)."))
    elif r["speed"] < max(E["still"][0], E["still"][1] * L):
        bad.append(f"It stays up but barely moves: {r['speed'] * 100:.1f} cm/s. Give the legs more reach (joint ranges, longer links), stronger servos, or less weight; for a robot with fewer than 4 feet also try --imu."
                   + (f" It went {r['drift']:.2f} m sideways: the exam expects forward to be +x." if r["drift"] > 4 * abs(r["distance_10s"]) + .1 else "")
                   + (" It walks backwards: the exam expects forward to be +x." if r["speed"] < -E["still"][0] else ""))
    elif r["distance_10s"] < r.get("begins", 0):
        ground = str(robot.terrain).partition(":")[0].replace("rough", "rough ground")
        bad.append(f"It never got onto the {ground}, {r['begins']:.2f} m ahead: in 10 s it went {r['distance_10s']:.2f} m. Try lower or flatter ground, longer legs, or a faster walk.")
    elif share(D["calm"], D["worlds"]) < E["half"]:
        bad.append(f"It walks only in the ideal world: with ordinary faults (friction, weight, weak servos, delay, 2 degrees of gear play) it falls by itself in {D['worlds'] - D['calm']} of {D['worlds']} worlds. "
                   "Lower the body, widen the stance, enlarge the feet, or " + longer)
    elif share(D["walked"], D["worlds"]) < E["clean"]:
        alone, nudged = D["worlds"] - D["calm"], D["fell"] - (D["worlds"] - D["calm"])
        why = (f"{alone} fell by themselves, {nudged} after a nudge of {E['nudge']} m/s" if D["fell"] else "in the others it stays up but hardly gets on")
        few = share(D["walked"], D["worlds"]) < E["half"]              # more of them fail than walk: the one on the bench will rather fail too
        dead = (r.get("supply") or {}).get("strength", [1])[0] < OFF and 2 * D["fell"] < D["worlds"] - D["walked"]        # they stand there without power: no other body or gait helps
        (bad if few else warn).append(f"{'It fails more often than it walks' if few else 'Fragile'}: with all faults at once it kept walking in only {D['walked']} of {D['worlds']} changed worlds ({why}). " + ("A stronger supply comes before any change of the body." if dead else "Lower the body, widen the stance, or " + longer))
    if not bad and v < max(E["slow"][0], E["slow"][1] * L):
        (bad if v < max(E["still"][0], E["still"][1] * L) else warn).append(
            f"It only creeps: {max(v, 0) * 100:.1f} cm/s in a typical changed world, less than {'a twentieth' if v < E['still'][1] * L else 'a tenth'} of its length per second or not much more than the play in its gears. Longer steps: more joint range, longer links, less weight.")
    st, limit = r["stand"], E["clean"]
    sinks = cannot_stand(robot, st)
    bad = sinks + bad                                                  # who cannot stand cannot walk: that comes first
    if min(st["held_no_grip"], st["held_grip"]) >= E["half"] and min(st["held_no_grip"], st["held_grip"], st["held_no_grip_weak"], st["held_grip_weak"]) < limit:
        warn.append("It stands with fresh servos, but not when they are warm and the battery is low (70% of their torque). Stronger servos, shorter legs or less weight.")
    up = st["rise"]
    if up and not bad:
        first = "from lying on its trunk" if up["from_floor"] else "from its lowest pose"
        if min(up["slippery"], up["grippy"]) < limit:
            floor = "on any floor" if max(up["slippery"], up["grippy"]) < limit else "on a slippery floor" if up["slippery"] < limit else "on a floor with good grip, where the feet cannot slide"
            warn.append(f"It cannot get up by itself {first} {floor}. Lift it into its pose, also after every fall, or use stronger servos or shorter thighs.")
        elif min(up["slippery_weak"], up["grippy_weak"]) < limit:
            warn.append(f"It gets up {first} only with fresh servos and a full battery, not at 70% of their torque. Stronger servos or less weight.")
    # heat: a third of stall is what makers allow for long
    for load, doing in ((r["load"], "walking"), (st["load"], "just standing")):
        n, x = max(load.items(), key=lambda kv: kv[1])
        many = sum(y > E["warm"] for y in load.values())
        fix = "Run `motors`, shorten the legs, or cut weight." if robot.facts is None else "Stronger servos, shorter legs, or less weight."
        if x > E["hot"]:
            bad += [heat_says(robot, n, x, doing)] * (heat_says(robot, n, x, doing) not in bad)
        elif x > E["warm"]:
            warn.append(f"{many} of {robot.nu} servos will overheat after some minutes: {doing}, {n} averages {x:.0%} of its stall torque (a third is about the most a servo can give for long). {fix}")
    fed = r.get("supply")
    if fed:
        warn, fails = fed["warn"] + warn, fed.get("fails", [])
        if (bad or share(D["walked"], D["worlds"]) < E["clean"]) and fed["strength"][0] < .6 and not fails and not sinks and (bad or not fed.get("only", "").startswith("only if")):       # else `warn` has said it
            (bad if bad else warn).insert(0, f"The battery is too weak for it: {fed['says']}. Try a stronger one before you change the body.")
        bad = fails + bad                                              # it burns the servos, or they do not even start: whatever the walk does
    if bad:
        if not isinstance(robot.source, dict) and sideways(robot):
            bad.insert(0, SIDEWAYS_URDF if str(robot.source).lower().endswith(".urdf") else SIDEWAYS)
        return dict(verdict="DOES NOT WALK", problems=bad + warn)
    s = r.get("stop")
    o = r.get("own_stop")
    if o and share(o["upright"], o["came"]) < limit:
        warn.append(f"It falls when it stops: {o['came'] - o['upright']} of the {o['came']} that were still up at {o['at']:g} s fell when it stopped by its own clock. Slow down before you stop, bring the feet together, or enlarge them.")
    if s is None:                                                   # not tested, and `not_tested` says so
        pass
    elif share(s["upright"], s["worlds"]) < limit:
        when = max(s["fell_when"], key=s["fell_when"].get)
        says = dict(walking="while walking", stopping="when it stops", starting="when it starts again", turning="when it turns")[when]
        warn.append(f"It does not survive stop and go: {s['worlds'] - s['upright']} of {s['worlds']} fell in a walk with a stop in between, most of them {says}. Bring the feet together before stopping, slow the change down, or enlarge the feet.")
    elif share(s["again"], s["upright"]) < limit:
        warn.append(f"After a stop it walked on in only {s['again']} of {s['upright']} worlds.")
    elif s["creep"] > .5 * r["speed"]:
        warn.append(f"It does not stand still when told to: it goes on at {s['creep'] * 100:.0f} cm/s.")
    if s and s["turn_rate"] is not None and s["turn_rate"] < E["turns"] and "not_tested" in r:
        warn.append(f"It does not turn: act() takes `turn`, but with turn = 1 and -1 it turned {max(0, s['turn_rate']):.0f} deg/s.")
    ride = r.get("steering")
    if ride and "rides" in ride and ride["upright"] < limit * ride["rides"]:
        warn.append(f"It may fall when the command changes: {ride['upright']} of {ride['rides']} rides with random commands stayed up. Give one command at a time, or enlarge the feet.")
    b = r.get("bumps")
    if b and share(b["walked"], b["worlds"]) < limit:
        warn.append(f"Flat floors only: on bumps of {b['height'] * 1000:.0f} mm (a cable, the edge of a rug) it kept walking in {b['walked']} of {b['worlds']} worlds. Lift the feet higher or make them round and larger.")
    fp = r["fine_physics"]
    if fp["fell"] or fp["distance"] < .6 * r["distance_10s"]:
        warn.append(f"Finer physics disagrees ({fp['distance']:.2f} m against {r['distance_10s']:.2f} m): this gait leans on simulator error. "
                    + ("Run again with another --seed." if robot.facts is None else "Make its steps slower and softer."))
    into = r.get("sinks_in")
    if into and into["deeper"] > E["sunk"]:
        warn.append(f"Parts go through each other: {' and '.join(into['parts'])} overlap as drawn, so the simulation lets them pass, and while walking they sink {into['deeper'] * 1000:.0f} mm deeper. Draw them apart, or they will jam.")
    if r.get("drawn_into"):
        warn.append(drawn_into_says(r["drawn_into"]) + ".")
    if (r.get("knees") or 0) > E["kneel"]:
        warn.append(f"It walks on its knees: {r['knees']:.0%} of the time that a leg touches the floor, it does so close to its last joint, not at its end. That joint and its servo would scrape along the ground. "
                    + ("It stands on its feet and goes down while it walks: stronger servos, less weight, or another walk." if not kneels(robot)
                       else "Draw the lower legs steeper." if isinstance(robot.source, dict) else stand_so(robot)))
    if r["trunk_drags"] > .05:
        warn.append("The trunk touches the ground while walking. Lift it higher, or bend the knees less.")
    if r["slip"] > .35 * max(r["speed"], .02):
        warn.append(f"The feet slide ({r['slip']:.2f} m/s while touching). Real grip will change the speed. Rubber feet, or a gait that lifts them.")
    needs = r.get("needs")
    if needs and needs["joint_angles"] and any(not s.get("bus") and s["name"] != "from model" for s in robot.servos.values()):
        warn.append("The controller reads joint angles, but this servo has no line that reports them. Use the angles you commanded instead, or a serial-bus servo.")
    p, kg = r.get("power"), r.get("weights")
    got = named_supply(fed["text"]) if fed else None
    # what the battery weighs. A lithium pack for ten minutes, or the cells that were named (about 30 g for an AA, 13 g for an AAA); of anything else we do not know it
    pack = p and (("one for ten minutes", p["ten_minutes"]["grams"]) if not got or got["lithium"] else (got["name"], got["cells"] * (got["sup"]["source"]["parallel"] or 1) * {"AA": 30, "AAA": 13}[got["size"]]) if got["cells"] and got["size"] in ("AA", "AAA") else None)
    if pack and kg and "spare_kg" in r and pack[1] / 1000 > kg["trunk"] + r["spare_kg"]:
        warn.append(f"No weight left for the battery: {pack[0]} weigh{'s' * (not got or got['lithium'])} about {pack[1]} g, but the trunk is declared as {kg['trunk'] * 1000:.0f} g "
                    f"for frame, battery and electronics together, and the robot can carry only {r['spare_kg'] * 1000:.0f} g more. Give the trunk its real weight, or use fewer or smaller servos.")
    return dict(verdict="WALKS, WITH PROBLEMS" if warn else "WALKS", problems=warn)


def exam_rows(r):
    """The exam as (test, result) in words, for the report and the command line."""
    D, st, s, c, up = r["disturbed"], r["stand"], r.get("stop"), r.get("copies"), r["stand"]["rise"]
    pc = lambda x: f"{x:.0%}"
    hot, warm = max(r["load"].items(), key=lambda kv: kv[1]), max(st["load"].items(), key=lambda kv: kv[1])
    rows = [("Ideal world", "falls" if r["fell"] else f"{r['distance_10s']:.2f} m in 10 s; with all faults typically {D['median_distance']:.2f} m"),
            ("All faults at once", f"kept walking in {D['walked']} of {D['worlds']} worlds ({D['worlds'] - D['calm']} fell before the nudge, {D['fell'] - D['worlds'] + D['calm']} after it)"),
            ("Stop, go" + (", turn" if s and s["turn_rate"] is not None else ""), "not tested: act() has no `forward`" if s is None else f"{s['upright']} of {s['worlds']} stayed up"
             + (f", turns {s['turn_rate']:.0f} deg/s" if s["turn_rate"] is not None and not r.get("steering") else ""))]      # else the line about steering says it
    o, fed = r.get("own_stop"), r.get("supply")
    if r.get("heading"):
        rows.append(("Keeps its line", heading_says(r["heading"])))
    if o:
        rows.append(("Stops by itself", f"{o['upright']} of {o['came']} that walked until {o['at']:g} s stayed up"))
    if "supply" in r:
        rows.insert(1, ("Battery", fed["says"] if fed else "counted with full volts: name the battery with --power"))
    if r.get("bumps"):
        rows.append((f"Bumps of {r['bumps']['height'] * 1000:.0f} mm", f"kept walking in {r['bumps']['walked']} of {r['bumps']['worlds']} worlds"))
    rows += [("Holds its pose", f"{pc(min(st['held_grip'], st['held_no_grip']))} of the worlds, {pc(min(st['held_grip_weak'], st['held_no_grip_weak']))} at 70% strength (lower figure of a floor with and without grip)"),
             ("Gets up", "not tested: with fewer than four feet somebody has to set it up" if not up else
              ("" if up["from_floor"] else f"from its lowest pose, {pc(up['from_height'])} of its height (the joints do not fold further): ") + f"slippery floor {pc(up['slippery'])}, grippy {pc(up['grippy'])}; at 70% strength {pc(up['slippery_weak'])}, {pc(up['grippy_weak'])}"),
             ("Hottest servo", f"{hot[0]} at {pc(hot[1])} of stall torque walking; {warm[0]} at {pc(warm[1])} standing" + (f"; its maker allows {pc(r['rated'])} for long" if r.get("rated") else ""))]
    if c:
        rows.append(("With cheap copies", f"(45-60% of the torque counted here) kept walking in {c['walked']} of {c['worlds']} worlds, hottest servo at {pc(c['hottest'])} of what it can really do{' (it would overheat in minutes)' if c['hottest'] > EXAM['hot'] else ''}; "
                     + (f"passes down to {pc(c['works_down_to'])} of it" if c["works_down_to"] else "needs all of it")))
    if r.get("must_lift"):
        rows.append(("Servos must lift", " and ".join(f"{x['grams']} g at {x['arm']} cm ({x['servo']}, counted with {x['counted']} g)" for x in r["must_lift"]) + ": test one first"))
    if r.get("spare_kg") is not None:
        k = r["spare_check"]
        rows.append(("Can carry", (f"{'more than ' if r['spare_kg_more'] else ''}{r['spare_kg']:.2f} kg on the trunk ({k['walked']} of {k['worlds']} worlds with all faults)" if r["spare_kg"] else "nothing more")))
    return rows


def heading_says(h):
    """`headings` in words. The page: `headingSays` in engine.js."""
    a, m, b = (int(f"{h[k]:.0f}") for k in ("low", "median", "high"))
    side = lambda v: "left" if v > 0 else "right"
    says = f"typically turns {abs(m)} degree{'s' * (abs(m) != 1)} to the {side(m)} in 10 s" if m else "typically goes straight on for 10 s"
    if a * b < 0:
        return says + f"; in 8 of 10 worlds between {-a} to the right and {b} to the left"
    return says + (f"; in 8 of 10 worlds {' to '.join(str(v) for v in sorted((abs(a), abs(b))))} to the {side(a + b)}" if a or b else "")


def drawn_into_says(found):
    x = found[0]
    return (f"{x['parts'][0]} and {x['parts'][1]} are {x['depth'] * 1000:.0f} mm inside each other {'as it stands' if x['standing'] else 'while it walks'}"
            + (f", and {len(found) - 1} more pair{'s' if len(found) > 2 else ''} of parts" if len(found) > 1 else "") + ". Move them apart before you print")


def lift_says(rows, more=False):
    """The test that turns the greatest unknown into five minutes with a kitchen scale; who has done it for a servo reads what his lifts. more: also what we count, and what others found."""
    if not rows:
        return ""
    one = lambda x: f"at least {x['grams']} g at {x['arm']} cm" + (f" on {x['volts']:g} V" if x.get("volts") else "")
    says = "Needs " + (f"servos that lift {one(rows[0])}" if len(rows) == 1 else " and ".join(f"{x['servo']} that lift {one(x)}" for x in rows))
    done, todo = [x for x in rows if x.get("tested")], [x for x in rows if not x.get("tested")]
    says += "".join(f"; the {x['servo'] if len(rows) > 1 else 'one'} you tested lifts {x['counted']} g" for x in done)
    says += "." if not todo else ": test one first." if len(rows) == 1 else ": test one of each first." if not done else f". Test one {' and one '.join(x['servo'] for x in todo)} too."
    for x in todo * more:
        s = SERVOS.get(x["servo"], {})
        T = [5 * round(t / 9.81 / x["arm"] * 2e4) for t, _ in s.get("tests", [])]
        says += f" We count {x['counted']} g for {'this servo' if x['servo'] in ('custom', 'My servo') else 'the ' + x['servo']}" + (f"; tests{' of a similar one' * (s['basis'] == 'similar')} gave {T[0]} to {T[-1]} g." if T else f" ({BASIS[s['basis']]})." if s and s["basis"] != "measured" else ".")
    return says


def cannot_stand(robot, st):
    """Why no gait helps this body, from the standing test (`stand`): it sinks, or it cooks its servos while it does nothing. Empty if it stands."""
    E, (n, x) = EXAM, max(st["load"].items(), key=lambda kv: kv[1])
    if min(st["held_no_grip"], st["held_grip"]) < E["half"]:
        where = "It cannot hold itself up" if st["held_grip"] < E["half"] else "It stands only because its feet push sideways against the floor; on a smooth floor it sinks"
        return [f"{where}: the servos are too weak for the standing pose, even at full strength. Stronger servos, shorter legs, feet closer under the hips, or less weight."]
    return [heat_says(robot, n, x, "just standing")] if x > E["hot"] else []


def heat_says(robot, n, x, doing):
    fix = "Run `motors`, shorten the legs, or cut weight." if robot.facts is None else "Stronger servos, shorter legs, or less weight."
    return f"It cooks its servos: {doing}, {n} averages {x:.0%} of its stall torque. At more than half a servo overheats within a few minutes or less, so this is a stunt, not a walk. {fix}"


def carry_says(r):
    """How much more it can carry, for the screen: it decides which battery fits."""
    k = r["spare_check"]
    return (f"{'more than ' if r['spare_kg_more'] else ''}{grams(r['spare_kg'])} more on the trunk ({k['walked']} of {k['worlds']} worlds with all faults). A battery heavier than the one in the drawing comes out of that" if r["spare_kg"] else
            f"nothing more. With {grams(.1 * r['mass'])} on top it no longer walks well or a servo gets too hot, so weigh battery and boards before you choose them")


def worth_a_look(r):
    """What no rule judges and a builder should look at on the page before he prints: feet that hardly lift, a trunk that leans. See `how_it_walks`."""
    x, out = r.get("walk_looks") or {}, []
    if r.get("fell"):
        return out
    low = [n for n, v in (x.get("lifts") or {}).items() if v < EXAM["low"]]
    if low:
        out.append(f"{'No foot rises' if len(low) == len(x['lifts']) else f'{few(low, 4)} hardly rise' + 's' * (len(low) == 1)}{' more than' if len(low) == len(x['lifts']) else ':'} {1000 * max(0, max(x['lifts'][n] for n in low)):.0f} mm. In the simulation such feet slide on; on a carpet, a joint between tiles or with sticky soles they can catch, "
                   "and with feet that shuffle the simulation was furthest from a real robot.")
    lean = x.get("lean") or dict(forward=0, left=0)
    ways = [(abs(lean["forward"]), "forward (nose down)" if lean["forward"] > 0 else "backward (nose up)"), (abs(lean["left"]), "to the " + ("left" if lean["left"] > 0 else "right"))]
    if max(ways)[0] >= EXAM["lean"]:
        out.append(f"It leans {max(ways)[0]:.0f} degrees {max(ways)[1]} while it walks, compared with how it stands. The servos at that end carry more, and what lies on its back can slide off.")
    return out


def verdict_line(res):
    """The verdict, and with a supply that may leave less than half of the strength what it hangs on. The verdict itself stays one of three."""
    only = (res.get("supply") or {}).get("only")
    return res["verdict"] + (f", {only}" if only and res["verdict"] != "DOES NOT WALK" else "")


def headline(res):
    """The verdict and what it stands on, in one line."""
    D, hot = res["disturbed"], max(res["load"].items(), key=lambda kv: kv[1])
    far, typical = res["distance_10s"], typically(res)
    return (f"{verdict_line(res)}: " + ("falls even in the ideal world" if res["fell"] else f"{far:.2f} m in 10 s" + (f" (typically {typical} with all faults)" if typical else ""))
            + f", {D['walked']} of {D['worlds']} changed worlds, hottest servo {hot[0]} at {hot[1]:.0%}")


def in_words(res):
    """The verdict as one tells it to somebody at the table. -> (tone, one line, one line below)"""
    D, todo, only = res["disturbed"], res.get("problems", []), (res.get("supply") or {}).get("only")
    if res["verdict"] == "DOES NOT WALK":
        why = re.split(r"(?<=[^0-9A-Z][a-z0-9)])\. |; ", todo[0])[0].rstrip(".") + "." if todo else ""
        return "bad", "It does not walk yet.", why if len(why) <= 230 else why[:226].rsplit(" ", 1)[0] + " ..."
    lost = D["worlds"] - D["walked"]
    kept = "Slippery floors, weak servos and a nudge " + ("did not stop it." if not lost else "rarely stop it." if D["walked"] >= EXAM["clean"] * D["worlds"] else f"stop it in {lost} of {D['worlds']} worlds.")
    if res["verdict"] == "WALKS":
        return "good", f"It walks, but {only}." if only else "It walks.", kept
    n = len(todo)
    many = "one thing" if n == 1 else f"{next((k for k in WORDS if WORDS[k] == n and k != 'dual'), n)} things"
    return "warn", f"It walks, with {many} to look at" + (f", and {only}" if only else "") + ".", kept


def typically(res):
    """The metres of the middle changed world, if they are not those of the ideal one: verdict and page name both, and say which is which."""
    far, typical = res["distance_10s"], res["disturbed"]["median_distance"]
    return f"{typical:.2f} m" if not res.get("fell") and abs(typical - far) > max(.05 * abs(far), .005) else ""


def how_weak(res):
    """The strength of the servos in the changed worlds, in words."""
    low, high = (.77 * res["supply"]["strength"][0], res["supply"]["strength"][1]) if res.get("supply") else EXAM["strength"]        # as in `worlds`
    return f"{low:.0%} to {high:.0%}"


def figures(res):
    """The four figures of the sheet: [value, what it is, how it looks]."""
    D, up = res["disturbed"], res.get("supply")
    n, x = max(res["load"].items(), key=lambda kv: kv[1])
    typical = typically(res)
    out = [[f"{res['distance_10s']:.2f} m", f"in 10 s; with faults {typical}" if typical else "in 10 seconds", ""],
           [f"{D['walked']} of {D['worlds']}", "changed worlds", "hot" if D["walked"] < EXAM["half"] * D["worlds"] else ""],
           [f"{x:.0%}", f"hottest servo, {n}", "hot" if x > EXAM["warm"] else ""]]
    if up:
        lo, hi = (f"{v:.1f}" for v in up["volts"])
        out.append([f"{lo} V" if lo == hi else f"{lo} to {hi} V", ("from " if lo == hi else "bad to good ") + up["text"] + (f", at {up['amps']:.1f} A" if up.get("amps") else ""), "hot" if up.get("strength") and up["strength"][0] < .6 else ""])
    else:
        out.append(["Full volts", "no battery named", "mild"])
    return out


def unbuilt(robot):
    """What stands under every page and film. Somebody's file may be a robot that he has on his table, and a drawing of a robot that exists says so: "about": "Our drawing of ..."."""
    if not isinstance(robot.source, dict):
        return "Simulation. Nothing here was measured on a real robot."
    return "Simulation. This walk has not been tried on a real robot." if str(robot.source.get("about", "")).lower().startswith("our drawing of") else UNBUILT
