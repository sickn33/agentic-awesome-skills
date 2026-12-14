"""Record the lines of PROJECT/script.txt locally with Kokoro, independently of the visual plan."""
import argparse
import hashlib
from pathlib import Path
import subprocess
import sys
import uuid

from prompts import (clock_words, local, output_dir, project_dir, read_object,
                     require, save_text, script_lines)


def sha(path):
    digest = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def validate(clock, lines, path, rate):
    import soundfile as sf
    require(clock.get("engine") == "Kokoro", "Use a local Kokoro recording.")
    words = clock_words(clock)
    require([line.split() for line in lines] == [[w["w"] for w in row["words"]] for row in clock["shots"]],
            "The recording must match every spoken line, including punctuation and line breaks.")
    require(clock.get("wav_sha256") == sha(path), "The recorded WAV and timing hash differ.")
    info = sf.info(str(path))
    require(info.samplerate == rate and info.channels == 1 and
            abs(info.frames - clock["duration"] * rate) <= 1,
            "Expected a mono 24 kHz WAV matching the recording duration.")
    gaps = [b["s"] - a["e"] for a, b in zip(words, words[1:])]
    tail = clock["duration"] - words[-1]["e"]
    require(max(gaps, default=0) <= 0.4501 and abs(tail - 0.60) <= 1 / rate,
            "Check word gaps and the 0.60 second tail. Make a fresh recording with shorter lines.")
    return words, tail


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("project", type=Path, metavar="PROJECT")
    parser.add_argument("--voice", help="Local Kokoro voice, default am_michael")
    parser.add_argument("--speed", type=float, help="0.5 to 1.8, default 0.96 with automatic pacing")
    parser.add_argument("--gap", type=float, help="Fixed pause in seconds, up to 0.45")
    parser.add_argument("--reuse-from", type=Path, metavar="PROJECT",
                        help="Use another local project with the same recorded lines")
    args = parser.parse_args()
    if args.reuse_from and any(x is not None for x in (args.voice, args.speed, args.gap)):
        parser.error("Choose either --reuse-from or new recording options.")
    if args.speed is not None and not 0.5 <= args.speed <= 1.8:
        parser.error("--speed must be between 0.5 and 1.8")
    if args.gap is not None and not 0 <= args.gap <= 0.45:
        parser.error("--gap must be between 0 and 0.45")
    args.voice = args.voice or "am_michael"
    root = project_dir(args.project)
    lines = script_lines(root)
    from common import CACHE, digest, write
    from voice import SR, record, reuse
    build = output_dir(root, "build")
    wav, words_file, copy = (local(build, name) for name in ("voice.wav", "words.json", "script.txt"))
    fresh = local(build, f"{uuid.uuid4().hex}.wav")
    if args.reuse_from:
        previous = project_dir(args.reuse_from)
        source = local(previous, "build")
        prior = read_object(local(source, "words.json"))
        validate(prior, lines, local(source, "voice.wav"), SR)
        clock = reuse(previous, lines, fresh)
    else:
        for name in ("kokoro-v1.0.onnx", "voices-v1.0.bin"):
            require((CACHE / name).is_file(),
                    f"Missing local speech model {name}. Check the voice setup with scripts/setup.py.")
        clock = record(lines, args, fresh)
    words, tail = validate(clock, lines, fresh, SR)
    text = "\n".join(lines) + "\n"
    # The recording depends on the spoken lines. Reframing a shot need not change its audio.
    clock["story"] = digest({"shots": [{"voice": line} for line in lines]})
    clock["script_sha256"] = hashlib.sha256(text.encode("utf-8")).hexdigest()
    pending = local(build, f"{uuid.uuid4().hex}.json")
    write(pending, clock)
    save_text(copy, text)
    fresh.replace(wav)
    pending.replace(words_file)
    estimated = [word["w"] for word in words if word.get("estimated", False)]
    print(f"{len(lines)} spoken lines, {len(words)} words, {clock['duration']:.3f}s including {tail:.2f}s tail.")
    if estimated:
        print(f"Review {len(estimated)} estimated starts: " + ", ".join(estimated))
    print("Wrote build/voice.wav, build/words.json and build/script.txt.")


if __name__ == "__main__":
    try:
        main()
    except ImportError as exc:
        sys.exit(f"Check local speech dependencies with python scripts/setup.py. {exc}")
    except (ValueError, KeyError, OSError, RuntimeError, OverflowError, subprocess.SubprocessError) as exc:
        sys.exit(f"Recording error: {exc}")

