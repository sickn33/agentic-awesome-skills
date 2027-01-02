---
name: mobile-design-android
description: "Design and build Android 16+ Jetpack Compose interfaces using Material 3 Expressive: spring motion tokens (MaterialTheme.motionScheme), shape variety and morphing, 48-role color hierarchy, emphasized typography, and adaptive edge-to-edge layouts."
category: mobile
risk: safe
source: https://github.com/ivan-magda/mobile-design-skills/tree/441999e0a438b9cd7e375540b9ff7f6d98934d40/plugin/skills/mobile-design-android
source_type: community
source_repo: ivan-magda/mobile-design-skills
upstream_commit: 441999e0a438b9cd7e375540b9ff7f6d98934d40
author: ivan-magda
license: MIT
license_source: https://github.com/ivan-magda/mobile-design-skills/blob/441999e0a438b9cd7e375540b9ff7f6d98934d40/LICENSE
date_added: "2027-01-01"
tags: [android, jetpack-compose, material-3-expressive, mobile-design, ui, kotlin]
---

# Mobile Design for Android (Material 3 Expressive)

## When to Use

- Building or redesigning Android screens, Jetpack Compose layouts, or Material 3 Expressive components targeting **Android 16+** and **Compose Material 3 1.5.0+**.
- Defining a cohesive motion language (`MaterialTheme.motionScheme`), shape contrast, emphasized typography, and adaptive window-size-class layouts instead of generic template UI.
- For apps pinned to older Android versions or pre-1.5.0 Compose Material 3 libraries where Expressive APIs are unavailable, fall back to standard Material 3 guidelines.

## Design Thinking

Before generating UI code, commit to a clear design direction:

- **Purpose**: Identify what the screen accomplishes and the user's state when arriving.
- **Personality**: Pick a deliberate tone — vibrant/energetic, calm/focused, warm/approachable, bold/editorial, minimal/precise, playful/bouncy, or utilitarian.
- **Hero moments**: Choose 1–2 elements per screen that deserve compound expressiveness (shape morphing + spring motion + emphasized typography + rich color). Keep supporting chrome quieter.
- **Differentiation**: Focus on one memorable, tactile interaction rather than applying heavy motion or decorative shapes uniformly across the screen.

Material 3 Expressive is not "add bounce to everything." Its six design tactics — shape variety, rich color, typographic emphasis, strategic containment, fluid spring motion, and component flexibility — work best when deployed selectively at hero moments.

## M3 Expressive Design Guidelines

- **Motion — Springs over Tweens**: Prefer spring physics over `tween(durationMillis)` for interruptible UI motion so animations retarget smoothly from current velocity. Use `MaterialTheme.motionScheme` tokens instead of hardcoding damping/stiffness values:
  - **Spatial specs** (bouncy, damping ~0.6) for position, size, rotation, and shape.
  - **Effects specs** (critically damped, damping = 1.0) for color and opacity so alpha and tint values never overshoot.
- **Motion Speed**: Match speed token to element scale — `fastSpatialSpec` for small controls (switches, buttons), `defaultSpatialSpec` for partial-screen surfaces (sheets, drawers), and `slowSpatialSpec` for full-screen transitions.
- **Shapes — Deliberate Contrast**: Material 3 Expressive expands `MaterialShapes` beyond uniform rounded rectangles (Pill, Diamond, Cookie9Sided, SoftBurst, Clover4Leaf, Heart, etc.). Pair crisp angular forms with softer rounded ones, and use `Morph` between `RoundedPolygon` instances for state transitions where it clarifies continuity.
- **Color — Expanded 48-Role System**: Use primary for key actions, secondary and tertiary for supporting hierarchy, fixed accent roles for elements that stay consistent across light/dark themes, and the five surface container levels (`surfaceContainerLowest` through `surfaceContainerHighest`) for layered depth rather than opacity hacks.
- **Typography — Emphasized Scale**: Pair `*Emphasized` variants (such as `headlineLargeEmphasized`) for hero titles and CTAs with baseline body styles (`bodyLarge`, `bodyMedium`) to create clear visual rhythm.
- **Modern Components (Compose Material 3 1.5.0+)**:
  - Prefer `ButtonGroup` over `SegmentedButton` for connected button groups with overflow.
  - Prefer Docked or Floating Toolbar (with integrated FAB) over legacy `BottomAppBar`.
  - Prefer `FloatingActionButtonMenu` with `ToggleFloatingActionButton` over manually stacked mini FABs.
  - Use `SplitButton` (renamed from earlier alpha `SplitButtonLayout` in Compose Material 3 stable 1.5.0) for primary + secondary action pairs, and shape-morphing `LoadingIndicator` where appropriate.
- **FABs & Navigation**: Rounded-square FABs are the M3 Expressive default. Navigation Bars/Rails use pill-shaped active indicators and `secondary`-colored active labels; progress indicators support wavy tracks and configurable track height.
- **Dynamic Color**: Support wallpaper-extracted palettes via `dynamicLightColorScheme` / `dynamicDarkColorScheme` on Android 12+ with a brand-aligned static fallback, harmonizing brand accents via Material Color Utilities when needed.
- **Edge-to-Edge & Predictive Back**: Android 16 enforces edge-to-edge rendering; handle `WindowInsets` cleanly and ensure in-app transitions cooperate with system predictive back previews.
- **Adaptive Layouts**: Adapt by window size class — compact (`<600dp`: bottom navigation, single pane), medium (`600–840dp`: navigation rail, list/detail), expanded (`≥840dp`: permanent drawer, multi-pane). Scale motion timing gently across phone and tablet sizes.

## Accessibility Guardrails

- Maintain **4.5:1** contrast for normal text and **3:1** for large text using semantic color role pairs.
- Respect system reduced-motion preferences (`ANIMATOR_DURATION_SCALE == 0`): fall back to `snap()` or simple fades and prefer the Standard motion scheme over Expressive.
- Honor Android 14+ high-contrast settings (`UiModeManager.getContrast()`).
- Keep interactive touch targets at least **48×48dp** regardless of visual shape morphing.
- Keep animations interruptible so users are never blocked waiting for a transition to settle.

## Common Anti-Patterns to Avoid

- Hardcoding `tween(300)` or inline spring parameters for interruptible UI motion instead of using `MaterialTheme.motionScheme`.
- Applying bouncy spatial springs to color or opacity transitions.
- Mismatching speed tokens to element size (e.g., `slowSpatialSpec` on a toggle switch or `fastSpatialSpec` on a full-screen navigation transition).
- Using identical rounded rectangles, `bodyMedium`, and `primary`-only color on every surface.
- Assuming Compose Material 3 `1.4.x` includes Expressive APIs without verifying the project's actual Compose BOM / Material 3 (`1.5.0+`) version.
- Locking screen orientation on large screens (`≥600dp`), where Android 16 ignores orientation restrictions.
- Retaining deprecated `SegmentedButton` or `BottomAppBar` patterns in new Android 16+ designs without a compatibility reason.

## Examples

### Example: Hero Action Bar with M3 Expressive Motion & SplitButton

User request: *"Redesign our Android 16 Compose article detail screen header and primary action bar with Material 3 Expressive."*

Implementation sketch (verify exact imports and API signatures against your project's Compose Material 3 `1.5.0+` BOM):

```kotlin
val spatialSpec = MaterialTheme.motionScheme.defaultSpatialSpec<Float>()
val effectsSpec = MaterialTheme.motionScheme.fastEffectsSpec<Color>()

Column(
    modifier = Modifier
        .fillMaxWidth()
        .windowInsetsPadding(WindowInsets.safeDrawing.only(WindowInsetsSides.Top + WindowInsetsSides.Horizontal))
        .padding(horizontal = 20.dp, vertical = 16.dp),
    verticalArrangement = Arrangement.spacedBy(12.dp)
) {
    Text(
        text = article.title,
        style = MaterialTheme.typography.headlineLargeEmphasized,
        color = MaterialTheme.colorScheme.onSurface
    )
    Text(
        text = article.summary,
        style = MaterialTheme.typography.bodyLarge,
        color = MaterialTheme.colorScheme.onSurfaceVariant
    )
    // Use SplitButton (M3 1.5.0+) for Save + format options, with 48dp min touch targets
    // and effectsSpec for container/content color state transitions.
}
```

## Limitations

- Design guidance only; verify exact Jetpack Compose Material 3 API signatures, `@ExperimentalMaterial3ExpressiveApi` opt-ins, and Compose BOM versions against the target project's Gradle setup and official Android release notes.
- Visual quality, contrast, edge-to-edge inset behavior, predictive back feel, and reduced-motion fallbacks must be verified on real Android 16+ devices or emulators rather than inferred from code alone.
- Prefer existing project design tokens and conventions when updating a mature Android app with strict brand guidelines.

## Source Provenance

Adapted from [ivan-magda/mobile-design-skills](https://github.com/ivan-magda/mobile-design-skills/tree/441999e0a438b9cd7e375540b9ff7f6d98934d40/plugin/skills/mobile-design-android) at commit `441999e0a438b9cd7e375540b9ff7f6d98934d40` under the MIT License (copyright notice retained in `LICENSE`). AAS adaptations add frontmatter metadata, `When to Use`, worked example, limitations, and Compose Material 3 1.5.0 stable API alignment (`SplitButton`).
