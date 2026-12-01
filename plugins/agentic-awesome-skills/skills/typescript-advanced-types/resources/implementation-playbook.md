# TypeScript Advanced Types Implementation Playbook

This file contains detailed patterns, checklists, and code samples referenced by the skill.

# TypeScript Advanced Types

Comprehensive guidance for mastering TypeScript's advanced type system including generics, conditional types, mapped types, template literal types, and utility types for building robust, type-safe applications.

## When to Use This Skill

- Building type-safe libraries or frameworks
- Creating reusable generic components
- Implementing complex type inference logic
- Designing type-safe API clients
- Building form validation systems
- Creating strongly-typed configuration objects
- Implementing type-safe state management
- Migrating JavaScript codebases to TypeScript

## Example boundaries

Run each fragment in its own module; repeated `User`, `Config` and variable names
illustrate alternatives and must not be concatenated into one scope. Utility-type
examples need an explicit User shape with `email`/`password` where selected.
Type assertions and branded types are erased at runtime: validate unknown JSON,
authorization and server responses separately. `Omit<User,"password">` does not
remove a property from a runtime object; construct an allowlisted output object.
The merge helper requires disjoint keys on plain enumerable data records
(`MergeKeys` incl. JS numeric→string `RuntimeKey`; overlap incl. `undefined`,
optional, union-member, numeric/string, symbol rejected; runtime
`Reflect.ownKeys`+`propertyIsEnumerable` duplicate-own-enumerable guard); not
universal type soundness. Recursive Path/Deep types target finite plain-object shapes;
cycles, arrays, functions, Maps/Dates and compiler instantiation limits need
special handling. The sample form rules demonstrate typing, not secure identity
or password policy. Test signatures with the project's strict compiler version.

## Core Concepts

### 1. Generics

**Purpose:** Create reusable, type-flexible components while maintaining type safety.

**Basic Generic Function:**
```typescript
function identity<T>(value: T): T {
  return value;
}

const num = identity<number>(42);        // Type: number
const str = identity<string>("hello");    // Type: string
const auto = identity(true);              // Type inferred: boolean
```

**Generic Constraints:**
```typescript
interface HasLength {
  length: number;
}

function logLength<T extends HasLength>(item: T): T {
  console.log(item.length);
  return item;
}

logLength("hello");           // OK: string has length
logLength([1, 2, 3]);         // OK: array has length
logLength({ length: 10 });    // OK: object has length
// logLength(42);             // Error: number has no length
```

**Multiple Type Parameters:** `{ ...obj1, ...obj2 }` lets `obj2` **overwrite**
`obj1`, so `T & U` needs disjoint keys. For **plain enumerable data records**,
`merge` uses `MergeKeys` to reject every **statically detectable** overlapping own key under `strict`
**with and without `exactOptionalPropertyTypes`**: `keyof` + `RuntimeKey`
(JS numeric keys normalize to strings) + `KeysOfUnion`. Overlaps rejected incl.
**numeric/string collisions, `undefined`, optional, same-type, conflicting,
union-member, and symbol keys**; **not** hidden structural extras — a runtime
guard using `Reflect.ownKeys` + `propertyIsEnumerable` throws on duplicate own
**enumerable** keys. Optional `T` preserved; optional non-overlapping `U` added.
**Not universal type soundness** (structural + runtime limits below).

```typescript
type KeysOfUnion<T> = T extends unknown ? keyof T : never;
type RuntimeKey<K> = K extends number ? `${K}` : K;
type MergeKeys<T> = RuntimeKey<KeysOfUnion<T>>;

function merge<T extends Record<string, unknown>, U extends Record<string, unknown>>(
  obj1: T,
  obj2: U & (MergeKeys<T> & MergeKeys<U> extends never ? unknown : never)
): T & U {
  for (const key of Reflect.ownKeys(obj2)) {
    if (!Object.prototype.propertyIsEnumerable.call(obj2, key)) continue;
    if (Object.prototype.propertyIsEnumerable.call(obj1, key))
      throw new TypeError(`merge: duplicate own enumerable key ${String(key)}`);
  }
  return { ...obj1, ...obj2 };
}

const merged = merge({ name: "John" }, { age: 30 }); // { name: string } & { age: number }

// Compile-only checks (`tsc --noEmit`; no runtime output). Works +/- exactOptionalPropertyTypes.
// Negative `@ts-expect-error` examples below are compile-only checks, NOT intended to execute at runtime.
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false;
type Expect<T extends true> = T;
type _n = Expect<Equal<typeof merged.name, string>>; type _a = Expect<Equal<typeof merged.age, number>>;
// positive: disjoint required / disjoint optional / optional T / optional non-overlapping U / disjoint numeric
const _d = merge({ a: 1 } as { a?: number }, { b: "x" } as { b?: string });
type _dA = Expect<Equal<typeof _d.a, number | undefined>>; type _dB = Expect<Equal<typeof _d.b, string | undefined>>;
const _num = merge({ 1: 42 }, { 2: "x" }); // disjoint numeric keys
// @ts-expect-error numeric/string collision, `{1}` vs `{"1"}`
merge({ 1: 42 }, { "1": "oops" });
// @ts-expect-error numeric/string collision reversed, `{"1"}` vs `{1}`
merge({ "1": "oops" }, { 1: 42 });
// @ts-expect-error explicit `undefined` overlap
merge({ count: 42 }, { count: undefined });
// @ts-expect-error optional `undefined` overlap (`count?: undefined`)
merge({ count: 1 }, {} as { count?: undefined });
// @ts-expect-error same-type overlap
merge({ a: 1 }, { a: 2 });
// @ts-expect-error conflicting-type overlap
merge({ count: 1 }, { count: "oops" });
// @ts-expect-error union-typed `obj1`, key in any member
merge({ a: 1, b: 2 } as { a: number } | { b: number }, { a: 3 });
declare const sym: unique symbol;
// @ts-expect-error symbol key overlap
merge({ [sym]: 1 }, { [sym]: 2 });
function _consume(x: { count: number }) { return x.count.toFixed(2); }
// @ts-expect-error numeric/string collision + undefined-setter hole
_consume(merge({ count: 42 }, { count: undefined }));
function _consume1(x: { 1: number }) { return x[1].toFixed(2); }
// @ts-expect-error numeric/string collision `1` vs `"1"` (on the rejected merge call)
_consume1(merge({ 1: 42 }, { "1": "oops" }));
```

**Structural & runtime limits.** Known `MergeKeys` are type-level, not runtime;
extra own runtime props + hidden structural overlap are caught by the runtime
guard **for own enumerable** keys; inherited + non-enumerable not spread/not
guarded; `__proto__`; `as`/`as any`/`any`/`unknown`; no deep merge; no
`undefined`-vs-absent; `exactOptionalPropertyTypes`; optional reads; no
`arrays`/`functions`/`Map`/`Date`/`class`; runtime validation still needed for
`unknown` data. `Record<string,unknown>`. `Reflect.ownKeys` + `propertyIsEnumerable`.
Verified TS **6.0.3** `--strict` ± `exactOptionalPropertyTypes`; re-test target.

### 2. Conditional Types

**Purpose:** Create types that depend on conditions, enabling sophisticated type logic.

**Basic Conditional Type:**
```typescript
type IsString<T> = T extends string ? true : false;

type A = IsString<string>;    // true
type B = IsString<number>;    // false
```

**Extracting Return Types:**
```typescript
type InferredReturn<T> = T extends (...args: any[]) => infer R ? R : never;

function getUser() {
  return { id: 1, name: "John" };
}

type InferredUser = InferredReturn<typeof getUser>;
// Type: { id: number; name: string; }
```

**Distributive Conditional Types:**
```typescript
type ToArray<T> = T extends any ? T[] : never;

type StrOrNumArray = ToArray<string | number>;
// Type: string[] | number[]
```

**Nested Conditions:**
```typescript
type TypeName<T> =
  T extends string ? "string" :
  T extends number ? "number" :
  T extends boolean ? "boolean" :
  T extends undefined ? "undefined" :
  T extends Function ? "function" :
  "object";

type T1 = TypeName<string>;     // "string"
type T2 = TypeName<() => void>; // "function"
```

### 3. Mapped Types

**Purpose:** Transform existing types by iterating over their properties.

**Basic Mapped Type:**
```typescript
type ShallowReadonly<T> = {
  readonly [P in keyof T]: T[P];
};

interface User {
  id: number;
  name: string;
}

type ReadonlyUser = ShallowReadonly<User>;
// Type: { readonly id: number; readonly name: string; }
```

**Optional Properties:**
```typescript
type ShallowPartial<T> = {
  [P in keyof T]?: T[P];
};

type PartialUser = ShallowPartial<User>;
// Type: { id?: number; name?: string; }
```

**Key Remapping:**
```typescript
type Getters<T> = {
  [K in keyof T as `get${Capitalize<string & K>}`]: () => T[K]
};

interface Person {
  name: string;
  age: number;
}

type PersonGetters = Getters<Person>;
// Type: { getName: () => string; getAge: () => number; }
```

**Filtering Properties:**
```typescript
type PickByType<T, U> = {
  [K in keyof T as T[K] extends U ? K : never]: T[K]
};

interface Mixed {
  id: number;
  name: string;
  age: number;
  active: boolean;
}

type OnlyNumbers = PickByType<Mixed, number>;
// Type: { id: number; age: number; }
```

### 4. Template Literal Types

**Purpose:** Create string-based types with pattern matching and transformation.

**Basic Template Literal:**
```typescript
type EventName = "click" | "focus" | "blur";
type EventHandler = `on${Capitalize<EventName>}`;
// Type: "onClick" | "onFocus" | "onBlur"
```

**String Manipulation:**
```typescript
type UppercaseGreeting = Uppercase<"hello">;  // "HELLO"
type LowercaseGreeting = Lowercase<"HELLO">;  // "hello"
type CapitalizedName = Capitalize<"john">;    // "John"
type UncapitalizedName = Uncapitalize<"John">; // "john"
```

**Path Building:**
```typescript
type Path<T> = T extends object
  ? { [K in keyof T]: K extends string
      ? `${K}` | `${K}.${Path<T[K]>}`
      : never
    }[keyof T]
  : never;

interface Config {
  server: {
    host: string;
    port: number;
  };
  database: {
    url: string;
  };
}

type ConfigPath = Path<Config>;
// Type: "server" | "database" | "server.host" | "server.port" | "database.url"
```

### 5. Utility Types

**Built-in Utility Types:**

```typescript
// Partial<T> - Make all properties optional
type PartialUser = Partial<User>;

// Required<T> - Make all properties required
type RequiredUser = Required<PartialUser>;

// Readonly<T> - Make all properties readonly
type ReadonlyUser = Readonly<User>;

// Pick<T, K> - Select specific properties
type UserName = Pick<User, "name" | "email">;

// Omit<T, K> - Remove specific properties
type UserWithoutPassword = Omit<User, "password">;

// Exclude<T, U> - Exclude types from union
type T1 = Exclude<"a" | "b" | "c", "a">;  // "b" | "c"

// Extract<T, U> - Extract types from union
type T2 = Extract<"a" | "b" | "c", "a" | "b">;  // "a" | "b"

// NonNullable<T> - Exclude null and undefined
type T3 = NonNullable<string | null | undefined>;  // string

// Record<K, T> - Create object type with keys K and values T
type PageInfo = Record<"home" | "about", { title: string }>;
```

## Advanced Patterns

### Pattern 1: Type-Safe Event Emitter

```typescript
type EventMap = {
  "user:created": { id: string; name: string };
  "user:updated": { id: string };
  "user:deleted": { id: string };
};

class TypedEventEmitter<T extends Record<string, any>> {
  private listeners: {
    [K in keyof T]?: Array<(data: T[K]) => void>;
  } = {};

  on<K extends keyof T>(event: K, callback: (data: T[K]) => void): void {
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }
    this.listeners[event]!.push(callback);
  }

  emit<K extends keyof T>(event: K, data: T[K]): void {
    const callbacks = this.listeners[event];
    if (callbacks) {
      callbacks.forEach(callback => callback(data));
    }
  }
}

const emitter = new TypedEventEmitter<EventMap>();

emitter.on("user:created", (data) => {
  console.log(data.id, data.name);  // Type-safe!
});

emitter.emit("user:created", { id: "1", name: "John" });
// emitter.emit("user:created", { id: "1" });  // Error: missing 'name'
```

### Pattern 2: Type-Safe API Client

```typescript
type HTTPMethod = "GET" | "POST" | "PUT" | "DELETE";

type EndpointConfig = {
  "/users": {
    GET: { response: User[] };
    POST: { body: { name: string; email: string }; response: User };
  };
  "/users/:id": {
    GET: { params: { id: string }; response: User };
    PUT: { params: { id: string }; body: Partial<User>; response: User };
    DELETE: { params: { id: string }; response: void };
  };
};

type ExtractParams<T> = T extends { params: infer P } ? P : never;
type ExtractBody<T> = T extends { body: infer B } ? B : never;
type ExtractResponse<T> = T extends { response: infer R } ? R : never;

class APIClient<Config extends Record<string, Partial<Record<HTTPMethod, unknown>>>> {
  async request<
    Path extends keyof Config,
    Method extends keyof Config[Path]
  >(
    path: Path,
    method: Method,
    ...[options]: ExtractParams<Config[Path][Method]> extends never
      ? ExtractBody<Config[Path][Method]> extends never
        ? []
        : [{ body: ExtractBody<Config[Path][Method]> }]
      : [
          { params: ExtractParams<Config[Path][Method]> } &
          (ExtractBody<Config[Path][Method]> extends never
            ? { body?: never }
            : { body: ExtractBody<Config[Path][Method]> })
        ]
  ): Promise<ExtractResponse<Config[Path][Method]>> {
    // Type signature only: no networking/validation implementation is supplied.
    throw new Error("Implement transport, status checks and runtime response validation");
  }
}

const api = new APIClient<EndpointConfig>();

// Type-safe API calls
const users = await api.request("/users", "GET");
// Type: User[]

const newUser = await api.request("/users", "POST", {
  body: { name: "John", email: "john@example.com" }
});
// Type: User

const user = await api.request("/users/:id", "GET", {
  params: { id: "123" }
});
// Type: User
```

### Pattern 3: Builder Pattern with Type Safety

```typescript
type RequiredKeys<T> = {
  [K in keyof T]-?: {} extends Pick<T, K> ? never : K;
}[keyof T];

class Builder<T, K extends keyof T = never> {
  // Retains K structurally, preventing an incomplete builder matching a complete one.
  private readonly setKeys!: K;
  constructor(private readonly state: Partial<T> = {}) {}

  set<P extends keyof T>(key: P, value: T[P]): Builder<T, K | P> {
    return new Builder<T, K | P>({ ...this.state, [key]: value });
  }

  build(this: RequiredKeys<T> extends K ? Builder<T, K> : never): T {
    // Encapsulated assertion: only key presence is proven, not runtime validation.
    return { ...this.state } as T;
  }
}

interface User {
  id: string;
  name: string;
  email: string;
  age?: number;
}

const builder = new Builder<User>();

const user = builder
  .set("id", "1")
  .set("name", "John")
  .set("email", "john@example.com")
  .build();  // OK: all required fields set

// const incomplete = builder
//   .set("id", "1")
//   .build();  // Error: missing required fields
```

### Pattern 4: Deep Readonly/Partial

```typescript
type DeepReadonly<T> = {
  readonly [P in keyof T]: T[P] extends object
    ? T[P] extends Function
      ? T[P]
      : DeepReadonly<T[P]>
    : T[P];
};

type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object
    ? T[P] extends Array<infer U>
      ? Array<DeepPartial<U>>
      : DeepPartial<T[P]>
    : T[P];
};

interface Config {
  server: {
    host: string;
    port: number;
    ssl: {
      enabled: boolean;
      cert: string;
    };
  };
  database: {
    url: string;
    pool: {
      min: number;
      max: number;
    };
  };
}

type ReadonlyConfig = DeepReadonly<Config>;
// All nested properties are readonly

type PartialConfig = DeepPartial<Config>;
// All nested properties are optional
```

### Pattern 5: Type-Safe Form Validation

```typescript
type ValidationRule<T> = {
  validate: (value: T) => boolean;
  message: string;
};

type FieldValidation<T> = {
  [K in keyof T]?: ValidationRule<T[K]>[];
};

type ValidationErrors<T> = {
  [K in keyof T]?: string[];
};

class FormValidator<T extends Record<string, any>> {
  constructor(private rules: FieldValidation<T>) {}

  validate(data: T): ValidationErrors<T> | null {
    const errors: ValidationErrors<T> = {};
    let hasErrors = false;

    for (const key in this.rules) {
      const fieldRules = this.rules[key];
      const value = data[key];

      if (fieldRules) {
        const fieldErrors: string[] = [];

        for (const rule of fieldRules) {
          if (!rule.validate(value)) {
            fieldErrors.push(rule.message);
          }
        }

        if (fieldErrors.length > 0) {
          errors[key] = fieldErrors;
          hasErrors = true;
        }
      }
    }

    return hasErrors ? errors : null;
  }
}

interface LoginForm {
  email: string;
  password: string;
}

const validator = new FormValidator<LoginForm>({
  email: [
    {
      validate: (v) => v.includes("@"),
      message: "Email must contain @"
    },
    {
      validate: (v) => v.length > 0,
      message: "Email is required"
    }
  ],
  password: [
    {
      validate: (v) => v.length >= 8,
      message: "Password must be at least 8 characters"
    }
  ]
});

const errors = validator.validate({
  email: "invalid",
  password: "short"
});
// Type: { email?: string[]; password?: string[]; } | null
```

### Pattern 6: Discriminated Unions

```typescript
type Success<T> = {
  status: "success";
  data: T;
};

type Failure = {
  status: "error";
  error: string;
};

type Loading = {
  status: "loading";
};

type AsyncState<T> = Success<T> | Failure | Loading;

function handleState<T>(state: AsyncState<T>): void {
  switch (state.status) {
    case "success":
      console.log(state.data);  // Type: T
      break;
    case "error":
      console.log(state.error);  // Type: string
      break;
    case "loading":
      console.log("Loading...");
      break;
  }
}

// Type-safe state machine
type State =
  | { type: "idle" }
  | { type: "fetching"; requestId: string }
  | { type: "success"; data: any }
  | { type: "error"; error: Error };

type MachineEvent =
  | { type: "FETCH"; requestId: string }
  | { type: "SUCCESS"; data: any }
  | { type: "ERROR"; error: Error }
  | { type: "RESET" };

function reducer(state: State, event: MachineEvent): State {
  switch (state.type) {
    case "idle":
      return event.type === "FETCH"
        ? { type: "fetching", requestId: event.requestId }
        : state;
    case "fetching":
      if (event.type === "SUCCESS") {
        return { type: "success", data: event.data };
      }
      if (event.type === "ERROR") {
        return { type: "error", error: event.error };
      }
      return state;
    case "success":
    case "error":
      return event.type === "RESET" ? { type: "idle" } : state;
  }
}
```

## Type Inference Techniques

### 1. Infer Keyword

```typescript
// Extract array element type
type ElementType<T> = T extends (infer U)[] ? U : never;

type NumArray = number[];
type Num = ElementType<NumArray>;  // number

// Extract promise type
type PromiseType<T> = T extends Promise<infer U> ? U : never;

type AsyncNum = PromiseType<Promise<number>>;  // number

// Extract function parameters
type InferredParameters<T> = T extends (...args: infer P) => any ? P : never;

function foo(a: string, b: number) {}
type FooParams = InferredParameters<typeof foo>;  // [string, number]
```

### 2. Type Guards

```typescript
function isString(value: unknown): value is string {
  return typeof value === "string";
}

function isArrayOf<T>(
  value: unknown,
  guard: (item: unknown) => item is T
): value is T[] {
  return Array.isArray(value) && value.every(guard);
}

const data: unknown = ["a", "b", "c"];

if (isArrayOf(data, isString)) {
  data.forEach(s => s.toUpperCase());  // Type: string[]
}
```

### 3. Assertion Functions

```typescript
function assertIsString(value: unknown): asserts value is string {
  if (typeof value !== "string") {
    throw new Error("Not a string");
  }
}

function processValue(value: unknown) {
  assertIsString(value);
  // value is now typed as string
  console.log(value.toUpperCase());
}
```

## Best Practices

1. **Use `unknown` over `any`**: Enforce type checking
2. **Prefer `interface` for object shapes**: Better error messages
3. **Use `type` for unions and complex types**: More flexible
4. **Leverage type inference**: Let TypeScript infer when possible
5. **Create helper types**: Build reusable type utilities
6. **Use const assertions**: Preserve literal types
7. **Avoid type assertions**: Use type guards instead
8. **Document complex types**: Add JSDoc comments
9. **Use strict mode**: Enable all strict compiler options
10. **Test your types**: Use type tests to verify type behavior

## Type Testing

```typescript
// Type assertion tests
type AssertEqual<T, U> =
  [T] extends [U]
    ? [U] extends [T]
      ? true
      : false
    : false;

type Test1 = AssertEqual<string, string>;        // true
type Test2 = AssertEqual<string, number>;        // false
type Test3 = AssertEqual<string | number, string>; // false

// Expect error helper
type Expect<T extends true> = T;

// Example usage
// @ts-expect-error: false does not satisfy true
type ShouldError = Expect<AssertEqual<string, number>>;
type ShouldPass = Expect<AssertEqual<string, string>>;
```

## Common Pitfalls

1. **Over-using `any`**: Defeats the purpose of TypeScript
2. **Ignoring strict null checks**: Can lead to runtime errors
3. **Too complex types**: Can slow down compilation
4. **Not using discriminated unions**: Misses type narrowing opportunities
5. **Forgetting readonly modifiers**: Allows unintended mutations
6. **Circular type references**: Can cause compiler errors
7. **Not handling edge cases**: Like empty arrays or null values

## Performance Considerations

- Avoid deeply nested conditional types
- Use simple types when possible
- Cache complex type computations
- Limit recursion depth in recursive types
- Separate transpilation from a required CI `tsc --noEmit` check; do not omit type checking before release

## Resources

- **TypeScript Handbook**: https://www.typescriptlang.org/docs/handbook/
- **Type Challenges**: https://github.com/type-challenges/type-challenges
- **TypeScript Deep Dive**: https://basarat.gitbook.io/typescript/
- **Effective TypeScript**: Book by Dan Vanderkam
