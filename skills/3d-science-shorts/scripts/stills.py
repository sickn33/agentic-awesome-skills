"""Prepare, check and optionally request numbered portrait stills."""
import argparse
import base64
from dataclasses import dataclass
from decimal import Decimal
import http.client
import io
import json
import os
from pathlib import Path
import re
import stat
import sys
import warnings

from PIL import Image, ImageDraw, ImageOps

SIZE = (1080, 1920)
MAX_FILE = 48 * 1024 * 1024
MAX_REPLY = 72 * 1024 * 1024
MAX_PIXELS = 40_000_000
CAST_ID = re.compile(r"[A-Za-z0-9_][A-Za-z0-9_-]*")
DEVICE = re.compile(r"(?:CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])", re.I)
MODELS = {"openai": "gpt-image-1.5", "gemini": "gemini-3.1-flash-image"}
VARIABLES = {"openai": "OPENAI_API_KEY", "gemini": "GEMINI_API_KEY"}


class Problem(Exception):
    """Only raise with a safe, reader-facing message."""


class Parser(argparse.ArgumentParser):
    def error(self, message):
        # Never echo an unknown option that might contain a pasted secret.
        self.print_usage(sys.stderr)
        self.exit(2, "Check the arguments with --help. Use environment variables for API keys.\n")


def project_path(root, relative):
    """Only callers construct these paths. Never follow a project link or junction."""
    parts = relative.split("/")
    if any(not re.fullmatch(r"[a-zA-Z0-9_][a-zA-Z0-9_.-]*", p) or
           DEVICE.fullmatch(p.split(".")[0]) for p in parts):
        raise Problem("Invalid project filename.")
    path = root
    for i, part in enumerate(parts):
        path = path / part
        try:
            info = path.lstat()
        except FileNotFoundError:
            continue
        if stat.S_ISLNK(info.st_mode) or getattr(info, "st_file_attributes", 0) & 0x400:
            raise Problem(f"Use regular local files and folders for {relative}.")
        if i < len(parts) - 1:
            if not stat.S_ISDIR(info.st_mode):
                raise Problem(f"Expected a folder in {relative}.")
        elif not stat.S_ISREG(info.st_mode) or info.st_nlink > 1:
            raise Problem(f"Use a regular unlinked file for {relative}.")
    if not path.resolve().is_relative_to(root):
        raise Problem("A path leaves the project folder.")
    return path


def read_bytes(path, limit=MAX_FILE):
    with path.open("rb") as stream:
        data = stream.read(limit + 1)
    if len(data) > limit:
        raise Problem(f"{path.name} is too large. Export a smaller copy.")
    return data


def write_new(root, relative, data):
    path = project_path(root, relative)
    path.parent.mkdir(exist_ok=True)
    with project_path(root, relative).open("xb") as out:
        out.write(data)
    return path


def keep(root, stem, ext, data):
    for index in range(1, 100000):
        label = stem if index == 1 else f"{stem}_{index:02d}"
        try:
            return write_new(root, f"{label}.{ext}", data)
        except FileExistsError:
            continue
    raise Problem("Choose a fresh project for additional versions.")


def open_picture(data, keep_alpha=False):
    """Remove orientation tags and flatten transparency onto a neutral background."""
    try:
        with warnings.catch_warnings():
            warnings.simplefilter("error", Image.DecompressionBombWarning)
            with Image.open(io.BytesIO(data), formats=["PNG", "JPEG", "WEBP"]) as src:
                if src.width * src.height > MAX_PIXELS or getattr(src, "n_frames", 1) != 1:
                    raise Problem("Use one still of at most 40 megapixels.")
                fmt = src.format
                rotated = src.getexif().get(274, 1) != 1
                view = ImageOps.exif_transpose(src).convert("RGBA")
                if keep_alpha:
                    clean = Image.new("RGBA", view.size)
                    clean.paste(view)
                    return clean, fmt, rotated
                rgb = Image.new("RGB", view.size, "#f5f4f0")
                rgb.paste(view, mask=view.getchannel("A"))
                return rgb, fmt, rotated or view.getchannel("A").getextrema()[0] != 255
    except (OSError, ValueError, SyntaxError, Image.DecompressionBombError,
            Image.DecompressionBombWarning, EOFError) as exc:
        raise Problem("Unreadable image. Use a single PNG, JPEG or WebP.") from exc


def encoded(im, fmt="PNG"):
    dest = io.BytesIO()
    im.save(dest, format=fmt, **({"quality": 91} if fmt == "JPEG" else {}))
    return dest.getvalue()


def normalized(rgb, style):
    mode = Image.Resampling.LANCZOS
    if style == "pad":
        frame = ImageOps.pad(rgb, SIZE, method=mode, color="#14171c")
    else:
        frame = ImageOps.fit(rgb, SIZE, method=mode, centering=(.5, .5))
    return encoded(frame)


def read_plan(root):
    path = project_path(root, "plan.json")
    if not path.is_file():
        raise Problem("Add plan.json to the project first.")
    try:
        plan = json.loads(read_bytes(path, 4_194_304).decode("utf-8-sig"))
    except (ValueError, UnicodeError) as exc:
        raise Problem("Check the JSON in plan.json.") from exc
    if not isinstance(plan, dict) or not isinstance(plan.get("cast"), dict):
        raise Problem("Use a cast object in plan.json.")
    names = plan["cast"]
    if any(not CAST_ID.fullmatch(key) or DEVICE.fullmatch(key) for key in names):
        raise Problem("Use short portable cast IDs made of letters, digits, underscores or hyphens.")
    if len({key.lower() for key in names}) != len(names):
        raise Problem("Cast IDs must be unique even with different capitalization.")
    rows = plan.get("shots")
    if not isinstance(rows, list) or not rows:
        raise Problem("Add a nonempty shots array to plan.json.")
    for i, row in enumerate(rows, 1):
        ids = row.get("cast") if isinstance(row, dict) else None
        if (not isinstance(ids, list) or
                any(not isinstance(key, str) or key not in names for key in ids) or
                len(set(ids)) != len(ids)):
            raise Problem(f"Check the cast list for shot {i}.")
    return plan


def selected(plan, numbers):
    total = len(plan["shots"])
    if numbers and any(i < 1 or i > total for i in numbers):
        raise Problem(f"Choose a shot from 1 to {total}.")
    return sorted(set(numbers)) if numbers else range(1, total + 1)


def check(root, numbers):
    problems = 0
    cols, cell_w, cell_h, page_size = 4, 240, 430, 24
    for start in range(0, len(numbers), page_size):
        page = numbers[start:start + page_size]
        width = min(cols, len(page)) * cell_w
        height = ((len(page) + cols - 1) // cols) * cell_h
        sheet = Image.new("RGB", (width, height), "#101419")
        draw = ImageDraw.Draw(sheet)
        for k, number in enumerate(page):
            name = f"s{number:02d}"
            x, y = k % cols * cell_w, k // cols * cell_h
            relative = f"shots/{name}.png"
            issues = []
            try:
                path = project_path(root, relative)
                if not path.is_file():
                    issues.append("PNG missing, run fit" if has_source(root, name) else "missing")
                else:
                    im, fmt, needs_fit = open_picture(read_bytes(path))
                    if fmt != "PNG":
                        issues.append(f"{fmt} instead of PNG")
                    if needs_fit:
                        issues.append("fit orientation or alpha")
                    if im.size != SIZE:
                        issues.append(f"{im.width}x{im.height}")
                    im.thumbnail((222, 394), Image.Resampling.LANCZOS)
                    sheet.paste(im, (x + (cell_w - im.width) // 2, y + 9 + (394 - im.height) // 2))
            except (Problem, OSError) as exc:
                issues.append(str(exc) if isinstance(exc, Problem) else "unreadable file")
            status = ", ".join(issues) or "OK"
            problems += bool(issues)
            print(f"{relative}   {status}")
            draw.text((x + 9, y + 407), f"{name}   {status[:27]}",
                      fill="#ffb196" if issues else "#d2f3e5")
            if issues:
                draw.rectangle((x + 2, y + 2, x + cell_w - 3, y + cell_h - 3),
                               outline="#fd8759", width=2)
        out = keep(root, "build/stills_review", "jpg", encoded(sheet, "JPEG"))
        print("Review sheet", out.relative_to(root).as_posix())
    print(f"{len(numbers) - problems} of {len(numbers)} ready. Required format is 1080x1920 PNG.")
    return 1 if problems else 0


def fit(root, numbers, style):
    for number in numbers:
        name = f"s{number:02d}"
        relative = f"shots/{name}.png"
        dest = project_path(root, relative)
        replace = dest.is_file()
        if replace:
            source = dest
        else:
            candidates = [project_path(root, f"shots/{name}.{ext}") for ext in ("jpg", "jpeg", "webp")]
            matches = [p for p in candidates if p.is_file()]
            if len(matches) > 1:
                raise Problem(f"Choose just one source for {name} before fitting.")
            if not matches:
                print(f"{name}   missing")
                continue
            source = matches[0]
        raw = read_bytes(source)
        im, fmt, needs_fit = open_picture(raw)
        if replace and im.size == SIZE and fmt == "PNG" and not needs_fit:
            print(f"{name}   ready, kept unchanged")
            continue
        out = normalized(im, style)
        if replace:
            original = keep(root, f"originals/{name}", fmt.lower(), raw)
            print("Original saved", original.relative_to(root).as_posix())
            # Finish writing a complete replacement before changing the target.
            ready = keep(root, f"shots/{name}_ready", "png", out)
            if read_bytes(project_path(root, relative)) != raw:
                raise Problem(f"{name} changed during fitting. Review the saved copies.")
            ready.replace(dest)
        else:
            write_new(root, relative, out)
        print(f"{name}   fitted by {style}")
    return check(root, numbers)


@dataclass(frozen=True)
class Shot:
    name: str
    prompt: str
    refs: tuple

    @property
    def destination(self):
        return f"shots/{self.name}.png"


def copy_text(root, expected, name):
    """The saved text must still match the active plan before it can be used."""
    path = project_path(root, name)
    if not path.is_file():
        raise Problem(f"Missing {name}. Run prompts.py for this project.")
    try:
        text = read_bytes(path, 1_048_576).decode("utf-8-sig").replace("\r\n", "\n")
    except UnicodeError as exc:
        raise Problem(f"Save {name} as UTF-8.") from exc
    if text != expected.get(name):
        raise Problem(f"{name} differs from the plan. Update the plan and rerun prompts.py.")
    return text


def has_source(root, name):
    return any(project_path(root, f"shots/{name}.{ext}").is_file()
               for ext in ("png", "jpg", "jpeg", "webp"))


def jobs(root, plan, numbers, manual):
    from prompts import prompt_files

    try:
        expected = prompt_files(plan)
    except (ValueError, KeyError, TypeError, AttributeError) as exc:
        raise Problem("Check the plan and rebuild prompts.py outputs.") from exc
    if manual and plan["cast"]:
        text = copy_text(root, expected, "prompts/cast.txt")
        print("\nCast sheet for cropping only. Suggested destination   cast.png")
        print(text.rstrip())
        print("Use prompts.py crop to make separate refs/ files before creating shots.")
    tasks = []
    for i in numbers:
        name = f"s{i:02d}"
        existing = has_source(root, name)
        if existing and not manual:
            print(f"{name}   local file exists, skipped")
            continue
        prompt = copy_text(root, expected, f"prompts/{name}.txt")
        listing = copy_text(root, expected, f"refs_for/{name}.txt")
        paths = tuple(line for line in listing.splitlines() if line)
        required = tuple("refs/" + member.lower() + ".png" for member in plan["shots"][i-1]["cast"])
        if not prompt.strip() or paths != required:
            raise Problem(f"Rebuild the prompt and individual reference list for {name}.")
        item = Shot(name, prompt.strip(), required)
        tasks.append(item)
        if manual:
            print(f"\n{i}. {name}   Save to {item.destination}" + ("   (already present)" if existing else ""))
            print("Attach only these crops" if required else "No reference files for this shot.")
            for rel in required:
                ok = project_path(root, rel).is_file()
                print("   ", rel, "" if ok else "(missing)")
            print(item.prompt)
    return tasks


def reference(root, rel):
    # A provider receives fresh pixels only, with no EXIF, filename or other metadata.
    path = project_path(root, rel)
    if not path.is_file():
        raise Problem(f"Missing {rel}. Crop the cast sheet first.")
    raw = read_bytes(path)
    sheet = project_path(root, "cast.png")
    im, fmt, _ = open_picture(raw, keep_alpha=True)
    if sheet.is_file():
        with Image.open(sheet, formats=["PNG", "JPEG", "WEBP"]) as full:
            if full.size == im.size:
                raise Problem(f"{rel} matches the sheet dimensions. Save a separate, tighter crop.")
    if fmt != "PNG":
        raise Problem(f"Save {rel} as a PNG crop.")
    return encoded(im)


def checked_rate(value):
    if not value or not re.fullmatch(r"[0-9]{1,6}(?:\.[0-9]{1,8})?|\.[0-9]{1,8}", value):
        raise Problem("Supply --usd-per-image with your positive decimal USD estimate per shot.")
    rate = Decimal(value)
    if rate <= 0:
        raise Problem("Use a positive USD estimate per image.")
    return rate


def payload(backend, shot, refs):
    images = [base64.b64encode(data).decode("ascii") for data in refs]
    if backend == "openai":
        body = {"model": MODELS[backend], "prompt": shot.prompt, "n": 1,
                "size": "1024x1536", "quality": "medium", "output_format": "png"}
        if images:
            body["images"] = [{"image_url": "data:image/png;base64," + data} for data in images]
        return "api.openai.com", "/v1/images/" + ("edits" if images else "generations"), body
    path = "/v1beta/models/" + MODELS[backend] + ":generateContent"
    parts = [{"inlineData": {"mimeType": "image/png", "data": data}} for data in images]
    parts.append({"text": shot.prompt})
    body = {"contents": [{"role": "user", "parts": parts}],
            "generationConfig": {"responseModalities": ["IMAGE"], "imageConfig": {"aspectRatio": "9:16"}}}
    return "generativelanguage.googleapis.com", path, body


def request_once(backend, key, shot, refs):
    """One direct HTTPS request. Never follow redirects, log headers or echo response text."""
    host, path, body = payload(backend, shot, refs)
    headers = {"Content-Type": "application/json"}
    if backend == "openai":
        headers["Authorization"] = "Bearer " + key
    else:
        headers["x-goog-api-key"] = key
    conn = http.client.HTTPSConnection(host, timeout=180)
    conn.set_debuglevel(0)
    try:
        conn.request("POST", path, body=json.dumps(body).encode("utf-8"), headers=headers)
        response = conn.getresponse()
        if response.status != 200:
            raise Problem(f"{shot.name} received HTTP {response.status}. Stopped without retrying.")
        reply = response.read(MAX_REPLY + 1)
        if len(reply) > MAX_REPLY:
            raise Problem(f"{shot.name} returned an oversized response. Stopped without retrying.")
        obj = json.loads(reply)
        if backend == "openai":
            encoded_image = obj["data"][0]["b64_json"]
        else:
            parts = obj["candidates"][0]["content"]["parts"]
            results = [p.get("inlineData", p.get("inline_data")) for p in parts if not p.get("thought")]
            encoded_image = next(d["data"] for d in results if d and d.get("data"))
        return base64.b64decode(encoded_image, validate=True)
    except Problem:
        raise
    except Exception:
        raise Problem(f"{shot.name} has no confirmed image. Check provider activity before retrying.") from None
    finally:
        conn.close()


def paid(root, args, tasks):
    rate = checked_rate(args.usd_per_image)
    if not tasks:
        print("No missing images to request. Run check for a local review.")
        return
    backend = args.backend
    print(f"\nOptional paid provider   {backend}   {MODELS[backend]}")
    for job in tasks:
        print(f"  prompts/{job.name}.txt   {', '.join(job.refs) or 'no uploads'}   -> {job.destination}")
    estimate = rate * len(tasks)
    print(f"Estimate   {len(tasks)} images x USD {rate:f} = USD {estimate:f}")
    print("Your estimate is advisory. Provider billing may include inputs and exceed this amount.")
    print(f"One request per missing image. Originals go to originals/. Output uses {args.fit_mode} at 1080x1920.")
    if args.command == "quote":
        print("Estimate only. No uploads or generation.")
        return
    # Freeze the exact crop data before consent. Never follow a changed reference list later.
    packed = {}
    total = 0
    for job in tasks:
        project_path(root, f"originals/{job.name}.png")
        for rel in job.refs:
            if rel not in packed:
                data = reference(root, rel)
                total += len(data)
                if total > 128 * 1024 * 1024:
                    raise Problem("Use smaller reference crops or select fewer shots with --shot.")
                packed[rel] = data
    print("Only the listed shot prompts and listed individual PNG crops will be sent.")
    if not sys.stdin.isatty() or input("Type yes to approve these paid requests and uploads, or press Enter to cancel. ") != "yes":
        print("Cancelled. No request sent.")
        return
    variable = VARIABLES[backend]
    key = os.environ.get(variable, "").strip()
    if not key:
        raise Problem(f"Set {variable} in the local environment before requesting images.")
    for job in tasks:
        if has_source(root, job.name):
            print(f"{job.name}   file added since quote, skipped")
            continue
        print("Requesting", job.name, flush=True)
        try:
            raw = request_once(backend, key, job, [packed[name] for name in job.refs])
            im, fmt, _ = open_picture(raw)
            original = keep(root, f"originals/{job.name}", fmt.lower(), raw)
            print("Original saved", original.relative_to(root).as_posix())
            write_new(root, job.destination, normalized(im, args.fit_mode))
            print("Ready", job.destination)
        except Problem:
            print("Batch stopped. Check prior charges and saved files before another run.", file=sys.stderr)
            raise
        except Exception:
            raise Problem(f"{job.name} stopped. Check local outputs and provider activity before another run.") from None


def main():
    parser = Parser(description=__doc__, allow_abbrev=False)
    parser.add_argument("project", type=Path, help="directory with plan.json")
    parser.add_argument("command", nargs="?", choices=("manual", "check", "fit", "quote"),
                        help="leave blank for manual prompts or the chosen backend")
    parser.add_argument("--backend", choices=("manual", "openai", "gemini"), default="manual")
    parser.add_argument("--usd-per-image", "--unit-price", dest="usd_per_image",
                        help="your positive decimal estimate in USD per image, required for paid routes")
    parser.add_argument("--shot", action="append", type=int, help="one-based shot number, repeatable")
    parser.add_argument("--fit-mode", choices=("crop", "pad"), default="crop",
                        help="center crop or pad, used for fit and paid results")
    args = parser.parse_args()
    if args.command in ("manual", "check", "fit") and args.backend != "manual":
        parser.error("Choose either local or paid mode.")
    if args.backend == "manual" and (args.usd_per_image is not None or args.command == "quote"):
        raise Problem("Use --backend openai or --backend gemini for a paid estimate.")
    root = args.project.expanduser().resolve(strict=True)
    if not root.is_dir():
        raise Problem("PROJECT must be an existing directory.")
    plan = read_plan(root)
    numbers = selected(plan, args.shot)
    if args.command == "check":
        return check(root, numbers)
    if args.command == "fit":
        return fit(root, numbers, args.fit_mode)
    manual = args.backend == "manual"
    tasks = jobs(root, plan, numbers, manual)
    if manual:
        print("\nManual mode makes no API calls. Run check after saving your files.")
    else:
        paid(root, args, tasks)
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Problem as exc:
        sys.exit(str(exc))
    except (KeyboardInterrupt, EOFError):
        sys.exit("Stopped. If a request had begun, check provider activity before trying again.")
    except ImportError:
        sys.exit("Use the kit's scripts folder with Pillow and prompts.py available.")
    except Exception:
        sys.exit("Stopped safely. Check local files, folder permissions and any prior requests.")
