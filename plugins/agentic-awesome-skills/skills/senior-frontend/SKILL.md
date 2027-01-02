---
name: senior-frontend
description: Frontend development skill for React, Next.js, TypeScript, and Tailwind CSS applications. Use when building React components, optimizing Next.js performance, analyzing bundle sizes, scaffolding frontend projects, implementing accessibility, or reviewing frontend code quality.
risk: critical
source: https://github.com/alirezarezvani/claude-skills
date_added: "2026-03-07"
license: MIT
license_source: "https://github.com/alirezarezvani/claude-skills/blob/176afc5c46781571323826cb22c257fca3a6f735/LICENSE"
license_attribution: "Guide adapted for AAS from alirezarezvani/claude-skills. Original: https://github.com/alirezarezvani/claude-skills/blob/176afc5c46781571323826cb22c257fca3a6f735/engineering-team/senior-frontend/SKILL.md. See LICENSE."
---

# Senior Frontend
Frontend development patterns, performance optimization, and automation tools for React/Next.js applications.

## When to Use
- Use when scaffolding a new React or Next.js project with TypeScript and Tailwind CSS.
- Use when generating new components or custom hooks.
- Use when analyzing and optimizing bundle sizes for frontend applications.
- Use to implement or review advanced React patterns like Compound Components or Render Props.
- Use to ensure accessibility compliance and implement robust testing strategies.

## Table of Contents

- [Project Scaffolding](#project-scaffolding)
- [Component Generation](#component-generation)
- [Bundle Analysis](#bundle-analysis)
- [React Patterns](#react-patterns)
- [Next.js Optimization](#nextjs-optimization)
- [Accessibility and Testing](#accessibility-and-testing)
---
## Project Scaffolding
Generate a new Next.js or React project with TypeScript, Tailwind CSS, and best practice configurations.
### Workflow: Create New Frontend Project

Start in an approved workspace. Replace the script path if the skill lives elsewhere. With Python 3.10+ preview either template before creating a fresh directory.

```bash
python scripts/frontend_scaffolder.py my-app --template nextjs --dry-run
python scripts/frontend_scaffolder.py dashboard --template react --dry-run
```

Review the files, then omit `--dry-run` only for the project you are authorized to create. The templates target Next.js 16 App Router or React 19 with Vite 8, both with Tailwind 3. Optional `--features` values are reserved and currently rejected. No authentication, forms, API client, test runner or Storybook setup is generated.

With separate permission and a supported Node version such as Node 24, inspect dependencies and lifecycle scripts in the new directory, resolve a lockfile, audit the result and use the approved installation process. Run `npm run typecheck` and `npm run build` before relying on the output. Start a local development server only when requested.

### Generated Structure (Next.js)

```
my-app/
├── app/
│   ├── layout.tsx        # Root layout
│   ├── page.tsx          # Home page
│   ├── globals.css       # Tailwind + CSS variables
│   └── api/health/route.ts
├── components/
│   ├── ui/               # Button, Input, Card
│   └── layout/           # Header, Footer, Sidebar
├── hooks/                # useDebounce, useLocalStorage
├── lib/                  # utils (cn), constants
├── types/                # TypeScript interfaces
├── tailwind.config.ts
├── next.config.js
└── package.json
```

---

## Component Generation

Generate React components with TypeScript, tests, and Storybook stories.

### Workflow: Create a New Component

The examples below write to the current workspace. Add `--dry-run` to preview. Select the corresponding components directory for the chosen template. Test and story fixtures assume an existing client-side test setup with Vitest, Testing Library and jest-dom or Storybook.

1. Generate a client component:

   ```bash
   python scripts/component_generator.py Panel --dir src/components/ui
   ```

2. Generate a server component:

   ```bash
   python scripts/component_generator.py ProductCard --type server
   ```

3. Generate with test and story files:

   ```bash
   python scripts/component_generator.py UserProfile --with-test --with-story
   ```

4. Generate a custom hook:
   ```bash
   python scripts/component_generator.py FormValidation --type hook --dir src/hooks
   ```

### Generator Options

| Option          | Description                                  |
| --------------- | -------------------------------------------- |
| `--type client` | Client component with 'use client' (default) |
| `--type server` | Async server component                       |
| `--type hook`   | Custom React hook                            |
| `--with-test`   | Include test file                            |
| `--with-story`  | Include Storybook story                      |
| `--flat`        | Create in output dir without subdirectory    |
| `--dry-run`     | Preview without creating files               |

### Generated Component Example

```tsx
"use client";

import { cn } from "@/lib/utils";

interface PanelProps {
  className?: string;
  children?: React.ReactNode;
}

export function Panel({ className, children }: PanelProps) {
  return <div className={cn("", className)}>{children}</div>;
}
```

---

## Bundle Analysis

Analyze package.json and project structure for bundle optimization opportunities.

### Workflow: Optimize Bundle Size

1. Run the analyzer on your project:

   ```bash
   python scripts/bundle_analyzer.py ./my-app
   ```

2. Review the health score and issues:

   ```
   Heuristic Dependency Score (illustration only) 80/100 (B)

   HEAVY DEPENDENCIES:
     moment (290KB)
       Alternative: date-fns (12KB) or dayjs (2KB)

     lodash (71KB)
       Alternative: lodash-es with tree-shaking
   ```

3. Measure production output before proposing changes. Check for API and behavior differences.

4. Re-run with verbose mode to check import patterns:
   ```bash
   python scripts/bundle_analyzer.py . --verbose
   ```

### Bundle Score Interpretation

| Score  | Grade | Action                         |
| ------ | ----- | ------------------------------ |
| 90-100 | A     | Few configured flags       |
| 80-89  | B     | Minor optimizations available  |
| 70-79  | C     | Check production imports     |
| 60-69  | D     | Multiple issues need attention |
| 0-59   | F     | Review all flagged patterns  |

### Heavy Dependencies Detected

The analyzer identifies these common heavy packages:

| Package       | Size  | Alternative                    |
| ------------- | ----- | ------------------------------ |
| moment        | 290KB | date-fns (12KB) or dayjs (2KB) |
| lodash        | 71KB  | lodash-es with tree-shaking    |
| axios         | 14KB  | Native fetch or ky (3KB)       |
| jquery        | 87KB  | Native DOM APIs                |
| @mui/material | Large | shadcn/ui or Radix UI          |

---

## React Patterns

Reference: `references/react_patterns.md`

### Compound Components

Share state between related components:

```tsx
const Tabs = ({ children }) => {
  const [active, setActive] = useState(0);
  return (
    <TabsContext.Provider value={{ active, setActive }}>
      {children}
    </TabsContext.Provider>
  );
};

Tabs.List = TabList;
Tabs.Tab = Tab;
Tabs.Panel = TabPanel;

// Usage
<Tabs>
  <Tabs.List>
    <Tabs.Tab>One</Tabs.Tab>
    <Tabs.Tab>Two</Tabs.Tab>
  </Tabs.List>
  <Tabs.Panel>Content 1</Tabs.Panel>
  <Tabs.Panel>Content 2</Tabs.Panel>
</Tabs>;
```

### Custom Hooks

Extract reusable logic:

```tsx
function useDebounce<T>(value: T, delay = 500): T {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debouncedValue;
}

// Usage
function SearchResults({ searchTerm }: { searchTerm: string }) {
  const debouncedSearch = useDebounce(searchTerm, 300);
  return <Results search={debouncedSearch} />;
}
```

### Render Props

Share rendering logic:

```jsx
function DataFetcher({ url, render }) {
  const [result, setResult] = useState(null);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setResult(null);
    fetch(url, { signal })
      .then(r => {
        if (!r.ok) throw new Error("Request failed");
        return r.json();
      })
      .then(data => { if (!signal.aborted) setResult({ url, data }); })
      .catch(() => { if (!signal.aborted) setResult({ url, failed: true }); });
    return () => controller.abort();
  }, [url]);
  return result?.url === url ? render(result) : <Spinner />;
}

<DataFetcher
  url="/api/users"
  render={({ data, failed }) => failed ? <p role="alert">Unable to load users</p> : <UserList users={data} />}
/>;
```

---

## Next.js Optimization

Reference: `references/nextjs_optimization_guide.md`

### Server vs Client Components

Use Server Components by default. Add 'use client' only when you need:

- Event handlers (onClick, onChange)
- State (useState, useReducer)
- Effects (useEffect)
- Browser APIs

```tsx
// Server Component (default) - no 'use client'
async function ProductPage({ params }) {
  const product = await getProduct((await params).id); // Server-side fetch

  return (
    <div>
      <h1>{product.name}</h1>
      <AddToCartButton productId={product.id} /> {/* Client component */}
    </div>
  );
}

```

```tsx
// AddToCartButton.tsx
"use client";
function AddToCartButton({ productId }) {
  return <button type="button" onClick={() => addToCart(productId)}>Add</button>;
}
```

### Image Optimization

```tsx
import Image from 'next/image';

// Above the fold - load immediately
<Image
  src="/hero.jpg"
  alt="Hero"
  width={1200}
  height={600}
  preload
/>;

// Responsive image with fill
<div className="relative aspect-video">
  <Image
    src="/product.jpg"
    alt="Product"
    fill
    sizes="(max-width: 768px) 100vw, 50vw"
    className="object-cover"
  />
</div>
```

### Data Fetching Patterns

```tsx
// Parallel fetching
async function Dashboard() {
  const [user, stats] = await Promise.all([getUser(), getStats()]);
  return <div>...</div>;
}

// Streaming with Suspense
async function ProductPage({ params }) {
  const { id } = await params;
  return (
    <div>
      <ProductDetails id={id} />
      <Suspense fallback={<ReviewsSkeleton />}>
        <Reviews productId={id} />
      </Suspense>
    </div>
  );
}
```

---

## Accessibility and Testing

Reference: `references/frontend_best_practices.md`

### Accessibility Checklist

1. **Semantic HTML**: Use proper elements (`<button>`, `<nav>`, `<main>`)
2. **Keyboard Navigation**: All interactive elements focusable
3. **ARIA Labels**: Provide labels for icons and complex widgets
4. **Color Contrast**: Minimum 4.5:1 for normal text
5. **Focus Indicators**: Visible focus states

```tsx
// Accessible button
<button
  type="button"
  aria-label="Close dialog"
  onClick={onClose}
  className="focus-visible:ring-2 focus-visible:ring-blue-500"
>
  <XIcon aria-hidden="true" />
</button>;

// Skip link for keyboard users
<a href="#main-content" className="sr-only focus:not-sr-only">
  Skip to main content
</a>
```

### Testing Strategy

```tsx
// Component test with React Testing Library
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

test("button triggers action on click", async () => {
  const onClick = vi.fn();
  render(<Button onClick={onClick}>Click me</Button>);

  await userEvent.click(screen.getByRole("button"));
  expect(onClick).toHaveBeenCalledTimes(1);
});

// Test accessibility
test("dialog is accessible", async () => {
  render(<Dialog open={true} title="Confirm" />);

  expect(screen.getByRole("dialog")).toBeInTheDocument();
  expect(screen.getByRole("dialog")).toHaveAttribute("aria-labelledby");
});
```

---

## Quick Reference

### Common Next.js Config

```js
// next.config.js
const nextConfig = {
  images: {
    remotePatterns: [{ protocol: "https", hostname: "cdn.example.com", port: "", pathname: "/images/**", search: "" }],
    formats: ["image/avif", "image/webp"],
  },
  experimental: {
    optimizePackageImports: ["lucide-react", "@heroicons/react"],
  },
};
module.exports = nextConfig;
```

### Tailwind CSS Utilities

```tsx
// Conditional classes with cn()
import { cn } from "@/lib/utils";

<button
  className={cn(
    "px-4 py-2 rounded",
    variant === "primary" && "bg-blue-700 text-white",
    disabled && "opacity-50 cursor-not-allowed",
  )}
  type="button"
  disabled={disabled}
>Save</button>;
```

### TypeScript Patterns

```tsx
// Props with children
interface CardProps {
  className?: string;
  children: React.ReactNode;
}

// Generic component
interface ListProps<T> {
  items: T[];
  renderItem: (item: T) => React.ReactNode;
}

function List<T>({ items, renderItem }: ListProps<T>) {
  return <ul>{items.map(renderItem)}</ul>;
}
```

---

## Resources

- React Patterns: `references/react_patterns.md`
- Next.js Optimization: `references/nextjs_optimization_guide.md`
- Best Practices: `references/frontend_best_practices.md`

## Limitations
- Use this skill only when the task clearly matches the scope described above.
- Do not treat the output as a substitute for environment-specific validation, testing, or expert review.
- Stop and ask for clarification if required inputs, permissions, safety boundaries, or success criteria are missing.

## Snapshot limitations

These excerpts assume the host application's types, imports, fixtures and server-side authorization. Use isolated synthetic accounts and stub billing, orders and outbound services. Validate any data sent to third parties and obtain separate approval for sharing or telemetry. Keep credentials and user data out of browser storage and error reports.

Use the local generators only in a private, trusted workspace with no concurrent writers. Generated files need review, dependency resolution, testing and separate lint configuration. Heuristic scores and size examples cannot establish production performance. Confirm APIs against the installed framework and test keyboard, focus, zoom and screen reader behavior.
