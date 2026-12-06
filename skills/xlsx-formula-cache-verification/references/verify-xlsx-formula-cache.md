# Verify Cached XLSX Formula Results

Save the Python block as `verify_formula_cache.py` in a disposable folder. Use Python 3.10 or later with XlsxWriter and openpyxl. The script generates the synthetic workbook in memory.

```console
python verify_formula_cache.py default-cache
python verify_formula_cache.py explicit-cache
```

The baseline should exit 1 after the stored-value view reads zero for all three formula cells. The formula view should still contain the right formulas. The corrected output should read 42, 0 and 42 from the cache and retain every formula.

```python
import argparse
import io
import json
import sys
from importlib.metadata import version
from zipfile import ZipFile
import xml.etree.ElementTree as ET

from openpyxl import load_workbook
from xlsxwriter import Workbook


ROWS = [(3, 14), (0, 9)]
CELLS = ("C2", "C3", "C4")
FORMULAS = ["=A2*B2", "=A3*B3", "=SUM(C2:C3)"]
NS = {"s": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}


def build_workbook(mode):
    result = io.BytesIO()
    amounts = [qty * unit for qty, unit in ROWS]
    expected = [*amounts, sum(amounts)]
    with Workbook(result, {"in_memory": True}) as book:
        sheet = book.add_worksheet("Report")
        sheet.write_row("A1", ["Units", "Unit points", "Total points"])
        for row, fields in enumerate(ROWS, start=1):
            sheet.write_row(row, 0, fields)
        for cell, formula, amount in zip(CELLS, FORMULAS, expected, strict=True):
            if mode == "explicit-cache":
                sheet.write_formula(cell, formula, value=amount)
            else:
                sheet.write_formula(cell, formula)
    return result.getvalue()


def read_cells(workbook, data_only):
    reader = load_workbook(
        io.BytesIO(workbook), read_only=True, data_only=data_only, keep_links=False
    )
    try:
        sheet = reader["Report"]
        return [sheet[cell].value for cell in CELLS]
    finally:
        reader.close()


def full_calc_requested(workbook):
    with ZipFile(io.BytesIO(workbook)) as package:
        root = ET.fromstring(package.read("xl/workbook.xml"))
    flags = root.find("s:calcPr", NS)
    return flags is not None and flags.get("fullCalcOnLoad") == "1"


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("mode", choices=("default-cache", "explicit-cache"))
    mode = parser.parse_args().mode
    workbook = build_workbook(mode)
    formulas = read_cells(workbook, data_only=False)
    stored = read_cells(workbook, data_only=True)
    recalc = full_calc_requested(workbook)
    print(
        f"Python {sys.version.split()[0]}; "
        f"XlsxWriter {version('XlsxWriter')}; openpyxl {version('openpyxl')}"
    )
    print(json.dumps({"formulas": formulas, "stored": stored, "recalc_flag": recalc}))
    assert formulas == FORMULAS
    assert recalc
    assert type(stored[1]) is int and stored[1] == 0
    assert stored == [42, 0, 42], "The stored values do not match the expected results"


if __name__ == "__main__":
    main()
```

The initial zero for C3 is correct in both outputs. The zero values in C2 and C4 are incorrect only in the baseline. The formula view and recalculation flag still match across both modes. The standard library reads workbook metadata and openpyxl observes the stored cell values without evaluating formulas.
