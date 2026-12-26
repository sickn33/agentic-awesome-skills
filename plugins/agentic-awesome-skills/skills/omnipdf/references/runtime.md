# Local OmniPDF runtime

## Reuse a trusted installation

Look for a runtime path supplied by the user or configured in the project. The full OmniPDF skill includes `scripts/doctor.py`, `scripts/typeset.py`, `references/` and `assets/`. Its `SKILL.md` records the version. Keep it separate from the AAS guide. Check the installed version's options before using another release. Do not replace an existing skill or register a second copy with the same name.

## First use

1. If no suitable runtime exists, explain the required tools and get explicit permission before downloading. Use the [official 2.2.0 release](https://github.com/sickn33/OmniPDF/releases/tag/v2.2.0) and select [omnipdf-2.2.0-runtime.zip](https://github.com/sickn33/OmniPDF/releases/download/v2.2.0/omnipdf-2.2.0-runtime.zip). A user-provided copy works offline. This public download contacts GitHub and its asset host. It needs no account, payment or document upload.
2. Compare the archive with the [published checksums](https://github.com/sickn33/OmniPDF/releases/download/v2.2.0/SHA256SUMS). The expected size is 28,861,249 bytes and SHA-256 is `41a233459feaeb57aeab875bbf8af09af963705ff63e8bb4c32e9ccfb918caed`. Stop on any mismatch.
3. Get approval for the local extraction path. From the AAS skill directory, run the [offline staging helper](../scripts/stage_runtime.py) with Python 3.11+ and a **new** directory under a trusted, private parent outside active skill directories.

```sh
python3 -I scripts/stage_runtime.py /path/to/omnipdf-2.2.0-runtime.zip /path/to/new-review-directory
```

The helper checks the release bytes again, then writes a fresh tree and prints the absolute runtime path. It makes no network requests and runs no archive code. A write failure may leave partial files. Stop on error and use a fresh destination after fixing the cause. If the client only exposes text, compare the SHA-256 with a local tool and extract the verified archive into a fresh private directory using a trusted archive manager. Use the resulting `omnipdf` directory.

4. Inspect the complete staged tree before use. Review scripts, executable content, links, fonts and other binaries, network behavior, credentials, lifecycle hooks and any privileged or destructive operations. Report findings. The [pinned source](https://github.com/sickn33/OmniPDF/tree/9ea38492697523124aa4788302afda3ba13cc899) and the release's `NOTICE` document provenance. Leave agent configuration and hooks unchanged. Get separate approval before installing dependencies, copying into an active location or changing configuration.
5. For a trusted runtime set `OMNIPDF_HOME` for the session to its absolute directory and `OMNIPDF_PYTHON` to the absolute path of a compatible interpreter. Use the runtime's `references/dependencies.md` to resolve missing tools for the specific job. Never place private documents inside that distribution.

## Check the selected operation

For the one-page Markdown example run these checks first.

```sh
"$OMNIPDF_PYTHON" "$OMNIPDF_HOME/scripts/doctor.py" --route typeset-typst --json
"$OMNIPDF_PYTHON" "$OMNIPDF_HOME/scripts/doctor.py" --route publication --json
```

Use Pandoc 3.14+ and Typst 0.15+ for that rendering path. Publication checks need PyMuPDF, qpdf and the Poppler tools `pdffonts`, `pdftotext` and `pdfinfo`. Use `markdown-footnotes` for the WeasyPrint route. For other tasks select the relevant route, such as `inspect`, `merge-outlines`, `ocr`, `compress` or `verify`. A prerequisite check cannot verify a finished PDF.

On Windows the staging command can start with `py -3.11 -I`. In PowerShell invoke the selected interpreter as follows.

```powershell
& $env:OMNIPDF_PYTHON "$env:OMNIPDF_HOME/scripts/doctor.py" --route publication --json
```
