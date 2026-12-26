"""A robot file that somebody else drew, .xml or .urdf: takes out what is not the robot, puts the asked servos in, and says when its weight cannot be right.
The file on the disk is never changed."""
from __future__ import annotations

import fnmatch
import math
import re
import xml.etree.ElementTree as ET
from pathlib import Path

import mujoco
import numpy as np

from .basics import Problem, harmless, weight_text
from .pose import sideways
from .rules import EXAM
from .servos import servo_list, servo_of
from .urdf import mend, read_urdf, urdf_speeds, weightless


def pose_of(text, joints):
    """--stand "*knee*=9, *hip*=43": how a robot stands whose file does not say it, in degrees, as its joints count them -> {joint: (the name or pattern that gave it, degrees)}.
    The exact name counts first, then the first pattern that fits, as with --servos."""
    asked = {}
    for x in filter(None, map(str.strip, text.split(","))):
        name, _, angle = x.rpartition("=")
        try:
            asked[name.strip()] = float(angle)
        except ValueError:
            name = ""
        if not name.strip() or not math.isfinite(asked[name.strip()]):
            raise Problem(f"--stand: {x!r} is not NAME=DEGREES. For example: --stand \"*knee*=9, *hip*=43\"")
    lost = [k for k in asked if not any(n == k or fnmatch.fnmatchcase(n, k) for n in joints)]
    if lost or not asked:
        raise Problem(f"--stand names {', '.join(lost) or 'no joint'}. The file has {', '.join(joints)}")
    found = {n: n if n in asked else next((k for k in asked if fnmatch.fnmatchcase(n, k)), None) for n in joints}
    return {n: (k, asked[k]) for n, k in found.items() if k}


def both_sides(text, robot):
    """The same with every joint by its name, so that one pattern bends left and right alike: where the joint on the other side turns the other way round, it gets the other sign, and the first one in the file keeps
    the sign that somebody gave. robot: it, in any pose. -> ({joint: degrees}, the joints with the other sign)"""
    pose, out, turned = pose_of(text, robot.names), {}, []
    for i, n in enumerate(robot.names):
        k = robot.twin[i]
        if n in pose:
            other = 0 <= k < i and pose.get(robot.names[k], (n,))[0] == pose[n][0] and robot.twin_sign[i] < 0 and not sideways(robot)
            out[n] = -pose[n][1] if other else pose[n][1]
            turned += [n] * bool(other)
    return out, turned


def import_spec(path, sv, facts=None, stand=None):
    """Any legged MJCF or URDF: keep its shape and mass, give its joints servos. facts: a dict to fill with what the exam of
    somebody else's robot has to know; the file's own physics is then replaced too, and the drives are kept if `sv` is None. stand: {joint: degrees} for a file that does not say how it stands.
    Also returns what the person should know (notes) and what the simulation does not take from the file (doubts), in words, and parts without grip."""
    told = None
    if Path(path).suffix.lower() == ".urdf":
        told = mend(path)
        s = mujoco.MjSpec.from_string(told.xml, assets=told.data)
        told.dress(s)
    else:
        s = mujoco.MjSpec.from_file(str(path))
    s.compiler.fusestatic = False       # a URDF's trunk would otherwise be glued to the world
    s.compiler.discardvisual = False
    for kind, things in (("body", s.bodies[1:]), ("joint", s.joints)):       # files may leave names out
        taken = {x.name for x in things}
        for i, x in enumerate(things):
            x.name = x.name or (f"unnamed_{kind}{i}" if f"{kind}{i}" in taken else f"{kind}{i}")
    probe = s.compile()
    each = sv["each"] if sv and "each" in sv else None
    home = {}
    key = next((k for k in s.keys if k.name in ("home", "stand", "standing")), None) or (list(s.keys) or [None])[0]
    if key is not None and len(key.qpos) == probe.nq:
        for j in range(probe.njnt):
            if probe.jnt_type[j] in (2, 3):
                home[probe.joint(j).name] = float(key.qpos[probe.jnt_qposadr[j]])
    tops = [b for b in s.worldbody.bodies]
    if not tops:
        raise Problem(f"{path}: no moving parts. A URDF whose links are all fixed cannot walk")
    root = max(tops, key=lambda b: (sum(j.type == mujoco.mjtJoint.mjJNT_HINGE for j in b.find_all("joint")), probe.body_subtreemass[probe.body(b.name).id]))
    if not any(j.type == mujoco.mjtJoint.mjJNT_FREE for j in root.joints):
        root.add_freejoint(name="free")
        if facts is not None:
            probe = s.compile()
    if probe.body_mass[probe.body(root.name).id] == 0:   # base_footprint and the like: an empty link that carries the real trunk
        s.compiler.fusestatic = True
    for g in [*s.worldbody.geoms, *s.lights]:            # our own floor and light
        s.delete(g)
    cleaned = neutral(s, probe, root, facts is not None)
    if told:                                             # what was repaired comes first
        cleaned = told.notes + cleaned
    if facts is not None:
        facts.update(probe=probe, notes=cleaned)
    act, notes, doubts, one_way, idle = {}, [] if facts is not None else cleaned, list(told.doubts) if told else [], [], []
    for i, a in enumerate(list(s.actuators)):            # by place: they need not have names
        if probe.actuator_trntype[i] == mujoco.mjtTrn.mjTRN_JOINT:
            lim = 0.0
            if probe.actuator_forcelimited[i]:
                lim = abs(probe.actuator_forcerange[i]).max()
            elif probe.actuator_ctrllimited[i] and probe.actuator_biastype[i] == 0:
                lim = abs(probe.actuator_ctrlrange[i] * probe.actuator_gainprm[i, 0]).max()
            act[probe.actuator_trnid[i, 0]] = lim * abs(probe.actuator_gear[i, 0])
            lo, hi = probe.actuator_forcerange[i] if probe.actuator_forcelimited[i] else probe.actuator_ctrlrange[i] if probe.actuator_biastype[i] == 0 else (0, 0)
            if max(-lo, hi) > 1.5 * min(-lo, hi):
                one_way.append(probe.joint(probe.actuator_trnid[i, 0]).name)
        s.delete(a)
    for sen in list(s.sensors):
        s.delete(sen)
    for g in s.geoms:                   # a robot.xml that this tool wrote: its floor, sky and marks come again below
        g.material = "" if g.material == "grid" else g.material
    ours = {"sky", "grid"} | {f"foot{i}" for i in range(99)}
    for x in [x for x in [*s.textures, *s.materials, *s.sites] if x.name in ours]:
        s.delete(x)
    meta = {}
    led = {e.name1: e.name2 for e in s.equalities if e.type == mujoco.mjtEq.mjEQ_JOINT and e.name1 and e.name2}         # a rod of a parallel link, `mimic` in a URDF: they follow
    for e in s.equalities:                                    # MuJoCo's soft default lets a light part sag by degrees under load; a rod or a gear does not
        if e.type == mujoco.mjtEq.mjEQ_JOINT:
            e.solref, e.solimp = [.01, 1], [.99, .999, .001, .5, 2]
    for k in list(s.keys):
        s.delete(k)
    for j in range(probe.njnt):
        if probe.jnt_type[j] != mujoco.mjtJoint.mjJNT_HINGE:
            continue
        lim = act.get(j, 0)
        if j not in act if act else probe.joint(j).name in led:             # a hinge without a motor stays one: a pin of a linkage, say
            idle.append(probe.joint(j).name)
            continue
        if probe.jnt_actfrclimited[j]:
            lim = abs(probe.jnt_actfrcrange[j]).max()
        if sv:
            one = servo_of(each, probe.joint(j).name) if each else sv
            if not one:
                raise Problem(f"--servos names no servo for the joint {probe.joint(j).name!r}. \"*\" stands for all that are not named")
            meta[probe.joint(j).name] = dict(one, keep_mass=True)
        elif lim:
            meta[probe.joint(j).name] = dict(name="from model", torque=float(lim), speed=None, mass=0, keep_mass=True)
            damp = probe.dof_damping[probe.jnt_dofadr[j]]
            if facts is not None and damp > 0:               # the usual way to write a motor's top speed
                meta[probe.joint(j).name]["speed"] = float(np.clip(lim / damp, 1, 60))
    slides = [probe.joint(j).name for j in range(probe.njnt) if probe.jnt_type[j] == mujoco.mjtJoint.mjJNT_SLIDE and (j in act if act else probe.joint(j).name not in led)]
    if slides:
        doubts.append(f"{len(slides)} joint{'s' * (len(slides) > 1)} of the file slide{'s' * (len(slides) == 1)} instead of turning ({', '.join(harmless(x) for x in slides[:4])}). itwalks only knows servos that turn, so here nothing drives "
                      f"{'them' if len(slides) > 1 else 'it'}: do not trust this result. Fix the part in the file, or let a servo turn it.")
    if not any(j == mujoco.mjtJoint.mjJNT_HINGE for j in probe.jnt_type):
        raise Problem(f"{path}: no joint in it turns, so there is nothing for a servo to do")
    if not meta:
        raise Problem(f"{path}: no torque limits in the file. Say which servo it uses, e.g. --servo STS3215")
    if idle:
        after, free = [f"{n} follows {led[n]}" for n in idle if n in led], [n for n in idle if n not in led]
        some = lambda x: ", ".join(x[:4]) + (", ..." if len(x) > 4 else "")
        notes.append(f"{len(idle)} joint{'s have' if len(idle) > 1 else ' has'} no motor and get{'s' * (len(idle) == 1)} no servo: {some(after + [n + ' turns freely' for n in free])}.")
    lost = [k for k in each or {} if not any(k == n or fnmatch.fnmatchcase(n, k) for n in meta)]
    if lost:
        raise Problem(f"--servos names {', '.join(lost)}, but the file has no such joint. It has {', '.join(meta)}")
    if sv:
        kinds = {x["name"]: x for x in meta.values()}
        notes += left_out(probe, probe.body(root.name).id, meta)
        notes += [f"{n}: {x['guessed']}." for n, x in kinds.items() if x.get("guessed")]
    else:
        if one_way:
            doubts.append(f"In the file {len(one_way)} of {len(meta)} motors are stronger one way than the other ({', '.join(one_way[:4])}), but they were simulated equally strong both ways. Do not trust this result.")
        fast = {}
        if Path(path).suffix.lower() == ".urdf":         # MuJoCo skips the speed limits of a URDF
            fast = urdf_speeds(path)
        for n, x in meta.items():
            x["speed"] = fast.get(n) or x["speed"]
        known = [x["speed"] for x in meta.values() if x["speed"]]
        if known:
            notes.append(f"Motor speeds come from the file: {'' if min(known) == max(known) else f'{min(known):.3g} to '}{max(known):.3g} rad/s. If those were only filled in, name the servo with --servo.")
        if len(known) < len(meta):
            notes.append(f"The file gives no speed for {len(meta) - len(known)} of {len(meta)} motors: 20 rad/s without load is assumed.")
    for n, v in (stand or {}).items():
        says = probe.jnt_limited[probe.joint(n).id]          # without a range it gets this one, in `_finish`
        lo, hi = np.degrees(probe.joint(n).range if says else (-1.5, 1.5))
        if not lo - .1 < v < hi + .1:
            raise Problem(f"--stand: {n} cannot go to {v:g} degrees, " + (f"in the file it turns from {lo:.0f} to {hi:.0f}" if says else f"because the file gives it no range, and then {lo:.0f} to {hi:.0f} is assumed. Write the real range into the file"))
        home[n] = math.radians(v)
    # a part decides about its friction only if it outranks the floor; otherwise the larger value of the two counts, as here
    mu = {probe.body(probe.geom_bodyid[g]).name: 0.0 if probe.geom_condim[g] == 1 else float(probe.geom_friction[g, 0]) for g in range(probe.ngeom) if probe.geom_priority[g] > 0}
    return s, meta, home, (notes, doubts, {b: v for b, v in mu.items() if v < EXAM["friction"][0]})


def left_out(m, root, servos):
    """Did somebody forget the weight of the servos in the file? Of the servos of a leg at most one can sit in the trunk; the others hang on the leg, which then weighs more than they do."""
    legs = {}
    for n in servos:
        b = int(m.jnt_bodyid[m.joint(n).id])
        while m.body_parentid[b] not in (0, root):
            b = int(m.body_parentid[b])
        legs.setdefault(b, []).append(servos[n]["mass"])
    grams = lambda x: f"{x * 1000:.0f} g"
    for b, x in legs.items():
        if b != root and m.body_subtreemass[b] < .95 * (sum(x) - max(x)):
            part = re.sub(r"[^\w .-]+", "-", m.body(b).name)[:40]
            return [f"The file seems to leave out the weight of the servos: everything on {part} weighs {grams(m.body_subtreemass[b])}, but {len(x) - 1} of its {len(x)} servos alone weigh {grams(sum(x) - max(x))}. "
                    "Add each servo to the part that it is screwed to. If they all sit in the trunk, this is right."]
    total, all_ = float(m.body_subtreemass[root]), sum(s["mass"] for s in servos.values())
    if all_ <= total < 1.15 * all_:
        return [f"The servos alone weigh {grams(all_)} of the {grams(total)} in the file. Are frame, battery and boards in it?"]
    return []


def neutral(s, probe, root, touch=True):
    """Take out of somebody else's file everything that is not the robot: its gravity, its floor, its help. Returns what that was, in words."""
    notes, o, std = [], s.option, mujoco.MjSpec().option
    if np.abs(np.array(o.gravity) - std.gravity).max() > .01:
        notes.append(f"gravity {np.round(o.gravity, 2).tolist()} replaced by 9.81 straight down")
    if o.density or o.viscosity or np.any(o.wind) or o.disableflags or o.enableflags:
        notes.append("air, wind and switched-off physics reset")
    s.option = std
    if np.any(probe.body_gravcomp):
        notes.append(f"gravity compensation on {int((probe.body_gravcomp != 0).sum())} parts removed")
    for b in s.bodies:
        b.gravcomp = 0
    free = next(j for j in root.joints if j.type == mujoco.mjtJoint.mjJNT_FREE)
    if any(probe.dof_damping[probe.jnt_dofadr[j]] or probe.dof_frictionloss[probe.jnt_dofadr[j]] for j in range(probe.njnt) if probe.jnt_type[j] == 0):
        notes.append("damping between the trunk and thin air removed")
    free.damping, free.frictionloss, free.armature, free.stiffness = [0, 0, 0], 0, 0, [0, 0, 0]
    others = [b for b in s.worldbody.bodies if b.name != root.name]
    if others:
        notes.append(f"{len(others)} other thing(s) in the scene removed: " + ", ".join(harmless(b.name) or "unnamed" for b in others[:4]))
    held = [e for e in s.equalities if e.type in (mujoco.mjtEq.mjEQ_CONNECT, mujoco.mjtEq.mjEQ_WELD) and
            any(n in ("", "world") or any(n == b.name for b in others) for n in (e.name1, e.name2))]
    if held:
        notes.append(f"{len(held)} constraint(s) that hold the robot to the world removed")
    here = probe.body_rootid == probe.body(root.name).id
    on = {int(getattr(mujoco.mjtWrap, f"mjWRAP_{k}", -1)): x for k, x in (("JOINT", probe.jnt_bodyid), ("SITE", probe.site_bodyid), *((k, probe.geom_bodyid) for k in ("SPHERE", "CYLINDER", "SPOOL")))}
    ends = [[on[int(k)][o] for k, o in zip(probe.wrap_type[a:a + n], probe.wrap_objid[a:a + n]) if int(k) in on] for a, n in zip(probe.tendon_adr, probe.tendon_num)]         # the parts that each tendon runs over
    ropes = [t for t, parts_ in zip(s.tendons, ends) if not here[parts_].all()]
    pulled = sum(bool(np.any(t.stiffness)) for t in s.tendons if t not in ropes)
    if ropes:
        notes.append(f"{len(ropes)} tendon(s) between the robot and the world removed")
        held += [e for e in s.equalities if e.type == mujoco.mjtEq.mjEQ_TENDON and {e.name1, e.name2} & {t.name for t in ropes}]
    for x in held + list(s.pairs) + ropes + others:          # a contact pair brings its own friction
        s.delete(x)
    for g in s.geoms if touch else ():
        g.margin, g.gap, g.solref, g.solimp = 0, 0, [.02, 1], [.9, .95, .001, .5, 2]
    springs = [j for j in range(probe.njnt) if probe.jnt_type[j] > 0 and probe.jnt_stiffness[j].any()]
    if springs:
        notes.append(f"kept: springs in {len(springs)} joint(s). They must be in the real robot too")
    if pulled:
        notes.append(f"kept: springs in {pulled} tendon(s). They must be in the real robot too")
    return notes


def unweighed(path):
    """Moving parts of somebody else's file that have no weight in it. MuJoCo then weighs their shapes as if they were solid plastic, or leaves them at nothing."""
    if Path(path).suffix.lower() == ".urdf":
        return weightless(read_urdf(path))[0]
    try:
        root = ET.parse(path).getroot()
    except (OSError, ET.ParseError):
        return []
    if any("density" in x.attrib or x.tag == "include" for x in root.iter()) or any(x.get("inertiafromgeom") == "true" and x.get("settotalmass") for x in root.iter("compiler")):
        return []
    weighs = {None}                                       # classes whose shapes have a mass

    def classes(d, name, on):
        on = on or any("mass" in g.attrib for g in d.findall("geom"))
        if on:
            weighs.add(d.get("class") or name)
        for x in d.findall("default"):
            classes(x, None, on)
    weighs.discard(None)
    for d in root.findall("default"):
        classes(d, "main", False)
    out = []

    def look(b, child):
        child = b.get("childclass") or child
        geoms = b.findall("geom")
        if b.find("inertial") is None and (b.find("joint") is not None or b.find("freejoint") is not None) and not any("mass" in g.attrib or g.get("class", child) in weighs for g in geoms):
            below = [x for x in b.findall("body") if x.find("joint") is None and x.find("freejoint") is None]       # welded to it: their weight counts
            if not any("mass" in g.attrib or g.get("class", child) in weighs for x in below for g in x.iter("geom")) and not any(x.find("inertial") is not None for x in below):
                out.append(b.get("name") or "a part without a name")
        for x in b.findall("body"):
            look(x, child)
    for w_ in root.findall("worldbody"):
        for b in w_.findall("body"):
            look(b, "main")
    return out


def weighed(robot):
    """Stops with a clear text if the weight in somebody else's file cannot be right: everything that follows is counted with it."""
    if max(robot.size, robot.height) > 3:
        raise Problem(f"It is {max(robot.size, robot.height):.0f} m large. Lengths are in meters: was one of them written in millimeters? For meshes: scale=\"0.001 0.001 0.001\"")
    if isinstance(robot.source, dict):
        return
    none = unweighed(robot.source)
    how = '<inertial><mass value="0.055"/>...</inertial>' if str(robot.source).lower().endswith(".urdf") else 'mass="0.055" on its shapes'
    if none:
        raise Problem(f"{robot.source}: {len(none)} moving part{'s have' if len(none) > 1 else ' has'} no weight: {', '.join(none[:6])}{', ...' if len(none) > 6 else ''}. MuJoCo would make one up from the shape, "
                      f"and the walk depends on it. Write it into the file, in kg, with the servos, screws and cells that sit on the part: {how}")
    servos = sum(s["mass"] for s in robot.servos.values())
    if robot.mass < servos:
        raise Problem(f"This robot cannot be built: the file weighs {robot.mass:.2f} kg, its {len(robot.servos)} servos alone weigh {servos:.2f} kg ({servo_list(robot)}). Put the servos' weight into the file, each on the part it is screwed to")


def size_says(robot):
    """That size and weight of somebody's file do not belong together, and by which factor. "" if they may."""
    long = max(robot.size, robot.height)
    dense = robot.mass / long ** 3
    if isinstance(robot.source, dict) or long > 3 or 2 <= dense <= 1000:       # more than 3 m: `weighed` says so
        return ""
    k, big = (dense / 60) ** (1 / 3), dense < 2
    k = 1 / k if big else k
    k = next((x for x in (10, 100, 1000) if x / 3.2 < k <= 3.2 * x), round(k))         # nobody draws 7 times too large: it is a slip of the comma, or of the unit
    return (f"Size and weight do not fit together: {long:.2f} m long and {weight_text(robot.mass)}. The walking robots that we looked at weigh 3 to 250 kg for each cubic metre that their longest side would fill, this one {dense:.2g}. "
            f"Either it is drawn about {k:g} times too {'large' if big else 'small'}: then multiply every length in the file by {1 / k if big else k:g} (places, sizes, `scale` of the meshes) and every inertia by {k ** (-2 if big else 2):g}. Or its weights are wrong. The real one tells you which.")
