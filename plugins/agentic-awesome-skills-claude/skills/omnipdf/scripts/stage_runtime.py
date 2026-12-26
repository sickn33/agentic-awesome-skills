"""Stage the pinned OmniPDF release in a new private directory, without running it."""

import argparse
import hashlib
import io
from pathlib import Path
import stat
import zipfile


SIZE = 28_861_249
SHA256 = "41a233459feaeb57aeab875bbf8af09af963705ff63e8bb4c32e9ccfb918caed"


def stage(archive: Path, destination: Path) -> Path:
    if archive.is_symlink() or not archive.is_file():
        raise ValueError("Provide the original runtime ZIP as a regular file.")
    with archive.open("rb") as stream:
        data = stream.read(SIZE + 1)
    if len(data) != SIZE or hashlib.sha256(data).hexdigest() != SHA256:
        raise ValueError("Expected the official OmniPDF 2.2.0 runtime ZIP. Check the release digest.")

    # Parse and extract the same verified bytes. Never merge with an existing tree.
    with zipfile.ZipFile(io.BytesIO(data)) as bundle:
        for entry in bundle.infolist():
            parts = entry.filename.split("/")
            if (parts[0] != "omnipdf" or len(parts) < 2
                    or any(part in ("", ".", "..") or "\\" in part or ":" in part for part in parts)
                    or not stat.S_ISREG(entry.external_attr >> 16)):
                raise ValueError("Unexpected path or file type in the runtime.")
        destination.mkdir(mode=0o700)
        for entry in bundle.infolist():
            target = destination / entry.filename
            target.parent.mkdir(parents=True, exist_ok=True)
            with target.open("xb") as output:
                output.write(bundle.read(entry))
    return (destination / "omnipdf").resolve()


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path, help="Local omnipdf-2.2.0-runtime.zip")
    parser.add_argument("destination", type=Path, help="New directory under a trusted private parent")
    args = parser.parse_args()
    try:
        root = stage(args.archive, args.destination)
    except (OSError, ValueError, zipfile.BadZipFile) as exc:
        parser.exit(1, f"Could not stage OmniPDF: {exc}\n")
    print(root)


if __name__ == "__main__":
    main()
