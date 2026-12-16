# Receipts — <project>

**Status:** <one plain sentence — e.g. Demo-ready, not finished for <bar>; capped by <blocker>>
**Checked:** <YYYY-MM-DD> · `<commit-sha[+dirty]>` · <runtime check | code + CI check | static check — explain in plain words>

## Scorecard

```text
Built        ████████░░  <x of y> in-scope outcomes built (<brief gap note>)
Proof        ████░░░░░░  <x of y total> built outcomes verified (<x> of <b> built; <z> partial seen-running not counted)
To demo      <low>–<high> (likely ~<n>) <or: done; collapse into To bar when bar is a demo>
To bar       <low>–<high> of agent work (likely ~<n>, <uncalibrated | calibrated>)
Waiting      <external wait outside agent hours, or none>
Top risks    1. <risk 1> · 2. <risk 2> · 3. <risk 3>
Do next      <single highest-leverage next step>
```

Bars: filled blocks = round(10 × count ÷ y). Proof's y is the total in-scope count.

> **Scope —** **Bar:** <for whom, what standard> · **In scope:** <all in-scope journeys & gates> · **Out of scope:** <future/roadmap — context only>
> **Accepted gaps:** <none, or dated user waiver: `YYYY-MM-DD: <waived gap> — <reason>`>

## Evidence and gaps

| Outcome | Status · Evidence | Verified on | Still missing |
|---|---|---|---|
| <promised outcome or readiness gate> | <built/partial/missing/blocked> · <seen running/dated proof/code only/docs only/not checked> | <file, test/CI run, release asset + date> | <concrete gap, or —> |

## Snapshots (append-only)

| Date | Commit | Status (Built · Proof) | Time to bar (range, likely) | Done since | Actual agent time (source) | Why estimate changed |
|---|---|---|---|---|---|---|
| <YYYY-MM-DD> | `<sha[+dirty]>` | `<built b/y · proof p/y (p of b built)>` | `<low>–<high>, likely ~<n> (<uncalibrated | calibrated>)` | Baseline receipt | `unmeasured — baseline` | <initial task breakdown & key unknowns> |

## Critical risks

1. **<Concrete failure scenario>** — who/what breaks, how you'd notice, why uncertainty is high.

## Next steps

1. **<Outcome>** (`~<share or range>`) — *Why now:* <dependency/risk>. *Done when:* <concrete proof>.

## Unknowns & decisions needed

- <What wasn't checked and why>
- <User decision that changes bar or scope>
