# Look: colour, type and composition

Contents: finding a world, fixing the numbers, colour, type, composition, texture, charts and UI.

## Find a world

Pick a visual world with rules of its own, and take the colours, shapes and layout from it. The subject suggests it.

| Subject | Expected | Better |
|---|---|---|
| Database | Glowing cylinders | A library card catalogue; drawers open to the row |
| Weather API | Blue gradient, cloud icon | A ship's log with stamped readings |
| Budget app | Green chart, coin icon | Supermarket shelf labels and a paper receipt |
| CI tool | Dark terminal | A railway departure board |
| Coffee brand | Brown, steam | A 1960s chemistry textbook plate |

Write the choice as a rule that can be broken: "Everything sits on a 12-column shelf. Prices are the only red."

**One device, repeated.** Choose one thing that carries through the film, such as a frame counter, a dot, a strip of tape or a line that never leaves the screen. It makes separate scenes feel like one piece.

## Fix the numbers

"Calm and cinematic" means something new in every scene and every session. Numbers do not. When the look is chosen, and before the first frame, turn it into values, write them in `brief.md`, and copy them into `:root`:

```css
:root {
  --color-field: #f3e9d8; --color-ink: #1b2a41; --color-stamp: #b33526;
  --type-1: 32px; --type-2: 48px; --type-3: 84px; --type-4: 150px; --type-5: 300px;
  --step: 8px;
}
```

- **Colours:** give each one a job. A tween may use `var(--color-ink)` or a tint of it directly. Lighter and darker tints come from opacity, `rgb(from var(--color-ink) r g b / .6)`, not from a new hex value.
- **Text sizes:** about five, each at least 1.4 times the one before, in px. The smallest is 28 or more in a wide film and 36 in a vertical one; the block above is for a wide film, and `new.mjs` writes a set that suits the format. Two sizes that are nearly equal look like a mistake.
- **Spacing:** gaps, padding and corner radii are multiples of `--step`. The position of a hero is a matter of composition and may be anything.
- If you study a reference, measure it: sizes, gaps and colours taken from its frames, not adjectives.
- For a second film for the same brand, start from the same numbers.

`check.mjs` reads every `--type-*` and `--color-*` in `:root` and warns (`off-scale`, `off-palette`) about text sizes, text colours and solid areas that are not on the list. When a new value is right, add it to the list if it will be used again; otherwise mark the element `data-allow="size"` or `data-allow="colour"`. An invented product inside the film has its own brand, so mark its container. Spacing is not checked. Camera moves, timing and photographs are chosen by eye, scene by scene; do not turn them into constants.

## Colour

- Three to five colours: two fields, one ink, one or two accents. Write them as `--color-*` in `:root`.
- Change the field colour between scenes. A cut from pink to dark green is an event; a cut from grey to grey is not.
- Colour means something. If red marks an error, red is not also a decoration.
- Avoid pure `#000` and `#fff` beside colours. Tint the darks and lights towards the palette.
- Check pairs early. Coral on cream looks lovely and is often under 3:1.
- Large dark gradients show bands after compression. Use flat colour, or add `v.grain(.12)`.

## Type

The project ships four open fonts, each with a job:

| Font | Range | Good for |
|---|---|---|
| Archivo | weight 100-900, width 62-125% | Headlines. Animate the width: `fontStretch: ['62%', '125%']` |
| Inter | weight 100-900, optical sizes | Launch films and interface; quiet and exact |
| Martian Mono | weight 100-800, width 75-112% | Code, labels, counters |
| Newsreader | weight 200-800, optical sizes | Long lines, quotes, a quieter voice |

You may add another open font to `fonts/`, with its licence. One family used across its full range looks better than three families.

- Set headlines tight: `line-height: .84` to `.95` and `letter-spacing: -.03em`. Set small text open.
- Contrast in size does the work: 330 px beside 28 px, not 80 beside 50.
- Three to six words on a title. One thought on screen at a time.
- Break lines by sense, by hand. Never leave one short word alone on the last line.
- Numbers that change need `font-variant-numeric: tabular-nums`; `s.count` sets it.
- For Chinese, Japanese, Korean, Hindi, Arabic and others, add a font that covers the script, and set `lang`. A missing glyph falls back to a different font on each machine.

## Composition

- Decide what the eye sees first, second and third. If two things compete, shrink one a lot.
- Fill the frame, or empty it. Middle sizes in the middle of the screen look like a slide.
- Crop on purpose: a word running off the edge, a circle bigger than the screen. Mark it `data-allow="safe"`.
- Keep the outer 4 to 5% free of anything that must be read.
- Align to a few shared lines. Keep the same left edge from scene to scene unless there is a reason to move.
- Match positions across a cut: if the eye is at the right, start the next scene there.

## Texture and light

- `v.grain(.1)` to `.18` softens gradients and hides banding. It also makes the file several times larger, so leave it off flat art and social exports.
- `v.grade({...})` shifts the whole film like colour wheels; see [footage.md](footage.md).
- Shadows need a direction, and the same one in every scene. Soft grey shadows under cards are a web habit.

## Charts and interfaces in video

- One message for each chart, written as its title: "Rain doubled in July", not "Rainfall by month".
- Remove the grid, the legend and most ticks. Label the line itself, in 36 px or larger.
- Animate the variable that means something: time runs left to right, bars grow from zero.
- State the source on screen, in 30 px or more, for as long as the chart is up. Allow enough time to read it. Keep the reading-time check enabled. Bars start at zero.
- Say what the unit is, and for money, which year's money. If the method changes partway through the series, say so on the same line.
- A QR code must scan. Keep four empty modules around it, no pale lines between dark modules, and only faint texture inside them. Compression, blur and small players all make it harder to read.
- Do not show a whole interface. Rebuild the part that matters at 2 to 3 times its size, and hide the rest.
