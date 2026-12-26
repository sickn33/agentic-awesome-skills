"""Runs many copies of a robot at once in MuJoCo, with weak motors, loose gears, other floors and delay, and measures how they walk.
It says what happened, not whether that is good."""
from __future__ import annotations

import copy
import math
import os

import mujoco
import numpy as np
from mujoco import rollout as mjrollout

from .gait import commands
from .ground import hard_floor
from .pose import linked
from .rules import CTRL_DT, EXAM, G, OFF, WAVES

SIG_SCALE = np.array([1, 1, 1, .1, .1, .1])


def quat_rpy(q, yaw0):
    w, x, y, z = q.T
    roll = np.arctan2(2 * (w * x + y * z), 1 - 2 * (x * x + y * y))
    pitch = np.arcsin(np.clip(2 * (w * y - z * x), -1, 1))
    yaw = np.arctan2(2 * (w * z + x * y), 1 - 2 * (y * y + z * z))
    return roll, pitch, (yaw - yaw0 + np.pi) % (2 * np.pi) - np.pi


class Sim:
    """Runs gaits x worlds in parallel on the CPU."""

    def __init__(self, robot, threads=None):
        self.r = robot
        asked = os.environ.get("OMP_NUM_THREADS", "")                 # who has set this for the whole machine means us too
        self.threads = threads or (int(asked) if asked.isdigit() else 0) or max(1, (os.cpu_count() or 4) - 1)
        self.pool = mjrollout.Rollout(nthread=self.threads)
        self.datas = [mujoco.MjData(robot.model) for _ in range(self.threads)]
        yaw = math.atan2(robot.R0[1, 0], robot.R0[0, 0])
        self.yaw0 = yaw
        # posture is measured in the travel frame: x is the way it goes, whatever the body faces
        self.c, self.s = math.cos(yaw), math.sin(yaw)

    def close(self):
        self.pool.close()

    def signals(self, qpos, qvel):
        r = self.r
        q = qpos[:, r.fq + 3:r.fq + 7]
        # express body orientation relative to its start heading, on the travel axes
        h = -self.yaw0 / 2
        zq = np.array([math.cos(h), 0, 0, math.sin(h)])
        w0, z0 = zq[0], zq[3]
        w, x, y, z = q.T
        qt = np.stack([w * w0 - z * z0, x * w0 + y * z0, y * w0 - x * z0, w * z0 + z * w0], 1)   # q * zq
        roll, pitch, yaw = quat_rpy(qt, 0.0)
        g = qvel[:, r.fv + 3:r.fv + 6]
        gx, gy = self.c * g[:, 0] - self.s * g[:, 1], self.s * g[:, 0] + self.c * g[:, 1]
        return np.stack([roll, pitch, yaw, gx, gy, g[:, 2]], 1)

    def run(self, G_, seconds, models=None, starts=None, latency=None, noise=0., push=None, rng=None, record=False, drive=None, since=None,
            policy=None, path=False, low=.45, stiff=None, lead=0):
        """G_: gaits (dict of arrays, length P). models: length P list or None. Returns metrics (and states).
        drive: steps x P x 4 commands, as `commands` makes them; G_["D"] then says what each one does to the gait.
        since: per run, the step from which dx, dy and yaw are counted.
        policy: instead of G_, a function (step, qpos, qvel, alive) -> joint targets of all P runs, with P in policy.n.
        stiff: per run, how much stiffer than drawn its servos are (its model must say the same).
        path: also return x, y, height, heading and uprightness after every step. low: a trunk below this share of its height has fallen.
        record: True, or the runs whose states are wanted.
        lead: so many steps run before anything counts, in addition to `seconds`: a controller with its own clock stands first. `push` is counted from there;
        states and commands hold these steps too."""
        r, m = self.r, self.r.model
        P = policy.n if policy else len(G_["freq"])
        nsub = max(1, int(round(CTRL_DT / (models[0] if models else m).opt.timestep)))
        cur = np.tile(r.start_state(), (P, 1)) if starts is None else starts.copy()
        steps = int(round(seconds / CTRL_DT)) + lead
        kept = slice(None) if record is True or not record else record
        nq, nv = m.nq, m.nv
        home, height = r.home[r.qadr], r.height
        lo, hi = r.range.T
        alive, t_alive = np.ones(P, bool), np.zeros(P)
        dist, side, turn = np.zeros(P), np.zeros(P), np.zeros(P)
        power, slip, drag = np.zeros(P), np.zeros(P), np.zeros(P)
        nf = len(r.feet)
        down = np.zeros((P, nf))
        tilt = np.zeros(P)
        kp = m.actuator_gainprm[:, 0] * (1 if stiff is None else stiff[:, None, None])
        x0 = cur[:, 1 + r.fq].copy()
        y0 = cur[:, 1 + r.fq + 1].copy()
        hist, traj, tq_max, tq_sq = [], [], np.zeros((P, r.nu)), np.zeros((P, r.nu))
        lat = np.zeros(P, int) if latency is None else latency
        ctrl_log = []
        yaw, last, ref = np.zeros(P), np.zeros(P), np.zeros(P)
        amps_sum, amps_max = np.zeros(P), np.zeros(P)
        way = np.zeros((P, steps - lead, 5))

        def law(k, qpos, qvel):
            nonlocal ref
            t = k * CTRL_DT
            sg = self.signals(qpos, qvel)
            if noise:
                sg = sg + rng.normal(0, noise, sg.shape) * [1, 1, 1, 5, 5, 5]
            a = 2 * np.pi * G_["freq"] * t
            ramp = min(1, t / .4)
            waves = [G_[h] for h in WAVES]
            if drive is not None:
                e = drive[k]
                waves = [b + np.einsum("pc,pcj->pj", e[:, :3], G_["D"][:, :, i]) for i, b in enumerate(waves)]
                ramp = ramp * e[:, 3:]
                ref = np.where(np.abs(e[:, 2]) > .02, sg[:, 2], ref)           # while it turns, any heading is the right one
                sg = sg.copy()
                sg[:, 2] = (sg[:, 2] - ref + np.pi) % (2 * np.pi) - np.pi
            off, s1, c1, s2, c2 = waves
            u = home + ramp * (off + s1 * np.sin(a)[:, None] + c1 * np.cos(a)[:, None]
                               + s2 * np.sin(2 * a)[:, None] + c2 * np.cos(2 * a)[:, None])
            return u + np.einsum("pjs,ps->pj", G_["fb"], np.clip(sg * SIG_SCALE, -1, 1))

        for k in range(steps):
            qpos, qvel = cur[:, 1:1 + nq], cur[:, 1 + nq:1 + nq + nv]
            if lead and k == lead:
                x0, y0 = cur[:, 1 + r.fq].copy(), cur[:, 2 + r.fq].copy()
                for a in (yaw, t_alive, side, turn, tilt, power, slip, drag, down, tq_max, tq_sq, amps_sum, amps_max):
                    a[:] = 0
            u = np.clip(policy(k, qpos, qvel, alive) if policy else law(k, qpos, qvel), lo, hi)
            hist.append(u)
            if lat.any():
                u = np.stack([hist[max(0, k - lat[p])][p] for p in range(P)])
            if push is not None and k - lead in push:
                cur[:, 1 + nq + r.fv:1 + nq + r.fv + 2] += push[k - lead]
            if since is not None:
                new = since == k
                x0, y0, yaw = np.where(new, cur[:, 1 + r.fq], x0), np.where(new, cur[:, 2 + r.fq], y0), np.where(new, 0, yaw)
            st, sen = self.pool.rollout(models if models else m, self.datas, cur, np.repeat(u[:, None], nsub, 1))
            prev, cur = cur, st[:, -1].copy()
            bad = ~np.isfinite(cur).all(1)
            if bad.any():
                cur[bad] = prev[bad]
            q, v = st[:, :, 1:1 + nq], st[:, :, 1 + nq:1 + nq + nv]
            qj, vj = q[:, :, r.qadr], v[:, :, r.dadr]
            # what the shaft delivers (and what heats the motor): drive minus back-EMF
            tq = np.clip(np.clip(kp * (u[:, None] - qj), -r.stall, r.stall) - r.stall / r.speed * vj, -r.stall, r.stall)
            tq_max = np.where(alive[:, None], np.maximum(tq_max, np.abs(tq).max(1)), tq_max)
            tq_sq += (tq ** 2).mean(1) * alive[:, None]
            if r.amps is not None:          # a DC motor's current follows its torque
                amp = ((r.idle + (1 - r.idle) * np.abs(tq) / r.full) * r.amps).sum(2).mean(1) * alive
                amps_sum += amp
                amps_max = np.maximum(amps_max, amp)
            on = sen[:, :, 3 * nf:4 * nf] > 0
            fxy = sen[:, :, :3 * nf].reshape(P, nsub, nf, 3)[..., :2]
            if nsub > 1 and nf:
                vf = np.linalg.norm(np.diff(fxy, axis=1), axis=3).sum(1) / (CTRL_DT * (nsub - 1) / nsub)
                slip += (vf * on[:, 1:].mean(1)).mean(1) * alive
            down += on.mean(1) * alive[:, None]
            drag += (sen[:, :, 4 * nf] > 0).mean(1) * alive
            power += np.abs(tq * vj).sum(2).mean(1) * alive
            x, y, z = cur[:, 1 + r.fq], cur[:, 2 + r.fq], cur[:, 3 + r.fq]
            sg = self.signals(cur[:, 1:1 + nq], cur[:, 1 + nq:1 + nq + nv])
            up = np.cos(sg[:, 0]) * np.cos(sg[:, 1])
            hgt = z + r.lift * up - r.ground(x, y)
            ok = alive & ~bad & (up > .5) & (hgt > low * height) & (hgt < 2.2 * height + .05)
            t_alive += ok * CTRL_DT
            dist = np.where(ok, x - x0, dist)
            side = np.where(ok, np.abs(y - y0), side)
            turn += np.abs(sg[:, 2]) * ok
            yaw += ((sg[:, 2] - last + np.pi) % (2 * np.pi) - np.pi) * ok
            last = sg[:, 2]
            way[:, max(0, k - lead)] = np.stack([x, y, hgt, yaw, up], 1)
            tilt += (1 - up) * ok
            alive = ok
            if record:
                traj.append(st[kept].copy())
                ctrl_log.append(u[kept].copy())
            elif not alive.any():
                break
        n = np.maximum(1, t_alive / CTRL_DT)
        out = dict(distance=dist, side=side, seconds=t_alive, fell=~alive, turn=turn / n, tilt=tilt / n,
                   power=power / n, slip=slip / n, drag=drag / n, down=down / n[:, None], torque_max=tq_max, torque_rms=np.sqrt(tq_sq / n[:, None]),
                   yaw=yaw, dx=x - x0, dy=y - y0, amps=amps_sum / n, amps_max=amps_max)
        if path:
            out["path"] = way
        if record:
            out["states"], out["ctrl"] = np.concatenate(traj, 1), np.stack(ctrl_log, 1)
        return out


def with_play(robot, degrees, fine=True):
    """The same robot with worn gears: between each motor and its link there is free travel that nothing drives."""
    r = copy.copy(robot)
    s = robot.spec.copy()
    for name in robot.names:
        j = s.joint(name)
        half = degrees / 2 * (1 if s.compiler.degree else math.pi / 180)
        s_ = j.parent.add_joint(name=name + "_play", type=mujoco.mjtJoint.mjJNT_HINGE, axis=j.axis, pos=j.pos, limited=1, range=[-half, half])
        s_.armature, s_.damping = j.armature * .02, [j.damping[0] * .01, 0, 0]
        s_.frictionloss, s_.stiffness = 0, [0, 0, 0]
    if fine:
        s.option.timestep, s.option.iterations, s.option.ls_iterations = .001, 50, 30
    for g in list(s.geoms):                                  # the exam holds this model a hundred times: without drawings that neither weigh nor touch anything
        if g.type == G.mjGEOM_MESH and not g.contype and not g.conaffinity and (g.mass == 0 or g.density == 0):
            s.delete(g)
    for x in list(s.meshes):
        if x.name not in {g.meshname for g in s.geoms}:
            s.delete(x)
    m = r.model = s.compile()
    r.joint = m.actuator_trnid[:, 0].copy()
    r.qadr, r.dadr = m.jnt_qposadr[r.joint], m.jnt_dofadr[r.joint]
    free = m.jnt_dofadr.tolist().index(robot.fv)
    r.fq, r.fv = m.jnt_qposadr[free], m.jnt_dofadr[free]
    q = m.qpos0.copy()
    for j in range(robot.model.njnt):
        k, a = robot.model.joint(j), m.joint(robot.model.joint(j).name).qposadr[0] if robot.model.joint(j).name else r.fq
        q[a:a + len(k.qpos0)] = robot.home[k.qposadr[0]:k.qposadr[0] + len(k.qpos0)]
    r.home = q
    return r


def worlds(robot, n, rng, hard=1.0, strength=None, fed=True):
    """Copies of the robot with different friction, mass, and motor strength. strength: (from, to) instead of 0.7 to 1.
    If the robot has a supply (`robot.fed`), every world gets another copy of it, and all servos of a world hang on the same one. Then 0.77 is the weakest instead of 0.7: the 10% of
    a sagging battery are in the supply already. A supply that leaves less than half of the strength leaves nothing: the servos switch off, as in `limits`. fed=False: as if the volts did not fall."""
    out, fed = [], robot.fed if fed else None
    for i in range(n):
        m = robot.model.__copy__()
        m.geom_friction[:, 0] = rng.uniform(1 - .5 * hard, 1 + .2 * hard)
        k = rng.uniform(1 - .2 * hard, 1 + .2 * hard, m.nbody)
        m.body_mass[:] *= k
        m.body_inertia[:] *= k[:, None]
        s = rng.uniform(*(strength or (1 - (.3 if fed is None else .23) * hard, 1.0)), m.nu)
        if fed is not None:
            left = fed[0] + rng.random() * (fed[1] - fed[0])
            s = s * np.where(left < OFF, 0, left)
        m.actuator_forcerange[:] *= s[:, None]
        m.actuator_gainprm[:, 0] *= s
        m.actuator_biasprm[:, 1] *= s
        out.append(m)
    return out


def smaller(robot, models, k):
    """These worlds with servos that are smaller by the share k, as `--servo-test` would build them: with their strength their rotor, their friction and what slows them down shrink too, by our rules.
    A servo that is only warm or short of volts keeps all three. The strength itself is in `models` already."""
    for m in models:
        for a in (m.dof_armature, m.dof_frictionloss, m.dof_damping):
            a[robot.dadr] *= k
    return models


class Trial:
    """Tries gaits in several worlds at once: some with tight gears, some with loose ones."""

    def __init__(self, robot, threads):
        self.robot, self.loose, self.threads = robot, with_play(robot, robot.play, fine=False) if robot.play else None, threads
        self.sims = [Sim(robot, threads)] + ([Sim(self.loose, threads)] if self.loose else [])
        self.floor = None

    def close(self):
        for s in self.sims + ([self.floor] if self.floor else []):
            s.close()

    def rough(self, G_, seconds, flat, bumpy, rng, much=1.0, tight=0, stops=True, sticks=None, since=None):
        """Every gait in the same few worlds with everything wrong at once, like the exam's but drawn anew: loose gears, a round and stiff floor,
        soft or stiff servos, a crooked start, noise, delay, a nudge from any side at any moment, and in every other world a stop in between.
        `tight` worlds as drawn come first, then `flat` ones, then `bumpy` ones. much: 1 = as bad as the exam. Metrics as from `run`, with
        `distance` per second of walking x seconds. sticks: steps x gaits x worlds x 4 instead of walking and stopping; since: as in `run`."""
        P, steps, parts = len(G_["freq"]), int(round(seconds / CTRL_DT)), []
        if self.robot.terrain != "flat":                    # its own ground is what it has to master
            flat, bumpy = flat + bumpy, 0
        if bumpy and not self.floor:
            b = self.robot.again(f"practice-bumps:{EXAM['bump']}")
            b.fed = self.robot.fed
            self.floor = Sim(with_play(b, b.play, fine=False) if b.play else b, self.threads)
        if "D" not in G_:
            G_ = dict(G_, D=np.zeros((P, 3, 5, self.robot.nu)))
        for sim, m, easy in ((self.sims[0], tight, True), (self.sims[-1], flat, False), (self.floor, bumpy, False)):
            if not m:
                continue
            r, k = sim.r, 0 if easy else much
            W, stiff = worlds(r, m, rng, k), np.ones(m) if easy else 8 / rng.uniform(8 - 3 * much, 8 + 2 * much, m)
            st = np.tile(r.start_state(), (m, 1))
            st[:, 1 + r.qadr] += rng.normal(0, EXAM["tilt"], (m, r.nu)) * k
            linked(r.model, st[:, 1:1 + r.model.nq])
            if sim is self.floor:
                st[:, 1 + r.fq] += rng.uniform(-4, -1, m)
                st[:, 2 + r.fq] += rng.uniform(-1.5, 1.5, m)
                st[:, 3 + r.fq] += EXAM["bump"]
            for w_, x in zip(W, stiff):
                w_.actuator_gainprm[:, 0] *= x
                w_.actuator_biasprm[:, 1] *= x
                hard_floor(w_)
            begin, side = rng.uniform(.3, .75, m) * steps, rng.uniform(0, 2 * np.pi, m)
            hit = np.stack([np.cos(side), np.sin(side)], 1) * EXAM["nudge"] * k / 5
            push = {} if easy else {j: np.tile(np.where(((j >= begin) & (j < begin + 5))[:, None], hit, 0), (P, 1)) for j in range(int(begin.min()), int(begin.max()) + 6)}
            stick, rest = np.ones((steps, m, 4)) * [1, 0, 0, 1], np.zeros(m)
            if stops and not easy:                          # stand for 0.8 to 1.6 s, from a random moment of the step
                stop, rest = rng.uniform(.25, .55, m) * steps, rng.uniform(40, 80, m) * (np.arange(m) % 2 == 0)
                at = np.arange(steps)[:, None]
                stick[(at >= stop) & (at < stop + rest)] = 0
            stick, mine = np.tile(stick, (1, P, 1)), slice(done := sum(p["fell"].shape[1] for p in parts), done + m)
            if sticks is not None:
                stick, rest = sticks[:, :, mine].reshape(steps, P * m, 4), rest * 0
            M = sim.run({a: np.repeat(b, m, 0) for a, b in G_.items()}, seconds, W * P, starts=np.tile(st, (P, 1)), latency=np.tile(rng.permutation(m) % EXAM["delay"], P),
                        noise=EXAM["noise"] * k, push=push, rng=rng, drive=commands(stick, steps),
                        stiff=np.tile(stiff, P), since=None if since is None else np.tile(since[mine], P))
            M["distance"] = M["distance"] * np.tile(steps / (steps - rest), P)
            M["strength"] = np.tile(np.array([w_.actuator_forcerange[:, 1] for w_ in W]) / r.stall, (P, 1))
            parts.append({a: b.reshape(P, m, *b.shape[1:]) for a, b in M.items() if isinstance(b, np.ndarray)})
        return {a: np.concatenate([p[a] for p in parts], 1) for a in parts[0]}

    def run(self, G_, seconds, n, rng, hard, as_drawn=True, tilt=0., drive=None, since=None, **kw):
        """Every gait in `n` worlds. Metrics have shape (gaits, worlds, ...). drive: steps x gaits x 4, or x gaits x worlds x 4; since: per world."""
        P, k = len(G_["freq"]), n // 2 if self.loose else 0       # the last k worlds have loose gears
        parts, first = [], 0
        if drive is not None and drive.ndim == 3:
            drive = np.repeat(drive[:, :, None], n, 2)
        for sim, m in zip(self.sims, (n - k, k)):
            if not m:
                continue
            mine = slice(first, first + m)
            first += m
            r = sim.r
            W = [r.model] + worlds(r, m - 1, rng, hard) if as_drawn and sim is self.sims[0] else worlds(r, m, rng, hard)
            st = np.tile(r.start_state(), (P * m, 1))
            if tilt:
                st[:, 1 + r.qadr] += rng.normal(0, tilt, (P * m, r.nu))
                linked(r.model, st[:, 1:1 + r.model.nq])
            M = sim.run({a: np.repeat(b, m, 0) for a, b in G_.items()}, seconds, W * P, starts=st,
                        latency=np.tile(np.arange(m) % 3, P), rng=rng,
                        drive=None if drive is None else drive[:, :, mine].reshape(len(drive), P * m, 4),
                        since=None if since is None else np.tile(since[mine], P), **kw)
            parts.append({a: b.reshape(P, m, *b.shape[1:]) for a, b in M.items() if isinstance(b, np.ndarray)})
        return {a: np.concatenate([p[a] for p in parts], 1) for a in parts[0]}
