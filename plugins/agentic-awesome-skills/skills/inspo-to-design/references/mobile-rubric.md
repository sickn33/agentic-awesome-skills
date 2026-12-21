# Mobile App UI Designer Synthesis Rubric (`DESIGN.mobile.md`)

Use this rubric whenever the user selects `app` (`mobile`) or `both`.

## 1. Core Visual Synthesis Principles

1. **Explicit User Preferences = Hard Constraints:** Every stated rule in the user's description or image notes is a mandatory mobile design rule. If the user explicitly names a framework (`Jetpack Compose`, `Flutter`, `SwiftUI`, `React Native`), adapt token naming to that framework; otherwise default to **framework-agnostic** using universal `dp`/`pt` and `sp` units.
2. **UI Screenshots = Structural DNA:** Extract card density, corner radii, hairline strokes, surface hierarchy, and spacing rhythm. Translate any desktop/web references into mobile-native patterns (for example, sidebars -> bottom nav or modal drawers; dense hover tables -> scannable cards/lists).
3. **Mood / Nature / Photography Inspo = Atmosphere & Palette:** Translate into emotional tone, surface/accent color roles, and contrast. Never prescribe literal clip-art or nature graphics.
4. **Typography System:** Map exact user-provided font names (or clearly labeled AI-chosen pairings when delegated) to `Display`, `Headline`, `Title`, `Body`, and `Label` roles.
5. **Cross-Platform Consistency (`both`):** When also generating `DESIGN.web.md`, share the exact `theme_name`, `mode`, 6-digit `#RRGGBB` palette, font family names, and convert CSS `px` radii, borders, and spacing **1:1 to `dp`/`pt`**.
6. **Iteration Discipline:** When updating an existing `DESIGN.mobile.md` from user feedback, preserve working visual DNA and apply targeted adjustments.

---

## 2. Required `DESIGN.mobile.md` Structure

1. **YAML Frontmatter:**
   ```yaml
   ---
   platform: mobile
   theme_name: <Theme Name>
   mode: light | dark
   framework: agnostic | compose | flutter | swiftui | react-native
   ---
   ```
2. **`# DESIGN.md — <Product / Theme Name> (Mobile App)`** + concise **Visual Theme & Atmosphere** summary.
3. **`## Color Palette & Roles`**
   - Markdown table with columns: `Semantic Token | Descriptive Name | Hex | Role & Contrast` (for example, `colorPrimary`, `onPrimary`, `surface`, `surfaceContainer`, `outline`, `error`).
   - Use 6-digit `#RRGGBB` hex strings for all color values.
   - **Dark Mode Tonal Elevation Rule:** In dark mode, express elevation primarily through **tonal surface lightness steps** (`surface` -> `surfaceContainerLow` -> `surfaceContainerHigh`) rather than heavy drop shadows.
4. **`## Typography & Dynamic Type`**
   - Roles (`Display`, `Headline`, `Title`, `Body`, `Label`) mapped to font family names.
   - Sizes and line-heights in `sp` (Android) / `pt` (iOS), font weights, and letter-spacing.
   - **Dynamic Type / Font Scaling:** Specify that text must scale gracefully with OS accessibility font sizes without clipping or overlapping controls.
5. **`## Spacing, Shape & Elevation`**
   - **Strict Unit Rule:** `1px = 1pt (iOS) / 1dp (Android)` on a `4dp`/`8dp` spatial grid.
   - Corner radii scale (`xs`, `sm`, `md`, `lg`, `full`) in `dp`/`pt`, hairline border widths (`1dp`/`0.5pt`), and elevation levels (`Level 0` flat to `Level 3` floating).
6. **`## Mobile Ergonomics & Safe Areas`**
   - **Minimum Touch Targets:** Mandatory `48dp x 48dp` (Android) / `44pt x 44pt` (iOS) hit areas for all interactive elements, even when the visible icon is smaller (`20-24dp`).
   - **Safe Areas & Edge-to-Edge:** Respect top status bar / notch / Dynamic Island and bottom home indicator / gesture bar insets; keep primary actions within the lower thumb zone.
   - **Keyboard Avoidance:** Forms and inputs must scroll/shift cleanly above the soft keyboard.
7. **`## Component Stylings & Touch States`**
   - Specs for Buttons (`Primary`, `Secondary`, `Inverted`, `Outlined`), Search/Text Inputs, Cards, FAB / Extended FAB, Bottom Navigation / Tab Bar, and Modal Bottom Sheets.
   - **No Hover States:** Explicitly replace web `:hover` with **Pressed / Ripple / Scale Feedback / Haptic Feedback / Focused / Disabled** states.
8. **`## Navigation & Gesture Principles`**
   - Primary navigation structure (bottom tab bar, floating pill nav, or top app bar), modal bottom sheets for secondary actions, and swipe-back / pull-to-refresh conventions.
9. **`## Do / Don't`**
   - Concrete mobile guardrails for coding agents (for example, *Do enforce 48dp touch targets; Don't rely on hover states or tiny desktop-sized click targets; Don't hardcode status bar heights*).
