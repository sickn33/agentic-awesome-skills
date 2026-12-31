# Techniques

The details behind the build sequence in detailed-guide.md: what each technique is for, why it works, and when to reach for it. Component implementations live in [RECIPES.md](RECIPES.md).

## Perceived performance

Speed in animation isn't only about feeling snappy. It changes how fast people think your app is:

- A **fast-spinning spinner** makes loading feel faster, with the same load time.
- A **180ms select** feels more responsive than a **400ms** one.
- **Instant tooltips** after the first one is open (skip the delay and the animation) make a whole toolbar feel faster.
- `ease-out` at 200ms *feels* faster than `ease-in` at 200ms, because the user sees movement immediately.

## Transforms

- **`translateY(100%)` moves an element by its own height**, whatever that is. It's how Sonner positions toasts and how Vaul hides the drawer before animating it in. Prefer percentages over hardcoded pixels.
- **`scale()` scales children too**, unlike `width`/`height`. On a button press the label and icon come along, which is what makes it read as a physical press.
- **`transform-origin`** is the anchor every transform runs from. The default is center. Set it to where the trigger is.
- **3D without JavaScript**: `rotateX()` and `rotateY()` with `transform-style: preserve-3d` give you orbits, coin flips, and real depth.

```css
.wrapper {
  transform-style: preserve-3d;
}

@keyframes orbit {
  from {
    transform: translate(-50%, -50%) rotateY(0deg) translateZ(72px) rotateY(360deg);
  }
  to {
    transform: translate(-50%, -50%) rotateY(360deg) translateZ(72px) rotateY(0deg);
  }
}
```

## clip-path

`clip-path: inset(top right bottom left)` clips a rectangle, and each value eats into the element from that side. It animates without layout and needs no extra DOM.

```css
.hidden  { clip-path: inset(0 100% 0 0); } /* fully hidden from the right */
.visible { clip-path: inset(0 0 0 0); }
```

RECIPES.md uses it for hold to confirm, the tab indicator, image reveals, and comparison sliders.

## Blur to mask a crossfade

When a crossfade feels off whatever easing and duration you try, add `filter: blur(2px)` during the transition. Without it the eye sees two distinct objects overlapping, the old state and the new one. Blur blends them into one transformation. Keep it under 20px, since heavy blur is expensive, especially in Safari. The recipe is in RECIPES.md.

## Entering without JavaScript

`@starting-style` replaces the `useEffect` that sets `mounted: true` after the first render:

```css
.toast {
  opacity: 1;
  transform: translateY(0);
  transition: opacity 400ms ease, transform 400ms ease;

  @starting-style {
    opacity: 0;
    transform: translateY(100%);
  }
}
```

Where browser support isn't there yet, fall back to `useEffect(() => setMounted(true), [])` and a `data-mounted` attribute.

## Springs

Springs simulate physics, so they have no fixed duration and settle on their parameters. They also keep their velocity when interrupted: click an expanded item, press Escape right away, and it turns around from where it is.

**Mouse tracking.** Tying a value directly to the mouse feels artificial because it has no motion of its own. Interpolate it with a spring:

```jsx
import { useSpring, useTransform } from 'motion/react';

// mouseX is a motion value (useMotionValue), updated on pointermove
const rotation = useTransform(mouseX, (x) => x * 0.1);
const springRotation = useSpring(rotation, { stiffness: 100, damping: 10 });
```

This works because it's **decorative**. On a functional graph in a banking app, no animation is better.

## Motion on the main thread

Some Motion animations run on the main thread in every version: layout animations (`layout`, `layoutId`), anything with `onUpdate` or `transformTemplate`, inertia, and values driven every frame by a motion value. Vercel's dashboard tab indicator used a shared layout animation and dropped frames while the next page loaded. Moving it to CSS fixed it. If something already drops frames, use `improve-animations performance`.

## Entering and exiting a list

When items enter and leave a list, the opacity change has to work with the height animation. There's no formula for that pair. Adjust until it feels right, then look again the next day.

## The Sonner principles

What building Sonner teaches about components people love:

1. **Developer experience is key.** No hooks, no context, no complex setup. Insert `<Toaster />` once, call `toast()` from anywhere.
2. **Good defaults matter more than options.** Most users never customize. The default easing, timing, and design should be excellent.
3. **Naming creates identity.** "Sonner" feels more elegant than "react-toast". Trade discoverability for memorability when it's worth it.
4. **Handle edge cases invisibly.** Pause timers when the tab is hidden. Fill gaps between stacked toasts with pseudo-elements so hover holds. Capture the pointer during a drag. Users never notice these, and that's right.
5. **Build a great documentation site.** Let people play with the thing before they install it, with snippets ready to copy.
6. **Keep it cohesive.** Sonner is slightly slower than typical UI and uses `ease` rather than `ease-out`, because that fits its design, its page, and its name.

## Debugging motion that feels off

- **Slow it down.** Raise the duration 2–5×, or use the DevTools animation inspector. Do colors transition smoothly or do two states overlap? Does the easing stop abruptly? Does it scale from the wrong point? Are opacity, transform, and color in sync?
- **Step it frame by frame** in Chrome's Animations panel to see timing drift between coordinated properties.
- **Test on a real device** for drawers and swipes. Connect a phone, open the dev server by IP address, and use Safari's remote devtools.
- **Look again tomorrow.** You'll notice what you missed today.

---

> "All those unseen details combine to produce something that's just stunning, like a thousand barely audible voices all singing in tune." (Paul Graham)
