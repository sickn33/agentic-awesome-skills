"""The ground under the robot: flat, slope, stairs or rough, how hard it is, and light and sky for pictures.
How a robot walks on it is found out in simulation.py."""
from __future__ import annotations

import math

import mujoco
import numpy as np

from .basics import Problem
from .rules import G

BEGINS = .35                # m in front of the middle of the robot: there the stairs, the slope or the rough ground begin


def add_terrain(spec, terrain):
    """flat | slope:DEG | stairs:HEIGHT_M | rough:HEIGHT_M. Returns height(x, y)."""
    kind, _, arg = str(terrain).partition(":")
    w = spec.worldbody
    base = [.93, .94, .95, 1]
    try:
        val = float(arg) if arg else None
    except ValueError:
        raise Problem(f"terrain {terrain!r}: {arg!r} is not a number")
    w.add_geom(name="ground", type=G.mjGEOM_PLANE, size=[0, 0, 1], rgba=base)
    if kind == "flat":
        return lambda x, y: np.zeros_like(x)
    if kind == "slope":
        a = math.radians(val or 10)
        if not 0 < a < math.radians(40):
            raise Problem("slope must be between 0 and 40 degrees")
        x0, L = BEGINS, 12.0
        w.add_geom(name="ground_slope", type=G.mjGEOM_BOX, size=[L, 4, .5], rgba=[.80, .84, .88, 1],
                   pos=[x0 + L * math.cos(a) + .5 * math.sin(a), 0, L * math.sin(a) - .5 * math.cos(a)],
                   quat=[math.cos(-a / 2), 0, math.sin(-a / 2), 0])
        return lambda x, y: np.maximum(0, (x - x0) * math.tan(a))
    if kind == "stairs":
        h, run, x0 = val or .02, .25, BEGINS
        for i in range(24):
            w.add_geom(name=f"ground_step{i}", type=G.mjGEOM_BOX, size=[run / 2, 4, (i + 1) * h / 2],
                       pos=[x0 + run * (i + .5), 0, (i + 1) * h / 2],
                       rgba=[.72, .78, .84, 1] if i % 2 else [.82, .86, .90, 1])
        return lambda x, y: np.clip(np.ceil((x - x0) / run), 0, 24) * h
    if kind == "rough":
        h, c, nx, ny, x0 = val or .015, .12, 60, 17, .3
        H = np.random.default_rng(7).uniform(0, h, (nx, ny))
        for i in range(nx):
            for j in range(ny):
                v = H[i, j]
                w.add_geom(name=f"ground_r{i}_{j}", type=G.mjGEOM_BOX, size=[c / 2, c / 2, v / 2 + .01],
                           pos=[x0 + c * (i + .5), c * (j - ny // 2), v / 2 - .01],
                           rgba=[*(np.array([.70, .77, .84]) + .2 * v / h), 1])

        def height(x, y):
            i, j = np.floor((x - x0) / c).astype(int), np.round(y / c).astype(int) + ny // 2
            ok = (i >= 0) & (i < nx) & (j >= 0) & (j < ny)
            return np.where(ok, H[np.clip(i, 0, nx - 1), np.clip(j, 0, ny - 1)], 0)
        return height
    if kind in ("bumps", "practice-bumps"):         # cables, door strips, rug edges: one height every 2.5 cm. The exam has a floor of its own
        h, nx, ny = val or .006, 480, 240
        spec.add_hfield(name="ground_bumps", size=[6, 3, h, .05], nrow=ny, ncol=nx, userdata=np.random.default_rng(12 if kind == "bumps" else 11).uniform(0, 1, nx * ny).tolist())
        w.add_geom(name="ground_bumps", type=G.mjGEOM_HFIELD, hfieldname="ground_bumps", rgba=[.80, .84, .88, 1])
        return lambda x, y: np.zeros_like(x)
    raise Problem(f"unknown terrain {terrain!r}: use flat, slope:10, stairs:0.02 or rough:0.015")


def hard_floor(m):
    """The search walks on MuJoCo's default floor, which gives way over 20 ms, with friction as a pyramid. Here it is 10 ms, four times as stiff, and friction is round."""
    m.opt.cone, m.opt.impratio, m.geom_solref[:] = mujoco.mjtCone.mjCONE_ELLIPTIC, 5, [.01, 1]


def ground_geoms(m):
    return [dict(s=m.geom_size[g].tolist(), p=m.geom_pos[g].tolist(), q=m.geom_quat[g].tolist(),
                 c=[round(float(v), 3) for v in m.geom_rgba[g, :3]])
            for g in range(m.ngeom) if m.geom(g).name.startswith("ground") and m.geom_type[g] == G.mjGEOM_BOX]


def dress(spec):
    """Light, sky and floor for pictures; no effect on physics."""
    v = spec.visual
    v.headlight.ambient, v.headlight.diffuse, v.headlight.specular = [.42] * 3, [.28] * 3, [.05] * 3
    v.rgba.haze, v.quality.shadowsize, v.quality.offsamples = [.914, .929, .945, 1], 8192, 8
    v.map.fogstart, v.map.fogend = 3, 12
    sky = spec.add_texture(name="sky", type=mujoco.mjtTexture.mjTEXTURE_SKYBOX, builtin=mujoco.mjtBuiltin.mjBUILTIN_GRADIENT,
                           width=64, height=384)
    sky.rgb1, sky.rgb2 = [.88, .905, .93], [.914, .929, .945]
    tex = spec.add_texture(name="grid", type=mujoco.mjtTexture.mjTEXTURE_2D, builtin=mujoco.mjtBuiltin.mjBUILTIN_CHECKER,
                           width=300, height=300, mark=mujoco.mjtMark.mjMARK_EDGE)
    tex.rgb1, tex.rgb2, tex.markrgb = [.985, .99, 1], [.955, .965, .98], [.80, .83, .87]
    mat = spec.add_material(name="grid", texrepeat=[4, 4], texuniform=True, reflectance=.03)
    mat.textures[mujoco.mjtTextureRole.mjTEXROLE_RGB] = "grid"
    for g in spec.worldbody.geoms:
        if g.name == "ground":
            g.material = "grid"
    # MuJoCo's own lights only cast a good shadow near the subject, so this one follows the robot
    spec.worldbody.add_light(name="sun", pos=[-1, -1.6, 3], dir=[.33, .52, -1], diffuse=[.62, .60, .56],
                             specular=[.15] * 3, castshadow=True, type=mujoco.mjtLightType.mjLIGHT_DIRECTIONAL)
