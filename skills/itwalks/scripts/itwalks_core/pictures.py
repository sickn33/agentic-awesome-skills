"""Pictures and films of a robot. A computer that cannot draw gets everything else, and says why.
The 3D page is made in page.py."""
from __future__ import annotations

import math
import shutil
import subprocess
import sys
from pathlib import Path

import mujoco
import numpy as np

from .basics import NoGraphics, Problem
from .files import DRAWN
from .verdict import UNBUILT, unbuilt

NO_GRAPHICS = []            # why this computer cannot draw. A second try in the same process may end it for good: MuJoCo aborts


def canvas(m, height, width):
    """Something to draw on. Servers and containers with Linux often have no graphics library: then say so, and how to get one."""
    if not NO_GRAPHICS:
        try:
            return mujoco.Renderer(m, height, width)
        except Exception as e:
            why = str(e).strip().split("\n")[0].split(". ")[0][:200]
            NO_GRAPHICS.append("this computer cannot draw" + (". On Debian and Ubuntu this helps: sudo apt-get install libegl1 libgl1-mesa-dri" if sys.platform.startswith("linux") else "") + f" ({why})")
    raise NoGraphics(NO_GRAPHICS[0])


def drawn_size(robot):
    """How large the robot looks (m): its longest side in the standing pose, with everything that is drawn. A tall one counts for more, because pictures are wide."""
    m, d = robot.model, mujoco.MjData(robot.model)
    d.qpos[:] = robot.home
    mujoco.mj_kinematics(m, d)
    P = np.array([d.geom_xpos[g] + d.geom_xmat[g].reshape(3, 3) @ (m.geom_aabb[g][:3] + m.geom_aabb[g][3:] * (2 * np.array(k) - 1))
                  for g in range(m.ngeom) if m.geom_bodyid[g] and m.geom_rgba[g, 3] for k in np.ndindex(2, 2, 2)])
    x, y, z = np.ptp(P, 0)
    return float(max(x, y, .6 * math.hypot(x, y) + .3 * z, 1.25 * z))


def caption(size, title, line, note=UNBUILT):
    """Name, one line of facts and what this is, as a transparent picture to lay over every frame. -> (rgb, alpha, first row, last row) of the two strips"""
    from PIL import Image, ImageDraw, ImageFont
    w, h = size
    im = Image.new("RGBA", size, (27, 31, 39, 0))
    draw = ImageDraw.Draw(im)

    def fit(text, px, room):
        while px > 9 and draw.textlength(text, font=ImageFont.load_default(px)) > room:
            px -= 1
        return ImageFont.load_default(px)

    x, room = .045 * w, .91 * w
    draw.text((x, .06 * h), title, font=fit(title, round(.078 * h), room), fill=(27, 31, 39, 255), stroke_width=max(0, round(h / 900)), stroke_fill=(27, 31, 39, 255))
    draw.text((x, .163 * h), line, font=fit(line, round(.036 * h), room), fill=(70, 78, 90, 255))
    draw.text((x, .925 * h), note, font=ImageFont.load_default(max(9, round(.026 * h))), fill=(92, 100, 113, 255))
    a = np.asarray(im).astype(np.float32)
    return a[..., :3], a[..., 3:] / 255


def write_video(robot, states, path, fps=30, size=(1280, 720), seconds=None, title=None, line=(), then=None):
    """mp4 when ffmpeg is there, GIF otherwise. title, line: words in the picture; line is a list of (text, up to which state). then: a second scene."""
    m, d = robot.model, mujoco.MjData(robot.model)
    dt = m.opt.timestep
    cut = len(states) if then is not None else 1e18
    if then is not None:
        states = np.concatenate([states, then])
    n = int(min(len(states) * dt, seconds or 1e9) * fps)
    ff = shutil.which("ffmpeg")
    if not ff:
        size, fps = (480, 270), 20
        n = int(min(len(states) * dt, 6) * fps)
    ren = canvas(m, size[1], size[0])
    cam = mujoco.MjvCamera()
    cam.distance, cam.elevation = 2.7 * robot.size, -14
    look, words = None, []
    cam.distance = 2.4 * drawn_size(robot) if title else cam.distance
    for text, until in line if title else ():
        words.append((caption(size, title, text, unbuilt(robot)), until if until else 1e18))
    pipe, frames = None, []
    if ff:
        path = Path(path).with_suffix(".mp4")
        pipe = subprocess.Popen([ff, "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{size[0]}x{size[1]}",
                                 "-r", str(fps), "-i", "-", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20", "-movflags", "+faststart",
                                 str(path)], stdin=subprocess.PIPE)
    sun = m.light("sun").id if any(m.light(i).name == "sun" for i in range(m.nlight)) else None
    for k in range(n):
        d.qpos[:] = states[min(len(states) - 1, int(k / fps / dt)), 1:1 + m.nq]
        if sun is not None:
            m.light_pos[sun, :2] = d.qpos[robot.fq:robot.fq + 2] + [-1, -1.6]
        mujoco.mj_forward(m, d)
        p = d.xpos[robot.root].copy()
        p[2] = robot.height * .6 if title else p[2] * .8          # a fall goes down in the picture, the camera does not go with it
        at = int(k / fps / dt)
        look = p if look is None or at >= cut > at - 1 / fps / dt else look + (p - look) * .12
        cam.lookat[:] = look
        cam.azimuth = 128 + 14 * math.sin(2 * math.pi * k / max(n, 1))
        ren.update_scene(d, cam)
        im = ren.render()
        if words:
            (rgb, a), _ = next(x for x in words if at < x[1])
            im = (im * (1 - a) + rgb * a).astype(np.uint8)
        if pipe:
            pipe.stdin.write(im.tobytes())
        else:
            from PIL import Image
            frames.append(Image.fromarray(im))
    if pipe:
        pipe.stdin.close()
        if pipe.wait():
            raise Problem("ffmpeg could not write the video")
    else:
        path = Path(path).with_suffix(".gif")
        frames[0].save(path, save_all=True, append_images=frames[1:], duration=1000 // fps, loop=0)
    ren.close()
    return path


def snapshot(robot, path, q=None):
    """The robot from four sides, so that whoever drew it can see it."""
    from PIL import Image, ImageDraw
    m, d = robot.model, mujoco.MjData(robot.model)
    d.qpos[:] = robot.home if q is None else q
    mujoco.mj_forward(m, d)
    ren = canvas(m, 420, 560)
    ims = []
    for name, az, el in (("three-quarter", 135, -20), ("side (it goes right)", 90, -5), ("front (comes at you)", 180, -5), ("top (it goes up)", 0, -89)):
        cam = mujoco.MjvCamera()
        cam.distance, cam.azimuth, cam.elevation = 2.5 * robot.size, az, el
        cam.lookat[:] = d.xpos[robot.root] * [1, 1, .6]
        ren.update_scene(d, cam)
        im = Image.fromarray(ren.render())
        ImageDraw.Draw(im).text((12, 10), name, fill=(30, 34, 42), font_size=20)
        ims.append(im)
    out, by = Image.new("RGB", (1120, 840)), Image.Exif()
    by[0x0131] = DRAWN                                       # the tag "Software": see `ours`
    for i, im in enumerate(ims):
        out.paste(im, (560 * (i % 2), 420 * (i // 2)))
    out.save(path, exif=by)
    ren.close()
