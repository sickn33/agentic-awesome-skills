# ldraw-render-views

## Highlight and ghost

Magenta edges on the selected parts; `--ghost` fades the rest.

```sh
# the steering parts of the front axle, everything else ghosted
ldraw-xray render 8071.mpd --section '8071 - front-axle.ldr' \
  --highlight 'ref:8071 - steering-shaft.ldr|ref:steerArm.ldr' --ghost --output out/

# the parts added in step 3
ldraw-xray render 8071.mpd --section '8071 - front-axle.ldr' --highlight 'step:3' --output out/
```

`--ghost` needs `--highlight`.

## A section in its parent

`--parent` renders the parent model so you see where the section sits. Highlight `section` to pick it out:

```sh
ldraw-xray render 8071.mpd --section '8071 - front-axle.ldr' --parent --highlight section --ghost --output out/

# a section used in several places: name the parent
ldraw-xray render 8071.mpd --section '8071 - headlight-lamp.ldr' --parent headLightLeft.ldr \
  --highlight section --output out/
```

Bare `--parent` works only with a unique parent; otherwise the error lists them:

```
{"error": "Multiple parents of '8071 - headlight-lamp.ldr'; choose --parent NAME: headLightLeft.ldr, headLightRight.ldr"}
```

In a parent render, `--highlight` selects the **parent's** placements: `section` picks the whole submodel; you cannot highlight individual parts inside it there.

## X-ray: see through a shell

`--xray` makes the selected parts transparent. Select the shell by submodel, colour, part, step or line.

```sh
# the cabin turned to clear glass, seen from the top
ldraw-xray render 8071.mpd --xray 'ref:8071 - cabin.ldr' --view top --output out/

# x-ray the cabin and highlight the front axle under it
ldraw-xray render 8071.mpd --xray 'ref:8071 - cabin.ldr' --highlight 'ref:8071 - front-axle.ldr' --output out/

# x-ray the whole cabin except the seats and steering wheel
ldraw-xray render 8071.mpd --section '8071 - cabin.ldr' --xray '!ref:chair.ldr|!ref:steeringWheel.ldr' --output out/
```

For a before/after comparison from three sides use the `xray` board ([inspection-boards](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-xray/inspection-boards/SKILL.md)).

## Build steps

One image per source step, parts new in that step edged in magenta:

```sh
# every step with parts
ldraw-xray render 8071.mpd --section '8071 - front-axle.ldr' --steps --output out/steps/

# just these, then side by side on one image
ldraw-xray render 8071.mpd --section '8071 - front-axle.ldr' --steps 3,6,10,15 --output out/some-steps/
ldraw-xray mosaic out/some-steps/manifest.json --output out/steps.png
```

- Steps keep the numbering of the source file, empty steps included (`sections` reports `empty_leading_steps`).
- They render the section on its own: no `--parent`, `--highlight` or `--ghost`.
- More than 12 images on a board need `--no-mosaic`; split large step sets.
- Steps of a panel share a camera and scale.

## Stud directions

Colours each part by where its studs point (up, ±X, ±Z, down, odd angle). Handy for SNOT (studs-not-on-top) building:

```sh
ldraw-xray render 8071.mpd --section '8071 - cabin.ldr' --stud-map --output out/
ldraw-xray palette          # what each colour means
```

`--stud-map` and `--xray` are alternatives: one per render. Stud directions are in the section's coordinates; a parent may rotate the whole section, so check the parent placement (in the manifest, or with `board stud-map`, which adds the parent view).

## Mosaic from any render

`ldraw-xray mosaic out/manifest.json --output board.png` composes a labelled board from any render's manifest (works without LeoCAD). `--columns` and `--panel-width` set the layout.

## Source docs

Verbatim copies, for details not covered above:

- [README.md](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-xray/render-views/references/README.md)
- [AGENTS.md](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-xray/render-views/references/AGENTS.md)
