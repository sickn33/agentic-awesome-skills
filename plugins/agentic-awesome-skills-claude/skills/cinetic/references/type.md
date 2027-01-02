# Type for a product film

A viewer should recognize what just changed even if all editorial copy vanishes. When a sentence adds essential information give it one clean line of its own. Use the actual product's language and the space it leaves. These new-film defaults apply across the older Remotion examples and reference library.

## 1. One sans voice

Use the approved product typeface when available. Choose a compatible sans when it is unavailable. `fonts.inter` is one option for neutral editorial copy. Inspect the resolved family at runtime, including punctuation, code and any fallback glyphs. Keep real marks intact. Use the product's own labels and avoid imitating a wordmark with a loosely similar font.

## 2. Size by word count

For a 1920 × 1080 launch film, try 50–78 px for a short new line. A shorter phrase buys breathing room. A longer thought can be edited. The number of words alone says little about their actual width. Always measure the live run with the loaded face. Reserve about 10% horizontal margin on each side. Check it at 360 px wide.

For portrait or square, compose on the intended canvas. Keep a single readable line inside the destination's safe area and shorten it to fit. Account for captions and player controls above and below. Resist the urge to fill a wide or tall space with multiple large lines. Position the subject first.

<a id="3-one-spectacle-size-in-a-film"></a>

## 3. Scale through the subject

Use a closer lens on the physical detail or a full-bleed view of the actual result for the most striking change in scale. Let new copy stay modest. A real selected pixel, thumbnail, track or object can bring the eye into the next composition. Do not rely on an oversized word or numeral for emphasis.

## 4. Weight

Try regular and medium, about 400–550 in a variable sans. Compare the actual shapes on a live frame. A condensed display face can appear heavy even if the embedded weight says regular. Check stem thickness, counters and spacing at phone size. Native interface labels use their real proportions.

Translate a direction like energetic, bold or quiet into observable choices. For more energy, interleave a fast run of related details with a slower decision. For confidence, cut precisely on contact and give the result the frame. For quiet, take away simultaneous changes and expose a little of the recording's natural tail.

## 5. Tracking by size

Keep kerning enabled. Start from the font's real tracking and compare the closest pairs by eye. For short editorial lines, try normal spacing and a version at −0.01 em. Leave product labels at their proper setting. Avoid exaggerated letter spacing, stretched outlines and mechanical compression to rescue overflow.

## 6. Sentence case

New copy uses sentence case. Respect product names, acronyms and the platform's capitalization. Treat code and typed queries as working content.

## 7. Centred, one line at a time

Center a horizontal line by visible ink within a clear part of the picture. Give punctuation and rounded characters an optical check. Compare the first frame where a word can be read with the last frame where it matters. Keep that interval stable. Try roughly a third of a second per word plus a short pause. Check by actually watching the shot.

### Over a busy photograph

First try hiding the overlay. If it is needed, pick a quieter part of the original shot or a moment when the subject has moved away. Place the words on a field with clean contrast. Keep crucial details of the photograph visible. A new caption needs enough space to be read without artificial plates, outlines, echoes or glows.

## 8. Few words, built

A typed search can show its last few characters and a responsive caret. A changing value can retain its baseline and right edge. A selected item can mask a short label as it passes. A final message can simply be there at the cut. Follow the actual operation and preserve the order of the words, glyph clusters and original spacing. Use [the type library](library-type.md) by explicit need. Earlier showreels are technical demonstrations of optional pieces.

## 9. Emphasis by colour

Take color from a real active state. A high-contrast line of ordinary text is often enough. On a working surface, let emphasis follow the selection, caret or edited value. Keep the product's original palette and minimize simultaneous accents.

<a id="10-serif-only-with-a-reason"></a>

## 10. Sans throughout

Use a sans family for all new work, including UI, figures, captions, labels and code. Check visually for a fallback
to a serif, slab or script when a character is missing. For a registered wordmark with conflicting typography,
choose an approved symbol or a different product state. Keep every mark intact.

The kit retains additional faces for earlier projects. Older recipes describe them for compatibility.
For a new film, choose a sans treatment or a different recipe. Apply another direction only on explicit request.

## 11. No eyebrows, no kickers

Skip category labels above a statement, extra feature numbers, launch badges and duplicate explanations. Preserve labels that belong to the interface. A figure deserves its real unit and enough time to read it.

## 12. Labels, figures and mono

Use the UI family and case for controls. Keep changing figures aligned with tabular digits where the font supports them. For code, choose a sans monospace compatible with the editor. Verify the zero, one, vertical bar and braces by eye. Show an important number or control up close rather than distorting the host surface. Check contrast and clipping through the full move.

## 13. In code

For a short closing message in the kit, use the same parent and baseline for the entire phrase. Confirm the font has loaded before measuring. Recheck the outer transform if the parent moves.

```tsx
import { At, Words, fonts } from '../../kit';

const voice = { fontFamily: fonts.inter, color: INK };
<At x={960} y={530}>
  <Words text="Ready for playback" arrive="cut" start={T.b}
    style={{ ...voice, fontSize: 64, fontWeight: 460, letterSpacing: '-0.01em' }} />
</At>
```

<a id="tells-what-makes-type-look-generated"></a>

## Review the copy

- A title which repeats a visible interaction, pushes the product aside or needs a heavy display face to carry the scene.
- A full sentence on screen at once, or two lines where one would do.
- An eyebrow or kicker over a heading: a category label, a "New" pill, a feature number.
- Uppercase mono labels, letter-spaced small caps, any tracking above +0.03 em.
- ALL CAPS or Title Case statements.
- New statements in a heavy or condensed face. Check stems as well as declared weight.
- A serif or script accent word dropped into a sans line by habit; two faces in one line; a mono statement for a
  "developer" feel; an extended techno face.
- Large type at UI spacing (tracking 0, optical sizing off): it reads as interface text blown up.
- A heading alone in a top-left corner, or a left-aligned line on an empty ground with nothing beside it to answer;
  every line alone on an empty ground, beat after beat.
- Contrast under 7:1. Blurred, ghosted or faded copies of words behind a line, or a claim over dimmed, blurred UI.
- A resting line cut by the frame edge, or cut on two sides with the UI around it.
- A label above a figure; a full stop on every statement, a coloured or animated one; a statement in two colours.
- Letters that start widely spaced and pull together; a typing burst; a rolling number that smears, pixelates or holds a
  digit clipped mid-roll.
- A turn or a claim told by a headline alone on an empty frame, or by the text inside one card swapped while the card
  stays ([turns are shown](film-grammar.md#story)).
- A statement over a busy photograph with no clean band, on a plate over the picture, or the whole picture dimmed or
  blurred behind it.
- The same treatment in every film: one flat accent word, the born tint on every statement.
- Gradient fills on every headline, decorative glows (anything beyond the accent word's own soft light), outlines, drop
  shadows, letters bouncing one by one.
- Two accents in one line (a colour word plus a bold word plus an underline).
- A label the viewer needs at 20 px; text cropped inside its own chip or field.
