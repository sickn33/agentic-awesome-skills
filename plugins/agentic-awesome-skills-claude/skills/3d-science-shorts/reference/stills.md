# Make and review the stills

Run commands from the skill folder. Replace `PROJECT` with the path to your episode folder and quote it if it contains spaces. Use the same Python environment as the other scripts.

For a moving picture-book look, use [living stills](alive.md) to animate selected regions locally for free. Keep a little space around spray, smoke and moving water. People and machines stay in the poses you draw or generate. For a change of pose, supply an optional [clip for that shot](edit.md). Price the selected clips with your chosen image-to-video tool and approve the total before ordering. The image quotes below cover stills only.

## Manual workflow

The default uses no API or key. Use an image app you already have, including one with a free allowance. Start with `plan.json` and the files produced by `prompts.py`. If you generated prompts with an earlier version of the kit, refresh them with `python scripts/prompts.py PROJECT` so the wording matches this version.

```sh
python scripts/stills.py PROJECT
```

1. If your project has a recurring cast, copy the cast prompt into your image app. Save the sheet as `PROJECT/cast.png`. Use the [crop command](plan.md#prepare-and-crop-references) to save a separate tight PNG under `refs/` for each person, prop or setting. Check that each crop shows only its subject. For example, the ID `FIREMAN` uses `refs/fireman.png`. Skip the sheet and crops if the cast is empty.
2. Run the command again. For each number, start a new image from its exact prompt. Attach only the separate crops listed for that shot. An empty list means no attachments. Never attach the cast sheet to a shot. The arrangement of its panels can leak into the scene.
3. Save one vertical **1080 by 1920 PNG** per shot. Create `PROJECT/shots/` if needed. The first file is `shots/s01.png`, the next is `shots/s02.png`. For a repeated subject, reuse the crop and change the angle or action.
4. To revise one image, change the relevant description in the plan, regenerate the prompt files and run `python scripts/stills.py PROJECT --shot 3`. Keep prior versions outside `shots/`.

Use original characters and unmarked props. Open close to the strongest action, with the danger and surprising response already visible. Put both in the first spoken phrase. For every cutaway, slice open the subject in its actual surroundings. Keep a clean edge, the ground beneath it and the same light on both sides of the cut. Leave lettering and captions out of the picture.

### Keep each camera angle independent

Mark one recurring person with [the hero flag](plan.md#keep-the-cast-recognisable). Show that person in the opening, working in the middle and seeing the outcome at the end. Use their own crop every time they appear. Keep one crop per machine too, even when only part of it is visible.

Include a place ID in a shot's `cast` only when the viewer can see that place. For a wide harbour view, include the town crop. For a pipe sliced open against the lava, send only the pipe crop. A town image reused for style can put the same skyline behind every close-up. Carry the look through the written `style` line. Start a fresh request with only that shot's listed crops so earlier attachments stay out of the new scene.

If you run an image tool in parallel, match each `prompts/sNN.txt` to its own `refs_for/sNN.txt`. Keep one project-relative path per line, including a newline after the last path. Some tools skip an unterminated final line. With `"cast": []`, leave the reference file completely empty. Send only the prompt beginning with `Make this shot:`. Rebuild both files with `python scripts/prompts.py PROJECT` after changing the cast.

## Check the sequence

```sh
python scripts/stills.py PROJECT check
```

The check compares each file with the plan. It reports missing, unreadable, transparent, incorrectly oriented or incorrectly sized stills, including images saved with the wrong extension. It writes `build/stills_review.jpg` even for an incomplete set. Additional pages and later runs use numbered filenames. A nonzero exit means that some files need attention or the command could not finish.

Review the sheet at phone size and inspect the originals at full size. Pick out three visible details per shot, such as a steel edge catching light, a glove pressing the handle and a shadow under a wheel. Check that the same people and objects retain their colours, proportions and orientation. Leave the caption area around 69% of the frame height clear of faces and the important action.

Compare the last two shots. The first should show the physical result, such as a harbour entrance still open beside the stopped lava. End with the same hero in view and boats passing through the opening. Use [the editing guide](edit.md) to mark critical areas with `avoid` boxes (also accepted as `faces`) and add optional `overlays` for counters.

### Fit an existing file

```sh
python scripts/stills.py PROJECT fit --shot 3
python scripts/stills.py PROJECT fit --shot 5 --fit-mode pad
```

The first command centres and crops to fill the frame. The second keeps the whole image and adds dark margins. Use `--shot` more than once for a selection or omit it to fit every shot. Fitting flattens transparency onto a light neutral background. A correct opaque PNG is left unchanged. If a target PNG needs replacement, the script first saves its original bytes in `originals/`. If the PNG is missing, it can also import a single `.jpg`, `.jpeg` or `.webp` with the same base name, leaving that source untouched. Fitting finishes with a review of the selected shots. Inspect the crop and regenerate the image if a hand, face or key detail has been cut off.

Use ordinary local files. The script rejects linked files and folders inside the project. Each source must be a single still up to 40 megapixels and 48 MiB.

## Optional paid requests

Use this route only if you choose to send the selected prompts and individual reference crops to a provider. The cast sheet is made manually. Check the provider's current prices and permissions first. Include any input costs in your estimated USD rate per image. The amount shown is your estimate, and actual charges may exceed it.

Replace `RATE` with a positive decimal. Choose one provider and preview the count and total. Both preview commands are local and require no key.

```sh
python scripts/stills.py PROJECT quote --backend openai --usd-per-image RATE
python scripts/stills.py PROJECT quote --backend gemini --usd-per-image RATE
```

| Provider | Environment variable | Image settings |
| --- | --- | --- |
| OpenAI | `OPENAI_API_KEY` | `gpt-image-1.5`, medium quality, 1024 by 1536 PNG. Shots with crops use the [image edit API](https://developers.openai.com/api/reference/resources/images/methods/edit). Shots without crops use generation. |
| Gemini | `GEMINI_API_KEY` | `gemini-3.1-flash-image`, portrait 9:16. See [image generation](https://ai.google.dev/gemini-api/docs/image-generation) and the [request format](https://ai.google.dev/api/generate-content). |

Set the corresponding variable privately in the local process environment. Keep the key out of chat, command arguments, prompts and project files. To request one missing image, omit `quote`. Use `gemini` in place of `openai` for the other provider.

```sh
python scripts/stills.py PROJECT --backend openai --usd-per-image RATE --shot 3
```

Review the model, file list, image count, total estimate and fit mode in the terminal. Type exactly `yes` yourself to authorize that batch. Press Enter to cancel. A noninteractive run cannot approve requests. The script makes one request per missing image. Files already present in the supported formats are skipped, even if they need fitting. Repeated `--shot` flags select a batch. Omitting them selects all missing images.

The script keeps the provider output in `originals/` and saves a centred crop to `shots/`. Use `--fit-mode pad` to keep the full frame. OpenAI's source aspect ratio is wider than the final frame, so check both sides of the crop. If a request fails, the batch stops without retries. Check the provider's activity and the files already saved before starting another paid run. Finish with `check`.
