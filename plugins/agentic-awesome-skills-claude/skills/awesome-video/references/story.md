# Story: deciding what the video is

Contents: the brief, three openings, shapes, beat sheet, writing narration.

## The brief

Answer these in `brief.md` before any code. If the user gave little detail, make the choices yourself, state them in two or three lines, and carry on. Ask only when a wrong guess would waste the whole video: a missing product fact, or a missing asset.

1. **Who watches it, where, and with sound on or off?**
2. **The one sentence** they should repeat to a friend.
3. **What proves it?** Something visible: a screen, a number with its source, a before and after.
4. **What should they do next?** One action, or none.
5. **Look:** colours, typeface, repeated device, and what is banned.

Turn adjectives into facts. "Fast" becomes "opens in 0.2 s, shown against a real clock". "Modern" becomes nothing, so delete it.

## Write three openings

Write three first scenes that differ in kind, then choose. The first idea is usually the one that everyone has.

- **A claim** the picture proves at once: "Nobody edited this video."
- **An object** doing something odd: one dot, dropped.
- **The problem,** performed instead of described: show the ugly slide, then crush it.
- **The result first:** the finished thing, then how it came to be.
- **A question** with a number in it that the viewer wants answered.

Avoid "Introducing", "In today's world", a logo, and a slow fade from black.

## Shapes that work

Percentages are a starting point, not a rule.

| Length | Shape |
|---|---|
| 6 to 10 s, sting | One transformation, then the name |
| 15 to 25 s, social | Hook 10%, one demonstration 65%, turn 15%, name 10% |
| 30 to 45 s, launch | Hook 8%, tension 12%, reveal 8%, proof 45%, best moment 17%, name 10% |
| 60 to 90 s, explainer | Question 8%, wrong intuition 15%, build in 3 steps 52%, whole picture 15%, ending 10% |
| Data story | Number 10%, context 20%, change over time 45%, what it means 25% |

Put the best moment at about two thirds of the way in, and make it quieter or emptier just before.

## Beat sheet

One row for each scene. If the "changes" column says "text appears", redesign the scene.

| # | Seconds | Intent | On screen, with its size | What changes | Leaves by | Sound |
|---|---|---|---|---|---|---|
| 1 | 2.3 | Stop the scroll | Three words, 330 px, filling the frame | Letters widen from 62% to 125% | wipe up | thud |
| 2 | 4.5 | Show the source | Code left, live picture right | Frames are photographed one by one | hard cut | ticks |

Then check the column of seconds for variety, and the "leaves by" column for more than two kinds. Each transition should have a cause: the plane flies into the sun, so the sun opens the next scene.

## Narration

- About 2.4 words a second. A 30-second film holds 60 to 70 words, not 90, because pictures need silence.
- Short sentences, each with one job. Read them aloud. Cut every word that the picture already says.
- Do not narrate the screen text. Either the voice says it, or the screen does. Together they fight, except for one line that you want remembered.
- Put the important word last in the sentence, and place the visual change on that word. `VOICE.at(id).words` gives times for each word. They are estimates, good to about a tenth or two of a second.
- `text` is what captions show. Use `say` to respell what the voice gets wrong: `"text": "SQLite 3.51"`, `"say": "sequel light, three fifty-one"`. Every line with a figure needs one: `"$2.51"` is said as `"two dollars and fifty-one cents"`, and `"1975"` as `"nineteen seventy-five"`. Words in `say` are what count towards the pace.
- Leave a `gap` of 0.6 to 1.2 s after the lines that matter.
