---
name: posix-shell-pro
description: "Write or port POSIX sh scripts for legacy and embedded Unix systems, preserving argument boundaries, exit statuses and safe cleanup across shells and utilities."
risk: critical
source: community
date_added: '2026-02-27'
---

# Portable POSIX shell scripting

## When to Use

Write or review a script intended for `/bin/sh`, remove accidental Bash dependencies, or diagnose behavior that differs between shells or Unix utilities. Keep an explicitly required Bash script in Bash if conversion would discard a needed feature.

## Prerequisites

Identify the oldest supported shell standard, interpreters, operating systems, available utilities, input format, exit-status contract and filesystem restrictions.

## Network and side effects

Review source before execution. Shell scripts run commands with the caller’s permissions. Sourcing a file changes the current shell. Guard writes and network calls separately.

## Choose a portability baseline

Use POSIX.1-2017 when older deployed shells are in scope. Check for newer features only when the project targets them. For example, `pipefail` appears in the 2024 standard but cannot be assumed on a 2017-era host. Interpreter conformance and utility availability are separate checks. BusyBox applets and options depend on the target build.

Read the entry point, shebang, invocation method and container image. Explicitly invoking `sh file` selects that interpreter even if the script names another one. A program run as a child has different effects from a file included with the dot command. Only source a verified, trusted path.

## Port a script one behavior at a time

| Original construct | Portable design | Case to verify |
| --- | --- | --- |
| Bash array | Positional parameters and `"$@"` | Preserve an empty element and a value containing a space |
| `[[ ... ]]` or a regular-expression comparison | Quoted `[ ... ]` tests or `case` patterns | Literal glob characters in input |
| `local` or `declare` | Distinct names or a subshell when state need not escape | Caller variables stay intact |
| `source helper` | Dot command with an approved explicit path | Missing or unexpected helper |
| Process substitution | Explicit input redirection or a reviewed temporary file | Producer failure reaches the caller |
| `echo -e` or `echo -n` | `printf` with a constant format | Backslashes, leading dashes and percent signs |
| `&>` | Portable redirections in the intended order | Stdout and stderr reach the expected destinations |
| `${name//a/b}` | Use prefix or suffix removal for fixed patterns, or a suitable text utility | Literal replacement characters and embedded delimiters |

Avoid dynamic evaluation of user input. Keep command names and options fixed, quote data arguments, and preserve the distinction between an absent value and an empty one. `${value-default}` uses the fallback only when unset. `${value:-default}` also uses it for an empty value. Neither expansion assigns to `value`.

## Example

A former Bash script accepted an array of names. The portable replacement needs an optional count flag, an option terminator and a clear error for unknown options. It must preserve every argument exactly, including embedded whitespace.

```sh
#!/bin/sh
usage() {
    printf '%s\n' 'usage: names [-c] [--] name ...'
}

count_only=no
while [ "$#" -gt 0 ]; do
    case "$1" in
        -h) usage || exit 1; exit 0 ;;
        -c) count_only=yes; shift ;;
        --) shift; break ;;
        -*) usage >&2; exit 2 ;;
        *) break ;;
    esac
done

if [ "$#" -eq 0 ]; then
    usage >&2
    exit 2
fi

if [ "$count_only" = yes ]; then
    printf '%s\n' "$#" || exit 1
else
    for name in "$@"; do
        printf '%s\n' "$name" || exit 1
    done
fi
```

| Arguments after the program name | Expected result |
| --- | --- |
| `-c -- 'two words' '' '*.csv'` | Count 3, independent of files in the directory |
| `-- -h` | Print the literal name `-h` |
| `-x` | Usage on stderr, exit 2 |
| No arguments | Usage on stderr, exit 2 |

A line-oriented display cannot safely encode a filename containing a newline. Pass arbitrary filenames directly as arguments to the consumer. Use `find ... -exec ... {} +` when the target implementation supports it. Avoid parsing the output of `ls` or reconstructing arguments from a space-separated scalar.

### Assemble arguments without arrays

In a function, `set --` changes that function's positional parameters. Preserve each element when adding options.

```sh
show_arguments() {
    set -- 'fixed label' "$@"
    for item in "$@"; do
        printf '<%s>\n' "$item" || return 1
    done
}
show_arguments 'two words' '' '*' || exit 1
```

The result has four records. The empty argument appears as `<>` and the literal asterisk stays literal. Ordinary named variables in a POSIX function can affect the caller. Use a subshell body or distinct variable names when that matters.

### Read text without losing edge cases

For a known text file, preserve leading whitespace, backslashes, blank lines and a final nonempty record without a newline. Input redirection keeps the loop in the current shell so its counter is available afterward.

```sh
count_records() (
    [ "$#" -eq 1 ] || exit 2
    [ -f "$1" ] && [ -r "$1" ] || exit 1
    count=0
    line=
    while IFS= read -r line || [ -n "$line" ]; do
        count=$((count + 1))
        line=
    done < "$1" || exit 1
    printf '%s\n' "$count" || exit 1
)
```

A blank line followed by the unterminated word `end` counts as two records on shells supporting this common final-line handling. This loop cannot reliably distinguish end-of-file from every read error. For completeness-critical input, use a reader that exposes I/O errors separately. Shell variables are unsuitable for arbitrary binary data.

### Preserve failures

Check the command in the conditional and save its status before issuing another command. Let the utility open the input so the shell cannot confuse a failed input redirection with a missing match. Accept only absolute or explicitly relative paths to avoid treating names as options or standard input.

```sh
has_ready_file() {
    [ "$#" -eq 1 ] || return 2
    case "$1" in
        /*|./*|../*) ;;
        *) return 2 ;;
    esac
    if grep -x 'ready' "$1" > /dev/null; then
        return 0
    else
        case "$?" in
            1) return 1 ;;
            *) return 2 ;;
        esac
    fi
}
```

In this example status 0 means a match, 1 means no match and 2 indicates invalid arguments or an error. Verify that `grep` and `/dev/null` are available on the target. Avoid chaining `a && b || c` as a substitute for an if/else branch when failure of `b` has a distinct meaning. Check producer and consumer statuses separately when either can fail. The final command's status is insufficient for a pipeline on the older baseline. `set -e` has exceptions in conditional contexts. Explicit handling belongs at the point where recovery is possible.

## Protect files, arguments and resources

- Use `command -v` to find a utility and check the options supported on each host. Avoid GNU-specific flags in a portable path. Never construct commands by evaluating strings.
- Validate numeric text before arithmetic. Reject unexpected signs, whitespace, leading zeros and out-of-range values where appropriate. Avoid unbounded arithmetic on untrusted strings.
- Prefer redirected input and positional parameters over temporary files. When a temporary directory is essential, require a trusted writable parent, restrictive permissions and an approved atomic creation facility. `mktemp` is outside the POSIX.1-2017 utility set. Stop when secure creation is unavailable. Predictable paths using only the process ID are unsafe.
- Keep cleanup local to resources this invocation successfully created. Preserve the original status in an exit trap and make signal handlers terminate through that cleanup path. Never recursively remove a path derived from unchecked input. A sourced library must not replace the caller's traps without agreement.
- Verify that a dry-run path excludes writes, subprocess side effects and outbound requests. Keep secrets out of traces, diagnostic messages and command arguments.

## Verification

Start with syntax checks and the tools already available in the project. Adapt these commands to a reviewed input file.

```sh
sh -n ./names.sh
shellcheck -s sh ./names.sh
shfmt -ln posix -d ./names.sh
checkbashisms ./names.sh
```

Run each check separately and record its status. For authorized behavior tests, explicitly invoke the supported interpreters in isolated fixtures. Include at least the oldest target and a distinct implementation where available. A Bash-based test harness can call a script using dash or ash, but sourcing that script in the harness only exercises Bash.

| Fixture | Check |
| --- | --- |
| Empty input, spaces, wildcard and leading dash | Argument boundaries and documented status |
| Missing file or denied operation | Failure on stderr, no partial success |
| Missing applet or incompatible option | Defined fallback or explicit stop |
| Read-only temporary directory | No insecure fallback or leaked files |
| Interrupted operation | Cleanup is limited to owned resources and failure remains visible |

## Output

Return the portable script or minimal diff, interpreter and utility assumptions, usage, exit statuses, fixture expectations and actual results by platform.

## Limitations

Syntax and lint checks cannot establish runtime portability. Report missing hosts, utilities and failure paths. A single shell in POSIX mode cannot establish behavior across embedded systems, BSD utilities and other target environments.

## References

- [POSIX Shell Command Language](https://pubs.opengroup.org/onlinepubs/9699919799/utilities/V3_chap02.html)
- [POSIX utilities](https://pubs.opengroup.org/onlinepubs/9699919799/idx/utilities.html)
- [Autoconf portable shell programming](https://www.gnu.org/software/autoconf/manual/autoconf.html#Portable-Shell)
- [checkbashisms](https://manpages.debian.org/testing/devscripts/checkbashisms.1.en.html)
