"""How a robot stands, by its geometry alone: on its feet or on its knees, along x or sideways, and where its lowest point is. Also joints that follow other joints.
Nothing is simulated here. Whether it holds its pose is asked in exam.py."""
from __future__ import annotations

import math

import mujoco
import numpy as np

from .rules import EXAM, G

SIDEWAYS = ("Nearly all joints turn around the x axis, so the legs swing sideways: this robot seems to be drawn along y, and here it has to walk along +x. "
            "Turn it: quat=\"0.7071 0 0 -0.7071\" on its trunk makes +y its front.")
SIDEWAYS_URDF = SIDEWAYS.partition("Turn it:")[0] + ("Turn it: <link name=\"front\"/> and <joint name=\"turned\" type=\"fixed\"><parent link=\"front\"/><child link=\"THE FIRST LINK\"/><origin rpy=\"0 0 -1.5708\"/></joint>, "
                                                      "with the name of the link that is the first now, make +y its front.")


def coupled(m):
    """Joints that follow another one through the file (`<equality><joint/>`, `mimic`), leaders first: (follower, leader, polynomial). MuJoCo pulls them along while it
    simulates; whoever sets angles without it has to do the same, see `linked` and `chained`."""
    known, out = set(m.actuator_trnid[:, 0].tolist()), []

    def way(a, b, c):                                        # written the other way round: the motor sits on the first one
        return (b, a, np.array([-c[0] / c[1], 1 / c[1], 0, 0, 0])) if a in known and b not in known and c[1] and not c[2:].any() else (a, b, c)
    todo = [way(int(m.eq_obj1id[e]), int(m.eq_obj2id[e]), m.eq_data[e, :5]) for e in range(m.neq) if m.eq_type[e] == mujoco.mjtEq.mjEQ_JOINT and m.eq_active0[e] and m.eq_obj2id[e] >= 0]
    todo = [x for x in todo if x[0] not in known]
    while todo:
        x = next((x for x in todo if x[1] in known), todo[0])
        todo.remove(x)
        known.add(x[0])
        out.append(x)
    return out


def linked(m, q):
    """Joint angles (the last axis like qpos) with every joint that follows another one where that one takes it. Changes q and returns it."""
    for a, b, c in coupled(m):
        a, b = m.jnt_qposadr[a], m.jnt_qposadr[b]
        q[..., a] = m.qpos0[a] + np.polynomial.polynomial.polyval(q[..., b] - m.qpos0[b], c)
    return q


def chained(m, J, q):
    """A Jacobian (the last axis like qvel) in which a joint also moves what follows it. Changes J and returns it."""
    for a, b, c in reversed(coupled(m)):
        x = q[m.jnt_qposadr[b]] - m.qpos0[m.jnt_qposadr[b]]
        J[..., m.jnt_dofadr[b]] += J[..., m.jnt_dofadr[a]] * (c[1:] @ (np.arange(1, 5) * x ** np.arange(4)))
    return J


def sideways(robot):
    """Are its legs made to walk along y? Then nearly all of them turn around x, and no hip that turns around the upright axis swings a foot forward, as in a hexapod."""
    d = mujoco.MjData(robot.model)
    d.qpos[:] = robot.home
    mujoco.mj_kinematics(robot.model, d)
    x, _, z = (np.abs(d.xaxis[robot.joint]) > .8).sum(0)
    return x > .6 * robot.nu and z < len(robot.feet) / 2


def knees(robot, poses):
    """Does it stand or walk on its knees? How often (0 to 1) a leg that touches the floor in these poses (qpos) does it with a part above its last one, or with the last one less than half way from its joint to its far end.
    Only for four feet or more: two or three legs stand on flat feet, right under their last joint. More legs may have them too: three joints of a leg around parallel axes are hip, knee and ankle, and the last part is a foot."""
    if len(robot.feet) < 4:
        return 0.0
    m, d, up, last, flat, touch = robot.model, mujoco.MjData(robot.model), {}, {}, set(), []
    d.qpos[:] = robot.home
    mujoco.mj_kinematics(m, d)
    mujoco.mj_comPos(m, d)
    hinge = lambda b: d.xanchor[m.body_jntadr[b] + m.body_jntnum[b] - 1].copy()
    for i, (b, _, gs) in enumerate(robot.feet):
        far, same, k = 0.0, 0, int(b)
        for g in gs:
            v = m.geom_dataid[g] if m.geom_type[g] == G.mjGEOM_MESH else -1
            P = m.mesh_vert[m.mesh_vertadr[v]:m.mesh_vertadr[v] + m.mesh_vertnum[v]] @ d.geom_xmat[g].reshape(3, 3).T if v >= 0 else np.zeros((1, 3))
            far = max(far, np.linalg.norm(P + d.geom_xpos[g] - hinge(b), axis=1).max() + (0 if v >= 0 else m.geom_rbound[g]))
        while k and k != robot.root:
            up[k] = -1 if k in up else i                     # a spine carries several legs and is part of none
            same += sum(abs(d.xaxis[j] @ d.xaxis[m.body_jntadr[b] + m.body_jntnum[b] - 1]) > .9 for j in range(m.body_jntadr[k], m.body_jntadr[k] + m.body_jntnum[k]))
            k = int(m.body_parentid[k])
        last[b] = i, far
        flat |= {i} if same > 2 else set()
    for q in poses:
        d.qpos[:] = q
        mujoco.mj_forward(m, d)
        near = {}
        for c in d.contact:
            a, b = (int(m.geom_bodyid[g]) for g in c.geom)
            if a and b:                                      # two parts of the robot
                continue
            b = a or b
            while b and b not in last and not m.body_jntnum[b]:
                b = int(m.body_parentid[b])
            if b in last:
                i, far = last[b]
                near[i] = min(near.get(i, 1), 1 if i in flat else np.linalg.norm(c.pos - hinge(b)) / far)
            elif up.get(b, -1) >= 0:                         # above a flat foot the end of the shin may touch too, right beside it
                near[up[b]] = near.get(up[b], 1) if up[b] in flat else 0
        touch += near.values()
    return float(np.mean([x < EXAM["knee"] for x in touch])) if touch else 0.0


def kneels(robot):
    """Said before anything is simulated: that it stands on its knees, or on some of its legs only, and how to change that. "" if it stands on its feet."""
    how = "Try another pose. " if robot.stands else "" if robot.posed else "The file does not say how it stands, so all joints are at 0. "
    few_, legs = short_of_feet(robot)
    if few_:
        return f"Only {few_} of its {legs} legs reach the floor. {how}" + stand_so(robot)
    q = robot.home.copy()
    q[robot.fq + 2] -= .001 + .02 * robot.height             # a little into the floor, so that every leg touches it that nearly does
    if not knees(robot, [q]):
        return ""
    says = "It stands on its knees: the floor touches a leg close to the last joint, not at the end of the leg. "
    if isinstance(robot.source, dict):
        return says + "Draw the lower legs steeper."
    return says + how + stand_so(robot)


def short_of_feet(robot):
    """How many of the legs of somebody's file stand on the floor, and how many there are; (0, 0) if all of them do. A leg: as many joints as one that stands there, so arms and heads mostly are none."""
    if isinstance(robot.source, dict) or len(robot.feet) < 2:
        return 0, 0
    m, limbs = robot.model, {}

    def limb(b):
        while m.body_parentid[b] and m.body_weldid[m.body_parentid[b]] != m.body_weldid[robot.root]:
            b = int(m.body_parentid[b])
        return int(b)
    for j in robot.joint:
        limbs[limb(m.jnt_bodyid[j])] = limbs.get(limb(m.jnt_bodyid[j]), 0) + 1
    down = {limb(b) for b, _, _ in robot.feet}
    legs = [b for b, n in limbs.items() if b in down or n in {limbs.get(x) for x in down}]
    return (len(down), len(legs)) if len(down) == len(robot.feet) < len(legs) else (0, 0)


def stand_so(robot):
    """How to say in which pose it stands, with the joints of its first leg."""
    m, b, own, some = robot.model, robot.feet[0][0] if robot.feet else 0, {}, []
    for n, j, r in zip(robot.names, robot.joint, np.degrees(robot.range)):
        if not b or m.jnt_bodyid[j] == b or robot._under(m, b, m.jnt_bodyid[j]):
            own[n] = f"{n} ({r[0]:.0f} to {r[1]:.0f})"
            some = [*some, (n, r)][-2:]
    some = [f"{n}={next((x for x in (v, -v) if r[0] <= x <= r[1]), round(r.mean()))}" for (n, r), v in zip(some, (20, -30))]
    return (f"Give its standing pose in degrees, as the joints count them: --stand \"{', '.join(some)}\", where * stands for any letters. {'The joints of one leg' if b else 'Its joints'}: {', '.join([*own.values()][:6])}{', ...' if len(own) > 6 else ''}. "
            "Then look at the picture.")


def stance(robot):
    """How it stands, if not as drawn: whoever builds it compares the two."""
    out = []
    if robot.bent:
        out.append("The legs were drawn straight, and a straight leg cannot step, so it stands with bent knees.")
    if robot.eased:
        out.append(f"It stands with its feet {robot.eased:.0%} closer to the hips than drawn: with the legs that wide, the servos would get too warm just standing. The parts stay as drawn, only the angles differ.")
    return out


def lowest(m, d, g):
    """Lowest world z of a geom."""
    R, p, s, t = d.geom_xmat[g].reshape(3, 3), d.geom_xpos[g], m.geom_size[g], m.geom_type[g]
    r = np.abs(R[2])
    if t == G.mjGEOM_SPHERE:
        return p[2] - s[0]
    if t == G.mjGEOM_CAPSULE:
        return p[2] - s[0] - r[2] * s[1]
    if t == G.mjGEOM_CYLINDER:
        return p[2] - r[2] * s[1] - s[0] * math.sqrt(max(0, 1 - r[2] ** 2))
    if t == G.mjGEOM_ELLIPSOID:
        return p[2] - np.linalg.norm(R[2] * s)
    if t == G.mjGEOM_MESH:
        i = m.geom_dataid[g]
        v = m.mesh_vert[m.mesh_vertadr[i]:m.mesh_vertadr[i] + m.mesh_vertnum[i]]
        return p[2] + (v @ R[2]).min()
    return p[2] - r @ s


def scissors(robot):
    """Do all joints that move a foot turn around the same sideways axis, as in a dog or a crab with two servos per leg? Then no foot can step sideways, and the
    robot turns only by letting its feet slip. Not for two legs: they learn to steer in another way."""
    d = mujoco.MjData(robot.model)
    d.qpos[:] = robot.home
    mujoco.mj_kinematics(robot.model, d)
    legs = np.abs(np.array(robot.jac)).max((0, 1)) > 1e-6 if len(robot.feet) > 3 else []
    return len(legs) > 0 and bool((np.abs(d.xaxis[robot.joint][legs, 1]) > .97).all())
