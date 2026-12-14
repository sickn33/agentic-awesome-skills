"""Prepare one cast prompt and one image prompt with its own references per shot."""
import argparse
import json
import math
import ntpath
from pathlib import Path, PureWindowsPath
import re
import sys
import uuid

MOVES = ("push", "pull", "drift-left", "drift-up", "drift-right", "drift-down", "still")
STYLE_END = "no text, letters, numbers, logos"


def require(condition, message):
    if not condition:
        raise ValueError(message)


def project_dir(value):
    path = Path(value).expanduser()
    require(not str(path).startswith(("//", "\\\\")), "Use a local project folder.")
    path = path.resolve()
    require(path.is_dir(), "Provide a project directory containing script.txt.")
    return path


def local(folder, name):
    """Only direct files and folders with controlled names belong in the project."""
    path = folder / name
    require(path.parent == folder and not path.is_symlink() and path.resolve() == path,
            f"Use a normal project entry for {name}.")
    require(not path.exists() or path.is_dir() or (path.is_file() and path.stat().st_nlink == 1),
            f"Linked or special file at {name}.")
    return path


def output_dir(root, name):
    folder = local(root, name)
    folder.mkdir(exist_ok=True)
    return folder


def save_text(path, text):
    temp = local(path.parent, f"{uuid.uuid4().hex}.part")
    with temp.open("x", encoding="utf-8", newline="\n") as f:
        f.write(text)
    temp.replace(path)


def script_lines(root):
    try:
        text = local(root, "script.txt").read_text(encoding="utf-8-sig")
    except OSError as exc:
        raise ValueError("Provide a readable UTF-8 script.txt in the project.") from exc
    lines = [row.strip() for row in text.splitlines() if row.strip()]
    require(lines and "\0" not in text, "Provide narration in script.txt, one spoken phrase per line.")
    return lines


def object_pairs(items):
    result = {}
    for key, value in items:
        require(key not in result, f"Duplicate JSON key {key!r}.")
        result[key] = value
    return result


def read_object(path):
    try:
        obj = json.loads(path.read_text(encoding="utf-8-sig"), object_pairs_hook=object_pairs)
        require(isinstance(obj, dict), "Expected a JSON object.")
        json.dumps(obj, allow_nan=False)
        return obj
    except (ValueError, OSError) as exc:
        raise ValueError(f"{path.name}: {exc}") from exc


def wording(value, label, single=False):
    require(isinstance(value, str) and value.strip() and "\0" not in value, f"Write a nonempty {label}.")
    require(not single or len(value.strip().splitlines()) == 1, f"Keep {label} on one line.")
    return " ".join(value.split())


def compare(expected, actual, label):
    for i in range(max(len(expected), len(actual))):
        want = expected[i] if i < len(expected) else None
        got = actual[i] if i < len(actual) else None
        if want != got:
            raise ValueError(f"{label} differs at word {i + 1}. Expected {want!r}, found {got!r}. "
                             "Keep every word, capital and punctuation mark in order.")


def cast_details(cast):
    """Return plain descriptions and an optional hero ID without editing the input."""
    descriptions = {}
    hero = None
    require(isinstance(cast, dict), "cast must be an object of ID and description pairs.")
    require(len({key.casefold() for key in cast}) == len(cast),
            "Use unique cast IDs even when ignoring case.")
    for key, description in cast.items():
        require(re.fullmatch(r"[A-Za-z0-9_][A-Za-z0-9_-]*", key) and
                not (ntpath.isreserved(key + ".png") if hasattr(ntpath, "isreserved")
                     else PureWindowsPath(key + ".png").is_reserved()),
                f"Choose a filename-safe cast ID for {key!r}. Use letters, digits, underscores or hyphens.")
        if isinstance(description, dict):
            flag = description.get("hero", False)
            require(type(flag) is bool, f"cast.{key}.hero must be true or false.")
            if flag:
                require(hero is None, f"Mark only one hero. Both {hero} and {key} are marked.")
                hero = key
            description = description.get("description")
        descriptions[key] = wording(description, f"description of {key}", single=True)
    return descriptions, hero


def hero_advice(hero, shots):
    """Suggest continuity without changing any shot's reference list."""
    if hero is None:
        return
    if hero not in shots[0]["cast"]:
        which = "shot 1" if len(shots) > 1 else "shot 1 (also the last shot)"
        print(f"Warning: hero {hero} is missing from {which}. Show the opening action up close.",
              file=sys.stderr)
    if len(shots) > 1 and hero not in shots[-1]["cast"]:
        print(f"Warning: hero {hero} is missing from the last shot. End on the person and the result.",
              file=sys.stderr)
    if len(shots) > 2 and not any(hero in shot["cast"] for shot in shots[1:-1]):
        print(f"Tip: show {hero} doing the work in a middle shot.", file=sys.stderr)


def load_plan(root, require_script=True):
    """Read without writing, generating speech or requiring a word clock."""
    root = project_dir(root)
    plan = read_object(local(root, "plan.json"))
    wording(plan.get("style"), "style", single=True)
    wording(plan.get("cutaway"), "cutaway description", single=True)
    cast, hero = cast_details(plan.get("cast"))
    plan["cast"] = cast
    shots = plan.get("shots")
    require(isinstance(shots, list) and shots, "Add at least one shot to shots.")
    spoken = []
    for i, shot in enumerate(shots, 1):
        key = f"s{i:02d}"
        require(isinstance(shot, dict), f"{key} must be an object.")
        for field in ("say", "image"):
            wording(shot.get(field), f"{key}.{field}")
        if "motion" in shot:
            wording(shot["motion"], f"{key}.motion")
        require(type(shot.get("cutaway")) is bool, f"{key}.cutaway must be true or false.")
        if "move" in shot:
            require(shot["move"] in MOVES, f"{key}.move must be one of {', '.join(MOVES)}.")
        members = shot.get("cast")
        require(isinstance(members, list), f"{key}.cast must be a list of IDs, which may be empty.")
        for member in members:
            require(isinstance(member, str) and member in cast, f"{key} has unknown cast ID {member!r}.")
        require(len(set(members)) == len(members), f"{key} repeats a cast ID.")
        spoken.extend(shot["say"].split())
    if require_script or local(root, "script.txt").exists():
        compare(" ".join(script_lines(root)).split(), spoken, "plan.json narration")
    hero_advice(hero, shots)
    return plan


def seconds(t):
    return type(t) in (float, int) and math.isfinite(t)


def clock_words(clock):
    require(isinstance(clock, dict) and isinstance(clock.get("shots"), list) and clock["shots"],
            "Expected timing rows in build/words.json.")
    cursor, flat = 0, []
    for i, row in enumerate(clock["shots"], 1):
        require(isinstance(row, dict) and seconds(row.get("at")) and row["at"] == cursor
                and seconds(row.get("end")) and row["end"] > cursor
                and isinstance(row.get("words"), list) and row["words"],
                f"Check timing row {i} in build/words.json.")
        for word in row["words"]:
            require(isinstance(word, dict) and isinstance(word.get("w"), str)
                    and word["w"].split() == [word["w"]]
                    and seconds(word.get("s")) and seconds(word.get("e"))
                    and cursor <= word["s"] < word["e"] <= row["end"],
                    f"Check word {len(flat) + 1} in build/words.json.")
            flat.append(word)
            cursor = word["e"]
        cursor = row["end"]
    require(seconds(clock.get("duration")) and clock["duration"] == cursor,
            "The recording must end with the last timing row.")
    return flat


def shot_spans(plan, clock):
    """Group words by say, independent of how the recording was split into lines."""
    words = clock_words(clock)
    compare([w for s in plan["shots"] for w in s["say"].split()],
            [w["w"] for w in words], "Recorded narration")
    edges, pos = [0.0], 0
    for shot in plan["shots"][:-1]:
        pos += len(shot["say"].split())
        edges.append(words[pos]["s"])
    edges.append(clock["duration"])
    return list(zip(edges, edges[1:]))


def prompt_files(plan):
    """Return exact UTF-8 text keyed by project-relative POSIX path."""
    # Accept both a raw JSON plan and the output of load_plan.
    cast, _ = cast_details(plan.get("cast"))
    style = plan["style"].strip()
    if not style.rstrip(". ").lower().endswith(STYLE_END):
        style = style.rstrip(". ") + ". " + STYLE_END
    look = ("Create an original unbranded design. Keep the scene free of gore. "
            "Use plausible materials, natural scale and grounded contact shadows.")
    result = {}
    if cast:
        cols = math.ceil(math.sqrt(len(cast)))
        rows = math.ceil(len(cast) / cols)
        sheet = [
            "Create one neutral reference sheet of recurring people, objects and places.",
            f"Use {rows} rows and {cols} columns. Fill from the top left across each row. "
            "Leave any remaining cells empty. Use equal cells with wide plain gutters and no labels.",
            "One isolated subject or location per cell, fully in view. For people show the entire "
            "body in a relaxed three-quarter view. Keep faces, silhouettes and clothing distinctive. "
            "Show objects at an informative angle and locations without occupants.",
            "The following names describe the layout only. Keep them out of the picture.",
            *(f"{name}: {description.strip()}" for name, description in cast.items()), look, style,
        ]
        result["prompts/cast.txt"] = "\n".join(sheet) + "\n"
    else:
        result["prompts/cast.txt"] = ""
    for i, shot in enumerate(plan["shots"], 1):
        members = shot["cast"]
        intro = ("Use the attached crops only for the appearance of the listed subjects. "
                 "Follow the written style and stage the scene from scratch."
                 if members else "Make this shot:")
        lines = [intro, "Make a NEW shot with its own camera angle. Compose one full-bleed "
                 "vertical 9:16 frame with clear foreground, subject and background. "
                 "Keep faces and the main action clear of the lower caption area.",
                 " ".join(shot["image"].split())]
        if shot["cutaway"]:
            lines.append(plan["cutaway"].strip())
            lines.append("Slice open the subject where it stands. Keep the surrounding scene, "
                         "light, contact shadows and scale visible around the cut rim.")
        if members:
            lines.append(f"Include only these cast members, each once: {', '.join(members)}. "
                         "Keep the composition in the shot description. Ignore reference framing and poses.")
            lines.append("Match each person's features and clothing and each machine's shape, "
                         "colour and wear to its own crop.")
            lines.extend(f"{name}: {cast[name]}" for name in members)
        else:
            lines.append("Show only the subjects named in this scene. Avoid unrelated bystanders.")
        lines.extend([look, "Make three small details easy to read on a phone, including a surface texture, "
                      "a light catching an edge and a sign of the physical action.", style])
        result[f"prompts/s{i:02d}.txt"] = "\n".join(lines) + "\n"
        # No global style image. Each shot gets only its members, one LF per path.
        result[f"refs_for/s{i:02d}.txt"] = "".join(f"refs/{name.lower()}.png\n" for name in members)
    return result


def timing_advice(root, plan):
    shots = plan["shots"]
    count = sum(s["cutaway"] for s in shots)
    print(f"{count}/{len(shots)} cutaways ({count / len(shots):.0%}). Aim for about 60% where useful.")
    clock_file = local(local(root, "build"), "words.json")
    if clock_file.exists():
        spans = shot_spans(plan, read_object(clock_file))
        print("Shot lengths use recorded word starts and include the final tail.")
    else:
        spans = [(0, len(s["say"].split()) * 60 / 180) for s in shots]
        print("Estimated lengths at 180 words per minute. Run voice_plan.py for recorded timing.")
    flags = [f"s{i:02d} {end - start:.2f}s" for i, (start, end) in enumerate(spans, 1)
             if not 1.5 <= end - start <= 4]
    if flags:
        print("Review shots outside the 1.5 to 4 second target:", ", ".join(flags))


def build(root, plan):
    files = prompt_files(plan)
    timing_advice(root, plan)
    for name in ("prompts", "refs_for"):
        folder = output_dir(root, name)
        for previous in folder.glob("s*.txt"):
            if re.fullmatch(r"s\d+\.txt", previous.name) and f"{name}/{previous.name}" not in files:
                print(f"Earlier file outside this plan, skip it: {name}/{previous.name}")
    for key, text in files.items():
        folder, name = key.split("/")
        save_text(local(root / folder, name), text)
    print(f"Prepared {len(plan['shots'])} image prompts. Reference lists use project-relative paths.")
    if not plan["cast"]:
        print("No recurring cast. Skip the sheet and crops.")


def crop(root, plan, sheet, boxes_path):
    from PIL import Image, ImageOps
    cast = plan["cast"]
    require(cast, "There are no cast members to crop.")
    canon = {name.casefold(): name for name in cast}
    requested = read_object(boxes_path)
    boxes = {canon.get(name.casefold(), name): box for name, box in requested.items()}
    require(len(boxes) == len(requested), "Enter each cast ID only once.")
    require(set(boxes) == set(cast), "Give exactly one pixel box per cast ID. "
            f"Missing {sorted(set(cast)-set(boxes))}, unknown {sorted(set(boxes)-set(cast))}.")
    require(sheet.suffix.lower() in (".png", ".jpeg", ".jpg", ".webp"), "Use a PNG, JPEG or WebP sheet.")
    dest = output_dir(root, "refs")
    targets = {name: local(dest, name.lower() + ".png") for name in cast}
    require(sheet.resolve() not in targets.values(), "Keep the full sheet outside the crop destinations.")
    try:
        with Image.open(sheet) as source:
            require(not source.is_animated, "Use a still cast sheet.")
            page = ImageOps.exif_transpose(source)
            width, height = page.size
            for name, box in boxes.items():
                require(isinstance(box, list) and len(box) == 4 and all(type(n) is int for n in box),
                        f"{name} needs four integer pixel edges [left, top, right, bottom].")
                x, y, r, b = box
                require(0 <= x < r <= width and 0 <= y < b <= height,
                        f"{name} box {box} is empty or outside the {width} by {height} sheet.")
                require(box != [0, 0, width, height], f"Crop {name} tightly instead of attaching the sheet.")
            require(len({tuple(box) for box in boxes.values()}) == len(boxes),
                    "Two members have the same box. Isolate each member.")
            for name, target in targets.items():
                patch = page.crop(tuple(boxes[name]))
                mode = "RGBA" if "A" in patch.getbands() or "transparency" in patch.info else "RGB"
                temp = local(dest, f"{uuid.uuid4().hex}.part")
                with temp.open("xb") as f:
                    patch.convert(mode).save(f, format="PNG")
                temp.replace(target)
                print(f"refs/{name.lower()}.png  {patch.width} x {patch.height}")
    except Image.DecompressionBombError as exc:
        raise ValueError("The sheet is too large to crop safely. Export a smaller copy.") from exc


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("project", type=Path, metavar="PROJECT")
    parser.add_argument("mode", choices=("build", "crop"), default="build", nargs="?")
    parser.add_argument("--sheet", type=Path, help="Local cast sheet file")
    parser.add_argument("--boxes", type=Path, help="JSON pixel boxes by cast ID")
    args = parser.parse_args()
    root = project_dir(args.project)
    plan = load_plan(root)
    if args.mode == "crop":
        if not (args.sheet and args.boxes):
            parser.error("crop requires --sheet and --boxes")
        crop(root, plan, args.sheet.expanduser(), args.boxes.expanduser())
    else:
        if args.sheet or args.boxes:
            parser.error("Use crop with --sheet and --boxes")
        build(root, plan)


if __name__ == "__main__":
    try:
        main()
    except (ValueError, OSError, ImportError, OverflowError) as error:
        sys.exit(f"Plan error: {error}")
