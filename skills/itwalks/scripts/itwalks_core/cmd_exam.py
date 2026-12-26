"""The commands `exam`, `motors` and `race`: they ask the other parts in order, write the files and say what came out.
The tests of the exam are in exam.py, the verdict is in verdict.py."""
from __future__ import annotations

import json
from pathlib import Path

import mujoco
import numpy as np

from .basics import Problem
from .controllers import Outside
from .exam import evaluate, spare_weight
from .files import PAGE, beside, not_over, one_file
from .foreign import size_says, weighed
from .gait import read_gait, steer_text
from .ground import ground_geoms
from .learn import practise
from .limits import short_list
from .load import call_it, cannot_read, load_robot
from .nearest import instead, nearest_says
from .page import leave_page, live, scene_robot, write_viewer
from .pose import stand_so
from .robot import Robot
from .servo_table import SERVOS
from .servos import moves, own_strength, servo, servo_asked, servo_list
from .supply import supply_asked
from .urdf import urdf_speeds
from .verdict import INERTIA, exam_rows, headline, judge, lift_says, worth_a_look
from .wiring import wired


def replaced(r):
    """What the exam did not take from somebody else's file, in words."""
    m, out = r.facts["probe"], []
    i = [m.joint(n).id for n in r.names]
    drive = {m.actuator_trnid[a, 0]: a for a in range(m.nu) if m.actuator_trntype[a] == mujoco.mjtTrn.mjTRN_JOINT}

    def limit(j):
        """N*m that the file allows: at its motor, or at the joint, as a URDF does with `effort`."""
        if j in drive and m.actuator_forcelimited[drive[j]]:
            return float(np.abs(m.actuator_forcerange[drive[j]]).max() * abs(m.actuator_gear[drive[j], 0]))
        return float(np.abs(m.jnt_actfrcrange[j]).max()) if m.jnt_actfrclimited[j] else None
    had = [limit(j) for j in i]
    span = lambda v, u: f"{min(v):.3g} {u}" if max(v) - min(v) < .01 * max(v) else f"{min(v):.3g} to {max(v):.3g} {u}"
    if r.servo_name:
        damp = [m.dof_damping[m.jnt_dofadr[j]] for j in i]
        fast = [h / d for h, d in zip(had, damp) if h and d > 0]
        if Path(r.source).suffix.lower() == ".urdf":
            fast = [v for v in map(urdf_speeds(r.source).get, r.names) if v]
        out.append(f"servo: stall torque {span(r.stall, 'N*m')} (the file: {span(had, 'N*m') if None not in had else 'no limit on some or all joints'}), "
                   f"no-load speed {span(r.speed, 'rad/s')} (the file: {span(fast, 'rad/s') if len(fast) == len(i) else 'not limited everywhere'}); full torque at 8 degrees of error, gear friction 2% of stall")
        geared_ = {s["name"]: s["gear"] for s in r.servos.values() if s.get("gear")}
        out += [f"gear: {n} has {k:g} times the torque of the servo less {1 - e:.0%} loss, and 1/{k:g} of its speed" for n, (k, e) in geared_.items()]
        out += [x for x in r.notes if "borrowed" in x]
    else:
        out.append(f"kept: the file's torque limits, {span(r.stall, 'N*m')}, and top speeds, {span(r.speed, 'rad/s')} (20 where the file has none). Nobody checked that such a motor exists")
    if r.stands:
        out.append("standing pose, from --stand, in degrees: " + ", ".join(f"{n} {v:g}" for n, v in r.pose.items()))
    out += ["floor, friction (0.5 to 1.2 instead of the file's), contact softness, time step (5 ms and 1 ms)",
            "sensors: tilt and rates get noise, commands come up to 40 ms late, position and speed over the floor are hidden from the controller",
            "kept: which of its own parts can touch each other, as the file says"]
    return out + r.facts["notes"]


def cmd_exam(a):
    """Anybody's robot and controller, examined by a test they did not write."""
    if Path(a.controller).suffix != ".json" and not a.trust:
        raise Problem(f"{a.controller} is a program. exam runs it with the rights that you have, without a sandbox. Read it first. If you wrote it, or the person says yes to it, add --trust. "
                      "The gait.json of a walk needs no trust: it holds only numbers")
    own = Path(a.robot).suffix == ".json" or not Path(a.robot).is_file()
    if not own and not a.servo and not a.servos and not a.keep_servo:
        raise Problem(f"which servo will drive it? --servo {{{', '.join(SERVOS)}}}, --servo \"20 kg cm, 11.1 rad/s, 68 g\" for another one, --servos FILE.json for one per joint, or --keep-servo to believe the torques in the file")
    if (a.servo or a.servos) and a.keep_servo:
        raise Problem("--servo and --keep-servo exclude each other")
    asked = servo_asked(a)
    if a.power:
        supply_asked(a.power)                        # before anything is computed
    if a.out:
        if Path(a.out).suffix != ".json":
            beside("viewer.html")
            not_over(Path(a.out), "exam", PAGE)
        else:
            one_file(a.out, "exam")
    if own:
        r = load_robot(a.robot, "flat", asked, stand=a.stand, wiring=a.wiring, weigh=a.weigh and a.weigh / 1000)
    else:
        try:
            r = Robot(a.robot, "flat", asked, foreign=True, stand=a.stand, weigh=a.weigh and a.weigh / 1000)
        except (ValueError, KeyError) as e:
            raise cannot_read(a.robot, e)
        if a.wiring:
            wired(r, a.wiring)
    call_it(r, a.robot)
    weighed(r)
    if len(r.feet) < 2:
        raise Problem("fewer than two feet reach the floor in the standing pose" + ("" if own else " (--stand, else the key `home`, else all joints at 0). " + stand_so(r)))
    if Path(a.controller).suffix == ".json":
        walker = read_gait(a.controller, r)
    else:
        walker = Outside(a.controller, r)
    res = {} if own else dict(replaced=replaced(r))
    if a.servo and not own:
        k, v = float(r.stall[0]), float(r.speed[0])
        res["own_file"] = (f"To put {asked if isinstance(asked, str) else asked['name']} into your own MuJoCo file: forcerange=\"-{k:.3g} {k:.3g}\" on each actuator (gear 1), and damping=\"{k / v:.3g}\" on "
                           f"each of its joints. The damping makes the torque fall to zero at {v:.3g} rad/s, as in a real motor.")
    out, states = evaluate(r, walker, a.threads, supply=a.power)
    fall = out.pop("_fall")
    res = dict(verdict=out.pop("verdict"), problems=out.pop("problems"), robot=r.name, servos=servo_list(r), exam_version=3, **res, **({"weighed": r.weighed} if r.weighed else {}), **out)
    res["nearest"] = instead(r, a.power, a.threads, res)
    res["headline"], files, folder = headline(res), {}, a.out and Path(a.out).suffix != ".json"
    if folder:
        out_ = Path(a.out)
        out_.mkdir(parents=True, exist_ok=True)
        files = {k: str(v) for k, v in leave_page(out_, r, states, res, fall=fall, live=live(r, walker) if isinstance(walker, dict) else None).items() if v}
        files["numbers"] = str(out_ / "result.json")
        res["files"] = files
    if a.out:
        Path(files["numbers"] if folder else a.out).write_text(json.dumps(res, indent=1), encoding="utf-8")
    if a.json:
        print(json.dumps(res, indent=1))
        return 0 if res["verdict"] == "WALKS" else 1
    print(res["headline"])
    print("Battery: " + (res["supply"]["says"] if res["supply"] else "counted with full volts: name the battery with --power"))
    if r.weighed:
        print(r.weighed)
    for x in own_strength(r):
        print("Servo: " + x)
    if size_says(r):
        print(size_says(r))
    if res.get("not_tested"):
        print("Not tested: " + ", ".join(res["not_tested"]) + ("" if "stopping on command" not in res["not_tested"] else f" (act() has no `forward`{', it keeps its own clock' if walker.over or walker.lead else ''})"))
    needs = lift_says(res.get("must_lift"), more=True)
    if needs:
        print(needs)
    for x in res["problems"]:
        print(" -", x)
    for x in worth_a_look(res):
        print("Look at it:", x)
    if res["nearest"]:
        print("\n".join(nearest_says(res["nearest"], a)))
    for what, k in (("Open this for the person", "page"), ("To send to a friend", "video"), ("All numbers", "numbers")):
        if files.get(k):
            print(f"{what}: {files[k]}")
    print(f"\n{r.name}: {r.nu} joints ({res['servos']}), {r.mass:.2f} kg, {len(r.feet)} feet, speed {res['speed']:.2f} m/s\n")
    for x, y in exam_rows(res):
        if x != "Battery":
            print(f"  {x:<20}{y}" + (f"; an estimate, {INERTIA}" if x == "Hottest servo" else ""))
    if "steering" in res:
        print(f"  {'Steers':<20}{steer_text(res)}")
    if "needs" in res:
        need = [t for k, t in (("motion_sensor", "a motion sensor"), ("joint_angles", "joint angles")) if res["needs"][k]]
        print(f"  {'Controller reads':<20}{' and '.join(need) or 'only the clock'}")
    if fall:
        print(f"  {'A typical failure':<20}{'falls after' if fall['fell'] else 'hardly gets on, for'} {fall['seconds']:.1f} s")
    if res["supply"] and res["supply"]["unsure"]:
        print(f"  {'Battery, assumed':<20}{' '.join(res['supply']['unsure'])}")
    if res.get("own_file"):
        print(f"\n{res['own_file']}")
    if res.get("replaced"):
        print("\nReplaced in your files, so that every robot meets the same physics:")
        for x in res["replaced"]:
            print(" -", x)
    return 0 if res["verdict"] == "WALKS" else 1


def cmd_motors(a):
    base = load_robot(a.robot, a.terrain)
    weighed(base)
    out, below = one_file(a.out or f"{base.name}-motors.json", "motors"), None
    if a.servos:
        names = list(SERVOS) if a.servos.lower() == "all" else [servo(n.strip())["name"] for n in a.servos.split(",") if n.strip()]
        if any(n not in SERVOS for n in names):
            raise Problem("--servos takes names from the table, like \"SG90,MG90S\", or all")
        print(f"{base.name}: trying {len(names)} servo{'s' * (len(names) > 1)} in every joint", flush=True)
    else:
        print(f"{base.name}: {len(SERVOS)} servos in the table. Which of the ones that people use can hold it?", flush=True)
        names, below = short_list(base, threads=a.threads)
        if not names:
            raise Problem("no servo in the table can hold this robot without overheating. Shorter legs, less weight, or more legs")
        print(f"Trying {len(names)}: {', '.join(names)}." + (f" {below} cannot hold it." if below else "") + " Others: --servos \"NAME,NAME\" or --servos all.", flush=True)
    if not isinstance(base.source, dict):
        print(" - The weight stays as in the file for every servo: here a heavier or lighter one changes only strength and speed. Correct the masses before you buy.")
    imu = a.imu or (len(base.feet) < 4 and not a.no_imu)
    rows, start = [], read_gait(a.start, base) if a.start else None
    print(f"\n{'servo':<13}{'volts':>6}{'weight':>9}{'speed':>10}{'hottest':>9}{'worlds':>9}  verdict", flush=True)
    for name in sorted(names, key=lambda n: moves(SERVOS[n])):
        r = load_robot(a.robot, a.terrain, name)
        gait, res, _ = practise(r, a.walks, imu, a.seed, a.threads, start, True, log=lambda s: None)
        if res["verdict"] == "WALKS":                # money will be spent on this one: it has to pass a second exam with other worlds
            res, _ = evaluate(r, gait, a.threads, seed=54321, payload=False)
            p, kg = res["power"], res["weights"]
            if p and kg and p["ten_minutes"]["grams"] / 1000 > kg["trunk"]:         # can it carry the battery that this servo needs? `walk` will ask too
                res["spare_kg"], *_ = spare_weight(r, gait, res["speed"], a.threads)
                res.update(judge(r, res))
        hot = max(res["load"].values())
        rows.append(dict(servo=name, mass=r.mass, speed=res["speed"], hottest=hot, walked=res["disturbed"]["walked"], verdict=res["verdict"], problems=res["problems"]))
        print(f"{name:<13}{SERVOS[name]['volts']:>5g}V{r.mass:>7.2f}kg{res['speed']:>7.2f}m/s{hot:>8.0%}{res['disturbed']['walked']:>6}/100  "
              f"{res['verdict']}", flush=True)
    near = [x for x in rows if x["verdict"] == "WALKS, WITH PROBLEMS"]
    if near:                                          # a small change of the body may be enough for a servo that almost passes
        print("\nWhat is wrong with those that almost pass:")
        for x in near:
            print(f" - {x['servo']}: {' '.join(x['problems'])}".replace("Run `motors`, shorten", "Shorten"))
    ok = [x for x in rows if x["verdict"] == "WALKS"]
    if ok:
        x = SERVOS[ok[0]["servo"]]
        print(f"\nSmallest servo that does the job: {ok[0]['servo']} (the weakest of those that pass: {moves(x):g} N*m, {x['mass'] * 1000:.0f} g, {' x '.join(f'{v * 1000:.0f}' for v in x['size'])} mm)")
        bus = SERVOS[ok[0]["servo"]].get("bus")
        if bus:
            plain = next((x["servo"] for x in ok if "bus" not in SERVOS[x["servo"]]), None)
            print(f"It is a serial-bus servo ({bus.capitalize()}) and needs its own adapter board. "
                  + (f"Smallest ordinary PWM servo that does the job: {plain}" if plain else "No ordinary PWM servo on the list does the job."))
    else:
        print("\nNone of them passes. Lighten the body or shorten the legs, then try again.")
    out.write_text(json.dumps(rows, indent=1), encoding="utf-8")
    return 0 if ok else 1


def load_robot_source(src, terrain, servo_name):
    if not isinstance(src, dict) and not Path(src).is_file():
        raise Problem(f"the robot file of this walk is gone: {src}. Put it back, or run `walk` again")
    servo_name = json.loads(servo_name) if servo_name and servo_name.startswith("{") else servo_name
    r = Robot(src, terrain, servo_name)
    if not isinstance(src, dict):
        call_it(r, src)
    return r


def cmd_race(a):
    beside("viewer.html")
    path, runs = one_file(a.out or "race.html", "race"), []
    for p in a.runs:
        f = Path(p) / "states.npz"
        if not f.exists():
            raise Problem(f"{p}: no states.npz; first run `walk`, then give its output folder")
        z = np.load(f)
        src = json.loads(str(z["source"]))
        r = load_robot_source(src if isinstance(src, dict) else str(Path(p, src)), str(z["terrain"]), str(z["servo"]) or None)
        r.name = str(z["name"]) if "name" in z else r.name
        runs.append((r, z["states"].astype(float)))
    if len({r.terrain for r, _ in runs}) > 1:
        raise Problem("the robots walked on different terrain; a race needs the same one")
    half = [.55 * max(r.size, .2) for r, _ in runs]
    mid = [sum(half[:i]) * 2 + h for i, h in enumerate(half)]           # each robot gets a lane of its own width
    meshes, out = [], []
    for i, (r, st) in enumerate(runs):
        dt = r.model.opt.timestep
        r.model.opt.timestep = 4 * dt
        out.append(scene_robot(r, st, [], meshes, lane=mid[i] - sum(half)))
        r.model.opt.timestep = dt
    seen = {}
    for o in out:                         # same name twice: number them
        seen[o["name"]] = seen.get(o["name"], 0) + 1
        if seen[o["name"]] > 1:
            o["name"] += f" {seen[o['name']]}"
    write_viewer(path, out, a.title or "Race", "", max(r.size for r, _ in runs), meshes, ground_geoms(runs[0][0].model))
    for d, n in sorted(((st[-1, 1 + r.fq], o["name"]) for (r, st), o in zip(runs, out)), reverse=True):
        print(f"{n:<16}{d:.2f} m")
    print(f"See {path}")
    return 0
