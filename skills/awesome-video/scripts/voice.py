#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.10,<3.14"
# dependencies = ["kokoro-onnx>=0.4", "soundfile"]
# ///
"""Turn script.json into narration, with real durations for the timeline.

    uv run voice.py [project] [--voice af_heart] [--speed 1.0]

script.json: {"voice": "af_heart", "speed": 1.0, "gap": 0.35, "lead": 0.4,
              "lines": [{"id": "hook", "text": "...", "say": "...", "gap": 0.6}]}

"text" is what captions show. "say" is optional: a respelling for the voice only.
Writes build/voice/<id>.wav, build/voice.json and build/voice.js (window.VOICE).
Kokoro-82M is Apache-2.0 and runs locally; the model (about 340 MB) downloads once.
"""
import argparse, hashlib, json, os, re, sys, urllib.request
from pathlib import Path

BASE = "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/"
CACHE = Path(os.environ.get("XDG_CACHE_HOME", Path.home() / ".cache")) / "awesome-video"


def model(name):
    path = CACHE / name
    if not path.exists():
        CACHE.mkdir(parents=True, exist_ok=True)
        print(f"downloading {name} (once)", flush=True)
        tmp = path.with_suffix(".part")
        urllib.request.urlretrieve(BASE + name, tmp)
        tmp.rename(path)
    return str(path)


def trim(audio, rate, floor=0.008, pad=0.03):
    """Cut silence at both ends, so that gaps are set by the script and not by the model."""
    import numpy as np
    loud = np.flatnonzero(np.abs(audio) > floor)
    if not len(loud):
        return audio
    return audio[max(0, loud[0] - int(pad * rate)): loud[-1] + int(pad * 2 * rate)]


def words(text, start, end):
    """Approximate word times by length, with extra weight for pauses at punctuation."""
    ws = text.split()
    weight = [len(re.sub(r"\W", "", w)) + 1.5 + (4 if w[-1] in ".!?:;" else 2 if w[-1] == "," else 0) for w in ws]
    weight[-1] -= 4 if ws[-1][-1] in ".!?:;" else 0
    total, at, out = sum(weight), start, []
    for w, k in zip(ws, weight):
        d = (end - start) * k / total
        out.append({"w": w, "start": round(at, 3), "end": round(at + d, 3)})
        at += d
    return out


def main():
    p = argparse.ArgumentParser()
    p.add_argument("project", nargs="?", default=".")
    p.add_argument("--voice")
    p.add_argument("--speed", type=float)
    a = p.parse_args()
    root = Path(a.project).resolve()
    source = root / "script.json"
    if not source.exists():
        sys.exit(f"error: no script.json in {root}")
    script = json.loads(source.read_text("utf8"))
    ids = [l["id"] for l in script["lines"]]
    if len(set(ids)) != len(ids) or not all(re.fullmatch(r"[\w-]+", i) for i in ids):
        sys.exit("error: every line needs a unique id made of letters, digits, _ or -")
    voice, speed = a.voice or script.get("voice", "af_heart"), a.speed or script.get("speed", 1.0)
    lang = script.get("lang") or {"a": "en-us", "b": "en-gb", "e": "es", "f": "fr-fr", "h": "hi", "i": "it", "j": "ja", "p": "pt-br", "z": "cmn"}.get(voice[0], "en-us")
    out = root / "build" / "voice"
    out.mkdir(parents=True, exist_ok=True)

    import soundfile as sf
    tts, at, result = None, script.get("lead", 0.4), []
    for i, line in enumerate(script["lines"]):
        say, v, s = line.get("say", line["text"]), line.get("voice", voice), line.get("speed", speed)
        key = hashlib.sha256(json.dumps([say, v, s, lang]).encode()).hexdigest()[:12]
        wav, stamp = out / f"{line['id']}.wav", out / f"{line['id']}.key"
        if not (wav.exists() and stamp.exists() and stamp.read_text() == key):  # only re-voice changed lines
            if tts is None:
                from kokoro_onnx import Kokoro
                tts = Kokoro(model("kokoro-v1.0.onnx"), model("voices-v1.0.bin"))
            audio, rate = tts.create(say, voice=v, speed=s, lang=lang)
            sf.write(wav, trim(audio, rate), rate)
            stamp.write_text(key)
        dur = sf.info(wav).duration
        start = line.get("at", at)
        if start < at - 0.01 and i:
            print(f"warning: line {line['id']} starts before the previous line has finished")
        end = start + dur
        n = len(say.replace("-", " ").split())
        wpm = n / dur * 60
        print(f"{line['id']:<14}{start:7.2f}s  {dur:5.2f}s  {wpm:4.0f} wpm{'   fast: lower its speed or cut words' if wpm > 190 and n > 4 else ''}")
        result.append({"id": line["id"], "file": f"voice/{line['id']}.wav", "text": line["text"], "start": round(start, 3), "end": round(end, 3), "dur": round(dur, 3), "words": words(line["text"], start, end)})
        at = end + line.get("gap", script.get("gap", 0.35))
    data = json.dumps(result, ensure_ascii=False, indent=1)
    (root / "build" / "voice.json").write_text(data, "utf8")
    (root / "build" / "voice.js").write_text(
        "window.VOICE = " + data + ";\nVOICE.at = id => VOICE.find(l => l.id === id);\n", "utf8")
    print(f"narration ends at {result[-1]['end']:.2f}s")


main()
