# Assets: marks, icons, fonts, pictures, footage, sound and music

Everything a film shows or plays is either code, the user's own material, or a file whose licence you have read and
recorded. Keep a `CREDITS.md` in the film folder from the first fetched file.

## Contents
1. Company marks (logos)
2. Interface icons
3. Fonts
4. Photos and footage
5. Sound effects
6. Music
7. CREDITS.md

---

## 1. Company marks

Use marks only to identify a real, authorized integration. Label fictional demos, avoid implied endorsement, and use
a generic icon when permission is unclear. Compare every file with the brand's own current guidelines. Confirm the
allowed ground, colour, clear space and size. Record the owner, original page, date, exact file, terms and changes.
A collection's licence alone does not clear a trademark or the individual artwork. Read the
[Simple Icons disclaimer](https://github.com/simple-icons/simple-icons/blob/16.40.0/DISCLAIMER.md).
Retain notices including `public/logos/LICENSE-svgl.txt` for the supplied SVGL material.

Work only in an approved, private film folder. Inspect a local SVG as text first. Reject scripts, external
references and embedded payloads. Substitute the official public page and owner in this offline example.

```sh
node scripts/logos.mjs get example --file incoming/mark.svg --from https://example.com/brand --owner Example
node scripts/logos.mjs list
node scripts/logos.mjs check
node scripts/logos.mjs verify
```

Use `<Brand name="example" />` for the indexed mark. Verify the final drawing against the approved file. Resolve
fallbacks, unrecognized variants and stale records manually. The static checks can miss dynamic references.
For an approved public search use `node scripts/logos.mjs search github --allow-network --source svgl`. Choose
one collection (`svgl`, `gilbarbara`, `simple-icons` or `commons`). Fetching a new mark also requires a network
decision. Only enable `--allow-variants` if the owner permits the changes. Keep the local cache private.

## 2. Interface icons

Use `<Icon name="Search" />` from [Lucide](https://lucide.dev/icons) for actions in rows, buttons, chips and toolbars.
Use a 1.5–2.5 px stroke at film size. Retain the package's ISC and Feather MIT notices with redistributed files.

## 3. Fonts

The locked Fontsource dependencies provide Inter, Geist, Geist Mono, Newsreader and Caveat locally after installation.
Use one sans voice per film, a serif for an established brand voice, and mono for code and data. For a licensed
brand font use `public/fonts/` and `@font-face`. Check embedding and redistribution rights for each family and
preserve its notices. See [type.md](type.md).

## 4. Photos and footage

Prefer approved product imagery or let type, UI and geometry carry the story. Use a photo or clip only when the
viewer needs to see the subject or action. Inspect the crop and all frames against the
[picture bar](motion/imagery.md#house-rules). Remove metadata and private details. Check releases for people,
locations and third-party material, including for advertising. Use fictional data in demos.

For approved files, keep originals separate from graded copies. Choose fresh paths inside the project, review
the contact sheet, grade a small sample, then judge the whole set at delivery size. Use one look per sequence.

```sh
node scripts/assets.mjs sheet incoming/coast.jpg --out out/coast.png
node scripts/assets.mjs grade incoming/coast.jpg --look natural --out public/graded --dry-run
node scripts/assets.mjs grade incoming/coast.jpg --look natural --out public/graded
node scripts/assets.mjs check public/graded
```

`recipe` supplies offline research ideas. The historical picks may have changed or disappeared. For an authorized
online search, send only generic words to the chosen API. Inspect the original item and terms before selecting a
result. Each network operation needs approval. The numbered result below is illustrative.

```sh
node scripts/assets.mjs search "coast" --kind photo --source commons --allow-network --out out/assets/search.json
node scripts/assets.mjs sheet out/assets/search.json --source commons --allow-network --out out/picks.png
node scripts/assets.mjs get '#1' --from out/assets/search.json --to public/assets --allow-network --source commons
```

Other API selectors include `met`, `aic`, `openverse`, `nasa`, `pexels` and `pixabay`. Add `--allow-credit`
only when the project can meet all obligations for CC BY, NASA or Pexels. Use an existing authorized credential
only for the approved provider. Keep keys, query URLs, raw results, logs and `assets/licences.json` private.
Never post a private or signed URL in a credit.

- Confirm individual [Met Open Access](https://www.metmuseum.org/hubs/open-access) records and original sources.
  For [NASA](https://www.nasa.gov/nasa-brand-center/images-and-media/) review third-party credits, identifiable
  people, protected insignia and commercial restrictions. Avoid endorsement claims.
- For manual stock selection check the provider's current item, account, channel and API terms. Respect
  [Unsplash API](https://unsplash.com/documentation) linking requirements and distinguish
  [Coverr](https://coverr.co/license) website downloads from API use. Avoid scraping and bulk downloads.
- Skip any item with unresolved ownership, required credits or incompatible restrictions. Never redistribute stock
  originals in a repository or template.

## 5. Sound effects

Start with the event on screen. Select a dry sound, audition it and place its transient on the UI action. Keep
ringing or pitched effects out of the mix. Follow the [sound rules](sound-design.md#3-hard-rules).
Select locally, then import one approved, matching original into the private project.

```sh
node scripts/sfx.mjs roles
node scripts/sfx.mjs list click.soft
node scripts/sfx.mjs pick paper 2 --seed main
node scripts/sfx.mjs get kenney-interface-click_001 --file incoming/click.ogg
node scripts/sfx.mjs get mixkit-2384 --file incoming/paper.wav
```

`get` writes `public/sfx/` and updates `src/sfx.ts`. For a [Kenney interface sound](https://kenney.nl/assets/interface-sounds)
with verified CC0 provenance, `--allow-network` can replace `--file` for one approved archive lookup.
[Mixkit terms](https://mixkit.co/terms/) require users to be at least 18. An eligible user must obtain the
original manually under the relevant [sound effects licence](https://mixkit.co/license/modal/sfxFree/).
Never extract sounds from a game, device or brand.

## 6. Music

Choose a bed whose pulse suits the story. A shortlist is a listening aid. Verify the exact recording, edits,
territory, platform, audience, term and publication rights before import. Confirm subscription coverage in
writing where relevant. Check [Mixkit's music licence](https://mixkit.co/license/modal/musicFree/) separately
from its effects licence. Do not use those tracks for games, radio, television or standalone redistribution,
or register them in a rights management service.

```sh
node scripts/sfx.mjs shortlist --mood "warm quiet family" --energy 2
node scripts/sfx.mjs music mixkit-tech-house-vibes-130 --file incoming/bed.mp3
```

For a different track use the local form below instead, replacing all example metadata with the original terms.
For [Incompetech](https://incompetech.com/music/royalty-free/licenses/) retain the composer's required credit.
Only use `music <incompetech-id> --allow-network` with explicit download permission.

```sh
node scripts/sfx.mjs music local --file incoming/bed.mp3 --as bed --page https://example.com/track --licence cc-by-4.0 --credit "Title by Artist, CC BY 4.0, edited for duration"
node scripts/sfx.mjs analyze public/music/bed.mp3
node scripts/sfx.mjs fit public/music/bed.mp3 --hit 112 --len 530 --cuts 50,96,187 --fps 30
```

`fit` estimates offsets. Supply `--enter` in film frames if the bed starts late. Listen to the result, check the
tail, duck music under important cues and let the last chord ring through the end card. At 120 BPM and 30 fps,
one beat spans 15 frames. Leave the film silent when silence serves it better or rights remain unclear.

## 7. CREDITS.md

Run `node scripts/sfx.mjs credits --film main` for a private draft. Compare it with the final timeline, dynamic
references, `public/logos/logos.json` and the licence records. Merge corrections into `CREDITS.md` without
overwriting existing notices. For [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) include the creator,
source, licence link, retained notices and changes. Include credits in the actual placement required by each
licence. Keep evidence private. Obtain separate approval for publication.
