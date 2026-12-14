---
name: "particle-system"
description: "Use for particle system requests such as “build a particle system”, “make confetti/snow/smoke/sparks”."
risk: "critical"
source: "https://github.com/iart-ai/webgl-animation-skills/blob/e4430a8537dbc7427941ba717a6af4b5e9ca8d32/skills/particle-system/SKILL.md"
source_repo: "iart-ai/webgl-animation-skills"
source_type: "community"
date_added: "2026-12-13"
license: "MIT"
license_source: "https://github.com/iart-ai/webgl-animation-skills/blob/e4430a8537dbc7427941ba717a6af4b5e9ca8d32/LICENSE"
---

# Particle System

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/iart-ai/webgl-animation-skills/blob/e4430a8537dbc7427941ba717a6af4b5e9ca8d32/skills/particle-system/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/iart-ai/webgl-animation-skills/tree/e4430a8537dbc7427941ba717a6af4b5e9ca8d32/skills/particle-system). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals.

Drive many small elements with simple per-particle rules to get emergent, organic motion. Use 2D canvas for hundreds, GPU `Points` for thousands.

## When to use

- Particle/constellation backgrounds and ambient motion.
- Celebratory bursts: confetti, sparks. Weather: snow, rain. Volumetric: smoke.
- Flow-field / curl-noise swirls and data-driven point clouds.
- Connected-dot networks (lines between nearby particles).

## Core loop: integrate per particle

Each particle holds state and is advanced every frame: accumulate forces into acceleration, integrate velocity and position, age it, respawn when dead. Scale by `dt` for frame-rate independence.

```js
class Particle {
  constructor() { this.reset(); }
  reset() {
    this.x = Math.random() * W; this.y = Math.random() * H;
    this.vx = 0; this.vy = 0;
    this.life = 1; this.size = 1 + Math.random() * 2;
  }
  step(dt, forces) {
    let ax = 0, ay = 0;
    for (const f of forces) { const [fx, fy] = f(this); ax += fx; ay += fy; }
    this.vx += ax * dt; this.vy += ay * dt;
    this.vx *= 0.99; this.vy *= 0.99;            // drag
    this.x += this.vx * dt; this.y += this.vy * dt;
    this.life -= dt * 0.2;
    if (this.life <= 0) this.reset();
  }
}
```
Prefer **semi-implicit Euler** (update velocity first, then position with the new velocity, as above) — it is stable for the spring/drag forces particles use. Use a fixed or clamped `dt` (`Math.min(dt, 1/30)`) so a stalled tab does not explode the simulation.

## Forces

A force is a function returning an acceleration `[fx, fy]`. Compose a list.
```js
const gravity = () => [0, 400];                  // constant downward
const drag = (p) => [-p.vx * 0.5, -p.vy * 0.5];  // proportional resistance
function attract(tx, ty, strength) {             // pull toward a point (e.g. mouse)
  return (p) => {
    const dx = tx - p.x, dy = ty - p.y;
    const d2 = dx*dx + dy*dy + 100;              // +100 softens the singularity
    const f = strength / d2;
    return [dx * f, dy * f];
  };
}
```
Repulsion is `attract` with negative strength. Springs toward a home position give "settle back" effects.

## Flow fields / curl noise (organic swirl)

Sample a noise field to derive a velocity direction per particle. Use the noise value as an angle:
```js
// `noise2D` from a library (e.g. simplex-noise's createNoise2D), range -1..1
function flowField(noise2D, scale = 0.002, speed = 60) {
  return (p) => {
    const angle = noise2D(p.x * scale, p.y * scale) * Math.PI * 2;
    return [Math.cos(angle) * speed - p.vx, Math.sin(angle) * speed - p.vy];
  };
}
```
True **curl noise** is divergence-free (no sources/sinks → fluid-like). Compute the curl of a potential by finite differences:
```js
function curl(noise2D, x, y, eps = 1e-2) {
  const n1 = noise2D(x, y + eps), n2 = noise2D(x, y - eps);
  const n3 = noise2D(x + eps, y), n4 = noise2D(x - eps, y);
  return [ (n1 - n2) / (2*eps), -(n3 - n4) / (2*eps) ];  // (dN/dy, -dN/dx)
}
```
Add time to the noise input (`noise2D(x*scale, y*scale + t)`) to make the field evolve.

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Emission: burst vs continuous · Connected-dot network without O(n²) · GPU particles: Three.js Points + shader
