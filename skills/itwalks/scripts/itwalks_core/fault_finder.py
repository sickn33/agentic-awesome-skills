"""It is built, and it misbehaves: possible causes for a symptom, the most likely first, each with a safe test, and the one question that would help most.
Possible causes, never a verdict. Says the same as web/diagnose.js in the browser: when you change one, change the other. Its first lines explain limits, power and facts.
The command is in cmd_diagnose.py."""
from __future__ import annotations

import math
import re
import types

from .basics import Problem, first, number, percent, rnd, say, weight_text
from .battery import MUCH
from .servos import volts_limit

SYMPTOMS = {
    "sinks": dict(label="sinks or cannot get up", before=None),
    "shakes": dict(label="shakes or twitches", before=None),
    "resets": dict(label="resets or loses the servos", before=None),
    "hot": dict(label="gets hot, smokes or burns", before="Unplug the battery now. Do not use a servo, wire or battery again that smoked, melted or is swollen. Never charge or press a swollen battery. "
                "Put it outside, away from anything that burns, and take it to battery recycling."),
    "falls": dict(label="walks badly or falls", before=None),
    "one_leg": dict(label="one leg is weaker or wrong", before=None),
}
# Solved cases per symptom (of), and how often each cause was found. A 0 is usual advice that nobody confirmed. The order counts where two causes weigh the same
CONFIRMED = {
    "sinks": dict(of=9, overload=2, wires=2, supply=1, regulator=1, horn=1, servo=1, brain=1),
    "shakes": dict(of=9, supply=2, play=2, signal=2, regulator=1, code=1, brain=1, wires=0, overload=0),
    "resets": dict(of=13, brain=5, supply=3, regulator=1, board=1, arduino=1, servo=1, cable=1, wires=0),
    "hot": dict(of=3, servo=2, polarity=1, overload=0),
    "falls": dict(of=2, overload=1, gait=1, supply=0, regulator=0, wires=0, horn=0),
    "one_leg": dict(of=6, horn=2, type=2, servo=1, code=1),
}
METER = ("Set the multimeter to DC volts, red lead in the V socket, never in the A socket. Push the tips into the back of one servo plug: black on minus, red on plus. "
         "They must not touch each other.")
BOX = "Put a box just under the body to catch it, and stop if anything gets hot."
WAIT = "Only after the danger above is fixed: "
FED_BY = dict(supply="the battery or adapter", regulator="the regulator", wires="the wires")


def fault_look(symptom, limits=None, power=None, facts=None):
    """All that the causes look at, worked out once."""
    f, P = facts or {}, power
    s, sup = f.get("servo") or {}, f.get("supply") or {}
    b, source = sup.get("between") or {}, sup.get("source") or {}
    kind, regulated = b.get("kind"), b.get("kind") in ("buck", "bec", "boost")
    # measured beats computed: a sag of a fifth is a fault, a tenth is a hint
    rest, stand, battery, table = (number(v) for v in (f.get("volts_rest"), f.get("volts_standing"), f.get("volts_battery"), s.get("volts")))
    full = first(rest, table)
    sag = 1 - stand / full if stand is not None and full else None
    try:
        most = volts_limit(s)["volts"]
    except (KeyError, TypeError):
        most = None                              # nobody can say
    seen = max(rest or 0, stand or 0)
    high = dict(volts=seen, max=most, burns=seen > MUCH * most) if most and seen > 1.03 * most else None
    at = P and (P["stand"] if symptom in ("sinks", "hot") else P["start_up"] if symptom == "resets" else P["walk"])
    blind = not b.get("amps") if regulated else bool(source and not source["cells"] and not source.get("label"))       # our estimate then only hopes that the amps are there
    gap = battery - stand if stand is not None and battery is not None else None
    low = stand is not None and table is not None and stand < .8 * table                    # steady, but too few for this servo
    lost_on_the_way = gap is not None and gap >= .4 and not regulated
    volts = 0                                    # how strongly the numbers say that too little arrives at the servos
    if sag is not None:
        volts = 3 if sag >= .2 else 1.5 if sag >= .1 or lost_on_the_way else 1 if low else -2
    elif at:                                     # "tight" because of too many volts is no sign of too few
        volts = (2.5 if P["stand"]["shuts_down"] else 2 if at["shuts_down"] or at["strength"] < .7 else 1 if at["strength"] < .85 else
                 -1 if P["verdict"] == "ok" or not blind and at["strength"] >= .95 and at["range"]["strength"][0] >= .75 else .5)
    # where they get lost: battery steady and plug low means behind the battery
    where = None
    if sag is not None and volts >= 1.5 and gap is not None:
        if regulated:                            # the battery is fine, what comes after it is not
            where = "supply" if battery < .85 * source["volts"][0] else "regulator"
        else:
            where = "supply" if gap < .4 else "wires" if sup else None
    elif volts == 1 and low:
        where = "supply"
    elif sag is None and volts > 0:
        where = dict(battery="supply", regulator="regulator", wires="wires").get(at["limit"])
    # a step-down regulator needs about 2 V more than it gives; two lithium cells for 6 V are too few when they are nearly empty
    thin = bool(regulated and kind != "boost" and source["cells"] and source["volts"][0] < (b.get("volts") or max(6, table or 0)) + 1.5)
    return types.SimpleNamespace(
        symptom=symptom, f=f, L=limits, P=P, at=at, high=high, thin=thin, blind=blind and sag is None, b=b, source=source, rest=rest, stand=stand, battery=battery, table=table, full=full, sag=sag,
        gap=gap, low=low, lost_on_the_way=lost_on_the_way, volts=volts, where=where, fed=sag is not None and volts < 0, name=s.get("name") or "the servos", regulated=regulated, known=bool(sup),
        arduino="arduino" in (kind, source.get("kind"), b.get("also")), bread="breadboard" in (kind, b.get("also")))


def lost(c, place):
    """Evidence for one of the three places where volts get lost."""
    return c.volts if c.volts <= 0 else c.volts - (0 if place == "supply" else .5) if c.where is None else c.volts - 2 * (c.where != place)


def lost_text(c, place):
    if c.blind and place == ("regulator" if c.regulated else "supply") and not (c.at and c.at["shuts_down"]):
        when = "when they all start" if c.symptom == "resets" else "only to stand" if c.symptom in ("sinks", "hot") else "when it walks"
        return f"You did not say how many amps {FED_BY[place].replace(' or adapter', '')} gives." + (f" The servos ask for about {say(c.at['amps'])} A {when}." if c.at else "")
    return f"The numbers point to {FED_BY[c.where]} instead." if c.volts > 0 and c.where and c.where != place else volts_seen(c)


def repair(P):
    """What power_check would change first. When that is a LiPo, its fuse and charger must stand right beside it."""
    fix = P["fix"] if P else []
    care = next((x for x in fix if x.startswith("A LiPo needs care")), None)
    return None if not fix else f"{fix[0]} {care}" if care and "LiPo of about" in fix[0] else fix[0]


def volts_seen(c):
    """What was measured at the servos, else what we computed."""
    if c.stand is not None:
        load, sag = f"You measured {say(c.stand)} V at the servos under load", c.sag or 0
        if sag < .1 and c.lost_on_the_way:
            return f"You measured {say(c.battery)} V at the battery and {say(c.stand)} V at the servos at the same moment. The rest gets lost on the way."
        if sag < .1 and c.low:
            return f"{load}. It hardly falls, but the strength in our table needs {say(c.table)} V."
        if sag >= .1:
            return load + (f" and {say(c.rest)} V without" if c.rest is not None else f"; {c.name} should get about {say(c.full)} V") + ". That is too much loss."
        return f"{load}. That is not too little but too much: {c.name} may get {say(c.high['max'])} V." if c.high else f"{load}, so they do get their volts."
    if not c.at:
        return ""
    when = "when it stands" if c.symptom in ("sinks", "hot") else "when all servos start at once" if c.symptom == "resets" else "when it walks"
    if c.at["shuts_down"]:
        return f"Our estimate: {when}, the servos ask for more amps than this supply gives."
    return f"Our estimate: {when}, about {say(c.at['volts_at_servo'])} V reach the servos, {percent(min(1, c.at['strength']))} of the strength in our table."


def load_seen(c):
    """What `limits` says about the weight, and whose numbers those are."""
    L, f = c.L or {}, c.f
    if not L.get("level"):
        return ""
    ours = [what for k, what in (("weight_known", "weight"), ("leg_known", "leg length")) if f.get(k) is not True]
    guess = " Weight and leg length are our guess, not yours." if len(ours) == 2 else f" The {ours[0]} is our guess, not yours." if ours else ""
    holds, load, mass, leg = (number(v) for v in ((L.get("max_kg") or {}).get("holds"), L.get("load"), L.get("mass"), L.get("leg")))
    size = f"At {weight_text(mass)} and {say(100 * leg, 0)} cm legs" if mass is not None and leg is not None else "At this size"
    if L["level"] == "sinks":
        return f"{size} it is too heavy for {c.name}" + (f": they hold about {weight_text(holds)}" if holds else "") + f".{guess}"
    part = f" The hardest working servo uses {percent(min(1, load))} of its strength only to stand; for a long time about a third is fine." if load and load > 0 else ""
    return f"{size} {c.name} can hold it{', but hardly while walking' if L['level'] == 'doubtful' else ''}.{part}{guess}"


def together(*parts):
    return " ".join(p for p in parts if p)


# every cause: e: what this robot's numbers say, from -2 (against) over 0 (nothing known) to 3 (clearly for), None: impossible for this robot. why, test, fix: texts.
# off: its test is done with the battery unplugged, so it is safe at any time
def overload_e(c):
    level, load = (c.L or {}).get("level"), number((c.L or {}).get("load"))
    e = 0 if not c.L else 2.5 if level == "sinks" else 1 if level == "doubtful" or load is not None and load > .36 else -1
    if c.L and c.f.get("weight_known") is not True:
        e -= math.copysign(.5, e)                # our own guess of the weight proves less
    return e + {True: .5, False: -1.5}.get(c.f.get("lifted_ok"), 0) + c.fed


def overload_fix(c):
    L = c.L or {}
    holds, mass = number((L.get("max_kg") or {}).get("holds")), number(L.get("mass"))
    if L.get("level") == "sinks" and holds is None:
        return "Shorter legs or stronger servos. At this leg length even the bare robot is too heavy for these servos."
    over = holds is not None and mass is not None and mass > holds
    return (f"Take off {weight_text(mass - holds)} or more, or" if over else "First") + (" bring the feet closer to the body or make the legs shorter: half the distance needs half the strength. Only then buy stronger "
                                                                                         "servos, and check that the supply can feed them.")


def told(c, fact, yes="", no=""):
    """One text or number for yes, one for no, nothing if nobody said."""
    v = c.f.get(fact)
    return yes if v is True else no if v is False else type(yes)()


STAYED, MOVED, IN_AIR = "The fault stayed at the leg when you swapped the servo.", "The fault moved along with the servo.", "It is wrong in the air too, so weight is not the reason."
CAUSES = {
    "overload": dict(
        name="Too much weight or too long a lever for the servos", e=overload_e, fix=overload_fix,
        why=lambda c: together(load_seen(c), told(c, "lifted_ok", "It moves well in the air, so it is the weight that stops it.", IN_AIR), volts_seen(c) if c.fed else ""),
        test=lambda c: dict(
            hot="Use only servos that never smoked. Rest the body on a box so that the feet hang free, let it move for 5 minutes and stay with it. Switch off and touch the servos briefly. "
                "Cool in the air but hot on the ground: it is the load.",
            falls="Let it stand still on all legs for one minute, then lift one foot by hand. If the others give way, they are too weak to walk.",
            shakes="Lift the robot off the ground. If the shaking stops in the air and comes back on the ground, the load is too much.",
        ).get(c.symptom, "Move the feet closer to the body, straight under the lifting servos, and try again. If it now stands, the lever was too long. It costs nothing.")),
    "supply": dict(
        name="The battery or adapter cannot give enough amps", e=lambda c: lost(c, "supply"), why=lambda c: lost_text(c, "supply"),
        test=lambda c: f"{METER} Read it with the legs in the air, then while the robot stands. {BOX} If it falls by more than a fifth, measure at the battery too. The battery falls as well: it is too weak or "
                       "empty. No meter: try new cells, or rechargeable ones fully charged in their own charger. Never charge alkaline cells.",
        fix=lambda c: c.volts > 0 and repair(c.P) or "A battery made for high current (a NiMH pack, or a LiPo with a fuse), with volts that fit the servos and its own charger. Alkaline AA cells and 9 V blocks are "
                                                     "too weak for most walking robots."),
    "regulator": dict(
        name="The regulator is too small, or gets too few volts",
        e=lambda c: None if c.known and not c.regulated else max(1.5 if c.thin and c.sag is None else .5 if c.blind else -2, lost(c, "regulator")),
        why=lambda c: (f"Your battery falls to about {say(c.source['volts'][0])} V before it is empty. A regulator needs about 2 V more than it gives, and fails first when the robot pushes. " if c.thin and c.sag is None else "")
        + ("" if c.thin and c.where == "supply" else lost_text(c, "regulator")) or (f"Yours is sold as {say(c.b['amps'])} A. Cheap ones give less for long." if c.regulated and c.b.get("amps") else ""),
        test=lambda c: f"{METER} Read the input and the output of the regulator while the robot stands. {BOX} Input steady but output falls: the regulator is the weak part.",
        fix=lambda c: "regulator" in (c.at and c.at["limit"], c.where) and repair(c.P) or "A regulator for more amps, or one for each half of the legs with the outputs not joined. Its input needs about 2 V more "
                                                                                          "than its output, so perhaps one more cell in a row. Measure its output before you connect a servo."),
    "wires": dict(
        name="Volts get lost in thin wires, plugs or a breadboard", e=lambda c: max(1.5, lost(c, "wires")) if c.bread else lost(c, "wires"),
        why=lambda c: together("Your servo current runs through a breadboard.", volts_seen(c)) if c.bread else lost_text(c, "wires"),
        test=lambda c: f"{METER} Read it while the robot stands, then read the battery at the same moment. {BOX} More than half a volt between the two is lost on the way.",
        fix=lambda c: "Take the servo power off the breadboard. Run short, thick wires (18 AWG or thicker) from the supply to the servo board, soldered or in screw terminals."),
    "brain": dict(                               # low volts at the servos are low volts for a controller that shares them
        name="The controller loses its own power for a moment",
        e=lambda c: 3 if c.f.get("brain_ok") is True else -2 if c.f.get("brain_ok") is False else c.volts - 1.5 * (c.symptom != "resets") if c.volts > 0 else 0,
        why=lambda c: "With its own power it keeps running, so the servos pull its supply down." if c.f.get("brain_ok") is True else volts_seen(c),
        test=lambda c: "Feed only the controller from USB or its own small battery, and take its plus wire off the servo supply. Leave ground joined. If it now keeps running while the servos move, this was it.",
        fix=lambda c: "Give the controller its own regulator or battery, with ground joined to the servos. Start the servos one after another. A 1000 to 2200 uF capacitor at the input of the controller helps with "
                      "short dips. It must be made for at least double the volts there, and plus and minus the right way round, or it bursts."),
    "arduino": dict(
        name="The servos are fed through the Arduino", off=lambda c: True, e=lambda c: 3 if c.arduino else None if c.known else 0,
        why=lambda c: "You said that the servo power goes through the Arduino. It is not made for that and can burn." if c.arduino else "",
        test=lambda c: "Unplug everything and follow the red servo wires. If they end at the 5V pin of the Arduino, this is it.",
        fix=lambda c: "Give the servos their own supply. Only the signal wires and ground go to the Arduino."),
    "signal": dict(
        name="No common ground, or a disturbed signal", off=lambda c: True, e=lambda c: told(c, "lifted_ok", 0, 1) + c.fed - told(c, "touch_stops", 1, 0),
        why=lambda c: together(told(c, "lifted_ok", "", "It also happens in the air, so weight is not the reason."), volts_seen(c) if c.fed else ""),
        test=lambda c: "Switch off and unplug. With the meter on the beep setting, touch minus of the servo supply and GND of the controller. No beep: the ground wire is missing.",
        fix=lambda c: "Join minus of the servo supply and GND of the controller with a wire. Keep signal wires short and away from the thick power wires."),
    "play": dict(
        name="Play in the joint, or a very cheap servo that hunts for its position", e=lambda c: {True: 3, False: -1.5}.get(c.f.get("touch_stops"), .5 * c.fed),
        why=lambda c: "It stops when you hold it lightly. That is typical for play, not for a weak supply." if c.f.get("touch_stops") is True else volts_seen(c) if c.fed else "",
        test=lambda c: "While it shakes, hold the leg lightly with two fingers. If it stops and starts again when you let go, it is play.",
        fix=lambda c: "Tighten the servo and its horn. A thin fibre washer or a rubber band on the joint calms it. If it is only one servo, swap it."),
    "servo": dict(
        name="A servo is damaged or worn out", off=lambda c: c.symptom == "hot", e=lambda c: told(c, "swap_follows", 3, -2) + told(c, "alone_ok", -2, 1.5),
        why=lambda c: told(c, "swap_follows", MOVED, "The fault stayed at its place when you swapped the servo, so the servo is probably fine.")
        or told(c, "alone_ok", "It works well alone, so the servo is probably fine.", "It does not work well even as the only one plugged in."),
        test=lambda c: dict(
            hot="Unplug it and take it off the leg. Turn its arm slowly by hand. If it jams at one place, a gear is broken. Do not plug in a servo that smoked.",
            resets="Rest the body on a box. Unplug one servo at a time and try again. If the resets end without one of them, that servo is bad.",
        ).get(c.symptom, "Switch off and swap two equal servos between two legs. If the fault moves along with the servo, the servo is bad."),
        fix=lambda c: "Put in a new servo of the same type. Before you fasten its arm, let it go to its middle position, and make sure that the leg never pushes against a stop."),
    "horn": dict(
        name="The servo arm sits wrong, or the leg is not calibrated", e=lambda c: told(c, "swap_follows", -1.5, 2.0) + told(c, "lifted_ok", .0, .5),
        why=lambda c: STAYED if c.f.get("swap_follows") is False else told(c, "lifted_ok", "", IN_AIR),
        test=lambda c: "Hold the robot in the air and send all servos to their middle position. Compare left and right. A leg that stands at another angle, or a servo that hums against a stop, has its arm on wrong.",
        fix=lambda c: "Take the arm off that servo, send the servo to its middle, put the arm back on at the angle from the plan, then calibrate. If a servo hums against a stop, switch off at once."),
    "type": dict(
        name="That servo is made for endless turning (a 360 degree servo)", e=lambda c: told(c, "swap_follows", 1, -2), why=lambda c: told(c, "swap_follows", MOVED, STAYED),
        test=lambda c: "Take the leg off that servo and send it to 45, then to 135 degrees. A normal servo stops at both. One that keeps turning is the wrong type.",
        fix=lambda c: "Swap it for the 180 degree version. They look the same, so read the listing."),
    "code": dict(                                # where all servos fail, "works alone" speaks for the amps, not for the program
        name="The program sends that leg something wrong", e=lambda c: (c.symptom == "one_leg") * told(c, "alone_ok", 1, 0) + told(c, "swap_follows", -1.5, .5),
        why=lambda c: told(c, "alone_ok", "The servo works well alone, so look at what it is told when all legs move.") or told(c, "swap_follows", "", STAYED),
        test=lambda c: "Hold the robot in the air and let only this leg move, with nothing else in the program. If it is right alone and wrong with the others, it is the program.",
        fix=lambda c: "Print the angle that is sent to each servo and compare the bad leg with a good one. Look for a wrong pin, a wrong sign or a missing \"else\"."),
    "board": dict(
        name="The servo board is damaged", e=lambda c: told(c, "alone_ok", 0, -1), why=lambda c: "",
        test=lambda c: f"{METER} Is there voltage at the screw terminal of the servo board but none at the servo plugs? Then the board is dead, not the servos.",
        fix=lambda c: "A new servo board. Many small ones are not made for the current of large servos: run thick wires from the supply to the servos, and only the signal through the board."),
    "cable": dict(
        name="A plug or cable is loose or gets pulled", e=lambda c: 0, why=lambda c: "",
        test=lambda c: "Rest the body on a box and switch on. Move one leg at a time and watch the cables. Then wiggle each plug gently. If it resets, you found the place.",
        fix=lambda c: "Take off screen and USB cables before it walks. Give every cable some slack at the joints and fasten the plugs."),
    "polarity": dict(
        name="Plus and minus are swapped, or there is a short circuit", off=lambda c: True, e=lambda c: told(c, "at_once", 3, -2),
        why=lambda c: told(c, "at_once", "It happened the moment the battery was plugged in."),
        test=lambda c: "Leave the battery unplugged. Compare the colours on both halves of the plug: red must meet red. Then, with the meter on the beep setting, touch plus and minus of the robot side. "
                       "A lasting beep means a short circuit.",
        fix=lambda c: "Correct the plug before you connect anything again. Makers do not agree on which side is plus. Put a fuse close to the battery. What smoked has to be replaced."),
    "gait": dict(
        name="The weight is not over the feet that stay on the ground", e=lambda c: dict(race=.5, sinks=-1.5).get((c.L or {}).get("level"), 0) + .5 * (c.volts < 0),
        why=lambda c: f"{load_seen(c)} So strength is probably not the reason." if (c.L or {}).get("level") == "race" else "",
        test=lambda c: "Stop it in the middle of a step, with one foot up, and hold it lightly. If it tips towards the lifted foot, the weight is in the wrong place.",
        fix=lambda c: "Move the body over the other feet before a foot goes up. Take smaller and slower steps, set the feet a little wider, and move the battery to the middle. "
                      "No walk yet? `walk` finds one for this body and gives you its Arduino code."),
}


def fault_dangers(c):
    """What can burn or break, from the numbers of power_check and from the meter. Its own entry, always on top."""
    says = [d for d in (c.P["dangers"] if c.P else []) if not ("Arduino" in d and c.arduino and "arduino" in CONFIRMED[c.symptom])]
    burns = c.high and c.high["burns"]           # what the meter says counts, also when we know nothing about the supply
    if burns and not any("Too many volts" in d for d in says):
        says.insert(0, f"You measured {say(c.high['volts'])} V at the servos, and {c.name} may get {say(c.high['max'])} V at most. It can burn.")
    if not says:
        return []
    volts, fix = "Too many volts" in says[0] or "You measured" in says[0], repair(c.P)
    if burns and not (fix or "").startswith("Put "):
        fix = f"Set the regulator lower, or put one between battery and servos. Measure it before you connect a servo: at most {say(c.high['max'])} V."
    return [dict(id="volts" if volts else "danger", cause="Too many volts for the servos" if volts else "The way it is powered can burn something", why=" ".join(says),
                 test="Unplug the servos first. Then set the multimeter to DC volts and measure plus and minus where the servos get their power." if volts else
                 "Unplug the battery. Look and smell for melted plastic at plugs, breadboard and wires, and for a swollen battery.",
                 fix=fix or "Do not switch it on again before this is changed.", weight=1, danger=True, confirmed=0, of=CONFIRMED[c.symptom]["of"], e=3, off=True)]


def diagnose(symptom, limits=None, power=None, facts=None):
    """Possible causes for a symptom of a built robot, the most likely first: [{id, cause, why, test, fix, weight, first, danger, confirmed, of}]. Show those with `first`,
    at most three. danger: something can burn or break; these stand on top, and every test with the power on waits. weight: only for the order, no probability.
    limits: from limits(), of the servos alone. power: from power_check, with the upper end of the amps: {**check, **check["most"]}. facts: servo, supply, weight_known,
    leg_known, volts_rest, volts_standing, volts_battery, lifted_ok, alone_ok, swap_follows, touch_stops, brain_ok, at_once, skip. Everything but the symptom may be missing."""
    if symptom not in SYMPTOMS:
        raise Problem(f"unknown symptom {symptom!r}. Known: {', '.join(SYMPTOMS)}")
    c, seen = fault_look(symptom, limits, power, facts), {k: n for k, n in CONFIRMED[symptom].items() if k != "of"}
    most, rows = max(seen.values()), []
    for id_, n in seen.items():
        cause = CAUSES[id_]
        e, why = cause["e"](c), cause["why"](c)
        if e is None:
            continue
        danger = e >= 3 and id_ in ("arduino", "polarity")
        if not why:
            why = "None of your numbers speaks for or against it yet."
        elif e <= -1 and "probably fine" not in why and "probably not" not in why:
            why += " That speaks against it."
        # numbers first: half a step of evidence weighs more than all solved cases together
        rows.append(dict(id=id_, cause=cause["name"], why=why, test=cause["test"](c), fix=cause["fix"](c), weight=1 if danger else .9 * min(1, max(0, (e + 2) / 5)) + .08 * n / most,
                         danger=danger, confirmed=n, of=CONFIRMED[symptom]["of"], e=e, off="off" in cause and cause["off"](c)))
    rows.sort(key=lambda x: -x["weight"])
    # battery, regulator and wires share one symptom, low volts. Say it once, then how to tell them apart
    said = set()
    for x in rows:
        if x["e"] > 0 and c.volts > 0 and x["why"] in said:
            x["why"] = "The same low volts can come from here. The test tells them apart."
        said.add(x["why"])
    # advice that nobody confirmed is only shown when a number speaks for it, or when there is little else
    out = fault_dangers(c) + [x for i, x in enumerate(rows) if x["confirmed"] or x["e"] >= 1 or i < 3 and x["e"] >= 0]
    unsafe, shown = any(x["danger"] for x in out), 0
    for x in out:
        e, off = x.pop("e"), x.pop("off")
        x.update(weight=rnd(x["weight"]), first=(x["danger"] or e > -1) and shown < 3)
        shown += x["danger"] or e > -1
        if unsafe and not x["danger"] and not off:                          # a test with the power on must wait while something can burn
            x["test"] = WAIT + x["test"]
    return out


# fact: question, how to find out, needs the robot switched on, option of the command that takes the answer
ASK = {
    "supply": ("What powers the servos, and what sits between battery and servos?", "Read the label of the battery or adapter, and of the regulator if there is one.", False, '--power "WHAT"'),
    "servo": ("Which servos are in the legs?", "The name is on the sticker on the case.", False, "--servo NAME"),
    "volts_standing": ("How many volts reach a servo while the robot stands or tries to?", f"{METER} {BOX}", True, "--volts-standing VOLTS"),
    "weight_known": ("How heavy is the whole robot, with battery?", "Put it on a kitchen scale.", False, "--weight KG"),
    "leg_known": ("How long is a leg?", "Measure from the first joint at the body along the leg to the foot.", False, "--leg METERS"),
    "lifted_ok": ("Does it move as it should when you hold it in the air?", "Hold it by the body, fingers away from the joints.", True, "--lifted-ok yes|no"),
    "touch_stops": ("Does the shaking stop when you hold the leg lightly?", "Two fingers are enough. Do not work against the servo.", True, "--touch-stops yes|no"),
    "brain_ok": ("Does the controller keep running when it has its own power?", "Feed only the controller from USB or a small battery, take its plus wire off the servo supply, leave ground joined.", True,
                 "--brain-ok yes|no"),
    "at_once": ("Did it start the moment you plugged in the battery, or after some minutes?", "Do not plug it in again to find out.", False, "--at-once yes|no"),
    "swap_follows": ("Swap the bad servo with an equal one from another leg. Does the fault move along?", "Switch off before you unplug or swap anything.", True, "--swap-follows yes|no"),
    "alone_ok": ("Does that servo work well when it is the only one plugged in?", "Unplug the others and rest the body on a box.", True, "--alone-ok yes|no"),
}
ASK_FIRST = {
    "sinks": ("servo", "supply", "volts_standing", "weight_known", "leg_known", "lifted_ok"), "shakes": ("supply", "volts_standing", "touch_stops", "lifted_ok", "servo"),
    "resets": ("supply", "brain_ok", "volts_standing", "servo"), "hot": ("at_once", "servo", "supply", "weight_known", "leg_known"),
    "falls": ("servo", "weight_known", "supply", "volts_standing", "leg_known"), "one_leg": ("swap_follows", "alone_ok", "lifted_ok"),
}


def next_question(symptom, limits=None, power=None, facts=None):
    """The one missing fact that would help most: {fact, ask, how}, or None when nothing important is missing or it would need a test that is not safe now."""
    f, unsafe = facts or {}, any(x["danger"] for x in diagnose(symptom, limits, power, facts))
    has = lambda k: f.get(k) is True if k.endswith("_known") else f.get(k) is not None
    fact = next((k for k in ASK_FIRST[symptom] if not has(k) and k not in (f.get("skip") or ()) and not (unsafe and ASK[k][2])), None)
    return fact and dict(fact=fact, ask=ASK[fact][0], how=ASK[fact][1])


def volts_roughly(u):
    """Volts as roughly as we know them, from a bad to a good example of the same supply, in half volts. "" when it gives up, because then nobody knows them. `volts` in web/ask.js."""
    if u["shuts_down"]:
        return ""
    (a, b), v = u["range"]["volts"], u["volts_at_servo"]
    near = lambda x: rnd(2 * x, 0) / 2 if x < 10 else rnd(x, 0)
    hi = near(b)
    lo = min(hi, max(1, near(a)))
    return ("less than 1 V" if b < .95 else f"about {float(f'{v + 1e-9 * (4 * v == int(4 * v)):.1f}'):g} V" if b - a < .4 else f"about {hi:g} V" if lo == hi else f"roughly {lo:g} to {hi:g} V")


def rough(text, u):
    """The same text with the volts as a range: one exact number is more than we know. u: the moment of power_check that it speaks about. `rough` in web/ask.js."""
    v = volts_roughly(u) if u else ""
    return re.sub(r"about ([\d.]+) V (at the servos|reach the servos)(?:, \d+%(?: of (?:their strength|the strength in our table))?)?",
                  lambda m: f"{v} {m[2]}" if v and abs(float(m[1]) - u["volts_at_servo"]) < .06 else m[0], text)


def moment_in(text, power):
    """Which moment of the supply a text of diagnose() speaks about, by the volts it names. `moment` in web/lab.js."""
    m = re.search(r"about ([\d.]+) V reach", text) if power else None
    return next((u for u in (power["stand"], power["walk"], power["start_up"]) if abs(u["volts_at_servo"] - float(m[1])) < .06), None) if m else None
