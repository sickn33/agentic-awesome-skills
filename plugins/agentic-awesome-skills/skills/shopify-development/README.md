# Shopify Development Skill

Comprehensive skill for building on Shopify platform: apps, extensions, themes, and API integrations.

## Features

- **App Development** - OAuth authentication, GraphQL Admin API, webhooks, billing integration
- **UI Extensions** - Checkout, Admin, POS customizations with Polaris components
- **Theme Development** - Liquid templating, sections, snippets
- **Shopify Functions** - Custom discounts, payment, delivery rules

## Structure

```
shopify-development/
├── SKILL.md              # Main skill file (AI-optimized)
├── README.md             # This file
├── references/
│   ├── app-development.md    # OAuth, API, webhooks, billing
│   ├── extensions.md         # UI extensions, Functions
│   └── themes.md             # Liquid, theme architecture
└── scripts/
    ├── shopify_init.py       # Interactive project scaffolding
    ├── shopify_graphql.py    # GraphQL utilities & templates
    └── tests/                # Unit tests
```

## GraphQL examples

Examples target API 2027-01; no reproducible MCP schema-validation evidence is bundled. Validate each operation against that version and inspect mutation userErrors.

## Quick Start

```bash
# Check the approved, pinned installation
shopify version

# Create new app
shopify app init

# In the generated directory, with an approved test store and tunnel
shopify app dev
```

## Usage Triggers

This skill activates when the user mentions:

- "shopify app", "shopify extension", "shopify theme"
- "checkout extension", "admin extension", "POS extension"
- "liquid template", "polaris", "shopify graphql"
- "shopify webhook", "shopify billing", "metafields"

## API Version

Example target: **2027-01** (Quarterly releases with 12-month support)

## License

MIT
