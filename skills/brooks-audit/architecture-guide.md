# Architecture Audit Guide — Mode 2

## Analysis Process

### Step 0: Gather Codebase Context

Start with scoped services or libraries, manifests, owners, entries, imports
and public interfaces. State samples. A tree cannot establish wiring.
Limit exposure claims to known deployments. Retain proven source violations.

### Step 1: Draw the Module Dependency Graph (Mermaid)

Use graph TD (LR for pipelines). Solid arrows point to dependencies. Group
uncontested nodes (aim for 50). Expand disputed edges and cite each one.
Separate imports, types, runtime calls and ownership. Require one build and phase
and one relation per cycle. Mark closure with a labeled dotted edge. After
all checks color by highest active severity. Use Critical red #ff6b6b, Warning yellow #ffd43b, other assessed
nodes green #51cf66. Label unassessed nodes separately.

### Step 2: Scan for Dependency Disorder

For R5 follow the active configuration from composition root through DI
registration, plugin selection, factory or event subscription to the actual
consumer. Check flags, overrides and lazy loading. Never splice mutually
exclusive bindings. A callback closing a call path proves no import cycle.
Keep decisive unknown bindings conditional and unscored.

Trace creation, retention, reset, release and unsubscribe across success,
failure and reuse. Check framework teardown and ownership transfer before
claiming leaks. Show a reachable stale callback or retained resource and
the boundary responsible. Keep isolated runtime bugs separate from R5.

For a blocked change name roles and rule, vary one provider and trace forced
consumer edits. Try a compatible adapter or staged rollout. Identify the
first remaining blocker. Exclude stable hubs, authorized composition and optional edits.
Compare forced edits before and after, naming interface owner, supplier,
upkeep and preserved effects.

### Step 3: Scan for Domain Model Distortion

Trace an invariant across contexts. Show where names, leaked external types
or misplaced ownership break a decision. Allow data records.

### Step 4: Scan for Remaining Four Risks

Trace R3 policy drift, R4 removable layers, R2 needless coordination and
R1 navigation costs to specific changes. Exclude independent policies,
necessary adapters, required breadth and names alone.

### Step 5: Testability Seam Assessment

Vary a supplied DB, filesystem or network collaborator. Trace the next call
through captures and lookups. Show blocked observation and smallest viable
seam (Feathers). Preserve required integration checks.

### Step 6: Conway's Law Check

Require known ownership and demonstrated coordination cost. State decisive
gaps. Never infer teams from folders.

### Step 7: Verify a Proposed First Refactoring Step

Name the smallest reversible change moving a real edge. Trace normal public
entry through selected implementation, condition and distinguishing effect.
Cite caller obligations and runnable checks before and after. Include alternate
routes unless they converge under identical contracts. Label predictions.
Read the applicable details below before claiming preservation.

**Test the next use after a lifecycle transition.** When the affected
code or contract preserves a setting or hook, include a regression that
configures it once with a distinguishable nondefault value. After the
transition returns, leave the binding untouched. On the same instance,
drive the next public operation that depends on it. Assert a fresh
result or callback event that would be missing or different if the
transition silently discarded the binding.

1. Start from the relevant entry points. Follow registrations, factories, injected
   values and deferred callbacks to the implementation actually selected, and cite
   the code or configuration that selects it. When a factory or configurable
   class can supply a subclass or alternate instance, trace construction to the
   runtime receiver. Trace back from a shared receiver or seam to other public
   entry points in scope. Follow callers and re-exports as well as routes
   selected by factories, configuration, or registration where evidenced. Note
   where routes converge and where construction or dispatch differs. Use
   supported extension points, existing subclasses, or tests to identify
   overridable methods the affected routes depend on. Record unresolved choices
   and distinguish changed callers, callers preserved by an existing contract,
   and deferred callers.
2. Trace the lifecycle of the objects whose ownership or binding will change.
   Identify who creates, retains and releases them, when bindings change, and
   which caller runs in each relevant context. Include strong references,
   teardown and fallback behavior where they can change the cut. If an object
   can be registered again, rebound or replaced under different options, trace
   which binding and retention policy subsequent callers and cleanup observe.
   If the affected path changes state reads, writes, rebinding or release, or
   changes how extension results are assembled, trace the actual values each
   affected extension point receives and returns. Check whether an accessor,
   setter or callback can replace the value and which value later callers see.
   Verify whether downstream code or the supported contract relies on object
   identity, shared mutations, result type or behavior during assembly.
   Treat an unresolved binding that could reverse the recommendation as a
   condition on the step.
3. Choose the smallest independently mergeable step that advances the stated
   refactoring goal and preserves those obligations. Name an existing import,
   call or ownership edge on the target path and show where the production
   change moves, removes or isolates it. Defer adjacent optimizations and cleanups.
   If only characterization is safe and the request permits it, name the edge the
   follow-up will change and the caller-visible behavior the test protects.
   For every constraint that affects the cut, cite the evidence and an existing
   executable test or give a minimal runnable check. Use the real entry point
   or binding where the constraint depends on runtime behavior.
   Exercise each distinct construction or dispatch contract that affects the
   cut through its normal public entry. One regression can cover multiple
   routes when the trace shows that they converge before the affected behavior
   and share its contract. If the cut affects a lifecycle transition, drive the
   relevant sequence on the same object through normal entry points. For
   rebinding, use distinct options or bindings so the change is observable.
   Assert what callers observe after the transition,
   including after release when retention matters.
   For a route that must preserve an override, configure a representative
   subclass or custom instance through the existing construction path. Drive
   the normal entry point and assert it reaches the override, including call
   order or count when the contract depends on it. A direct call to the
   override only checks that method in isolation.
   When the cut affects what an extension observes or returns, install a
   representative extension through the supported hook or configuration and
   drive it through the normal public entry at the affected phase. Assert the
   relevant value, identity, state, result type or behavior at the boundary
   where the caller depends on it.
   When two execution paths could be confused, name the expected path and
   the plausible wrong one. Choose inputs that make their observable results
   differ and assert the expected result through the public entry point.
   For precedence, make both choices eligible and exclude any earlier choice
   that would mask their order. For reused state, exercise the affected path
   on the same instance immediately before and after the transition. Check
   that no intervening operation resets the state or selects a fresh path.
   Check the dependency contract even when the public API reports only
   success or failure. If a dependency can return a result with an error,
   inject a controllable implementation or scripted fake and drive the
   public entry point. List each error identity the contract treats
   specially and choose a representative ordinary error. Exercise each
   with complete and incomplete results wherever permitted, even if
   completion masks differences between errors. Make the test fail
   unless the affected dependency call actually returned the intended
   data and error together. Identify the call by its role or request,
   including a nested follow-up read when that is where the decision
   occurs. Assert the recorded data, completion condition and error
   identity for that call, then trace both values through each adapter.
   Assert the exact result and error the caller should receive, including
   any error transformation or suppression required by the contract.
   For stateful updates, use a successful public call to establish
   relevant nondefault state, including any discriminator that selects
   the affected path. On that instance, use the same entry point and
   input shape for a distinct update that is rejected or fails. Assert
   the required state and any discriminator immediately before that
   call. Assert a specific error or observable event that confirms the
   call reached the intended failure.
   After each call returns, read the state through the public API and assert
   which values and discriminators persist under the contract. Do not
   infer rollback from the error.
   If the check would pass on either path, revise it or report the distinction
   as unverified.
   State the setup, command and observable result expected on the baseline and
   candidate, including what would fail if the obligation were broken. When
   practical, deliberately break the decisive behavior in a disposable copy and
   verify that the same check passes without the break and fails with it at the
   expected assertion.
   In new regressions that exercise retries, polling, or asynchronous waits,
   bound fixture attempts and waits where a broken path could loop or hang.
   Configure the fixture to surface the intended assertion or underlying error
   promptly. If reaching a deadline is the expected behavior, assert that
   outcome explicitly.
4. For a delivered patch or test file, apply the exact candidate to the intended
   baseline in an authorized workspace or disposable checkout, including any new
   regression tests. Check the actual diff against the named target edge before
   handoff. Find existing static checks in the project's configuration,
   scripts, or CI. When the environment and scope permit, run the relevant
   regressions and project-declared static checks for the changed source and test
   files, such as type checking or linting. Use the project's configuration and
   pinned tool versions when specified. If a failure may predate the patch,
   compare against the baseline with the same check. Fix introduced failures,
   including syntax errors, collection errors, and static diagnostics, then rerun
   the affected regression and static checks on the exact version you will hand off.
5. If unavailable tooling or dependencies block any of these checks, verify patch
   applicability and use an available compiler or parser to check changed source
   and test files without executing them. Fix syntax errors and repeat the check.
   Report commands and observed results separately from predictions. Name each
   regression, static check, or syntax check that remains unverified and why.
   Make the merge recommendation conditional on outstanding decisive checks.

## Output

Use the standard template. Mermaid first, then Iron Law findings citing nodes
and edges. Include Step 7 caller impact and regression status when applicable.
