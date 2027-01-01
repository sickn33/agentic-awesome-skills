#!/usr/bin/env python3
"""
React Component Generator

Generates React/Next.js component files with TypeScript, Tailwind CSS,
and optional test files following best practices.

Usage:
    python component_generator.py Button --dir src/components/ui
    python component_generator.py ProductCard --type client --with-test
    python component_generator.py UserProfile --type server
"""

import argparse
import os
import re
import sys
from pathlib import Path
from datetime import datetime


# Component templates
TEMPLATES = {
    "client": '''\'use client\';

import {{ cn }} from '@/lib/utils';

export interface {name}Props {{
  className?: string;
  children?: React.ReactNode;
}}

export function {name}({{ className, children }}: {name}Props) {{
  return (
    <div className={{cn('', className)}}>
      {{children}}
    </div>
  );
}}
''',

    "server": '''import {{ cn }} from '@/lib/utils';

export interface {name}Props {{
  className?: string;
  children?: React.ReactNode;
}}

export async function {name}({{ className, children }}: {name}Props) {{
  return (
    <div className={{cn('', className)}}>
      {{children}}
    </div>
  );
}}
''',

    "hook": '''import {{ useState, useEffect, useCallback }} from 'react';

export interface Use{name}Options {{
  // Add options here
}}

export interface Use{name}Return {{
  // Add return type here
  isLoading: boolean;
  error: Error | null;
}}

export function use{name}(options: Use{name}Options = {{}}): Use{name}Return {{
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {{
    // Effect logic here
  }}, []);

  return {{
    isLoading,
    error,
  }};
}}
''',

    "test": '''import {{ render, screen }} from '@testing-library/react';
import {{ describe, it, expect }} from 'vitest';
import '@testing-library/jest-dom/vitest';
import {{ {name} }} from './{name}';

describe('{name}', () => {{
  it('renders correctly', () => {{
    render(<{name}>Test content</{name}>);
    expect(screen.getByText('Test content')).toBeInTheDocument();
  }});

  it('applies custom className', () => {{
    render(<{name} className="custom-class">Content</{name}>);
    expect(screen.getByText('Content')).toHaveClass('custom-class');
  }});

  // Add more tests here
}});
''',

    "story": '''import type {{ Meta, StoryObj }} from '@storybook/react';
import {{ {name} }} from './{name}';

const meta: Meta<typeof {name}> = {{
  title: 'Components/{name}',
  component: {name},
  tags: ['autodocs'],
  argTypes: {{
    className: {{
      control: 'text',
      description: 'Additional CSS classes',
    }},
  }},
}};

export default meta;
type Story = StoryObj<typeof {name}>;

export const Default: Story = {{
  args: {{
    children: 'Default content',
  }},
}};

export const WithCustomClass: Story = {{
  args: {{
    className: 'bg-blue-100 p-4',
    children: 'Styled content',
  }},
}};
''',

    "index": '''export {{ {name} }} from './{name}';
export type {{ {name}Props }} from './{name}';
''',
}

_COMPONENT_NAME_RE = re.compile(r"^[A-Za-z][A-Za-z0-9_-]*$")


def _safe_component_name(name: str) -> str:
    name = name.strip()
    if not _COMPONENT_NAME_RE.fullmatch(name):
        raise ValueError("Component name must start with a letter and contain only letters, numbers, hyphens, or underscores")
    return name


def _safe_component_dir(output_dir: Path, pascal_name: str, flat: bool) -> Path:
    output_root = _safe_output_dir(str(output_dir))
    component_dir = output_root if flat else output_root / pascal_name
    if component_dir.is_symlink():
        raise ValueError("Select a component directory without symbolic links")
    component_dir.relative_to(output_root)
    return component_dir


def _safe_output_dir(raw_dir: str) -> Path:
    raw = str(raw_dir).strip()
    if "\x00" in raw:
        raise ValueError("Output directory contains an invalid null byte")
    parts = Path(raw).parts
    if any(part == ".." for part in parts):
        raise ValueError("Output directory must not contain '..' segments")
    base = Path.cwd().resolve()
    directory = Path(raw).expanduser().absolute()
    directory.relative_to(base)
    if any(p.is_symlink() for p in (directory, *directory.parents) if p.is_relative_to(base)):
        raise ValueError("Symbolic link in output directory")
    directory.resolve().relative_to(base)
    return directory


def _safe_component_file(component_dir: Path, filename: str) -> Path:
    if "/" in filename or "\\" in filename or "\x00" in filename or ".." in filename:
        raise ValueError(f"Unsafe generated filename: {filename}")
    if (component_dir / filename).is_symlink():
        raise ValueError("Refusing symlink output")
    target = (component_dir / filename).resolve()
    target.relative_to(component_dir.resolve())
    return target


def to_pascal_case(name: str) -> str:
    """Convert string to PascalCase."""
    name = _safe_component_name(name)
    # Handle kebab-case and snake_case
    words = name.replace('-', '_').split('_')
    return ''.join(word[:1].upper() + word[1:] for word in words if word)


def to_kebab_case(name: str) -> str:
    """Convert PascalCase to kebab-case."""
    result = []
    for i, char in enumerate(name):
        if char.isupper() and i > 0:
            result.append('-')
        result.append(char.lower())
    return ''.join(result)


def generate_component(
    name: str,
    output_dir: Path,
    component_type: str = "client",
    with_test: bool = False,
    with_story: bool = False,
    with_index: bool = True,
    flat: bool = False,
    dry_run: bool = False,
) -> dict:
    """Generate component files."""
    pascal_name = to_pascal_case(name)
    if component_type not in {"client", "server", "hook"}:
        raise ValueError("Unknown component type")
    if (with_test or with_story) and component_type != "client":
        raise ValueError("Test and story fixtures only support client components")

    # Determine output path
    component_dir = _safe_component_dir(output_dir, pascal_name, flat)

    stem = f"use{pascal_name}" if component_type == "hook" else pascal_name
    extension = "ts" if component_type == "hook" else "tsx"
    plan = {f"{stem}.{extension}": TEMPLATES[component_type].format(name=pascal_name)}
    if with_test:
        plan[f"{stem}.test.tsx"] = TEMPLATES["test"].format(name=pascal_name)
    if with_story:
        plan[f"{stem}.stories.tsx"] = TEMPLATES["story"].format(name=pascal_name)
    if with_index and not flat:
        plan["index.ts"] = (
            f"export {{ use{pascal_name} }} from './use{pascal_name}';\n"
            f"export type {{ Use{pascal_name}Options, Use{pascal_name}Return }} from './use{pascal_name}';\n"
            if component_type == "hook" else TEMPLATES["index"].format(name=pascal_name)
        )
    targets = {_safe_component_file(component_dir, name): content for name, content in plan.items()}
    for target in targets:
        if target.exists():
            raise FileExistsError(f"Refusing existing output: {target}")
    if not dry_run:
        component_dir.mkdir(parents=True, exist_ok=True)
        for target, content in targets.items():
            with target.open("x", encoding="utf-8") as handle:
                handle.write(content)
    return {
        "name": pascal_name,
        "type": component_type,
        "directory": str(component_dir),
        "files": [str(target) for target in targets],
        "dry_run": dry_run,
    }


def print_result(result: dict, verbose: bool = False) -> None:
    """Print generation result."""
    print(f"\n{'='*50}")
    print("Preview" if result["dry_run"] else "Generated", result["name"])
    print(f"{'='*50}")
    print(f"Type: {result['type']}")
    print(f"Directory: {result['directory']}")
    print("\nPlanned files" if result["dry_run"] else "\nFiles created")
    for file in result['files']:
        print(f"  - {file}")
    print(f"{'='*50}\n")


def self_test() -> None:
    assert to_pascal_case("product-card") == "ProductCard"
    for bad_name in ("../Card", "Bad.Name", "", "1Card"):
        try:
            to_pascal_case(bad_name)
        except ValueError:
            pass
        else:
            raise AssertionError(f"accepted unsafe component name: {bad_name!r}")


def main():
    parser = argparse.ArgumentParser(
        description="Generate React/Next.js components with TypeScript and Tailwind CSS"
    )
    parser.add_argument(
        "name",
        nargs="?",
        help="Component name (PascalCase or kebab-case)"
    )
    parser.add_argument(
        "--self-test",
        action="store_true",
        help="Run safety self-checks"
    )
    parser.add_argument(
        "--dir", "-d",
        default="src/components",
        help="Output directory (default: src/components)"
    )
    parser.add_argument(
        "--type", "-t",
        choices=["client", "server", "hook"],
        default="client",
        help="Component type (default: client)"
    )
    parser.add_argument(
        "--with-test",
        action="store_true",
        help="Generate test file"
    )
    parser.add_argument(
        "--with-story",
        action="store_true",
        help="Generate Storybook story file"
    )
    parser.add_argument(
        "--no-index",
        action="store_true",
        help="Skip generating index.ts file"
    )
    parser.add_argument(
        "--flat",
        action="store_true",
        help="Create files directly in output dir without subdirectory"
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Show what would be generated without creating files"
    )
    parser.add_argument(
        "--verbose", "-v",
        action="store_true",
        help="Enable verbose output"
    )

    args = parser.parse_args()

    if args.self_test:
        self_test()
        return

    if not args.name:
        parser.error("name is required unless --self-test is used")

    try:
        output_dir = _safe_output_dir(args.dir)
        result = generate_component(
            name=args.name,
            output_dir=output_dir,
            component_type=args.type,
            with_test=args.with_test,
            with_story=args.with_story,
            with_index=not args.no_index,
            flat=args.flat,
            dry_run=args.dry_run,
        )
        print_result(result, args.verbose)

    except Exception as e:
        print(f"Error: {e}", file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
