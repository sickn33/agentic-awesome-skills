# Verify a Structural TypeScript Rewrite with ast-grep

This scratch example demonstrates a YAML `ast-grep` rule that migrates multi-line `legacyFetch(url, opts)` calls while leaving comments and string literals untouched, and illustrates quoting `fix:` in YAML so object-literal colons parse cleanly.

## Create the sample file and rule

Save `sample.ts` in a scratch directory:

```ts
// legacyFetch(oldUrl, oldOpts) should stay untouched in comments
const doc = "legacyFetch('/ignored', { method: 'GET' })";

export function loadUsers() {
  return legacyFetch(
    "/api/users",
    { method: "GET", headers: { accept: "application/json" } }
  );
}
```

Save `rule.yml` in the same scratch directory (note the quotes around `fix:` because it contains `: ` inside an object literal):

```yaml
id: migrate-legacy-fetch
language: TypeScript
severity: warning
message: Replace legacyFetch(url, opts) with apiClient.request({ url, options })
rule:
  pattern: legacyFetch($URL, $OPTS)
fix: "apiClient.request({ url: $URL, options: $OPTS })"
```

## Preview and apply

Run the read-only preview first:

```bash
ast-grep scan --rule rule.yml sample.ts
```

Expect 1 match inside `loadUsers()` showing the multi-line call replaced with `apiClient.request({ url: "/api/users", options: { method: "GET", headers: { accept: "application/json" } } })`, and 0 matches on the comment or string literal.

Apply the rewrite:

```bash
ast-grep scan --rule rule.yml --update-all sample.ts
```

Expect `Applied 1 changes`, with lines 1 and 2 (`// legacyFetch(...)` and `const doc = "legacyFetch(...)"`) preserved verbatim and `loadUsers()` updated cleanly. Follow up with the project's formatter and type checker (`tsc --noEmit`).
