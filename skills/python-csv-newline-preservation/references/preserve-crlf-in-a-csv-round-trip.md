# Preserve CRLF in a CSV round trip

Run this example in a writable scratch directory. Save the code as `verify_csv_newlines.py`. It creates a new subdirectory per run to preserve the bytes for inspection.

```python
import argparse
import csv
import json
import tempfile
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument("mode", choices=("write-default", "read-default", "fixed"))
mode = parser.parse_args().mode

expected_rows = [["id", "notes"], ["7", "first\r\nsecond"], ["8", ""]]
expected_bytes = b'id,notes\r\n7,"first\r\nsecond"\r\n8,\r\n'
scratch = Path(tempfile.mkdtemp(prefix="csv-newlines-", dir="."))
output = scratch / "sample.csv"

if mode == "read-default":
    output.write_bytes(expected_bytes)
else:
    write_newline = None if mode == "write-default" else ""
    with output.open("w", encoding="utf-8", newline=write_newline) as stream:
        csv.writer(stream, dialect="excel").writerows(expected_rows)

raw = output.read_bytes()
read_newline = None if mode == "read-default" else ""
with output.open(encoding="utf-8", newline=read_newline) as stream:
    observed_rows = list(csv.reader(stream, dialect="excel"))

print(json.dumps({
    "mode": mode,
    "file": str(output),
    "matches_expected_bytes": raw == expected_bytes,
    "doubled_cr": raw.count(b"\r\r\n"),
    "rows": observed_rows,
}))
if raw != expected_bytes:
    raise AssertionError("CSV bytes differ from the agreed UTF-8 serialization")
if observed_rows != expected_rows:
    raise AssertionError("CSV records or embedded CRLF changed during parsing")
```

```powershell
python verify_csv_newlines.py write-default
python verify_csv_newlines.py read-default
python verify_csv_newlines.py fixed
```

- `write-default` exits 1 on Windows. The writer produces four doubled-CR sequences across three record terminators and the embedded newline. The reader also sees extra empty rows.
- `read-default` exits 1. The input bytes match, but the text stream changes the embedded `\r\n` to `\n` before parsing.
- `fixed` exits 0 with three exact rows, no doubled CR, and the original embedded CRLF.
