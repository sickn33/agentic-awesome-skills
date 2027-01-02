> AAS modification (2026-11-01): use explicit Bash invocation for non-executable source distribution.

# Eval: how to validate a translation end-to-end

Every translation should be measured. The skill ships a source linter and
a tiered test corpus; the CLI's `diff` command scores the result. Together
they gate translation quality.

## The tools

| Tool                       | Input                       | Output                                                                        |
| -------------------------- | --------------------------- | ----------------------------------------------------------------------------- |
| `scripts/lint_source.py`   | Remotion source dir or file | `--json` findings (0 no blockers, 1 blockers, 2 incomplete scan)                           |
| `npx hyperframes diff A B` | original MP4, HF MP4        | per-frame SSIM, worst cell per frame, cuts, `worst.jpg` sheet; exit 1 on fail |

Run them in this order: **lint → render → diff → (if fail) read the sheet**.

## Per-fixture flow

AAS replay requires a fresh, private disposable copy of the entire bundle per run.
Never run projects from unreviewed sources. Remove access to secrets and personal
profiles. Review each setup script, package, output path and remote GSAP asset.
Use the telemetry opt-outs in `SKILL.md`. Obtain approval before downloads, network
access or rendering, including browser downloads. For render tiers install the
reviewed dependencies separately in the selected fixture's `remotion-src/`,
with lifecycle scripts disabled. Record and inspect the resolved lockfile.
Set `HF_CLI` to the absolute path of the approved local CLI JavaScript entry.
Start in `assets/test-corpus/`. Choose one command per fresh copy.

```bash
# Lint only, eight cases, no render toolchain
bash run.sh tier-4-escape-hatch
# Or render and compare the title card
bash run.sh tier-1-title-card
# Or run all four tiers
bash run.sh
```

The runner generates the second tier’s assets, lints the selected projects,
renders both versions and gates the comparison on each fixture’s mean threshold.
The other CLI checks still apply. Read `run-report.json` and each render tier’s
`diff/summary.json`. A skip, missing tier or nonzero exit means no complete pass.
For a preliminary check use the approved CLI’s `diff <baseline.mp4> hf-src --at 0.5,2`.
These times sample a project and cannot establish every-frame agreement.

## Reading `diff/summary.json`

```json
{
  "pass": true,
  "ssim": { "frames": 90, "mean": 0.974, "p05": 0.972, "min": 0.971, "cell_p05": 0.93 },
  "worst": [
    { "t": 1.2, "frame": 36, "ssim": 0.971, "cell": { "roi": [480, 270, 480, 270], "ssim": 0.88 } }
  ],
  "cuts": { "reference": [1.5], "yours": [1.5], "missing": [], "extra": [], "pass": true },
  "duration": { "reference": 3, "yours": 3, "pass": true },
  "sheet": "diff/worst.jpg"
}
```

| Field           | What it tells you                                                                |
| --------------- | -------------------------------------------------------------------------------- |
| `ssim.mean`     | average SSIM across all frames; the headline number                              |
| `ssim.p05`      | 5th percentile: most frames sit above it                                         |
| `ssim.cell_p05` | each frame's worst cell of a 4x4 grid; a wrong element shows here, not in `mean` |
| `worst`         | the lowest-scoring moments, each with the cell (in original pixels) that failed  |
| `cuts`          | hard cuts on both sides; a missing or extra one is a sequencing problem          |
| `pass`          | every gate held: `--min-mean`, `--min-p05`, `--min-cell`, cuts and duration      |

## Threshold rule of thumb

Set the threshold ~0.02 below measured `p05`:

- Real translation regressions drop mean by 0.05+ — caught.
- Encoder/font drift between CI runs is bounded at ~0.01 — not caught.

If a calibration run's measured mean is far above your initial threshold
guess, _don't_ tighten the threshold to fit. Leave headroom — fixtures
re-rendered on different hardware will drift.

## When the diff fails

1. **Look at `diff/worst.jpg` first.** The worst moments side by side, each
   with its failing cell boxed, show whether the failure is structural
   (wrong scene durations, missing element) or cosmetic (different font
   weight, slight timing skew).
2. **Check `diff/ssim.log`.** Per-frame SSIM tells you _which_ frames
   failed. Cluster of bad frames in the middle of a scene = animation
   problem; bad frames at scene boundaries = sequencing problem.
3. **Re-read the relevant reference.** [timing.md](timing.md) for
   spring/easing issues, [sequencing.md](sequencing.md) for scene
   boundary issues, [media.md](media.md) for asset loading issues.

## CI integration

Only report tiers actually run on the named fixture versions. The bundled
runner is separate from repository CI and cannot prove an audio mix by
comparing images. Recheck counts, timing and audio independently.
