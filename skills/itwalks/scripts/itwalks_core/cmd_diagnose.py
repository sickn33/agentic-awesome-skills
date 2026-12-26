"""The command `diagnose`: understands how somebody says what is wrong, asks fault_finder.py, and says the answer in plain sentences or as JSON.
It measures nothing and knows only what it is told."""
from __future__ import annotations

import argparse
import re
from pathlib import Path

from .basics import Problem, cm, print_json, say
from .battery import power_check
from .body import leg_length, planted, spread
from .cmd_limits import ask_link, body_asked, too_light
from .fault_finder import ASK, CAUSES, METER, SYMPTOMS, diagnose, moment_in, next_question, rough
from .limits import for_count, limits, quick_power
from .load import load_robot
from .robot import Robot
from .servo_table import SERVOS
from .servos import servo, servo_from_text, stall_amps, volts_limit
from .supply import supply_asked

# What people say, instead of our six names. The first line that fits is the answer, the others are named: what can burn goes first, "one leg shakes" is a matter of that leg
NOT = r"(?:(?:ca|could|does|do|did|will|wo|is|are)n'?t|(?:can|could|does|do|did|will|is|are) ?not)"
SAID = (
    ("hot", r"hot|heat\w*|overheat\w*|warm\w*|smok\w+|burn\w*|melt\w*|fire|flames?|sparks?|smell\w*|swell\w*|swollen|puffy|explod\w+"),
    ("one_leg", r"(?:legs?|feet|foot|knees?|shoulders?|hips?) (?:\w+ ){0,3}?(?:do(?:es)?n'?t|do(?:es)? not|won'?t|will not|hardly|barely) (?:\w+ ){0,2}?(?:lift|raise|bend|follow|come up|go up)(?! (?:it|itself|the (?:body|robot|trunk)|its (?:body|weight)|up)\b)|"
     r"drag(?:s|ging)? (?:its |the |their |a |one |my )?(?:\w+ )?(?:legs?|feet|foot|toes?)|(?:legs?|feet) (?:\w+ ){0,2}?drag\w*|one[ _](?:\w+ ){0,3}(?:leg|servo|knee|hip|foot|joint|side)|one of (?:the|its|my) (?:\w+ )?(?:legs|servos|knees|hips|feet|joints)|single (?:leg|servo)|a (?:leg|servo)|(?:leg|servo) (?:number |no )?\d+|"
     r"(?:front|rear|back|hind|middle|mid|left|right) (?:leg|knee|hip|foot|side)|(?:wrong|other|opposite) (?:direction|way)|limp(?:s|ing)?"),
    ("resets", rf"re-?set\w*|re-?boot\w*|re-?start\w*|brown ?-?out\w*|(?:shut|switch|turn|cut|power)(?:s|es|ing|ting|ning)? (?:\w+ )?(?:off|down|out)|(?:lose|loose)s? (?:the |its |my |all )?(?:servos?|power|connection|signal)|"
     rf"disconnect\w*|crash(?:es|ed)? (?:the )?(?:esp32|arduino|pi|controller|board)|freez\w+|froze|hangs?|drops? out|(?:servos?|legs?|it|everything) (?:just )?(?:stops?|goes dead)|stop(?:s|ped)? (?:responding|working|moving)|"
     rf"{NOT} (?:move|moving|respond\w*|react\w*)|not (?:moving|responding)|nothing (?:moves|happens)|dies?|died|dead"),
    ("sinks", rf"sink\w*|sank|collaps\w+|sag\w*|squat\w*|buckl\w+|give(?:s|ing)? (?:way|out|in)|gave way|{NOT} (?:\w+ ){{0,3}}?(?:stand\w*|get(?:ting)? up|lift\w*|rise|raise\w*|hold\w*|carry\w*|support\w*|push\w*)|"
     r"(?:unable to|fails? to|struggles? to|hardly|barely|too weak to|not (?:able|strong enough) to) (?:\w+ ){0,2}?(?:stand\w*|get up|lift\w*|rise|raise|hold\w*|carry|support\w*|push\w*)|too heavy|weak\w*|not strong enough|"
     r"go(?:es|ing)? down|belly|(?:lies|lays|drops?|down) (?:\w+ ){0,2}?(?:floor|ground)|(?:legs?|knees?) (?:\w+ )?(?:fold|bend|splay|spread|slide)\w*"),
    ("falls", rf"fall(?:s|ing)?|fell|tip(?:s|ping)?|toppl\w+|trip(?:s|ping)?|stumbl\w+|stagger\w*|balanc\w+|unstable|drift\w*|slip\w*|circles?|crooked|sideways|"
     rf"(?:walk|gait)\w* (?:\w+ ){{0,2}}?(?:bad\w*|poor\w*|wrong\w*|wobbl\w+|unsteady|strange\w*|weird\w*|slow\w*)|(?:bad|poor|wobbly|strange|weird) (?:walk|gait)\w*|wobbl\w+ (?:\w+ ){{0,3}}?walk\w*|{NOT} (?:\w+ ){{0,2}}?walk\w*"),
    ("shakes", r"shak\w+|jitter\w*|twitch\w*|trembl\w+|tremors?|vibrat\w+|jerk\w*|wobbl\w+|oscillat\w+|buzz\w*|hum(?:s|ming)?|whin(?:es|ing)|hunt(?:s|ing)|spasm\w*|erratic\w*|random\w*|crazy|by (?:itself|themselves)|glitch\w*|nervous\w*"),
)
# "does not get hot" names no symptom, and "falls when it lifts a leg" is not about one leg
NOT_SAID = (rf"\b(?:{NOT}|no|not|never|without)(?: (?:get(?:s|ting)?|any|really|even|too|very|it|a))* (?:hot|warm|smok\w+|burn\w*|heat\w*|overheat\w*|shak\w+|jitter\w*|twitch\w*|re-?set\w*|re-?boot\w*|fall\w*|sink\w*|collaps\w*|dead)\b|"
            r"\b(?:lift|rais|mov|swing|pick)\w*(?: up)? (?:a|one|any|each) (?:leg|foot)\b")
TRIED = dict(battery="supply", batteries="supply", cells="supply", adapter="supply", power="supply", converter="regulator", buck="regulator", bec="regulator", ubec="regulator", weight="overload", legs="overload", feet="overload", ground="signal", servos="servo",
             calibration="horn", horns="horn", program="code", sketch="code", plugs="cable", cables="cable", controller="brain", breadboard="wires")


def symptom_in(text):
    """What somebody says about a robot that misbehaves -> our names for it, the one to work on first: "collapses" -> ["sinks"], "jitters and gets hot" -> ["hot", "shakes"]."""
    t = re.sub(r"\s+", " ", re.sub(r"[\u2018\u2019`]", "'", str(text)).lower()).strip()
    exact = next((k for k, s in SYMPTOMS.items() if t.replace("-", "_").replace(" ", "_") == k or t == s["label"]), None)
    if exact:
        return [exact]
    t = re.sub(NOT_SAID, " ", t)
    return [k for k, words in SAID if re.search(rf"\b(?:{words})\b", t)]


def yes_no(text):
    """The answer to a question of the fault finder."""
    answer = dict(yes=True, y=True, true=True, no=False, n=False, false=False).get(str(text).strip().lower())
    if answer is None:
        raise argparse.ArgumentTypeError(f"{text!r}: answer yes or no; if nobody can tell, leave it out and use --skip")
    return answer


def fact_named(text):
    """--skip takes a question by its option or by its name: "weight", "--volts-standing", "lifted_ok"."""
    k = text.strip().lstrip("-").replace("-", "_").lower()
    k = dict(power="supply", battery="supply", weight="weight_known", leg="leg_known", feet="leg_known", volts="volts_standing").get(k, k)
    if k not in ASK:
        raise Problem(f"--skip {text!r}: no such question. There are {', '.join(v[3].split()[0][2:] for v in ASK.values())}")
    return k


def tried_named(text):
    """--tried takes a cause by its id or by what somebody bought: "regulator", "bigger buck converter"."""
    words = re.findall(r"[a-z]+", text.lower())
    k = next((TRIED.get(x, x) for x in words if TRIED.get(x, x) in CAUSES), None)
    if not k:
        raise Problem(f"--tried {text!r}: name what was changed: {', '.join(CAUSES)}")
    return k


def diagnose_ask(a):
    """Everything that `diagnose --json` prints, from the arguments of the command. The keys: references/diagnose.md."""
    said = symptom_in(a.symptom)
    if not said:
        raise Problem(f"we do not know the symptom {a.symptom!r}. Take the nearest: " + ", ".join(f"{k} ({s['label']})" for k, s in SYMPTOMS.items()))
    symptom, notes, base, own, s = said[0], [], None, False, None
    for k in ("volts_rest", "volts_standing", "volts_battery"):
        v = getattr(a, k)
        if v is not None and not 0 <= v <= 30:
            raise Problem(f"--{k.replace('_', '-')} is what the multimeter shows, in volts from 0 to 30, got {v:g}")
    if a.count is not None and not 1 <= a.count <= 60:
        raise Problem(f"--count is the number of servos, 1 to 60, got {a.count}")
    power, supply = supply_asked(a.power)
    body = weighed = check = quick = None
    if a.robot:
        base, own = load_robot(a.robot), Path(a.robot).is_file()
        if isinstance(base.source, dict):
            body = body_asked(a, base, own)
        elif a.weight or a.leg or a.feet:
            raise Problem("--weight, --leg and --feet change a robot.json or a built-in body. A MuJoCo or URDF file has its own numbers")
        else:
            notes.append("From a MuJoCo or URDF file we cannot see what is leg, servo or trunk, so the load on the servos was not worked out.")
    elif a.weight or a.leg or a.feet:
        raise Problem("--weight, --leg and --feet say nothing without the body: name the nearest one, such as dog, hexapod or spider12")
    else:
        notes.append("Without a body the load on the servos was not worked out. Name the nearest one, such as dog, hexapod or spider12.")
    # a built-in body has servos of ours. Nobody said that these are the person's, so we count with none
    known, r, feet = bool(a.servo or body and (own or body.built)), None, None
    if known and body:
        r, feet = Robot(planted(body.source)), spread(body.source)
        try:                                     # the servos alone, on a supply that keeps its volts: what the supply does is a cause of its own
            weighed = limits(r, None, [leg_length(body.source)], a.threads)
            weighed["leg"] = round(feet or weighed["leg"] / body.every, 4)
        except Problem as e:
            notes.append(f"The load on the servos was not worked out: {e}.")
        if body.light:
            notes.append(too_light(body.total, body.light))
    elif known and base:                                                    # a MuJoCo or URDF file
        r = load_robot(a.robot, servo_name=servo_from_text(a.servo))
    if r:
        names = [r.servos[n]["name"] for n in r.names]
        s, quick = r.servos[r.names[names.index(max(names, key=names.count))]], quick_power(r, threads=a.threads) if supply and weighed else None
    elif a.servo:
        s = servo(servo_from_text(a.servo))
    joints = base.nu if base else None
    count, blind = a.count or joints, not s and (supply or a.volts_rest is not None or a.volts_standing is not None)
    if blind:
        notes.append("Which servos? Without --servo we could not check whether they get too many volts or too few amps. That is not an all-clear.")
    elif supply and not count:
        raise Problem("how many servos does this supply feed? Give --count, or name the body first")
    elif supply and not (s.get("volts") and stall_amps(s)[0]):
        notes.append("The volts or amps of this servo are not known, so nobody can say what this supply does to it. That is not an all-clear.")
    elif supply:
        check = power_check(supply, s, count, for_count(quick, count / joints) if quick else None)
        if volts_limit(s)["basis"] == "estimate" and not check["dangers"]:
            notes.append(f"We found no safe source for the most volts of {s['name'] if s['name'] in SERVOS else 'this servo'} and count {volts_limit(s)['volts']:g} V. Look it up before you connect anything stronger.")
    if a.count and joints and a.count != joints:
        notes.append(f"Amps and volts are for {a.count} servos, the load is that of this body with {joints}.")
    facts = {k: getattr(a, k) for k in ("volts_rest", "volts_standing", "volts_battery", "lifted_ok", "alone_ok", "swap_follows", "touch_stops", "brain_ok", "at_once")}
    facts.update(servo=s, count=count, supply=supply, weight_known=bool(a.weight or own), leg_known=bool(a.leg or a.feet or own), skip=[fact_named(x) for part in a.skip or () for x in part.split(",") if x.strip()])
    if not body:                                 # without a body these two would change nothing
        facts["skip"] += ["weight_known", "leg_known"]
    v = facts["volts_standing"]
    if v is not None and not s and facts["volts_rest"] is None:              # 4 V is much for one servo and little for another
        facts.update(volts_standing=None, volts_battery=None, skip=facts["skip"] + ["volts_standing"])
        notes.append(f"{say(v)} V under load can be enough or far too few. To judge it we need --servo, or --volts-rest: the volts at the same plug with no load on the legs.")
    P = check and {**check, **check["most"]}
    rows, ask = diagnose(symptom, weighed, P, facts), next_question(symptom, weighed, P, facts)
    for x in rows:
        x["why"] = rough(x["why"], moment_in(x["why"], P))
        if feet:                                 # what counts here is how far out the feet stand, not how long the leg is
            for old, new in ((r" and [\d.]+ cm legs", f" with its feet {cm(feet)} out"), ("The leg length is our guess", "How far out the feet stand is our guess"),
                             ("Weight and leg length are", "Its weight and how far out its feet stand are")):
                x["why"] = re.sub(old, new, x["why"])
            x["fix"] = x["fix"].replace("Shorter legs or", "Feet closer to the body or").replace("At this leg length", "With its feet that far out")
        if weighed and weighed["posts"]:         # its servos hardly work while it stands: no number, and no comfort
            x["why"] = re.sub(r" The hardest working servo .*? is fine\.", " Its legs stand like posts, so the servos carry almost nothing while it stands. That says nothing about walking.", x["why"]).replace(
                " So strength is probably not the reason.", "")
    tried = [tried_named(x) for part in a.tried or () for x in part.split(",") if x.strip()]
    still = [k for k in dict.fromkeys(tried) if any(x["id"] == k and x["weight"] > .71 for x in rows)]           # new cells of the same kind prove nothing where our numbers say that they are too weak
    tried = [k for k in dict.fromkeys(tried) if k not in still]
    names = lambda ids: "; ".join(CAUSES[k]["name"][0].lower() + CAUSES[k]["name"][1:] for k in ids)
    if still:
        notes.append(f"Changed already, but the numbers still speak for it: {names(still)}. If what you named is still the old one, name the new one.")
    if tried:                                    # they changed it, and it still happens: the next ones move up. .26: what speaks against a cause stays below
        for x in rows:
            x["first"] = x["danger"] or x["first"] and x["id"] not in tried
        for x in rows:
            if sum(y["first"] for y in rows) < 3 and x["id"] not in tried and x["weight"] > .26:
                x["first"] = True
        same = "The same low volts can come from here. The test tells them apart."          # said of a cause above it, which may have moved down
        x = next((x for x in rows if x["first"] and not x["danger"] and " V " in x["why"] or x["first"] and x["why"] == same), None)
        if x and x["why"] == same:
            x["why"] = next((y["why"] for y in rows if y["id"] in tried and y["why"] != same), same)
        notes.append(f"Changed already, and it still happens: {names(tried)}. So it is not that alone.")
    strip = lambda x: {k: x[k] for k in ("id", "cause", "why", "test", "fix")}
    dangers, causes = [strip(x) for x in rows if x["danger"]], [strip(x) for x in rows if x["first"] and not x["danger"]]
    if blind and "servo" not in facts["skip"]:                               # not in the order of the page, where a servo is always chosen: too many volts are a danger, and only the servo tells
        ask = dict(fact="servo", ask=ASK["servo"][0], how=ASK["servo"][1])
    if ask:
        ask["option"] = ASK[ask["fact"]][3]
        if ask["fact"] == "leg_known":           # as people measure it, and as `limits` wants it
            ask.update(dict(ask="How far out do its feet stand?", how="Measure along the floor, from a foot to the servo that lifts its leg.", option="--feet METERS") if spread(body.source) else
                       dict(how="Upper plus lower leg, from the servo that lifts it to the foot."))
        if any(ask["how"][:60] in x["test"] for x in causes):
            ask["how"] = "Measure as in the test above."
        ask["skip"] = "--skip " + ask["option"].split()[0][2:]
    before = SYMPTOMS[symptom]["before"] or ("Switch the robot off, and leave it off until the danger below is fixed." if dangers else None)
    if weighed and symptom in ("sinks", "falls", "hot"):
        notes.append(f"Here its feet stand {cm(feet)} out from the servos that lift them; further out they need stronger servos." if feet else
                     "Here its feet stand under the body; further out they need stronger servos.")
    if body and body.built and not a.servo:
        notes.append(f"We took {s['name']}, the servo of the published robot. Yours are others? Give --servo.")
    out = dict(symptom=symptom, label=SYMPTOMS[symptom]["label"], also=said[1:], robot=base.name if base else None, servo=s and s["name"], count=count, before=before, dangers=dangers, causes=causes,
               others=[x["cause"] for x in rows if not x["danger"] and not x["first"]], question=ask)
    if weighed:
        out["limits"] = {k: weighed[k] for k in ("level", "load", "joint", "mass", "leg", "max_kg")}
        if feet:
            out["limits"]["feet"] = out["limits"].pop("leg")
        if weighed["posts"]:                     # then the kilograms say nothing about the servos
            out["limits"].pop("max_kg")
        out["limits"]["ours"] = [what for given, what in ((a.weight, "weight"), (a.feet if feet else a.leg, "feet" if feet else "leg length")) if not given and not own]
    if supply:
        out["supply"] = dict(read=supply["read"], unsure=supply["unsure"], verdict=check and check["verdict"], why=check and rough(check["why"], check["most"]["walk"]))
    out["notes"] = notes + ["We cannot see your robot. Several causes can be true at once, and the test tells them apart."]
    if body and not own and s:
        out["link"] = ask_link(base.name, s, a.weight, a.leg and a.leg * body.every, power, a.feet, a.count != joints and a.count)
    return out


def cmd_diagnose(a):
    out = diagnose_ask(a)
    if a.json:
        print_json(out)
        return 0
    who = " ".join(str(x) for x in (out["count"] and f"{out['count']}x", out["servo"] or out["count"] and "servos of unknown name") if x)
    print(f"{', '.join(x for x in (out['robot'], who, out.get('supply', {}).get('read')) if x) or 'A walking robot'}. {out['label'][0].upper() + out['label'][1:] if out['symptom'] == 'one_leg' else 'It ' + out['label']}." + (
        f" You also named: {'; '.join(SYMPTOMS[k]['label'] for k in out['also'])}. Ask for that by itself." if out["also"] else ""))
    if out["before"]:
        print(f"\nBEFORE ANYTHING ELSE: {out['before']}")
    for x in out["dangers"]:
        print(f"\nDANGER: {x['cause']}\n   Why:  {x['why']}\n   Do:   {x['test']}\n   Fix:  {x['fix']}")
    if out["causes"]:
        print("\nLook here first:" if not out["dangers"] else "\nThen look here:")
    metered, fixes = None, {}
    for i, x in enumerate(out["causes"], 1):     # the same care with the meter and the same advice stand there once
        test, fix = x["test"].replace(METER, f"Multimeter at a servo plug, as in {metered}.") if metered else x["test"], f"As in {fixes[x['fix']]}." if x["fix"] in fixes else x["fix"]
        metered, _ = metered or (i if METER in x["test"] else None), fixes.setdefault(x["fix"], i)
        print(f"\n{i}. {x['cause']}\n   Why:  {x['why']}\n   Test: {test}\n   Fix:  {fix}")
    if out["others"]:
        print("\nLess likely, or nothing speaks for it yet:", *(f" - {t}" for t in out["others"]), sep="\n")
    q = out["question"]
    if q:
        print(f"\nThe one question to ask next: {q['ask']}\n   How: {q['how']}\n   The answer goes into {q['option']}. Nobody can tell: {q['skip']}.")
    print("", *([f"We read the supply as: {out['supply']['read']}. {' '.join(out['supply']['unsure'])}".strip()] if out.get("supply") else []), *out["notes"], sep="\n")
    if "link" in out:
        print(f"The same robot on the page, under \"Built it\": {out['link']}")
    return 0
