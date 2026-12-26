"""Reads a URDF as people publish it: finds its shape files, makes heavy ones coarser, and mends what MuJoCo would refuse. Says what it did.
A stranger's file may be anything, so there are limits (MOST), and nothing outside the folders of its project is opened. What the robot then is, is decided in foreign.py."""
from __future__ import annotations

import contextlib
import copy
import filecmp
import math
import os
import re
import shlex
import tempfile
import types
import urllib.parse
import xml.etree.ElementTree as ET
from pathlib import Path
from xml.parsers import expat

import mujoco
import numpy as np

from .basics import Problem, few, harmless, shown_path
from .rules import G

# A stranger's file may be anything: beyond this it is not read. text, shape, shapes: bytes of the URDF, of one shape and of all. files: how many names are looked at.
# up: how many folders above the file may belong to its project. triangles: of all shapes together; with more the largest are made coarser, or the page gets slow
MOST = dict(text=20e6, links=2000, shape=150e6, shapes=600e6, files=30000, up=4, triangles=200000)
DRAWINGS = {"mesh", "meshes", "stl", "stls", "obj", "objs", "dae", "cad", "visual", "visuals", "collision", "collisions", "assets"}       # what people call the folder with the shapes
SHAPE_FILES = (".stl", ".obj", ".msh")
STL = np.dtype([("n", "<f4", 3), ("v", "<f4", (3, 3)), ("a", "<u2")])
MENDED = {}


def amount(text):
    """A number out of a URDF. What is none counts as 0, as if it were not there."""
    try:
        x = float(text)
    except (TypeError, ValueError):
        return 0.0
    return x if math.isfinite(x) else 0.0


def read_urdf(path, rows=None):
    """The XML of a URDF, only as text: nothing in it can load another file or blow itself up. rows: a dict to fill with the line of every element.
    ROS and MuJoCo forgive a lot that XML forbids, so people publish it: `--` in a comment, an empty line before the first, a bare &, ° as one byte, <sensor:camera> without saying what `sensor` is."""
    path = Path(path)
    if path.stat().st_size > MOST["text"]:
        raise Problem(f"{path}: {path.stat().st_size / 1e6:.0f} MB of text. A URDF has a few thousand lines; this one is not read")
    raw = path.read_bytes()
    try:
        text = raw.decode("utf-16" if raw[:2] in (b"\xff\xfe", b"\xfe\xff") else "utf-8-sig")
    except UnicodeDecodeError:
        text = raw.decode("latin-1")
    text = re.sub(r"[^\t\n\r -\ud7ff\ue000-\ufffd\U00010000-\U0010ffff]", " ", text)
    *said, rest = text.split("-->")                          # comments go, their lines stay, or the lines that we name would be wrong
    text = "".join(x + "\n" * y.count("\n") if c else x + "-->" for x, c, y in (x.partition("<!--") for x in said)) + rest
    if "<!ENTITY" in text:
        raise Problem(f"{path}: it defines XML entities. No URDF needs them, and they can load other files, so it is not read")
    a, b = re.search(r"<\w|$", text).start(), text.rfind("</robot>") + 8
    text = "\n" * text.count("\n", 0, a) + re.sub(r"&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[\da-fA-F]+);)", "&amp;", text[a:b if b > 7 else None])
    tree, xml, deep, rows = ET.TreeBuilder(), expat.ParserCreate(), [], {} if rows is None else rows

    def start(tag, attrib):
        deep.append(tag)
        if len(deep) > 100:
            raise Problem(f"{path}: its elements lie more than 100 deep in each other. This is no URDF")
        rows[tree.start(tag, attrib)] = xml.CurrentLineNumber
    xml.StartElementHandler, xml.EndElementHandler = start, lambda tag: (deep.pop(), tree.end(tag))
    try:
        xml.Parse(text, True)
    except expat.ExpatError as e:
        raise Problem(f"{path}: not valid XML: {e}")
    root = tree.close()
    if root.tag != "robot":
        raise Problem(f"{path}: this is no URDF. That begins with <robot>, this with <{harmless(root.tag)}>" + (": a MuJoCo file, call it .xml" if root.tag == "mujoco" else ""))
    macros = [x for x in root.iter() if x.tag.startswith("xacro:") and x.tag not in ("xacro:property", "xacro:arg")]
    if macros or any(re.search(r"\$\{|\$\(arg", v) for x in root for y in x.iter() for v in y.attrib.values()):
        raise Problem(xacro_says(path))
    return root


def xacro_says(path):
    return f"{path}: this is a xacro template, not a finished URDF. The program `xacro`, which comes with ROS, fills it in:  xacro {shlex.quote(Path(path).name)} > robot.urdf"


def laid(root, rows):
    """It as text again, every element on the line that it has in the file: MuJoCo names lines when it does not like something."""
    at = rows[root]

    def put(x):
        nonlocal at
        for k, y in enumerate(x):
            gap = max(0, rows.get(y, at) - at)
            at += gap
            if k:
                x[k - 1].tail = "\n" * gap
            else:
                x.text = "\n" * gap
            put(y)
    put(root)
    return "\n" * (rows[root] - 1) + ET.tostring(root, encoding="unicode")


def welded(root):
    """Links of a URDF that are fixed to each other are one part: every link -> the uppermost one of its part."""
    up = {j.find("child").get("link"): j.find("parent").get("link") for j in root.findall("joint") if j.get("type") == "fixed" and j.find("child") is not None and j.find("parent") is not None}
    out = {}
    for l in root.findall("link"):
        n, seen = l.get("name"), set()
        while n in up and n not in seen:                     # not for ever, if somebody fixed them in a ring
            seen.add(n)
            n = up[n]
        out[l.get("name")] = n
    return out


def weightless(root):
    """Parts of a URDF for which nobody wrote a weight, and links that rightly have none -> two lists of names. A fixed link may leave its weight to the link that carries it (a sensor, a foot), and a trunk may
    have it in a link that is fixed to it (`base_inertia`, because ROS wants none in the first link). An empty first link is no part."""
    links, part = {l.get("name"): l for l in root.findall("link")}, welded(root)
    moves = {j.find("child").get("link") for j in root.findall("joint") if j.get("type") != "fixed" and j.find("child") is not None}
    shaped = [n for n, l in links.items() if any(True for _ in l.iter("geometry"))]
    own = [n for n, l in links.items() if any(amount(m.get("value")) > 0 for m in l.iter("mass"))]
    heavy, none = {part[n] for n in own}, {}
    for n in [*(n for n in links if n in moves), *shaped]:
        if part[n] not in heavy:
            none.setdefault(part[n], n)
    return [n for n in links if n in none.values()], [n for n in shaped if n not in own and part[n] in heavy]


def project(here):
    """The folders in which the shapes of a robot file may lie, the nearest first: its own, and those above it that are plainly the same project. Never a folder where all kinds of things lie, like the
    home folder: the file is a stranger's, and its shapes go into a page that is sent to friends. -> (folders, is its own folder such a one)"""
    try:
        home = Path.home().resolve()
    except RuntimeError:                                     # a container without a user
        home = Path(here.anchor)
    temp, heaps = {Path(x).resolve() for x in (tempfile.gettempdir(), "/tmp")}, {"Desktop", "Documents", "Downloads"}
    with contextlib.suppress(OSError, ValueError):           # a Linux that does not speak English
        heaps |= set(re.findall(r'"\$HOME/([^"/]+)', (home / ".config/user-dirs.dirs").read_text(encoding="utf-8")))
    someones = lambda p: p == home or p.parent.name in ("Users", "home")       # /mnt/c/Users/ann: the home folder of Windows, seen from the Linux in it
    wide = lambda p: p == Path(p.anchor) or someones(p) or p in home.parents or p in temp or os.path.ismount(p) or p.name in heaps and (someones(p.parent) or p.parent.name.startswith("OneDrive"))
    if wide(here):
        return [here], True
    above = []
    for p in list(here.parents)[:MOST["up"]]:
        if wide(p):
            break
        above.append(p)
    repo = next((k for k, p in enumerate([here, *above]) if (p / ".git").exists()), None)
    if repo is not None:                                     # a clone says itself how far it goes
        return [here, *above[:repo]], False
    tops, gap = [here], False
    for p in [here, *above]:                                 # a downloaded copy: as far as a licence, a ROS package or a folder with shapes
        try:
            has = {x.casefold() for x in os.listdir(p)}
        except OSError:
            break
        end = any(x == "package.xml" or x.startswith("license") for x in has) or p != here and any((p / x).is_dir() for x in has & DRAWINGS)
        if p != here:
            if end or has & {"readme.md", "readme.txt", "readme.rst", "readme", "cmakelists.txt", ".gitignore", "setup.py", "pyproject.toml"}:
                tops.append(p)
            elif gap:
                break
            else:
                gap = True
        if end:
            break
    return tops, False


def coarser(T, most):
    """Fewer triangles for a drawing: of corners that lie close together the outermost stays, on a grid that widens until at most `most` triangles are left. So the shape keeps its outline. T: triangles x 3 corners x 3."""
    v = T.reshape(-1, 3).astype(float)
    mid, g = (v.min(0) + v.max(0)) / 2, max(float(np.ptp(v, 0).max()), 1e-9) / 800
    v = v[(out := np.argsort(-((v - mid) ** 2).sum(1), kind="stable"))]             # np.unique takes the first of equal ones: the farthest from the middle
    back = np.argsort(out)
    while True:
        k = np.round((v - v.min(0)) / g).astype(np.int64) @ [1, 1 << 12, 1 << 24]
        _, first, at = np.unique(k, return_index=True, return_inverse=True)
        f = first[at.ravel()][back].reshape(-1, 3)
        f = np.unique(f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])], axis=0)
        if len(f) <= most:
            return v[f]
        g *= 1.25


def triangles(raw, kind):
    """The corners of a shape file, triangles x 3 x 3."""
    if kind == ".obj":
        v, f = [], []
        for x in map(bytes.split, raw.split(b"\n")):
            if x and x[0] == b"v":
                v.append(x[1:4])
            elif x and x[0] == b"f":
                k = [int(y.split(b"/")[0]) for y in x[1:]]
                k = [i - 1 if i > 0 else len(v) + i for i in k]
                f += [(k[0], *k[i:i + 2]) for i in range(1, len(k) - 1)]
        return np.array(v, float)[np.array(f, int).reshape(-1, 3)]
    n = int.from_bytes(raw[80:84], "little")
    if n and len(raw) >= 84 + 50 * n:
        return np.frombuffer(raw[84:84 + 50 * n], STL)["v"]
    return np.array(re.findall(rb"(?i)vertex\s+(\S+)\s+(\S+)\s+(\S+)", raw), float).reshape(-1, 3, 3)           # an STL written as text


def as_stl(T):
    """Triangles as the bytes of a shape file."""
    out = np.zeros(len(T), STL)
    out["v"] = T
    return b"\0" * 80 + np.uint32(len(T)).tobytes() + out.tobytes()


class Shapes:
    """The shape files that a URDF names: looked for in its own project only, read as data, and made so that MuJoCo can read them."""

    def __init__(self, path):
        self.here = path.parent
        (self.tops, self.wide), self.files, self.cut = project(self.here), None, False
        self.data, self.used, self.touch, self.flat = {}, {}, {}, set()       # name in the model -> bytes; file -> (that name, why not); name -> that of its hull; those without a volume
        self.moved, self.instead, self.twins, self.made, self.most = {}, {}, [], [0, 0], 0       # what was done, for the notes; and the triangles that a shape may have

    def look(self):
        """All files of the project, by their name. Links are not followed: they may lead anywhere."""
        self.files, n = {}, 0
        for top in self.tops:
            for folder, subs, names in os.walk(top):
                subs[:] = sorted(x for x in subs if not x.startswith(".") and x not in ("node_modules", "venv", "__pycache__") and (not self.wide or x.casefold() in DRAWINGS))
                n += len(names)
                if n > MOST["files"]:
                    self.cut = True
                    return
                for p in (Path(folder, x) for x in names):
                    if not p.is_symlink():
                        self.files.setdefault(self.bones(p.name), {})[p] = None

    @staticmethod
    def bones(name):
        """A name without what programs change on export: "Body V4.001.stl" is on the disk as "BodyV4_001.stl"."""
        return re.sub(r"[\W_]+", "", name.casefold())

    def find(self, address):
        """The file that an address in the URDF means, or None. The address itself counts only if it stays inside the project; else, as for package://, the name counts, and the folders before it if several have that name.
        If MuJoCo cannot read that file, or there is none, an .stl or .obj with the same name will do: whoever converts a .dae need not touch the URDF."""
        text = urllib.parse.unquote(address.strip()).replace("\\", "/")
        rest = re.sub(r"^(\w+:/*|\$\(\w+ [^)]*\))", "", text)
        try:
            p = (self.here / text).resolve()                 # ".." and links are followed to their end before anybody asks where that is
            there = rest == text and p.is_file() and (self.here if self.wide else self.tops[-1]) in p.parents
        except (OSError, ValueError, RuntimeError):
            return None
        if there and p.suffix.lower() in SHAPE_FILES:
            return p
        if self.files is None:
            self.look()
        *words, last = [x.casefold() for x in rest.split("/") if x not in ("", ".", "..")] or [""]
        stem, kind = os.path.splitext(last)
        words.append(stem)

        def agree(p):
            k, own = 0, (*p.parts[:-1], p.stem)
            while k < min(len(own), len(words)) and own[-1 - k].casefold() == words[-1 - k]:
                k += 1
            return k
        far = lambda p: len(p.parts) - len(Path(os.path.commonpath([p, self.here])).parts)
        named = lambda *kinds: sorted((p for x in kinds for p in self.files.get(self.bones(stem + x), ()) if last and p.is_file()), key=lambda p: (-agree(p), far(p), str(p)))
        order = [p] if there else named(kind)
        if order and order[0].suffix.lower() in SHAPE_FILES:
            self.moved[address] = order[0]
        elif other := named(*(x for x in SHAPE_FILES if x != kind)):
            order = other
            self.instead[address] = order[0]
        elif not order:
            return None
        elif not there:
            self.moved[address] = order[0]
        p, same = order[0], next((p for p in order[1:9] if agree(p) == agree(order[0]) and not filecmp.cmp(p, order[0], shallow=False)), None)
        if same:
            self.twins.append(" and not ".join(shown_path(x.relative_to(self.tops[-1]).as_posix()) for x in (p, same)))
        return p

    def read(self, files):
        """Every shape file as it is on the disk, and how fine a drawing may be so that all of them fit into MOST["triangles"]."""
        self.raw, size = {}, 0
        for f in files:
            n = f.stat().st_size
            size += n
            self.raw[f] = f.read_bytes() if n <= MOST["shape"] and size <= MOST["shapes"] and f.suffix.lower() in SHAPE_FILES else None
        left, many = MOST["triangles"], sorted(self.count(f) for f in files)
        for k, n in enumerate(many):                         # the small ones as they are; what remains is shared among the others
            self.most = left // (len(many) - k)
            if n > self.most:
                break
            left, self.most = left - n, max(n, self.most)
        self.most = min(self.most, 50000)

    def count(self, f):
        raw, kind = self.raw[f] or b"", f.suffix.lower()
        if kind != ".stl":
            return raw.count(b"\nf ") * (kind == ".obj")
        return raw.lower().count(b"endfacet") if len(raw) < 84 or re.match(rb"(?i)\s*solid.*\n\s*facet", raw[:400]) else int.from_bytes(raw[80:84], "little")

    def use(self, f):
        """A shape file for the model -> (its name there, ""), or (None, why it cannot be used)."""
        if f not in self.used:
            self.used[f] = self._use(f)
        return self.used[f]

    def _use(self, f):
        kind, raw, many = f.suffix.lower(), self.raw[f], self.count(f)
        if kind not in SHAPE_FILES:
            return None, "MuJoCo reads .stl and .obj, no " + (re.sub(r"[^.a-z0-9]", "", kind)[:9] or "others")
        if raw is None:
            return None, "too large a file"
        if raw.startswith(b"version https://git-lfs"):
            return None, "only a pointer of Git LFS: `git lfs pull` fetches the shape itself"
        try:
            if many > self.most or kind == ".stl" and len(raw) != 84 + 50 * many:
                T = triangles(raw, kind)
                if not len(T) or not np.isfinite(T).all():
                    return None, "damaged"
                if len(T) > self.most:
                    self.made[0] += len(T)
                    T = coarser(T, self.most)
                    self.made[1] += len(T)
                raw, kind = as_stl(T), ".stl"
        except (ValueError, IndexError, OverflowError, MemoryError):
            return None, "damaged"
        name = self.add(re.sub(r"[^\w.-]+", "_", f.stem, flags=re.ASCII)[:60] or "shape", kind, raw)
        for flat in (False, True):                           # a flat one, or one with holes, has no volume; and a drawing needs none
            self.flat |= {name} if flat else set()
            m = self.alone(name, False)
            if not isinstance(m, str):
                return name, ""
        del self.data[name]
        return None, m

    def add(self, stem, kind, raw):
        while any(Path(x).stem.casefold() == stem.casefold() for x in self.data):       # MuJoCo calls a mesh like its file
            stem += "_"
        self.data[stem + kind] = raw
        return stem + kind

    def hull(self, name):
        """What things bump into: MuJoCo takes a mesh as if a cloth were pulled around it, so only that cloth is kept. It is small, and 100 worlds have it in memory. None if the shape is flat."""
        if name not in self.touch:
            m = self.alone(name, True)
            if isinstance(m, str):
                return self.touch.setdefault(name)
            R = np.zeros(9)
            mujoco.mju_quat2Mat(R, m.geom_quat[0])
            T = (m.mesh_vert @ R.reshape(3, 3).T + m.geom_pos[0])[m.mesh_graph[-3 * m.mesh_graph[1]:].reshape(-1, 3)]       # its frame lies in the middle of the mesh
            out = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0])
            inside = np.einsum("ij,ij->i", out, T.mean(1) - T.mean((0, 1))) < 0
            T[inside] = T[inside][:, ::-1]
            self.touch[name] = self.add(Path(name).stem + "_hull", ".stl", as_stl(T))
        return self.touch[name]

    def alone(self, name, touch):
        """This shape alone in a model, or what MuJoCo says against it."""
        s = mujoco.MjSpec()
        s.assets = {name: self.data[name]}
        x = s.add_mesh(name="x", file=name)
        g = s.worldbody.add_geom(type=G.mjGEOM_MESH, meshname="x")
        g.contype = g.conaffinity = int(touch)
        if name in self.flat:
            x.inertia = mujoco.mjtMeshInertia.mjMESH_INERTIA_SHELL
        try:
            return s.compile()
        except ValueError as e:
            return re.sub(r"^(Error: )+|(mesh )?'x' |\w+_decoder: ", "", str(e).splitlines()[0])[:90]


def mend(path):
    """A URDF as people publish it, made so that MuJoCo reads it; the file itself stays as it is. -> xml, data (the shapes, by name), notes (every repair, in words), doubts, dress(spec) for what the text cannot say."""
    path = Path(path).resolve()
    key = (str(path), path.stat().st_mtime_ns)
    if key not in MENDED:                                    # one robot is read several times: once more for the floor with bumps, say
        done = _mend(path)
        MENDED.clear()
        MENDED[key] = done
    return MENDED[key]


def _mend(path):
    rows = {}
    root, shapes, notes, doubts, lost = read_urdf(path, rows), Shapes(path), [], [], {}
    links, joints, part = {l.get("name"): l for l in root.findall("link")}, root.findall("joint"), welded(root)
    many = max(len(root.findall("link")), len(joints))
    if many > MOST["links"]:
        raise Problem(f"{path}: {many} parts. A legged robot has a few dozen; this file is not read")
    for x in root.findall("mujoco"):                         # where the shapes lie and what counts is decided here
        root.remove(x)
    ET.SubElement(ET.SubElement(root, "mujoco"), "compiler", balanceinertia="true", discardvisual="false", strippath="false", fusestatic="false")
    shapes.read({f for l in links.values() for k in ("visual", "collision") for m in l.iterfind(f"{k}//mesh") if (f := shapes.find(m.get("filename") or ""))})
    none, still = weightless(root)
    has = {k: [n for n, l in links.items() if l.find(k) is not None] for k in ("collision", "visual")}
    for n, l in links.items():
        for s in [x for x in l if x.tag in has]:
            s.attrib.pop("name", None)                       # MuJoCo complains about each that comes twice
            if s.tag == "visual" and any(m.get("filename") in shapes.instead and shapes.find(m.get("filename")) in {shapes.find(x.get("filename") or "") for x in l.iterfind("collision//mesh") if x.get("filename") not in shapes.instead} for m in s.iter("mesh")):
                l.remove(s)                                  # the file taken instead is the one that touches: there its size and place are known, and one sees it
                continue
            for m in s.iter("mesh"):
                f = shapes.find(m.get("filename") or "")
                name, why = shapes.use(f) if f else (None, "not found")
                if name and s.tag == "collision" and not shapes.hull(name):
                    name, why = None, "flat, and so nothing for the simulation to bump into"
                if not name:
                    lost.setdefault(why, []).append(m.get("filename") or "one without a name")
                    l.remove(s)
                    break
                m.set("filename", name)
        drawn = {m.get("filename"): m for s in l.findall("visual") for m in s.iter("mesh")}
        for m in [m for s in l.findall("collision") for m in s.iter("mesh") if m.get("filename") in drawn]:
            a, b = (amount([*(x.get("scale") or "").split(), 1][0]) for x in (m, drawn[m.get("filename")]))
            if a and b and not .02 < abs(b / a) < 50:        # the same file twice, once in millimetres
                m.set("scale", drawn[m.get("filename")].get("scale") or "1 1 1")
                notes.append(f"{harmless(n)}: the shape that touches things was {max(b / a, a / b):.0f} times {'smaller' if b > a else 'larger'} than the drawing, and it is the same file. Here both are as large as the drawing.")
    solid, bare, copied = {part[n] for n, l in links.items() if l.find("collision") is not None}, [], []
    for n in has["collision"] or has["visual"]:              # nobody gave it a shape for touching, or that one is gone: then the drawing touches
        if part[n] not in solid:
            for s in links[n].findall("visual"):
                if all(shapes.hull(m.get("filename")) for m in s.iter("mesh")):
                    links[n].append(copy.deepcopy(s))
                    links[n][-1].tag = "collision"
            (bare if links[n].find("collision") is None else copied).append(n)
    for l in links.values():
        touch = l.findall("collision")
        meshes = [m for s in touch for m in s.iter("mesh")]
        if meshes and l.find("visual") is None:              # no drawing: then one sees these
            l.extend(copy.deepcopy(touch))
            for s in l[-len(touch):]:
                s.tag = "visual"
        for m in meshes:
            m.set("filename", shapes.hull(m.get("filename")))

    shapes.raw.clear()
    called = lambda addresses: few([re.split(r"[\\/]", x)[-1] for x in addresses], 6)
    gone = "; ".join(f"{called(x)} ({why})" for why, x in lost.items())
    again = "Export them as .stl, with the same names, into the same folder; the URDF can stay as it is."
    if bare and "not found" in lost:
        some = len(set(lost["not found"])) > 1
        raise Problem(f"{path}: {len(set(lost['not found']))} of its shape files {'are' if some else 'is'} not there: {called(lost['not found'])}. Copy {'them' if some else 'it'} into the folder of this file{', or into a folder `meshes` in it' if shapes.wide else '; any folder in it will do'}. The file calls {'them' if some else 'it'} "
                      f"{shown_path(lost['not found'][0])}, but shapes are looked for by name, and only in {shapes.tops[-1]}."
                      + (f" And {len(none)} moving parts have no weight in the file: {few(none)}. It needs one in kg for each, with the servos, screws and cells that sit on it." if none else ""))
    if bare and not any(l.find("collision") is not None for l in links.values()):
        raise Problem(f"{path}: MuJoCo can use none of its shapes: {gone}. {again}")
    if bare:
        doubts.append(f"{few(bare)} touch{'es' * (len(set(bare)) == 1)} nothing in this simulation, because MuJoCo cannot use the shapes: {gone}. {again}")
    if shapes.moved:
        at = sorted({p.parent.relative_to(shapes.tops[-1]).as_posix() for p in shapes.moved.values()})
        notes.append(f"{len(set(shapes.moved.values()))} shape files are not where the file says, like {shown_path(next(iter(shapes.moved)))}. Taken by their names from {', '.join('the folder of the project' if x == '.' else shown_path(x) for x in at[:4])}{', ...' if len(at) > 4 else ''}.")
    if shapes.instead:
        x, p = next(iter(shapes.instead.items()))
        notes.append(f"MuJoCo reads .stl and .obj. For {called(shapes.instead)} it gets the file with the same name, like {shown_path(p.relative_to(shapes.tops[-1]).as_posix())}. See in the picture whether size and place are right.")
    notes += [f"Two different files have the same name: took {x}." for x in dict.fromkeys(shapes.twins)]
    if shapes.cut:
        notes.append(f"The project has more than {MOST['files']:,} files; only so many were looked at for shapes.")
    if shapes.made[0]:
        notes.append(f"The finest drawings were made coarser, from {shapes.made[0]:,} triangles to {shapes.made[1]:,}: so many make page and exam slow.")
    if gone and not bare:
        notes.append(f"Shapes left out: {gone}.")
    if copied:
        notes.append(f"{len(copied)} part{'s have' if len(copied) > 1 else ' has'} no shape of {'their' if len(copied) > 1 else 'its'} own for touching things ({few(copied)}): there the drawing touches.")

    def large(l):
        """The squares of length, width and height of a link's largest shape, added up; 2 cm each way if it has none."""
        out = [3 * .02 ** 2]
        for x in l.findall("visual/geometry/*") + l.findall("collision/geometry/*"):
            n = lambda k, d="0": [amount(v) for v in (x.get(k) or d).split()] or [0.0]
            v = n("size") if x.tag == "box" else [2 * n("radius")[0]] * 2 + [n("length")[0] or 2 * n("radius")[0]]
            if x.tag == "mesh" and Path(x.get("filename")).suffix != ".msh":
                v = np.ptp(triangles(shapes.data[x.get("filename")], Path(x.get("filename")).suffix), (0, 1)) * n("scale", "1 1 1")[0]
            out.append(float(np.sum(np.square(v))))
        return max(out[1:] or out) or out[0]
    odd, nil = [], []
    for n, l in links.items():
        i, kg = l.find("inertial/inertia"), sum(amount(m.get("value")) for m in l.iterfind("inertial/mass"))
        x = {k: amount(i.get(k)) for k in ("ixx", "ixy", "ixz", "iyy", "iyz", "izz")} if i is not None else dict.fromkeys(("ixx", "ixy", "ixz", "iyy", "iyz", "izz"), 0.0)
        e = np.linalg.eigvalsh([[x["ixx"], x["ixy"], x["ixz"]], [x["ixy"], x["iyy"], x["iyz"]], [x["ixz"], x["iyz"], x["izz"]]])
        if kg > 0 and e[0] <= 1e-15:                         # MuJoCo takes none below that
            i = ET.SubElement(l.find("inertial"), "inertia") if i is None else i
            i.attrib.update({k: f"{kg * large(l) / 18:g}" if k in ("ixx", "iyy", "izz") else "0" for k in x})             # that of a box, averaged over its three axes
            nil.append(n)
        elif kg > 0 and e[0] + e[1] < e[2]:
            odd.append(n)
    if nil:
        notes.append(f"{len(nil)} part{'s have' if len(nil) > 1 else ' has'} a weight but no inertia, or a negative one ({few(nil)}): took that of a box as large as {'their shapes' if len(nil) > 1 else 'its shape'}.")
    if odd:
        notes.append(f"{len(odd)} part{'s have' if len(odd) > 1 else ' has'} an inertia that no real body can have ({few(odd)}): evened out, the same around all three axes. The weight stays.")
    if still:
        notes.append(f"No weight of {'their' if len(still) > 1 else 'its'} own in the file: {few(still)}. Fixed to other parts, {'they' if len(still) > 1 else 'it'} count{'s' * (len(still) == 1)} as nothing, and the robot weighs what the file adds up to.")
    free = []
    for j in joints:                                         # an exporter writes 0 and 0 where nobody filled in a range
        x = j.find("limit")
        if j.get("type") == "revolute" and (x is None or amount(x.get("lower")) == amount(x.get("upper"))):
            j.set("type", "continuous")
        free += [j.get("name") or ""] * (j.get("type") == "continuous")
    if free:
        notes.append(f"{len(free)} joint{'s have' if len(free) > 1 else ' has'} no range in the file ({few(free)}): 86 degrees to each side assumed. Write the real one into <limit lower upper>, in radians.")

    def dress(s):
        for x in s.meshes:
            if x.file in shapes.flat:
                x.inertia = mujoco.mjtMeshInertia.mjMESH_INERTIA_SHELL
        for b in s.bodies[1:]:
            drawn = [g for g in b.geoms if not g.contype and not g.conaffinity]
            for g in b.geoms if drawn else ():               # as in most MuJoCo files: 2 is what one sees, 3 what bumps into things
                g.group = 2 if g in drawn else 3
            for g in b.geoms if b.name in still else ():
                g.mass = 0
    return types.SimpleNamespace(xml=laid(root, rows), data=shapes.data, notes=notes, doubts=doubts, dress=dress)


def urdf_speeds(path):
    return {j.get("name"): amount(x.get("velocity")) for j in read_urdf(path).iter("joint") for x in j.iter("limit")}
