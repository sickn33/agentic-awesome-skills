"""One robot, whatever it came from: the compiled model, its standing pose, its joints with their servos, and its weight.
How a robot.json becomes a model stands in robot_json.py, how somebody else's file does in foreign.py. Which file it is, is found in load.py."""
from __future__ import annotations

import json
import math
import re
from pathlib import Path

import mujoco
import numpy as np

from .basics import Problem, few, harmless
from .body import fits_scale, weighed_says
from .foreign import both_sides, import_spec
from .ground import add_terrain, dress
from .pose import SIDEWAYS, SIDEWAYS_URDF, chained, linked, lowest, sideways
from .robot_json import build_spec, with_servo
from .rules import EXAM, HOT
from .servos import idle_share, moves, servo, stall_amps
from .wiring import read_wiring

FULL = mujoco.mjtState.mjSTATE_FULLPHYSICS


class Robot:
    """A compiled robot, its standing pose, and what is known about its joints."""

    changed = False             # by --weigh, --leg or --feet: then `walk` leaves the drawing with these changes
    supply = fed = None         # what feeds it, as somebody typed it; and what share of its strength each servo then has: [with a poor supply, with a good one]

    def __init__(self, source, terrain="flat", servo_name=None, foreign=False, stand=None, weigh=None):
        """foreign: somebody else's file with its own controller, for `exam`. Nothing about its pose is changed. weigh: for a file, what the robot weighs on a scale, kg: see `_on_scale`.
        servo_name: for every joint, or for a file {"each": {joint: servo}}. stand: how it stands, for a file that does not say it, as text for `pose_of` or as {joint: degrees}."""
        self.source, self.terrain, self.max_load, self.stands, self.pose, self.weigh, self.weighed = source, terrain, HOT, stand, stand, weigh, ""
        turned = []
        if isinstance(stand, str):
            self.pose, turned = both_sides(stand, Robot(source, terrain, servo_name, foreign))
        self.facts, self.servo_name = {} if foreign else None, servo_name
        self.notes, self.doubts, slick = [], [], {}       # about an imported file, in words. A doubt also goes into the verdict
        home = {}
        if isinstance(source, dict):
            r = with_servo(source, servo_name) if servo_name else json.loads(json.dumps(source))
            test = r.pop("servo_test", None)
            if test:
                r["servo"] = {"name": r.get("servo", "MG996R"), "test": test}
            self.name = r.get("name", "robot")
            self.spec, self.servos, _ = build_spec(r)
        else:
            self.name = Path(source).stem
            self.spec, self.servos, home, (self.notes, self.doubts, slick) = import_spec(source, servo_name if isinstance(servo_name, dict) and "each" in servo_name else servo(servo_name) if servo_name else None, self.facts, self.pose)
        self.name = harmless(self.name) or "robot"      # it goes into file names, into a comment of the sketch and into controller.py
        for j in {*self.servos, *(x.name for x in self.spec.joints)}:       # they must stay as they are: a controller calls them by name. But they go into programs, tables and pages too
            if re.search(r"[^\w .,:/()+#=@-]", j) or len(j) > 80:
                raise Problem(f"the joint {j[:80]!r} cannot keep this name, because it goes into programs. Letters, digits, spaces and _ - + . , : / ( ) # = @ are fine. Rename it in the file, and in its controller")
        # degrees of free play in every servo: hobby gears have some; a robot that comes with its own motors, little
        self.play = 0.5 if any(v["name"] == "from model" for v in self.servos.values()) else 2.0
        self._finish(home)
        self.wiring, self.unwired = read_wiring(source["wiring"], self) if isinstance(source, dict) and source.get("wiring") is not None else (None, "")
        if turned:
            self.notes.append(f"Standing pose: {few(turned, 4)} turn{'s' * (len(turned) == 1)} the other way round than on the other side, so the angle there has the other sign: {', '.join(f'{n} {v:g}' for n, v in list(self.pose.items())[:4])}{', ...' if len(self.pose) > 4 else ''}.")
        if not isinstance(source, dict):
            if sideways(self):
                self.notes.append((SIDEWAYS_URDF if str(source).lower().endswith(".urdf") else SIDEWAYS) + " Do that before --stand: until then nobody knows its left from its right." * bool(self.stands))
            big = [m.mesh(i).name for m in [self.model] for i in range(m.nmesh) if m.mesh_facenum[i] > 50000]
            if big:
                self.notes.append(f"{len(big)} drawing{'s' * (len(big) > 1)} with more than 50,000 triangles ({', '.join(harmless(x) for x in big[:3])}): the page gets large and everything takes minutes longer. Export {'them' if len(big) > 1 else 'it'} coarser.")
        mu = [slick[b] for b in {self.model.body(self.model.geom_bodyid[g]).name for _, _, gs in self.feet for g in gs} if b in slick]
        if mu:
            self.doubts.append(f"In the file the feet have {f'a friction of only {min(mu):g}' if min(mu) else 'no friction at all'}, but the floor here gives them {EXAM['friction'][0]} to {EXAM['friction'][1]}. "
                               "Real feet need that grip too: rubber, not bare plastic.")

    def again(self, terrain):
        """The same robot on another ground."""
        return Robot(self.source, terrain, self.servo_name, self.facts is not None, self.pose, self.weigh)

    def _on_scale(self, s, probe):
        """Somebody else's file, but as heavy as the real robot: what is missing or too much goes into the trunk, with all that is screwed to it."""
        free = next(j for j in range(probe.njnt) if probe.jnt_type[j] == mujoco.mjtJoint.mjJNT_FREE)
        root = probe.jnt_bodyid[free]
        servos = sum(s["mass"] for s in self.servos.values())
        if self.weigh <= servos and self.weigh >= .005:
            raise Problem(f"--weigh {1000 * self.weigh:g}: its {len(self.servos)} servos alone weigh {1000 * servos:.0f} g. It is in grams, the whole robot with battery")
        drawn, mine = float(probe.body_subtreemass[root]), [b for b in range(1, probe.nbody) if probe.body_weldid[b] == probe.body_weldid[root]]
        trunk = float(probe.body_mass[mine].sum())
        k, welded = fits_scale(self.weigh, drawn, trunk) / trunk if trunk else fits_scale(self.weigh, drawn, 0), [s.body(probe.body(root).name)]
        for b in welded:                                     # it grows on the way: parts without a joint of their own
            welded += [x for x in b.bodies if not list(x.joints)]
            if b.explicitinertial:
                b.mass, b.inertia, b.fullinertia = b.mass * k, b.inertia * k, b.fullinertia * k
            else:
                for g in b.geoms:
                    if g.mass == g.mass:                     # not a number: it weighs by its density
                        g.mass *= k
                    else:
                        g.density *= k
        s.compiler.settotalmass = -1
        probe = s.compile()
        if abs(probe.body_subtreemass[root] / self.weigh - 1) > .005:
            raise Problem("the weights in this file cannot be changed from outside. Write the real ones into it")
        self.weighed = weighed_says(self.weigh, drawn)
        return probe

    def _finish(self, home):
        s = self.spec
        s.option.timestep = .005
        s.option.integrator = mujoco.mjtIntegrator.mjINT_IMPLICITFAST
        s.option.iterations, s.option.ls_iterations = 10, 10
        s.option.cone = mujoco.mjtCone.mjCONE_PYRAMIDAL
        s.visual.global_.offwidth, s.visual.global_.offheight = 1920, 1080
        self.ground = add_terrain(s, self.terrain)
        dress(s)
        probe = s.compile()
        if self.weigh:
            probe = self._on_scale(s, probe)
        # bit 1: the ground. bit 2: the robot's own parts, except those that overlap as drawn.
        for g in s.geoms:
            if g.name.startswith("ground"):
                g.contype, g.conaffinity, g.friction = 0, 1, [1, .01, .001]
            elif g.contype or g.conaffinity:
                # somebody else's file: which of its parts touch each other stays as its author set it, one bit further up
                g.contype, g.conaffinity = (3, 2) if self.facts is None else (1 | (g.contype & 0x3fffffff) << 1, (g.conaffinity & 0x3fffffff) << 1)
                g.friction, g.condim, g.priority = [1, .01, .001], 3, 0
        for j in s.joints:
            sv = self.servos.get(j.name)
            if not sv:
                continue
            i = probe.joint(j.name).id
            if sv["speed"] is None:            # unknown top speed: 20 rad/s suits direct-drive legs
                sv["speed"] = 20.0
            top = moves(sv)
            arm = max(top * .04 / sv["speed"], probe.dof_armature[probe.jnt_dofadr[i]])
            j.armature, j.frictionloss = arm, 0.02 * top
            j.damping = [top / sv["speed"], 0, 0]   # back-EMF: torque falls to 0 at no-load speed
            if not j.limited == 1 and not probe.jnt_limited[i]:
                j.limited, j.range = 1, np.array([-1.5, 1.5]) * (180 / math.pi if s.compiler.degree else 1)
            kp = top / math.radians(8)                       # full torque at 8 degrees of error
            a = s.add_actuator(name=j.name, target=j.name, trntype=mujoco.mjtTrn.mjTRN_JOINT)
            a.dyntype, a.actdim, a.ctrllimited, a.gear = mujoco.mjtDyn.mjDYN_NONE, 0, 0, [1, 0, 0, 0, 0, 0]       # a file's defaults would leak in
            a.gainprm, a.biasprm = np.zeros(10), np.zeros(10)
            a.gaintype, a.biastype = mujoco.mjtGain.mjGAIN_FIXED, mujoco.mjtBias.mjBIAS_AFFINE
            a.gainprm[0], a.biasprm[1] = kp, -kp
            a.forcelimited, a.forcerange = 1, [-top, top]
        self._exclude_overlaps(s, home)
        m = self.model = s.compile()
        self.nu = m.nu
        if m.nu == 0:
            raise Problem("no driven joints")
        self.joint = m.actuator_trnid[:, 0].copy()
        self.qadr, self.dadr = m.jnt_qposadr[self.joint], m.jnt_dofadr[self.joint]
        self.range = m.jnt_range[self.joint].copy()
        self.names = [m.joint(j).name for j in self.joint]
        self.stall = m.actuator_forcerange[:, 1].copy()            # what the servos can move
        self.full = np.maximum(self.stall, [self.servos[n]["torque"] for n in self.names])       # what their heat and current are counted against
        self.speed = np.array([self.servos[n]["speed"] for n in self.names])
        # holding is not lifting: how many times what it lifts a servo holds in place. 1 unless somebody measured it, and never above its stall torque: there it switches
        # off or burns. Only the tests of standing still use it
        self.firm = np.array([max(1.0, min(self.servos[n].get("holds") or 0, self.servos[n]["torque"]) / moves(self.servos[n])) for n in self.names])
        amps = [stall_amps(self.servos[n])[0] for n in self.names]
        self.amps = None if None in amps else np.array(amps)
        self.idle = None if None in amps else np.array([sum(idle_share(self.servos[n])) / 2 for n in self.names])
        self.tested = next((s["tested"] for s in self.servos.values() if s.get("tested")), "")
        free = [j for j in range(m.njnt) if m.jnt_type[j] == 0][0]
        self.fq, self.fv = m.jnt_qposadr[free], m.jnt_dofadr[free]
        self.root = m.jnt_bodyid[free]
        d = mujoco.MjData(m)
        q = m.qpos0.copy()
        for n, v in home.items():
            q[m.jnt_qposadr[m.joint(n).id]] = v
        linked(m, q)
        self.filed, self.posed = q[self.qadr].copy(), home and ("the standing pose that you gave" if self.stands else "the standing pose of the file")       # the joints as somebody drew them, or as it is said to stand
        q[self.fq:self.fq + 2] = 0
        q[self.fq + 2] = 5
        d.qpos[:] = q
        mujoco.mj_forward(m, d)
        self.solid = [g for g in range(m.ngeom) if m.geom_contype[g] and not m.geom(g).name.startswith("ground")]
        if not self.solid:
            raise Problem("nothing on the robot can touch the floor")
        low = min(lowest(m, d, g) for g in self.solid)
        q[self.fq + 2] = 5 - low + .001
        self.home, self.bent = q, False
        d.qpos[:] = q
        mujoco.mj_forward(m, d)
        # `height` is that of the trunk. Its frame may lie on the floor or above its back: then `lift` is what is missing to the middle of the trunk
        trunk = [g for g in self.solid if m.body_weldid[m.geom_bodyid[g]] == m.body_weldid[self.root]]
        mid = (min(lowest(m, d, g) for g in trunk) + max(2 * d.geom_xpos[g, 2] - lowest(m, d, g) for g in trunk)) / 2 if trunk else d.subtree_com[self.root, 2]
        self.lift = 0.0 if .6 * mid < q[self.fq + 2] < 1.6 * mid else float(mid - q[self.fq + 2])
        self._feet(m, d)
        self.eased = 0.0
        if self.facts is None:
            self._bend(m, d)
            self.drawn = self.home.copy()                  # before the feet are pulled in: that depends on the weight
            self._ease(m, d)
        q = self.home
        d.qpos[:] = q
        mujoco.mj_forward(m, d)
        self.height = float(d.xpos[self.root, 2]) + self.lift
        self.com0 = d.subtree_com[self.root].copy()
        lo = np.min([d.geom_xpos[g] for g in self.solid], 0)
        hi = np.max([d.geom_xpos[g] + m.geom_rbound[g] for g in self.solid], 0)
        self.size = float(max(np.ptp([d.geom_xpos[g][:2] for g in self.solid], 0).max(), hi[2] - lo[2] * 0, .05))
        self.mass = float(m.body_subtreemass[self.root])
        self.R0 = d.xmat[self.root].reshape(3, 3).copy()
        self._feet(m, d)
        self._mirror(m, d)
        self._sense()

    def _exclude_overlaps(self, s, home):
        m = s.compile()
        d = mujoco.MjData(m)
        for n, v in home.items():
            d.qpos[m.jnt_qposadr[m.joint(n).id]] = v
        for j in range(m.njnt):
            if m.jnt_type[j] == 0:
                d.qpos[m.jnt_qposadr[j] + 2] = 50
        mujoco.mj_forward(m, d)
        pairs = {tuple(sorted((int(m.geom_bodyid[a]), int(m.geom_bodyid[b])))) for a, b in d.contact.geom}
        self.overlaps = []
        for a, b in sorted(pairs):
            if a != b and a and b:
                s.add_exclude(bodyname1=m.body(a).name, bodyname2=m.body(b).name)
                self.overlaps.append((m.body(a).name, m.body(b).name))

    def _sense(self):
        """Per foot: position and whether it touches the ground. For the trunk: whether it drags."""
        s = self.spec
        m, d = self.model, mujoco.MjData(self.model)
        d.qpos[:] = self.home
        mujoco.mj_kinematics(m, d)
        for i, (b, p, _) in enumerate(self.feet):
            body = s.body(m.body(b).name)
            body.add_site(name=f"foot{i}", pos=d.xmat[b].reshape(3, 3).T @ (p - d.xpos[b]), size=[.001] * 3, group=4)
            s.add_sensor(name=f"foot{i}_pos", type=mujoco.mjtSensor.mjSENS_FRAMEPOS,
                         objtype=mujoco.mjtObj.mjOBJ_SITE, objname=f"foot{i}")
        for name, b in [(f"foot{i}_on", b) for i, (b, _, _) in enumerate(self.feet)] + [("trunk_on", self.root)]:
            s.add_sensor(name=name, type=mujoco.mjtSensor.mjSENS_CONTACT, objtype=mujoco.mjtObj.mjOBJ_BODY,
                         objname=m.body(b).name, reftype=mujoco.mjtObj.mjOBJ_BODY, refname="world", intprm=[1, 0, 1])
        self.model = s.compile()

    def _bend(self, m, d, depth=.07):
        """A straight leg cannot shorten, so it cannot step. If the legs stand straight, bend them a little:
        feet flat, straight below where they were, `depth` of body height closer."""
        if not self.feet or not all(self._straight(J, Jr) for J, Jr in zip(self.jac, self.jacr)):
            return
        mid = self.range.mean(1)
        best = self.home.copy()
        for (b, p, _), J0 in zip(self.feet, self.jac):
            use = np.abs(J0).max(0) > 1e-6
            q, found = self.home.copy(), None
            for trial in range(12):
                rng = np.random.default_rng(trial)
                q[:] = self.home
                w = self.axis_world @ np.array([0, 1, 0])
                nudge = .25 * np.sign(mid) * (np.abs(w) > .7) if trial == 0 else rng.uniform(-.6, .6, self.nu) * (np.abs(w) > .7)
                q[self.qadr] = np.clip(q[self.qadr] + nudge * use, *self.range.T)
                d.qpos[:] = self.home
                mujoco.mj_forward(m, d)
                R0, local = d.xmat[b].reshape(3, 3).copy(), d.xmat[b].reshape(3, 3).T @ (p - d.xpos[b])
                goal = p + [0, 0, depth * (self.home[self.fq + 2] + self.lift)]
                for _ in range(80):
                    d.qpos[:] = q
                    mujoco.mj_kinematics(m, d)
                    mujoco.mj_comPos(m, d)
                    R = d.xmat[b].reshape(3, 3)
                    at = d.xpos[b] + R @ local
                    Jp, Jr = np.zeros((3, m.nv)), np.zeros((3, m.nv))
                    mujoco.mj_jac(m, d, Jp, Jr, at, b)
                    J = np.vstack([Jp, .1 * Jr])[:, self.dadr] * use
                    E = R0 @ R.T
                    rot = .5 * np.array([E[2, 1] - E[1, 2], E[0, 2] - E[2, 0], E[1, 0] - E[0, 1]])
                    e = np.concatenate([goal - at, .1 * rot])
                    if np.linalg.norm(e) < 1e-4:
                        break
                    q[self.qadr] = np.clip(q[self.qadr] + J.T @ np.linalg.solve(J @ J.T + 1e-5 * np.eye(6), e), *self.range.T)
                err, cost = np.linalg.norm(e), np.abs(q[self.qadr] - self.home[self.qadr]).max()
                # knees may bend either way; prefer the way the joint limits suggest
                cost -= .2 * (np.sign(mid) @ ((q - self.home)[self.qadr] * use) > 0)
                if err < .01 * (self.home[self.fq + 2] + self.lift) and (found is None or cost < found[0]):
                    found = (cost, q[self.qadr].copy())
                    if trial == 0:
                        break
            if found is None:
                return
            best[self.qadr] = np.where(use, found[1], best[self.qadr])
        d.qpos[:] = best
        mujoco.mj_forward(m, d)
        best[self.fq + 2] += .001 - min(lowest(m, d, g) for g in self.solid)
        self.home, self.bent = best, True

    def _ease(self, m, d, above=.28, aim=.25):
        """Standing is a load without a pause. If a servo needs more than `above` of its stall torque just to stand on a floor that does
        not help, pull the feet in towards their hips, trunk as high as before, until the worst one needs `aim`, by at most 40% of the way."""
        d.qpos[:] = self.home
        mujoco.mj_forward(m, d)
        self._feet(m, d)
        n = len(self.feet)
        if n < 4:
            return
        moves = np.array([np.abs(J).max(0) > 1e-6 for J in self.jac])
        own = moves & (moves.sum(0) == 1)                   # a joint in the spine moves several feet: leave it alone
        if not own.any(1).all():
            return
        local = [d.xmat[b].reshape(3, 3).T @ (p - d.xpos[b]) for b, p, _ in self.feet]
        P0 = np.array([p for _, p, _ in self.feet])
        hip = np.array([d.xanchor[self.joint[np.flatnonzero(o)[0]]] for o in own])
        to_hip = (hip - P0) * [1, 1, 0]

        def share():
            """The weight on the feet as evenly as balance allows, straight up, and what that asks of the worst servo."""
            at, J = np.zeros((n, 3)), np.zeros((n, self.nu))
            for i, (b, _, _) in enumerate(self.feet):
                at[i] = d.xpos[b] + d.xmat[b].reshape(3, 3) @ local[i]
                lin = np.zeros((3, m.nv))
                mujoco.mj_jac(m, d, lin, None, at[i], b)
                J[i] = lin[2, self.dadr]
            c = d.subtree_com[self.root]
            up = np.linalg.pinv(np.vstack([np.ones(n), (at - c)[:, :2].T]), rcond=1e-3) @ [m.body_subtreemass[self.root] * 9.81, 0, 0]
            return float((np.abs(up @ J) / self.full).max()), at
        first, _ = share()
        if first <= above:
            return
        q, best = self.home.copy(), (first, self.home, 0.0)
        for k in np.arange(1, 17) * .025:
            goal = P0 + k * to_hip
            for _ in range(40):
                d.qpos[:] = q
                mujoco.mj_kinematics(m, d)
                mujoco.mj_comPos(m, d)
                worst = 0.0
                for i, (b, _, _) in enumerate(self.feet):
                    at, lin = d.xpos[b] + d.xmat[b].reshape(3, 3) @ local[i], np.zeros((3, m.nv))
                    e = goal[i] - at
                    worst = max(worst, np.abs(e).max())
                    mujoco.mj_jac(m, d, lin, None, at, b)
                    J = lin[:, self.dadr] * own[i]
                    q[self.qadr] = q[self.qadr] + J.T @ np.linalg.solve(J @ J.T + 1e-6 * np.eye(3), e)
                q[self.qadr] = np.clip(q[self.qadr], *self.range.T)
                if worst < 1e-4:
                    break
            room = np.minimum(q[self.qadr] - self.range[:, 0], self.range[:, 1] - q[self.qadr])
            if worst > .002 or (room < .15 * np.ptp(self.range, 1))[own.any(0)].any():
                break                                       # out of reach, or no room left to step
            x, _ = share()
            if x < best[0]:
                best = (x, q.copy(), float(k))
            if x <= aim:
                break
        if best[0] > .95 * first:
            return
        self.home, self.eased = best[1].copy(), best[2]
        d.qpos[:] = self.home
        mujoco.mj_forward(m, d)
        self.home[self.fq + 2] += .001 - min(lowest(m, d, g) for g in self.solid)

    def _straight(self, J, Jr):
        """Can this foot be pulled up without swinging it forward or tilting it? If not, the leg is straight."""
        pitch = np.abs(self.axis_world[:, 1]) * (np.abs(J).max(0) > 1e-6) > .7
        hold = [J[0], Jr[1] * (self.home[self.fq + 2] + self.lift)] if pitch.sum() >= 3 else [J[0]]
        A = np.array(hold)[:, pitch]
        if pitch.sum() < 2:
            return False
        up = J[2, pitch]
        up = up - np.linalg.lstsq(A.T, up, rcond=1e-3)[0] @ A
        return np.linalg.norm(up) < .12 * (self.home[self.fq + 2] + self.lift)

    def _feet(self, m, d):
        """A foot is an end of the tree whose lowest point stands on the floor (within 15% of height)."""
        self.feet = []
        for b in range(1, m.nbody):
            if b == self.root or m.body_rootid[b] != m.body_rootid[self.root]:
                continue
            below = [c for c in range(1, m.nbody) if c != b and self._under(m, c, b)]
            gs = [g for g in self.solid if m.geom_bodyid[g] == b or m.geom_bodyid[g] in below]
            if any(m.body_jntnum[c] for c in below) or not gs or not m.body_jntnum[b]:
                continue
            g = min(gs, key=lambda g: lowest(m, d, g))
            z = lowest(m, d, g)
            if z < .15 * (self.home[self.fq + 2] + self.lift) + .004:
                p = d.geom_xpos[g].copy()
                p[2] = z
                self.feet.append((b, p, [x for x in gs]))
        self.jac, self.jacr = [], []
        for b, p, _ in self.feet:
            J = np.zeros((3, m.nv))
            self.axis_world = d.xaxis[self.joint].copy()
            Jr = np.zeros((3, m.nv))
            mujoco.mj_jac(m, d, J, Jr, p, b)
            self.jac.append(chained(m, J, d.qpos)[:, self.dadr])
            self.jacr.append(chained(m, Jr, d.qpos)[:, self.dadr])

    @staticmethod
    def _under(m, c, b):
        while c > 0:
            c = m.body_parentid[c]
            if c == b:
                return True
        return False

    def _mirror(self, m, d):
        """Find each joint's left-right twin about the vertical plane through the travel direction."""
        n = self.nu
        P, A = d.xanchor[self.joint], d.xaxis[self.joint]
        depth = [self._depth(m, m.jnt_bodyid[j]) for j in self.joint]
        # orientation frames can differ, so also compare where the limb goes
        T = np.array([d.subtree_com[m.jnt_bodyid[j]] for j in self.joint])
        c = self.com0[1] * 0 + d.xpos[self.root, 1]
        f = np.array([1, -1, 1.0])
        tol = .03 * self.size + .002
        self.twin, self.twin_sign = np.full(n, -1), np.ones(n)
        for i in range(n):
            pi, ti = (P[i] - [0, c, 0]) * f, (T[i] - [0, c, 0]) * f
            ai = A[i] * [-1, 1, -1]
            best = None
            for k in range(n):
                if depth[k] != depth[i]:
                    continue
                e = np.linalg.norm(P[k] - [0, c, 0] - pi) + np.linalg.norm(T[k] - [0, c, 0] - ti)
                s = A[k] @ ai
                if e < 2 * tol and abs(s) > .95 and (best is None or e < best[0]):
                    best = (e, k, np.sign(s))
            if best:
                self.twin[i], self.twin_sign[i] = best[1], best[2]
        for i in range(n):
            if self.twin[i] >= 0 and self.twin[self.twin[i]] != i:
                self.twin[i] = -1
        legs = np.abs(np.array(self.jac)).max((0, 1)) > 1e-6 if self.jac else np.ones(n, bool)
        # a stray neck or gripper joint may have no twin; a leg joint may not
        self.symmetric = bool(np.all(self.twin[legs] >= 0) and np.mean(self.twin >= 0) >= .75)

    @staticmethod
    def _depth(m, b):
        k = 0
        while b > 0:
            b, k = m.body_parentid[b], k + 1
        return k

    def start_state(self, q=None):
        d = mujoco.MjData(self.model)
        d.qpos[:] = self.home if q is None else q
        out = np.zeros(mujoco.mj_stateSize(self.model, FULL))
        mujoco.mj_getState(self.model, d, out, FULL)
        return out


def weights(robot):
    """Where the kilograms are: servos, legs, trunk."""
    m = robot.model
    sv = [robot.servos[n] for n in robot.names]
    if any(s.get("keep_mass") for s in sv):
        return None
    trunk = float(m.body_mass[robot.root]) - sum(s["mass"] for n, s in zip(robot.names, sv) if m.body_parentid[m.jnt_bodyid[m.joint(n).id]] == robot.root)
    servos = sum(s["mass"] for s in sv)
    return dict(servos=servos, trunk=trunk, limbs=robot.mass - servos - trunk)
