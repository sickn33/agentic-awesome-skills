---
name: code-showcase-react-ui-patterns
description: "Use when a React list flashes a loading spinner on refresh, error handling hides a retry, or a form accepts duplicate submissions. Includes a standalone React web example."
risk: critical
source: https://github.com/ChrisWiles/claude-code-showcase/tree/main/.claude/skills/react-ui-patterns
source_repo: ChrisWiles/claude-code-showcase
source_type: community
date_added: 2026-07-01
license: MIT
license_source: https://github.com/ChrisWiles/claude-code-showcase/blob/main/LICENSE
---

# React UI Patterns
## When to Use

Use this Claude Code Showcase edition to reproduce a state transition in a standalone React web component. For a general design checklist across a project, see `react-ui-patterns`. For network cache configuration or server retry policies, use the relevant client or server documentation.

## Loading and error states

Start with the request that failed. Distinguish an initial load from a refresh, and missing data from a successful empty result. Reuse cached rows only when they still belong to the same user, query and permissions. Clear them on a scope change. Show a retry without exposing raw exceptions.

### React web example

Save as `Results.tsx` in a React project with the automatic JSX runtime. The parent owns fetching and passes a stable ID for each row. Omit `items` until the first successful response. Set `failed` on error and clear it after recovery.

```tsx
type ResultsProps = {
  items?: ReadonlyArray<{ id: string; label: string }>;
  loading: boolean;
  failed: boolean;
  retry: () => void;
};

export function Results({ items, loading, failed, retry }: ResultsProps) {
  if (!items && loading) return <p role="status">Loading…</p>;
  if (!items) {
    return (
      <div role="alert">
        {failed ? 'Could not load results.' : 'Results unavailable.'}
        <button type="button" onClick={retry}>Try again</button>
      </div>
    );
  }
  return (
    <section aria-label="Results">
      {loading && <p role="status">Refreshing…</p>}
      {failed && !loading && (
        <div role="alert">
          Refresh failed. Showing previous results.
          <button type="button" onClick={retry}>Try again</button>
        </div>
      )}
      {items.length === 0
        ? <p>No results found.</p>
        : <ul>{items.map(item => <li key={item.id}>{item.label}</li>)}</ul>}
    </section>
  );
}
```

### Verify the transitions

1. Start without items and delay the response. Expect a loading status, then an empty message for `[]`. An idle query with no response must not claim there are zero results.
2. Provide one row and trigger a refresh. Keep the row visible. Force a refresh failure and verify the row and retry control remain available.
3. Activate retry with the keyboard. Check that the parent starts one request, clears the alert after success and restores focus appropriately. Change the account or query and verify the previous rows disappear.
4. If a check fails, capture the failing props, fix the branch or parent state and repeat that transition. Record a regression test with the project's existing test runner.

The remaining snippets illustrate separate patterns. Supply your own hooks, components and toast API. Keep the React Native list example separate from DOM components.

### Skeleton vs Spinner

| Use Skeleton When | Use Spinner When |
|-------------------|------------------|
| Known content shape | Unknown content shape |
| List/card layouts | Modal actions |
| Initial page load | Button submissions |
| Content placeholders | Inline operations |

## Error Handling Patterns

### The Error Handling Hierarchy

```
1. Inline error (field-level) → Form validation errors
2. Toast notification → Recoverable errors, user can retry
3. Error banner → Page-level errors, data still partially usable
4. Full error screen → Unrecoverable, needs user action
```

### Always Show Errors

**CRITICAL: Never swallow errors silently.**

```typescript
// CORRECT - Error always surfaced to user
const [createItem, { loading }] = useCreateItemMutation({
  onCompleted: () => {
    toast.success({ title: 'Item created' });
  },
  onError: () => {
    // Send only approved, redacted diagnostic fields to telemetry.
    toast.error({ title: 'Failed to create item' });
  },
});

// WRONG - Error silently caught, user has no idea
const [createItem] = useCreateItemMutation({
  onError: (error) => {
    console.error(error); // User sees nothing!
  },
});
```

### Error State Component Pattern

```typescript
interface ErrorStateProps {
  onRetry?: () => void;
  title?: string;
}

const ErrorState = ({ onRetry, title }: ErrorStateProps) => (
  <div className="error-state">
    <Icon name="exclamation-circle" />
    <h3>{title ?? 'Something went wrong'}</h3>
    <p>Unable to load this content. Try again if the problem persists.</p>
    {onRetry && (
      <Button onClick={onRetry}>Try Again</Button>
    )}
  </div>
);
```

## Button State Patterns

### Button Loading State

```tsx
<Button
  onClick={handleSubmit}
  isLoading={isSubmitting}
  disabled={!isValid || isSubmitting}
>
  Submit
</Button>
```

### Disable During Operations

**CRITICAL: Always disable triggers during async operations.**

```tsx
// CORRECT - Button disabled while loading
<Button
  disabled={isSubmitting}
  isLoading={isSubmitting}
  onClick={handleSubmit}
>
  Submit
</Button>

// WRONG - User can tap multiple times
<Button onClick={handleSubmit}>
  {isSubmitting ? 'Submitting...' : 'Submit'}
</Button>
```

## Empty States

### React Native list example

Use `FlatList` from `react-native` after a successful query. Supply `renderItem` and a native empty view.

```tsx
// WRONG - No empty state
return <FlatList data={items} renderItem={renderItem} />;

// CORRECT - Explicit empty state
return (
  <FlatList
    data={items}
    renderItem={renderItem}
    ListEmptyComponent={<EmptyState />}
  />
);
```

### React web empty states

```tsx
// Search with no results
<EmptyState
  icon="search"
  title="No results found"
  description="Try different search terms"
/>

// List with no items yet
<EmptyState
  icon="plus-circle"
  title="No items yet"
  description="Create your first item"
  action={{ label: 'Create Item', onClick: handleCreate }}
/>
```

## Form Submission Pattern

Use a pending state to prevent repeated clicks. For consequential writes, enforce idempotency on the server as well.

```tsx
const MyForm = () => {
  const [submit, { loading }] = useSubmitMutation({
    onCompleted: handleSuccess,
    onError: handleError,
  });

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (loading) return;
    if (!isValid) {
      toast.error({ title: 'Please fix errors' });
      return;
    }
    await submit({ variables: { input: values } });
  };

  return (
    <form onSubmit={handleSubmit}>
      <Input
        value={values.name}
        onChange={handleChange('name')}
        error={touched.name ? errors.name : undefined}
      />
      <Button
        type="submit"
        disabled={!isValid || loading}
        isLoading={loading}
      >
        Submit
      </Button>
    </form>
  );
};
```

## Anti-Patterns

### Loading States

```typescript
// WRONG - Spinner when data exists (causes flash)
if (loading) return <Spinner />;

// CORRECT - Only show loading without data
if (loading && !data) return <Spinner />;
```

### Error Handling

```typescript
// WRONG - Error swallowed
try {
  await mutation();
} catch (e) {
  console.log(e); // User has no idea!
}

// CORRECT - Error surfaced
onError: (error) => {
  // Keep raw errors out of UI feedback and logs.
  toast.error({ title: 'Operation failed' });
}
```

### Button States

```typescript
// WRONG - Button not disabled during submission
<Button onClick={submit}>Submit</Button>

// CORRECT - Disabled and shows loading
<Button onClick={submit} disabled={loading} isLoading={loading}>
  Submit
</Button>
```

## Checklist

Before completing any UI component:

**UI States:**
- [ ] Error state handled and shown to user
- [ ] Full loading screen shown only when no data exists
- [ ] Empty state provided for collections
- [ ] Buttons disabled during async operations
- [ ] Buttons show loading indicator when appropriate

**Data & Mutations:**
- [ ] Mutations have onError handler
- [ ] All user actions have feedback (toast/visual)

## Integration with Other Skills

- **graphql-schema**: Use mutation patterns with proper error handling
- **testing-patterns**: Test all UI states (loading, error, empty, success)
- **formik-patterns**: Apply form submission patterns

## Limitations

- Use this skill only when the task clearly matches its upstream source and local project context.
- Verify commands, generated code, dependencies, credentials, and external service behavior before applying changes.
- Do not treat examples as a substitute for environment-specific tests, security review, or user approval for destructive or costly actions.
