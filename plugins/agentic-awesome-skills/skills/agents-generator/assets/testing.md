# Testing Strategy

## Runner

{{TEST_RUNNER_INFO}}

| Command           | Purpose |
| ----------------- | ------- |
{{TEST_COMMANDS}}

## Test Files

```text
{{TEST_FILE_STRUCTURE}}
```

{{TEST_COUNT}}

## Running Specific Tests

{{SPECIFIC_TEST_COMMANDS}}

## Patterns

{{TEST_PATTERNS}}

## When Writing New Tests

{{NEW_TEST_RULES}}

## Verification

After changes to {{TESTED_AREA}}:

```
{{VERIFICATION_CYCLE}}
```

## Generation Rules

- **TEST_RUNNER_INFO**: "Vitest X.Y.Z" or "Jest X.Y.Z". If both exist, document which is used for what.
- **TEST_COMMANDS**: Extract from package.json scripts. Include watch mode, single-run, coverage.
- **TEST_FILE_STRUCTURE**: Directory tree with found test files.
- **TEST_COUNT**: Report the number of test files. Label static declarations separately and use only a verified run for executed totals.
- **SPECIFIC_TEST_COMMANDS**: Generate commands for specific test files.
  Use the verified project test script and the package manager’s argument forwarding syntax. For example, `npm run test -- path/to/file.spec.ts` when that script accepts a file. Omit unsupported filters and never download a test runner.
  - Read the actual test runner config to determine the correct invocation pattern.
  - List 2-3 real test file paths as examples.
- **TEST_PATTERNS**:
  - If using mocks (vi.mock, jest.mock): document what is mocked and how.
  - If using global fixtures: document where they are.
  - If using inline factories/builders: document the pattern.
  - If there are type narrowing tests (type guards): document it.
- **NEW_TEST_RULES**: Project-specific rules for new tests (where to create, naming, what to cover).
- **TESTED_AREA**: "lib/" or "src/" — the main tested directory.
