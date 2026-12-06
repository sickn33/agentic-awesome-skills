# Keep child flags and values intact

Save as `verify_forwarded_options.py`. It compares the wrapper's settings and the complete child argument list as Python values.

```python
import argparse
import json


def parse_wrapper(argv, strategy):
    parser = argparse.ArgumentParser(allow_abbrev=(strategy == "default"))
    parser.add_argument("--format-version", default="2")

    if strategy == "delimited":
        separator = argv.index("--")
        options = parser.parse_args(argv[:separator])
        return options, argv[separator + 1 :]

    return parser.parse_known_args(argv)


fixture = argparse.ArgumentParser()
fixture.add_argument("strategy", choices=("default", "exact", "delimited"))
strategy = fixture.parse_args().strategy

child_args = ["--format", "json", "--title", "two words", "--note", ""]
if strategy == "delimited":
    child_args += ["--format-version", "99", "--", "-leading"]
    argv = ["--format-version", "2", "--", *child_args]
else:
    argv = ["--format-version", "2", *child_args]

options, forwarded = parse_wrapper(argv, strategy)
print(json.dumps({
    "strategy": strategy,
    "format_version": options.format_version,
    "forwarded": forwarded,
}))

if options.format_version != "2" or forwarded != child_args:
    raise AssertionError("Wrapper consumed or changed an argument owned by the child")
```

```powershell
python verify_forwarded_options.py default
python verify_forwarded_options.py exact
python verify_forwarded_options.py delimited
```

- `default` exits 1. The wrapper treats `--format json` as `--format-version json` even though it has already parsed `--format-version 2`.
- `exact` exits 0. The required wrapper value and the entire pass-through vector survive.
- `delimited` exits 0. Both sides can use `--format-version`. The leading separator belongs to the wrapper and the later separator is forwarded.
