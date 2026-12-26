"""robot.html: puts a walk, its exam and the model into viewer.html, which lies beside itwalks.py. How the page looks and what it does stands there."""
from __future__ import annotations

import base64
import json
import math
import re
import sys
from html import escape
from pathlib import Path

import mujoco
import numpy as np

from .basics import weight_text
from .files import beside
from .ground import ground_geoms
from .pictures import drawn_size, write_video
from .pose import coupled, linked, lowest
from .rules import EXAM, G
from .servos import KG_CM, given, servo_list
from .verdict import INERTIA, TOO_FAST, figures, heading_says, how_weak, in_words, lift_says, unbuilt, worth_a_look
from .wiring import at_place, horns, joint_ways, middles

MUJOCO_JS = "https://cdn.jsdelivr.net/npm/@mujoco/mujoco@4.2.0/mujoco.js"      # DeepMind's own browser build, 1.5 MB; loaded on click


def fps_frames(robot, states, fps=30):
    """Every body's pose at `fps`, from full-physics states."""
    m, d = robot.model, mujoco.MjData(robot.model)
    dt = robot.model.opt.timestep
    n = int(len(states) * dt * fps)
    P, on = [], []
    for k in range(n):
        s = states[min(len(states) - 1, int(k / fps / dt))]
        d.qpos[:] = s[1:1 + m.nq]
        d.qvel[:] = 0
        mujoco.mj_forward(m, d)
        P.append(np.concatenate([d.xpos, d.xquat], 1))
        on.append([d.sensor(f"foot{i}_on").data[0] > 0 for i in range(len(robot.feet))])
    return np.array(P), np.array(on)


def hexcolor(c):
    return "#" + "".join(f"{int(round(255 * float(v))):02x}" for v in c[:3])


def foot_label(name):
    base, _, side = name.rpartition("_")
    return f"{base.rstrip('0123456789')} {side}" if side in ("L", "R") and base else name[:11]


def packed(P):
    """Poses as the page reads them: 16 bits a number. -> (metres per unit, text)"""
    scale = float(max(np.abs(P[:, :, :3]).max(), .5) / 32000)
    return scale, base64.b64encode(np.concatenate([P[:, :, :3] / scale, P[:, :, 3:] * 32000], 2).round().astype("<i2").tobytes()).decode()


def scene_robot(robot, states, facts, meshes, lane=0.0):
    m = robot.model
    P, on = fps_frames(robot, states)
    scale, frames = packed(P)
    geoms, best = [], (0, [.9, .45, .2])
    visual = any(m.geom_group[g] == 2 and m.geom_type[g] == 7 for g in range(m.ngeom))
    drawn = {int(m.geom_bodyid[g]) for g in range(m.ngeom) if m.geom_group[g] == 2 and m.geom_rgba[g, 3]}
    for g in range(m.ngeom):
        if m.geom(g).name.startswith("ground") or m.geom_rgba[g, 3] == 0 or m.geom_type[g] in (0, 1):
            continue
        if m.geom_group[g] == 3 and (visual or int(m.geom_bodyid[g]) in drawn):      # collision shapes hide behind the visual ones
            continue
        c = m.mat_rgba[m.geom_matid[g]] if m.geom_matid[g] >= 0 else m.geom_rgba[g]
        e = dict(b=int(m.geom_bodyid[g]), t=int(m.geom_type[g]), s=[round(float(v), 5) for v in m.geom_size[g]],
                 p=m.geom_pos[g].round(5).tolist(), q=m.geom_quat[g].round(5).tolist(),
                 c=[round(float(v), 3) for v in c[:3]])
        if e["t"] == 7:
            i = m.geom_dataid[g]
            v = m.mesh_vert[m.mesh_vertadr[i]:m.mesh_vertadr[i] + m.mesh_vertnum[i]]
            f = m.mesh_face[m.mesh_faceadr[i]:m.mesh_faceadr[i] + m.mesh_facenum[i]]
            k = float(max(np.abs(v).max(), 1e-6) / 32000)
            short = len(v) < 65536
            mesh = dict(s=k, u=int(short), v=base64.b64encode((v / k).round().astype("<i2").tobytes()).decode(),
                        f=base64.b64encode(f.astype("<u2" if short else "<i4").tobytes()).decode())
            if mesh not in meshes:               # four legs, one shape
                meshes.append(mesh)
            e["m"] = meshes.index(mesh)
        if m.geom_rbound[g] > best[0] and max(c[:3]) - min(c[:3]) > .15:
            best = (m.geom_rbound[g], c)
        geoms.append(e)
    return dict(name=robot.name, nb=m.nbody, root=int(robot.root), scale=scale, lane=lane, geoms=geoms,
                frames=frames, facts=facts, color=hexcolor(best[1]),
                feet=[dict(name=foot_label(m.body(b).name),
                           on="".join("1" if v else "0" for v in on[:, i])) for i, (b, _, _) in enumerate(robot.feet)])


def live(robot, gait, balls=3):
    """What the 3D page needs to simulate this robot by itself: the model as XML and the gait. None if the model needs mesh files."""
    s, m = robot.spec.copy(), robot.model
    for b in s.bodies[1:]:                       # weights stay as they are when the decoration goes
        i = mujoco.mj_name2id(m, mujoco.mjtObj.mjOBJ_BODY, b.name)
        b.explicitinertial, b.mass, b.ipos, b.iquat, b.inertia = (1, m.body_mass[i], m.body_ipos[i], m.body_iquat[i], m.body_inertia[i]) if i >= 0 else (
            1, 0, [0, 0, 0], [1, 0, 0, 0], [0, 0, 0])        # it was merged into its parent, which has its weight
        b.fullinertia = [math.nan, 0, 0, 0, 0, 0]
    for g in list(s.geoms):
        if g.type == G.mjGEOM_MESH and not (g.contype or g.conaffinity):
            s.delete(g)
    if any(g.type == G.mjGEOM_MESH for g in s.geoms):
        return None
    for things in (s.meshes, s.sensors, s.keys, s.lights, s.textures, s.materials):
        for x in list(things):
            s.delete(x)
    s.meshdir = s.texturedir = ""                # no name of a folder on this computer in a page that is sent to friends
    for g in s.geoms:
        g.material = ""
    size = float(np.clip(.22 * robot.height, .012, .09))
    for k in range(balls):                       # something to throw at it; they wait far away
        b = s.worldbody.add_body(name=f"ball{k}", pos=[-50, 3 * k, size])
        b.add_freejoint()
        g = b.add_geom(type=G.mjGEOM_SPHERE, size=[size, 0, 0], mass=.06 * robot.mass)
        g.contype, g.conaffinity, g.friction = 3, 3, [.8, .01, .001]
    try:
        mm = s.compile()
        xml = s.to_xml()
    except ValueError:
        return None
    n = lambda a, k=5: np.round(np.array(a, float), k).tolist()
    volts = {v.get("volts") for v in robot.servos.values()}
    return dict(mjs=MUJOCO_JS, xml=xml, root=int(robot.root), fq=int(robot.fq), fv=int(robot.fv), yaw0=round(math.atan2(robot.R0[1, 0], robot.R0[0, 0]), 6),
                height=robot.height, lift=robot.lift, mass=robot.mass, qpos=n(robot.home, 6), lo=n(robot.range[:, 0]), hi=n(robot.range[:, 1]), stall=n(robot.stall), full=n(robot.full), speed=n(robot.speed),
                qadr=[int(i) for i in robot.qadr], dadr=[int(i) for i in robot.dadr], amps=None if robot.amps is None else n(robot.amps),
                idle=.1 if robot.amps is None else round(float(robot.idle @ robot.amps / robot.amps.sum()), 4),
                volts=volts.pop() if len(volts) == 1 else None, names=robot.names, balls=[int(mm.body(f"ball{k}").id) for k in range(balls)], ball=size,
                gait=dict({k: n(gait[k]) for k in ("off", "sin", "cos", "sin2", "cos2", "fb")}, freq=gait["freq"], drive=gait.get("drive")))


def write_viewer(path, robots, title, about, size, meshes, ground=(), sheet=None):
    data = dict(title=title, about=about, robots=robots, fps=30, size=size, meshes=meshes, ground=list(ground), sheet=sheet)
    page = beside("viewer.html").replace("<title>itwalks<", f"<title>{escape(title)} · itwalks<")
    if sheet:                                                # what a slow line shows before the data is there
        for a, b in (('<body class="wait">', f'<body class="wait sheet {sheet["tone"]}">'), ('id="sheet" hidden', 'id="sheet"'), ('id="title">', f'id="title">{escape(title)}'), ('id="verdict">', f'id="verdict">{escape(sheet["verdict"])}'),
                     ('id="lead">', 'id="lead">Loading the robot ...')):
            page = page.replace(a, b, 1)
    text = json.dumps(data, separators=(",", ":")).replace("<", "\\u003c")
    Path(path).write_text(page.replace("/*DATA*/null", text), encoding="utf-8")


def shown(name):
    """The name of a file or folder, as one would write it on a sheet of paper."""
    s = re.sub(r"[-_\s]+", " ", name).strip() or "robot"
    return s[:1].upper() + s[1:]


def build_view(robot):
    """For the view `Build`: the robot in the air with all servos in the middle, and for every joint what moves with it, around which axis, and in words."""
    m, d = robot.model, mujoco.MjData(robot.model)
    d.qpos[:] = robot.home
    d.qpos[robot.qadr] = middles(robot)
    linked(m, d.qpos)
    d.qpos[robot.fq:robot.fq + 2] = 0
    mujoco.mj_forward(m, d)
    solid = [g for g in range(m.ngeom) if m.geom_bodyid[g] and m.geom_rgba[g, 3]]
    low, big = min(lowest(m, d, g) for g in solid), drawn_size(robot)
    d.xpos[1:, 2] += .3 * big - low
    d.xanchor[:, 2] += .3 * big - low
    front = d.xmat[robot.root].reshape(3, 3)[:, 0]
    joints = []
    turn = lambda j: dict(axis=d.xaxis[j].round(5).tolist(), at=d.xanchor[j].round(5).tolist(), b=[b for b in range(1, m.nbody) if b == m.jnt_bodyid[j] or robot._under(m, b, m.jnt_bodyid[j])])
    for i, (j, (deg, says)) in enumerate(zip(robot.joint, joint_ways(robot))):
        joints.append(dict(n=robot.names[i], say=says, deg=deg, **turn(j)))
        a, b = math.degrees(middles(robot)[i]), math.degrees(robot.filed[i])
        if abs(a - b) > 3:
            joints[-1]["mid"] = f"{'Here' if robot.wiring else 'Middle'}: {a:.0f} degrees, not {b:.0f} as {'you gave it' if robot.stands else 'in the file' if robot.posed else 'in the drawing'}"
        if robot.wiring:
            joints[-1]["mid"] = ". ".join([f"On {at_place(robot, i)}", *filter(None, [joints[-1].get("mid")])])
        ways = {int(j): 1.0}                                 # the rods of a parallel link go along, each by its own share
        for a, b, c in coupled(m):
            if b in ways:
                ways[a] = ways[b] * float(c[1])
        if len(ways) > 1:                                    # the far ones first: then every axis is still where it is written
            joints[-1]["turns"] = [dict(turn(k), k=round(x, 4)) for k, x in sorted(ways.items(), key=lambda kv: -robot._depth(m, m.jnt_bodyid[kv[0]]))]
            joints[-1]["b"] = sorted({b for x in joints[-1]["turns"] for b in x["b"]})
    return dict(head="Screw the horns on like this" if not robot.wiring else "With the letter c it should stand like this", still=f"servo 0 to {robot.nu - 1}, in the order of the program",
                lead="Hold yours in the air: horns and wires stay as they are. If a leg stands elsewhere, send o: its pin or its horn is not what the file says. Then one servo after the other turns, and yours should do the same." if robot.wiring else "Every servo stands in the middle of its travel" + (f": not {robot.posed or 'the pose of the drawing'}" if horns(robot) else "")
                     + ". Then one after the other turns. Hold yours in the air: it should do the same.",
                pose=np.concatenate([d.xpos, d.xquat], 1).round(5).tolist(), joints=joints, front=round(math.atan2(front[1], front[0]), 5), mid=round(.3 * big + .45 * robot.height, 4))


def as_drawn(robot, other, states):
    """The states of `other` (the same robot with loose gears) as states of `robot`: the play goes into the joint it belongs to, and the time step becomes that of `robot`."""
    m, o, dt, do = robot.model, other.model, robot.model.opt.timestep, other.model.opt.timestep
    if m.nq == o.nq and abs(dt - do) < 1e-9:
        return states
    states = states[np.minimum(np.arange(int(round(len(states) * do / dt))) * dt / do, len(states) - 1).astype(int)]
    out = np.zeros((len(states), 1 + m.nq + m.nv))
    out[:, 0] = states[:, 0]
    has = {o.joint(k).name: o.jnt_qposadr[k] for k in range(o.njnt)}
    for j in range(m.njnt):
        name, a, w = m.joint(j).name, m.jnt_qposadr[j], len(m.joint(j).qpos0)
        b = other.fq if a == robot.fq else has[name]
        out[:, 1 + a:1 + a + w] = states[:, 1 + b:1 + b + w]
        if w == 1 and name + "_play" in has:
            out[:, 1 + a] += states[:, 1 + has[name + "_play"]]
    return out


def leave_page(folder, robot, states, res, fall=None, live=None, video=True, ino=""):
    """What one opens and what one sends to a friend: robot.html and walk.mp4 (walk.gif without ffmpeg). -> dict(page, video)
    fall: None, or dict(states, seconds, sim_robot) of a typical failed world. live: what `live()` gives, to drive the robot in the page.
    ino: the program for the board, seen from the folder, if parts.md and it lie there too: then the page names the next step."""
    folder, dt = Path(folder), robot.model.opt.timestep
    folder.mkdir(parents=True, exist_ok=True)
    D, meshes, down = res["disturbed"], [], None
    tone, verdict, lead = in_words(res)
    if fall:
        after, end = float(fall["seconds"]), len(fall["states"]) * fall["sim_robot"].model.opt.timestep
        tape = as_drawn(robot, fall["sim_robot"], fall["states"])
        falls, bad = fall.get("fell", after < end - .1), D["worlds"] - D["walked"]
        tape = tape[:int((after + 2.2) / dt)] if falls else tape           # what comes later is only a robot on its side
        scale, frames = packed(fps_frames(robot, tape)[0])
        down = dict(frames=frames, scale=scale, at=round(after, 2) if falls else 0, label="A typical fall" if falls else "In a bad world", first=[f"{D['median_distance']:.2f} m", "in 10 seconds, typically"] if "median_distance" in D else None,
                    lead=f"With {'the volts this battery leaves, ' if (res.get('supply') or {}).get('strength', [1])[0] < .9 else ''}a slippery floor, weak servos or a nudge it fails in {bad} of {D['worlds']} worlds. "
                    + (f"Here it is down after {after:.1f} seconds." if falls else "Here it stays up, but hardly gets on."))
    lead += "".join(f" Counted with {a / KG_CM:.2g} kg cm for each {k}, as it was typed in; our table has {b / KG_CM:.2g}." for a, b, k in {given(s) for s in robot.servos.values()} - {None} if a > b)      # on top, where the verdict stands
    todo, near_ = res.get("problems", []), res.get("nearest") or []
    build = build_view(robot) if tone != "bad" and not robot.unwired else None          # nobody should build one that does not walk, or screw horns off that are on
    if build and ino:
        build["lead"] += f" The program is {ino}."
    sheet = dict(tone=tone, verdict=verdict, lead=lead, needs=lift_says(res.get("must_lift")), numbers=figures(res), fixes=todo + ([] if not near_ else ["What would feed it: " + "; or ".join(x["short"] for x in near_) + "."] if all(x["change"] == "supply" for x in near_) else
                                                                              [f"The nearest that holds, by the sum of standing: {'; or '.join(x['short'] for x in near_)}. No walk yet: only `walk` can confirm it."]), note=unbuilt(robot) + " Next: test one servo, see parts.md." * bool(build and ino), mid=round(.6 * robot.height, 4), open="fall" if down and tone == "bad" else "walk", fall=down, build=build,
                 ask="How it was tested" if not todo else "What to fix" if tone == "bad" else "What to look at",
                 more=f"{weight_text(robot.mass)}, {servo_list(robot)}. A changed world has another floor, up to {EXAM['mass']:.0%} more or less weight in every part, servos at {how_weak(res)} "
                      f"of their strength, late commands, loose gears and a nudge, all at once. The hottest servo: how much of its strength it gives on average. More than a third is too much for long. {INERTIA[:1].upper()}{INERTIA[1:]}."
                      + (" The volts are those at the servos while it walks: first with a bad, nearly empty one of this supply, then with a good one. Every world has another one between the two." if res.get("supply") else "")
                      + (f" It {heading_says(res['heading'])}." if res.get("heading") else "") + "".join(f" {x}" for x in [*worth_a_look(res), TOO_FAST] if not res.get("fell")))
    page, title = folder / "robot.html", shown(robot.name)
    write_viewer(page, [dict(scene_robot(robot, states, [], meshes), live=live)], title, "", drawn_size(robot), meshes, ground_geoms(robot.model), sheet)
    film = None
    for old in ("walk.mp4", "walk.gif") * (not video):       # it would show another walk
        (folder / old).unlink(missing_ok=True)
    if video:
        line = f"{res['distance_10s']:.2f} m in 10 s,  {D['walked']} of {D['worlds']} changed worlds,  {servo_list(robot)}"
        try:
            if tone == "bad" and down:                       # the film tells the same as the page
                b = max(0, int((fall["seconds"] - 4) / dt))
                a = int(max(3.5, 11 - (len(tape) - b) * dt) / dt)
                film = write_video(robot, states[:a], folder / "walk", title=title, line=[("In the ideal world", a), (f"With ordinary faults: it fails in {D['worlds'] - D['walked']} of {D['worlds']} worlds", None)], then=tape[b:b + int(7 / dt)])
            else:
                film = write_video(robot, states, folder / "walk", seconds=12, title=title, line=[(line, None)])
        except Exception as e:                               # no graphics on this machine: everything else still counts
            print(f"  no video: {e}", file=sys.stderr)
    return dict(page=page, video=film)
