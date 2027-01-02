# Frontend Engineer — Forcing-Question Library

Adapted for AAS from the decision topics in Alireza Rezvani’s frontend guide, which credits Matt Pocock’s `grill-me`. Use these prompts to resolve an actual decision. Reuse project evidence first. Respect the requested scope and keep any working notes private.

## Device and network

Identify a representative device and a slower supported device. Use approved aggregate measurements or a repeatable lab profile. Report missing evidence and verify basic usability at both ends.

## Performance

Measure [Web Vitals](https://web.dev/articles/vitals) at the 75th percentile separately for mobile and desktop. The good thresholds are LCP ≤ 2.5 seconds, INP ≤ 200 milliseconds and CLS ≤ 0.1. State the time period and sample. Do not promise conversion gains from a benchmark.

## Rendering

Compare static generation, request-time rendering and client updates against freshness, privacy and latency requirements per route. Server Components can participate in static or dynamic rendering. Test the chosen mix against the same baseline.

## Bundle budget

Measure initial and deferred JavaScript separately for each important route. Specify transfer compression, shared chunks and third-party scripts. Propose a budget using those measurements. Changes to CI need project authorization.

## Discoverability

Check the rendered public content, metadata and crawlability. Verify access controls on the server for private pages. Measure usability for both kinds of page.

## Design system

Locate the current tokens, components, design owner and update process. Reuse existing primitives. Record any missing state with a concrete screen example.

## Accessibility

Identify the agreed [WCAG 2.2](https://www.w3.org/TR/WCAG22/) target and review owner. Test keyboard interaction, focus, contrast, zoom and assistive technology on representative journeys. Document failures and unknowns. A technical target alone cannot establish legal compliance.
