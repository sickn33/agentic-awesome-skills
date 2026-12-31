# Texel Density

## Calculation

`Area-equivalent texel density (px/m) = resolution × sqrt(UV area / physical area)`

For a square texture, resolution is the number of pixels per side. Measure the island's UV area in unit tiles (the full 0–1 tile has area 1) and the corresponding surface area in m².

On a 2048 × 2048 texture, a 1 m × 1 m surface mapped to the full tile receives 2048 px/m. Halving the island's width and height reduces its UV area to 0.5 × 0.5 = 0.25, giving `2048 × sqrt(0.25 / 1) = 1024 px/m`.

A 2 m × 2 m wall mapped to the full tile also receives `2048 × sqrt(1 / 4) = 1024 px/m`.

## Matching Density

1. Select UV island for reference object
2. Scale all islands to match reference TD
3. Use UV sync tools or manual scaling from known UV-to-world ratio

## Hero vs Background

Same kit: hero modules 1024 px/m, background modules 512 px/m — acceptable if not adjacent in scene.

## UDIM

Each tile maintains independent TD. Document tile assignment per body region.
