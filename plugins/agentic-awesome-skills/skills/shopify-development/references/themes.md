# Themes Reference

Guide for developing Shopify themes with Liquid templating.

## Liquid Templating

### Syntax Basics

**Objects (Output):**
```liquid
{{ product.title | escape }}
{{ product.price | money }}
{{ shop.name | escape }}
```

**Tags (Logic):**
```liquid
{% if product.available %}
  <button>Add to Cart</button>
{% else %}
  <p>Sold Out</p>
{% endif %}

{% for product in collection.products %}
  {{ product.title | escape }}
{% endfor %}

{% case product.type %}
  {% when 'Clothing' %}
    <span>Apparel</span>
  {% when 'Shoes' %}
    <span>Footwear</span>
  {% else %}
    <span>Other</span>
{% endcase %}
```

**Filters (Transform):**
```liquid
{{ product.title | upcase | escape }}
{{ product.price | money }}
{{ product.description | strip_html | truncate: 100 | escape }}
{{ product.featured_image | image_url: width: 360 | escape }}
{{ 'now' | date: '%B %d, %Y' }}
```

### Common Objects

These are lookup examples. Keep private customer, cart and address fields out of public templates and caches.

**Product:**
```liquid
{{ product.id }}
{{ product.title | escape }}
{{ product.handle | escape }}
{{ product.description | strip_html | escape }}
{{ product.price }}
{{ product.compare_at_price }}
{{ product.available }}
{{ product.type | escape }}
{{ product.vendor | escape }}
{{ product.tags }}
{{ product.images }}
{{ product.variants }}
{{ product.featured_image }}
{{ product.url | escape }}
```

**Collection:**
```liquid
{{ collection.title | escape }}
{{ collection.handle | escape }}
{{ collection.description | strip_html | escape }}
{{ collection.products }}
{{ collection.products_count }}
{{ collection.image }}
{{ collection.url | escape }}
```

**Cart:**
```liquid
{{ cart.item_count }}
{{ cart.total_price }}
{{ cart.items }}
{{ cart.note | escape }}
{% comment %} Avoid displaying arbitrary cart attributes. {% endcomment %}
```

**Customer:**

Use account-specific data only in an authorized private view. Never render raw addresses.

**Shop:**
```liquid
{{ shop.name | escape }}
{{ shop.domain | escape }}
{{ shop.currency }}
{{ shop.money_format }}
{{ shop.enabled_payment_types }}
```

### Common Filters

**String:**
- `upcase`, `downcase`, `capitalize`
- `strip_html`, `strip_newlines`
- `truncate: 100`, `truncatewords: 20`
- `replace: 'old', 'new'`

**Number:**
- `money` - Format currency
- `round`, `ceil`, `floor`
- `times`, `divided_by`, `plus`, `minus`

**Array:**
- `join: ', '`
- `first`, `last`
- `size`
- `map: 'property'`
- `where: 'property', 'value'`

**URL:**
- `image_url: width: 360` - Image URL
- `url_for_type`, `url_for_vendor`
- `link_to`, `link_to_type`

**Date:**
- `date: '%B %d, %Y'`

## Theme Architecture

### Directory Structure

```
theme/
├── assets/              # CSS, JS, images
├── config/              # Theme settings
│   ├── settings_schema.json
│   └── settings_data.json
├── layout/              # Base templates
│   └── theme.liquid
├── locales/             # Translations
│   └── en.default.json
├── sections/            # Reusable blocks
│   ├── header.liquid
│   ├── footer.liquid
│   └── product-grid.liquid
├── snippets/            # Small components
│   ├── product-card.liquid
│   └── icon.liquid
└── templates/           # Page templates
    ├── index.json
    ├── product.json
    ├── collection.json
    └── cart.liquid
```

### Layout

Base template wrapping all pages (`layout/theme.liquid`):

```liquid
<!DOCTYPE html>
<html lang="{{ request.locale.iso_code | escape }}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>{{ page_title | escape }}</title>

  {{ content_for_header }}

  <link rel="stylesheet" href="{{ 'theme.css' | asset_url }}">
</head>
<body>
  {% section 'header' %}

  <main>
    {{ content_for_layout }}
  </main>

  {% section 'footer' %}

  <script src="{{ 'theme.js' | asset_url }}"></script>
</body>
</html>
```

### Templates

Page-specific structures (`templates/product.json`):

```json
{
  "sections": {
    "main": {
      "type": "product-template",
      "settings": {
        "show_vendor": true,
        "show_quantity_selector": true
      }
    },
    "recommendations": {
      "type": "product-recommendations"
    }
  },
  "order": ["main", "recommendations"]
}
```

Legacy format (`templates/product.liquid`):
```liquid
<div class="product">
  <div class="product-images">
    <img src="{{ product.featured_image | image_url: width: 960 | escape }}" alt="{{ product.title | escape }}">
  </div>

  <div class="product-details">
    <h1>{{ product.title | escape }}</h1>
    <p class="price">{{ product.price | money }}</p>

    {% form 'product', product %}
      <select name="id">
        {% for variant in product.variants %}
          <option value="{{ variant.id }}">{{ variant.title | escape }} - {{ variant.price | money }}</option>
        {% endfor %}
      </select>

      <button type="submit">Add to Cart</button>
    {% endform %}
  </div>
</div>
```

### Sections

Reusable content blocks (`sections/product-grid.liquid`):

```liquid
<div class="product-grid">
  {% for product in section.settings.collection.products %}
    <div class="product-card">
      <a href="{{ product.url | escape }}">
        <img src="{{ product.featured_image | image_url: width: 360 | escape }}" alt="{{ product.title | escape }}">
        <h3>{{ product.title | escape }}</h3>
        <p>{{ product.price | money }}</p>
      </a>
    </div>
  {% endfor %}
</div>

{% schema %}
{
  "name": "Product Grid",
  "settings": [
    {
      "type": "collection",
      "id": "collection",
      "label": "Collection"
    },
    {
      "type": "range",
      "id": "products_per_row",
      "min": 2,
      "max": 5,
      "step": 1,
      "default": 4,
      "label": "Products per row"
    }
  ],
  "presets": [
    {
      "name": "Product Grid"
    }
  ]
}
{% endschema %}
```

### Snippets

Small reusable components (`snippets/product-card.liquid`):

```liquid
<div class="product-card">
  <a href="{{ product.url | escape }}">
    {% if product.featured_image %}
      <img src="{{ product.featured_image | image_url: width: 360 | escape }}" alt="{{ product.title | escape }}">
    {% endif %}
    <h3>{{ product.title | escape }}</h3>
    <p class="price">{{ product.price | money }}</p>
    {% if product.compare_at_price > product.price %}
      <p class="sale-price">{{ product.compare_at_price | money }}</p>
    {% endif %}
  </a>
</div>
```

Include snippet:
```liquid
{% render 'product-card', product: product %}
```

## Development Workflow

### Setup

```bash
# Initialize new theme
shopify theme init

# Choose Dawn (reference theme) or blank
```

### Local Development

```bash
# Start local server
shopify theme dev

# Preview at http://localhost:9292
# Changes auto-sync to development theme
```

### Pull Theme

Each pull example is an alternative. Verify the store and use an empty destination to preserve local edits.

```bash
# Pull live theme
shopify theme pull --live

# Pull specific theme
shopify theme pull --theme=123456789

# Pull only templates
shopify theme pull --only=templates
```

### Push Theme

Select one command after confirming the development store, theme ID and overwrite scope.

```bash
# Push to development theme
shopify theme push --development

# Create new unpublished theme
shopify theme push --unpublished

# Push specific files
shopify theme push --development --only "sections/*" --only "snippets/*"
```

### Theme Check

Lint theme code:
```bash
shopify theme check
shopify theme check --auto-correct
```

## Common Patterns

Escape plain text/attribute values such as titles, alt text, option names and
values with `escape`; merchant description HTML needs an explicit trust policy.
Use `image_url` and `image_tag` for current themes.
Cart Ajax URLs should use `window.Shopify.routes.root` for localized storefronts;
check response.ok before claiming success. Never log customer/cart payloads.

### Product form with variants

```liquid
{% form 'product', product %}
  <label for="variant-{{ section.id }}">Variant</label>
  <select id="variant-{{ section.id }}" name="id">
    {% for variant in product.variants %}
      <option value="{{ variant.id }}" {% unless variant.available %}disabled{% endunless %}>
        {{ variant.title | escape }} — {{ variant.price | money }}
      </option>
    {% endfor %}
  </select>
  <label for="qty-{{ section.id }}">Quantity</label>
  <input id="qty-{{ section.id }}" type="number" name="quantity" value="1" min="1">
  <button type="submit" {% unless product.available %}disabled{% endunless %}>Add to cart</button>
{% endform %}
```

The submitted variant ID must change with the selector. Separate option menus
without JavaScript mapping to an actual variant ID silently purchase the default.

### Pagination

```liquid
{% paginate collection.products by 12 %}
  {% for product in collection.products %}
    {% render 'product-card', product: product %}
  {% endfor %}

  {% if paginate.pages > 1 %}
    <div class="pagination">
      {% if paginate.previous %}
        <a href="{{ paginate.previous.url | escape }}">Previous</a>
      {% endif %}

      {% for part in paginate.parts %}
        {% if part.is_link %}
          <a href="{{ part.url | escape }}">{{ part.title | escape }}</a>
        {% else %}
          <span class="current">{{ part.title | escape }}</span>
        {% endif %}
      {% endfor %}

      {% if paginate.next %}
        <a href="{{ paginate.next.url | escape }}">Next</a>
      {% endif %}
    </div>
  {% endif %}
{% endpaginate %}
```

### Cart AJAX

Call only the selected operation after the customer’s action. Treat an
ambiguous write as pending and reload the cart before retrying.

```javascript
async function cartRequest(path, body) {
  const response = await fetch(window.Shopify.routes.root + path, body ? {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  } : {});
  if (!response.ok) throw new Error("Cart request failed");
  return response.json();
}
const addVariant = variantId => cartRequest("cart/add.js", { id: variantId, quantity: 1 });
const getCart = () => cartRequest("cart.js");
const updateLine = (lineItemKey, quantity) =>
  cartRequest("cart/change.js", { id: lineItemKey, quantity });
```

## Metafields in Themes

Access custom data:

```liquid
{{ product.metafields.custom.care_instructions.value | escape }}
{{ product.metafields.custom.material.value | escape }}

{% if product.metafields.custom.featured.value %}
  <span class="badge">Featured</span>
{% endif %}
```

## Best Practices

**Performance:**
- Optimize images (use appropriate sizes)
- Minimize Liquid logic complexity
- Use lazy loading for images
- Defer non-critical JavaScript

**Accessibility:**
- Use semantic HTML
- Include alt text for images
- Support keyboard navigation
- Ensure sufficient color contrast

**SEO:**
- Use descriptive page titles
- Include meta descriptions
- Structure content with headings
- Implement schema markup

**Code Quality:**
- Follow Shopify theme guidelines
- Use consistent naming conventions
- Comment complex logic
- Keep sections focused and reusable

## Resources

- Theme Development: https://shopify.dev/docs/themes
- Liquid Reference: https://shopify.dev/docs/api/liquid
- Dawn Theme: https://github.com/Shopify/dawn
- Theme Check: https://shopify.dev/docs/themes/tools/theme-check
