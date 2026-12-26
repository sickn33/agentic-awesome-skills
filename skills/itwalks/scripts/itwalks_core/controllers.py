"""Whose walk is examined: a gait of this tool (`Own`), or a controller.py that somebody wrote (`Outside`). Runs their code, stops it when it hangs, and says what is wrong with it.
Their file is run as it is, with the rights of whoever typed the command: read it first if you do not know where it is from."""
from __future__ import annotations

import contextlib
import inspect
import io
import os
import signal
import sys
import threading
import time
import types
import weakref
from pathlib import Path

import mujoco
import numpy as np

from .basics import Problem
from .gait import as_batch, commands, steers
from .rules import CTRL_DT, EXAM

COMMANDS = ("forward", "side", "turn", "go")
LOOK = 30.0                 # s: so far we look for the walk of a controller that has its own clock
WALK = 8.0                  # s: shorter walks cannot be examined
PATIENCE = 20.0             # s for one answer of somebody's act()


class Own:
    """A gait of this tool, as the exam wants it: something that can run n copies in a Sim."""
    stops, needs, lead, over = True, None, 0, None

    def __init__(self, gait):
        self.gait = gait
        self.turns = bool(steers(gait) and gait["drive"]["turn"])

    def run(self, sim, n, seconds, stick=None, **kw):
        D = steers(self.gait)["waves"] if steers(self.gait) else np.zeros((3, 5, sim.r.nu))
        G_ = as_batch(dict(self.gait, D=D) if stick is not None else {k: v for k, v in self.gait.items() if k != "D"}, n)
        return sim.run(G_, seconds, drive=None if stick is None else commands(stick, len(stick)), **kw)

    def rest(self, robot, sim):
        return robot.home[robot.qadr]


class Mumble(io.TextIOBase):
    """Where the print() of somebody's controller goes: the exam asks it 250,000 times. The first lines to stderr, the rest nowhere."""
    said = 0

    def write(self, text):
        if self.said < 10:
            self.said += text.count("\n")
            sys.stderr.write(text + ("  (your controller prints more; the exam leaves that out)\n" if self.said >= 10 else ""))
        return len(text)


class Outside:
    """Somebody else's controller.py: act(t), act(t, qpos, qvel) or act(t, qpos, qvel, forward=1, turn=0), or a Controller class like the one this tool writes. It returns the
    joint targets in radians, as {joint: angle} or as a list in the order of the motors in the file. Without `forward` it keeps its own clock: it stands, walks and stops when it wants.
    Every world gets its own fresh copy, because such files like to keep their state in globals."""

    def __init__(self, path, robot):
        self.path, self.robot, self.mumble, self.since, self.late = Path(path), robot, Mumble(), None, False
        if threading.current_thread() is threading.main_thread():
            if signal.getsignal(signal.SIGINT) == signal.SIG_IGN:            # started with & in a script: then nothing could interrupt somebody's endless loop
                signal.signal(signal.SIGINT, signal.default_int_handler)
            threading.Thread(target=self.watch, args=(weakref.ref(self),), daemon=True).start()
        try:
            self.code = compile(self.path.read_text(encoding="utf-8"), str(path), "exec")
        except (OSError, SyntaxError, UnicodeDecodeError, ValueError) as e:
            raise Problem(f"{path}: cannot read it: {e}")
        m = self.model = robot.facts["probe"] if robot.facts else robot.model
        drives = [a for a in range(m.nu) if m.actuator_trntype[a] == mujoco.mjtTrn.mjTRN_JOINT]
        self.order = [m.joint(m.actuator_trnid[a, 0]).name for a in drives] or list(robot.names)
        if sorted(self.order) != sorted(robot.names):
            raise Problem(f"{robot.name}: the exam needs one motor per joint; the file drives {self.order}, but {robot.names} were understood")
        self.pick = [self.order.index(n) for n in robot.names]
        self.called = {m.actuator(a).name: m.joint(m.actuator_trnid[a, 0]).name for a in drives if m.actuator(a).name} | {n: n for n in robot.names}      # a dict may name joints or motors
        act, self.own = self.fresh()
        try:
            P = inspect.signature(act).parameters
        except (TypeError, ValueError) as e:
            raise Problem(f"{self.path}: cannot see what act() takes: {e}")
        plain_ = [p for p in P.values() if p.kind in (p.POSITIONAL_ONLY, p.POSITIONAL_OR_KEYWORD) and p.name not in COMMANDS]
        self.own = self.own or bool(plain_) and plain_[0].name in ("model", "m")                      # act(model, data)
        need = [p.name for p in plain_[2 if self.own else 3:] if p.default is p.empty] + [p.name for p in P.values() if p.kind is p.KEYWORD_ONLY and p.default is p.empty and p.name not in COMMANDS]
        if need:
            raise Problem(f"{self.path}: act() also wants {', '.join(need)}. The exam can give it t, qpos, qvel, forward, side and turn")
        self.args = 3 if any(p.kind is p.VAR_POSITIONAL for p in P.values()) else min(3, len(plain_))
        self.takes = {n for n in COMMANDS if n in P}
        if any(p.kind is p.VAR_KEYWORD for p in P.values()):
            self.takes |= {n for n in COMMANDS[:3] if n not in P and self.listens(n)}
        self.stops, self.turns = "forward" in self.takes, "turn" in self.takes
        self.needs = None
        self.lead, self.over, self.still = self.clock()

    @staticmethod
    def watch(me):
        """Runs beside the exam: a loop without an end in somebody's file is interrupted and named."""
        while (x := me()) is not None:
            if x.since and time.monotonic() - x.since > PATIENCE:
                x.since, x.late = None, True
                signal.pthread_kill(threading.main_thread().ident, signal.SIGINT) if hasattr(signal, "pthread_kill") else signal.raise_signal(signal.SIGINT)       # Windows: this one also ends a time.sleep
            del x
            time.sleep(.25)

    @contextlib.contextmanager
    def theirs(self, doing):
        """Around every call of somebody's code."""
        was, sys.stdout, self.since = sys.stdout, self.mumble, time.monotonic()
        try:
            yield
        except KeyboardInterrupt:
            if not self.late:
                raise
            raise Problem(f"{self.path}: {doing} did not come back within {PATIENCE:.0f} s. Is there a loop without an end, a sleep, or does it wait for a port? act() has to answer at once, 50 times a second")
        finally:
            sys.stdout, self.since = was, None

    def fresh(self):
        mod = types.ModuleType("itwalks_controller")
        mod.__file__ = str(self.path)
        sys.modules[mod.__name__] = mod
        here = str(self.path.resolve().parent)
        for k in [k for k, x in sys.modules.items() if str(getattr(x, "__file__", None) or "").startswith(here + os.sep)
                  and "site-packages" not in x.__file__ and k.split(".")[0] not in ("__main__", __package__)]:
            # its helper files start afresh too; not the packages of a .venv in their folder (numpy cannot be loaded twice), and not we, if this skill lies below it
            del sys.modules[k]
        sys.path.insert(0, str(self.path.resolve().parent))
        try:
            with self.theirs("loading it"):
                exec(self.code, mod.__dict__)
                if callable(getattr(mod, "act", None)):
                    return mod.act, False
                if hasattr(mod, "Controller"):
                    return mod.Controller(self.model).act, True
        except Problem:
            raise
        except (Exception, SystemExit) as e:
            raise Problem(f"{self.path}: does not load: {type(e).__name__}: {e}")
        finally:
            sys.path.pop(0)
        raise Problem(f"{self.path}: needs a function act(t, qpos, qvel, forward=1, turn=0) that returns the joint targets in radians: {{joint: angle}}, or a list with one number per motor")

    def ask(self, act, t, q, v, say):
        """One call of somebody's act(), whatever it takes and whatever it returns -> targets in the order of robot.names."""
        r = self.robot
        try:
            with self.theirs("act()"):
                u = act(self.model, types.SimpleNamespace(qpos=q, qvel=v, time=t), **say) if self.own else act(*(t, q, v)[:self.args], **say)
        except Problem:
            raise
        except (Exception, SystemExit) as e:
            raise Problem(f"{self.path}: act() stopped at t = {t:.2f} s: {type(e).__name__}: {e}")
        if isinstance(u, dict):
            got = {self.called.get(k, k): x for k, x in u.items()}
            if set(got) != set(r.names):
                gone, more = [n for n in r.names if n not in got], [str(k) for k in got if k not in r.names]
                raise Problem(f"{self.path}: act() must return an angle for every joint. " + (f"Missing: {', '.join(gone)}. " if gone else "") + (f"Not in the robot: {', '.join(more)}." if more else ""))
            u, sort = [got[n] for n in r.names], None
        else:
            sort = self.pick
        try:
            u = np.asarray(u, float).ravel()
        except (TypeError, ValueError) as e:
            raise Problem(f"{self.path}: act() must return {r.nu} finite numbers, or a dict {{joint: angle}}: {e}")
        if len(u) != r.nu or not np.isfinite(u).all():
            raise Problem(f"{self.path}: act() must return {r.nu} finite numbers, got {len(u)}: {u[:4]}...")
        if np.abs(u).max() > 7:
            raise Problem(f"{self.path}: act() returned {u[np.abs(u).argmax()]:.0f} at t = {t:.2f} s. The targets are angles in radians, not degrees")
        return u if sort is None else u[sort]

    def shared(self):
        """Joints of the file that are in the robot: a ball that lay beside it is not."""
        there = {self.robot.model.joint(j).name for j in range(self.robot.model.njnt)}
        return [j for j in range(self.model.njnt) if self.model.joint(j).name in there]

    def standing(self, seconds, **say):
        """What it commands if nothing ever moves: steps x joints."""
        m, act = self.model, self.fresh()[0]
        d = mujoco.MjData(m)
        for j in self.shared():
            k = self.robot.model.joint(m.joint(j).name)
            d.qpos[m.jnt_qposadr[j]:m.jnt_qposadr[j] + len(k.qpos0)] = self.robot.home[k.qposadr[0]:k.qposadr[0] + len(k.qpos0)]
        return np.array([self.ask(act, k * CTRL_DT, d.qpos.copy(), np.zeros(m.nv), say) for k in range(int(seconds / CTRL_DT))])

    def listens(self, name):
        """act(*args, **more) says nothing about what it takes. Does it change its mind when it is told something else?"""
        try:
            return bool(np.abs(self.standing(2, **{name: 1.0}) - self.standing(2, **{name: 0.0})).max() > .005)
        except Problem:
            return False

    def clock(self):
        """When does it begin to walk by itself, when does it stop, and how does it stand before? (steps, steps or None, pose or None). Found by asking it 30 s long."""
        U, w = self.standing(LOOK, **{k: float(k in ("forward", "go")) for k in self.takes}), 30
        busy = np.ptp(np.lib.stride_tricks.sliding_window_view(U, w, 0), axis=2).max(1) > .02            # does it move within the next 0.6 s?
        if not busy.any():
            return 0, None, None
        edge = np.flatnonzero(np.diff(np.concatenate([[0], busy, [0]])))
        a, b = max(zip(edge[::2], edge[1::2]), key=lambda x: x[1] - x[0])                               # the longest time without a rest
        lead = int(a + (np.abs(U[a:a + w + 1] - U[a]).max(1) > .002).argmax()) - 1                       # the last step before anything moves
        lead, over = lead if lead >= 5 else 0, None if b == len(busy) else int(b)
        if self.stops:
            return lead, None, U[lead] if lead else None
        if over is not None and (over - lead) * CTRL_DT < WALK:
            raise Problem(f"{self.path}: by its own clock it walks for only {(over - lead) * CTRL_DT:.1f} s. The exam needs {EXAM['seconds']:.0f} s: let it walk on, or give act() a `forward` that starts and stops it")
        return lead, over, U[lead] if lead else U[-1] if over else None

    def policy(self, r, n, stick=None, noise=0., rng=None, lead=0):
        """What Sim.run calls. The controller gets the layout of its own file, tilt and rates with noise, and no position: nothing on board measures it."""
        m0, acts = self.model, [self.fresh()[0] for _ in range(n)]
        maps = []
        for j in self.shared():
            k = r.model.joint(m0.joint(j).name)
            maps.append((m0.jnt_qposadr[j], k.qposadr[0], len(k.qpos0), m0.jnt_dofadr[j], k.dofadr[0], 6 if len(k.qpos0) == 7 else 1))
        free = next(x for x in maps if x[2] == 7)
        start, out = {}, np.tile(self.robot.home[self.robot.qadr], (n, 1))

        def call(k, qpos, qvel, alive):
            Q, V = np.zeros((n, m0.nq)), np.zeros((n, m0.nv))
            for a, b, w, e, g, v in maps:
                Q[:, a:a + w], V[:, e:e + v] = qpos[:, b:b + w], qvel[:, g:g + v]
            here = start.setdefault("at", Q[:, free[0]:free[0] + 3].copy())
            Q[:, free[0]:free[0] + 3], V[:, free[3]:free[3] + 3] = here, 0
            if noise:
                q = Q[:, free[0] + 3:free[0] + 7]
                q += .5 * np.stack([-(q[:, 1:] * (e := rng.normal(0, noise, (n, 3)))).sum(1), *(q[:, :1] * e + np.cross(q[:, 1:], e)).T], 1)     # turned by e
                q /= np.linalg.norm(q, axis=1, keepdims=True)
                V[:, free[3] + 3:free[3] + 6] += rng.normal(0, 5 * noise, (n, 3))
            for i in np.flatnonzero(alive):                         # one that has fallen keeps its last command
                f, s, t, go = (1, 0, 0, 1) if stick is None else stick[min(max(0, k - lead), len(stick) - 1)][i]
                say = dict(forward=f * go, side=s * go, turn=t * go, go=go)
                out[i] = self.ask(acts[i], k * CTRL_DT, Q[i], V[i], {a: float(b) for a, b in say.items() if a in self.takes})
            return out.copy()
        call.n = n
        return call

    def run(self, sim, n, seconds, stick=None, **kw):
        return sim.run(None, seconds, policy=self.policy(sim.r, n, stick, kw.get("noise", 0), kw.get("rng"), self.lead), lead=self.lead, **kw)

    def rest(self, robot, sim):
        """The pose it takes when it is told to do nothing, or in which it stands before it walks; the file's own pose if it never comes to rest."""
        if not self.stops:
            return robot.home[robot.qadr] if self.still is None else np.clip(self.still, *robot.range.T)
        U = sim.run(None, 3.0, policy=self.policy(robot, 1, np.zeros((1, 1, 4))), record=True, low=-1)["ctrl"][0]
        still = len(U) == 150 and np.ptp(U[-40:], axis=0).max() < .035
        return U[-1] if still else robot.home[robot.qadr]

    def senses(self, states):
        """Show it the same walk three times: as it was, with frozen joint angles, with a frozen motion sensor. What changes its mind? states: from its first step."""
        r = self.robot
        p, nq, nv = self.policy(r, 3), r.model.nq, r.model.nv
        first, diff = None, np.zeros(2)
        for k, x in enumerate(states[3::4][:250 + self.lead]):
            Q, V = np.tile(x[1:1 + nq], (3, 1)), np.tile(x[1 + nq:1 + nq + nv], (3, 1))
            first = (Q.copy(), V.copy()) if first is None else first
            Q[1, r.qadr], V[1, r.dadr] = first[0][1, r.qadr], 0
            Q[2, r.fq + 3:r.fq + 7], V[2, r.fv + 3:r.fv + 6] = first[0][2, r.fq + 3:r.fq + 7], 0
            u = p(k, Q, V, np.ones(3, bool))
            diff = np.maximum(diff, np.abs(u[1:] - u[0]).max(1))
        self.needs = dict(joint_angles=bool(diff[0] > .005), motion_sensor=bool(diff[1] > .005))


def walker_for(gait):
    return Own(gait) if isinstance(gait, dict) else gait
