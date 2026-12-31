# PR Review Guide — Mode 1

## Analysis Process

### Step 1: Establish scope and attribution

Inspect authored inputs behind generated changes. Trace callers to effects
via [behavior checks](../_shared/behavior-checks.md). Compare base and head under their own contracts with
fixed events. Check internal orders, newly admitted values, old clients and
compatibility duty. Retire obsolete expectations.

Charge only introduced or worsened patch impact. A new test cannot date a defect.
Keep unchanged failures, conditional outcomes and unknown origin as unscored.
For snapshot review score established current causes. Show a discriminating regression.

Replay omitted and explicit fields through supported client versions,
configuration and fallback handlers. Trace a failed call through retry,
rollback and externally visible state. A changed helper result alone cannot
prove caller harm. After repair replay the witness and a neighboring valid
case. Report proven behavior even without a matching design smell. Do not
invent an R code or charge a second deduction for the same repair.

### Step 2: Change Propagation

Trace which owners must change together. Exclude delegates and independent
contracts. Name the unnecessary coordination the repair removes.

### Step 3: Cognitive Overload

Identify hidden state or reasoning burden. Size, nesting and argument counts
alone cannot condemn cohesive or domain-required work.

### Step 4: Knowledge Duplication

Find one decision that could drift across copies, names or hierarchies.
Require shared policy ownership beyond syntax.

### Step 5: Accidental Complexity

Price indirection against a simpler design preserving all duties. A single
implementation can protect a real boundary.

### Step 6a: Dependency Disorder

Trace changed imports, cycles, infrastructure leaks or broad interfaces.
Establish roles, blocked change and replacement boundary.

### Step 6b: Domain Model Distortion

Show which invariant a name or owner fails to protect. Allow data records.

### Step 7: Quick Test Check

Check T5 for changed production behavior, including executable configuration.
For changed tests also inspect T4, T1 and T5 even without a production diff.
Compare removed assertions with remaining protection. Skip inert documentation,
metadata and generated output. Keep this check local to the change.

- T5 requires an established duty, inspected inventory including unchanged
  tests and a plausible isolated regression escaping every relevant assertion
  from a passing baseline. Show the proposed check before and after. Exclude
  hardcoded fits, unknown suites and mere suggestions for fixing a defect.
- T4 requires doubles replacing required behavior or checking incidentals.
  Allow contractual command checks regardless of mock count.
- T1 requires a failure or setup the reader cannot identify even with runner
  diagnostics. Multiple assertions alone are fine.

Refer systemic issues to brooks-test. Score only independent test repairs.

## Output

Use PR Review, scope and limits, Iron Law and severity order. Give a
short fix order above five findings.
