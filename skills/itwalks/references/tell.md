# How to tell the person

Read this before you write the answer. Most people read your message and never open `report.md`. With it they decide whether to buy servos, print parts or change the plan, so what is only in the report does not exist for them.

Contents: [the order](#the-order), [a yes](#a-yes), [a no](#a-no-and-the-nearest-yes), [it moves and still fails](#it-moves-and-still-does-not-walk), [when no body passes](#when-no-body-passes), [the speed](#the-speed), [sentences to leave out](#sentences-to-leave-out), [lines that need care](#lines-that-need-care)

## The order

1. The verdict in the words of the tool, with "in simulation", the metres in ten seconds and the worlds of 100. Page and verdict give the same metres, those of a perfect world. If "typically" stands beside them, give that number instead: it is the middle of the 100 worlds. In another language translate it, and keep the English words in brackets: they are the ones in the report.
2. What it cannot do or did not learn, in the same paragraph.
3. What you opened for them: the page, and that "Drive it" steers the robot (with internet). Where the video and the program are.
4. What to buy, with the line "Needs servos that lift ...", and how to begin: one servo, one test piece, one leg.
5. What nobody knows yet.

The [answer for the cat](https://github.com/abdumutalipabay0/itwalks/blob/main/gallery/cat/folder/answer.md) in our gallery does this in 194 words. Longer things belong into a file, such as `build.md`.

The numbers in the examples are from runs of itwalks on 26 December 2026: simulation only, 8 MG90S on 4 AA NiMH cells. They belong to those bodies, not to yours.

## A yes

`walk` on our dog [pup](../examples/pup/parts.py) said:

    WALKS: 0.08 m/s, 98/100 changed worlds, hottest servo FL_hip at 28% of stall torque
    Steers: back 0.06 m/s, turns 8 deg/s on the spot, hardly while it walks; it did not learn to step sideways; 64 of 64 rides with random commands stayed up

and `report.md`: 0.75 m in 10 s, with cheap copies of the servo 27 of 40 worlds.

> Your dog walks in simulation (WALKS): 0.75 m in ten seconds, and it kept walking in 98 of 100 worlds with weak servos and slippery floors. It goes forward and back. **It turns slowly**, only on the spot: a quarter turn takes about eleven seconds, and longer on a carpet.
> The 3D page is open in your browser; `walk.mp4` is the video.
>
> The largest risk is your servos: many MG90S are weak copies, and with those it walked in only 27 of 40 worlds. So buy or test one before the set; `parts.md` says how, with a stick and a bottle of water.
> Nobody has built this dog yet. It is worth a prototype, no promise.

## A no, and the nearest yes

"I have eight MG90S and four rechargeable AA. Can I make a robot dog of 600 g?"

If the servos cannot even hold the body, `walk` says so in about a second and does not search. Then it names the nearest that holds, one change of each kind, with the command for each: "290 g in all instead of 700 g. That leaves 206 g in the trunk", "MG92B instead of MG90S", with the supply that this one needs.
That is only the sum of standing, with some reserve. Run the one that fits the person's wish, and pass on what `walk` says to it. The person can choose between two bodies, but not between a no and nothing.

A plain dog of boxes, two servos per leg:

| Body | `walk` says | took |
|---|---|---|
| 600 g, legs of 12.7 cm | DOES NOT WALK: the servos are too weak for the standing pose | 1 s |
| 600 g, legs of 9 cm | WALKS, WITH PROBLEMS: 0.29 m in 10 s, 100 of 100 worlds, but two servos hold 45% of their strength just standing and get too hot | 5 min |
| 420 g, legs of 9 cm | WALKS: 0.53 m in 10 s, 100 of 100 worlds, only forward | 3 min |
| 600 g, legs of 9 cm, eight MG92B instead | WALKS: 0.74 m in 10 s, 100 of 100 worlds, forward and back. The strength of the MG92B is only what the maker lists | 5 min |

> No, not at 600 g. In simulation eight MG90S cannot hold that up on 13 cm legs (DOES NOT WALK). On 9 cm legs it walks, but two servos would overheat while it just stands there.
>
> **At 420 g and with 9 cm legs it walks**: half a metre in ten seconds, in 100 of 100 worlds. That leaves 220 g for frame, battery, board and wires. It goes only forward.
>
> If it has to be 600 g, eight MG92B would do it in simulation. They are small ones like yours, a little taller, but we found no independent test of their strength, so buy one and test it before you buy eight.
>
> Which one shall I draw: the light one with your servos, or the heavy one with new ones?

Work out what a change means for the person: the 220 g are the weight of the trunk, `check` and `walk` print it. In the last row `walk` ran with the MG92B and their battery.

## It moves, and still DOES NOT WALK

"Here is my robot and my gait, it looks good in the viewer. Can I order the servos?" `exam` said:

    DOES NOT WALK: 0.74 m in 10 s (typically 0.48 m with all faults), 76 of 100 changed worlds, hottest servo RL_hip at 53%
     - It cooks its servos: walking, RL_hip averages 53% of its stall torque.

Two numbers in the controller changed, 1.0 instead of 1.5 steps a second and the knees lifted by 0.5 instead of 0.35 rad:

    WALKS, WITH PROBLEMS: 0.68 m in 10 s (typically 0.54 m with all faults), 100 of 100 changed worlds, hottest servo RL_hip at 39%

> Not yet. What you saw is right, it does go 0.74 m in ten seconds. But one hip servo gives 53% of its stall torque all the time, and above half a servo overheats within minutes. That is why the verdict is DOES NOT WALK.
>
> I changed two numbers in your controller: slower steps, and knees that lift higher. Now it walks in 100 of 100 worlds, in simulation, and the hottest servo is at 39%. That is still too warm for a long walk (WALKS, WITH PROBLEMS).
> Your file cannot stop or turn, so nobody tested that. Order one servo for now and test it, not eight.

Say what they saw and why it does not count. Otherwise the verdict looks like a mistake of the tool.

## When no body passes

Three changes in a row without gain: now the wish is in the way, not the drawing. Stop searching and lay out two or three ways, each with what it costs, and only those that you ran:

- lighter or smaller: how many grams that leaves for battery and boards
- a stronger servo: `motors robot.json` names the weakest that walks, in about five minutes; with its price and the heavier battery
- less of the wish: slower, flat floors only, a cable instead of a battery

Then ask which one. Do not drop a part of the wish without a word, and do not hide it in a list of remarks.
If no hobby servo can do it, say so. A no costs less than eighteen servos.

## The speed

It is the least sure number, and the spread over the 100 worlds is no error bar. Two robots that people built were put through the simulation with their own published walks and compared with a film, one film each:

| Robot | Simulation against the real one |
|---|---|
| [a spider](https://github.com/abdumutalipabay0/itwalks/tree/main/examples/spider-regis#forecast-beside-reality), one foot after the other | 1.5 times too fast |
| [an Otto](https://github.com/abdumutalipabay0/itwalks/tree/main/examples/otto#and-a-real-otto), feet that shuffle and never leave the floor | 3 to 6 times too fast |
| [a Bittle](https://github.com/abdumutalipabay0/itwalks/tree/main/examples/bittle#forecast-beside-reality), a trot, one rough run by its owner | it fitted |

Both misses lay outside the spread. So write "half a metre in ten seconds in simulation, a real one is probably slower", and never "between 0.4 and 0.6". If the report says that feet hardly rise, say that too: that walk is the kind that was furthest off.

## Sentences to leave out

| Tempting | What is wrong | Write |
|---|---|---|
| "Your robot walks!" | nobody built it | "It walks in simulation. Worth a prototype." |
| "It passed all 100 tests, so your servos are strong enough" | the exam counts with the strength in our table; copies can have half of it | "It counts on servos that lift 1.2 kg cm. Test one of yours." |
| "Will it work? Yes." | they asked for a yes or no, and there is none | "Nobody can say yes before one is built. Build one before you order thirty." |
| "The servos get a little warm" | above a third of the stall torque nobody promises that they last | "One hip works at 39%: walk for a minute, then feel it." |
| "Take stronger servos" | dearer, heavier, more amps | what costs nothing before that: feet closer, shorter legs, less weight |
| "The program is ready to flash" | it was only compiled and run against simulated servos | "Hold it in the air when you start it, and set the servos up with `c`." |
| "It can turn too, more or less" | `Steers` says what it learned | what `Steers` says |

## Lines that need care

- DOES NOT WALK can also mean "it goes 4 m in 10 s and cooks its servos": then say that, and which rule it breaks.
- Name the hottest servo and its load. Do not turn a problem into a footnote.
- Currents, minutes and battery weights are estimates from stall currents. Pass on the whole range. If the report says that the battery does not fit into the trunk's weight, that is a real problem: put the true weight in and `walk` again.
- Loose gears, delay, weak motors and weak copies are tested; parts that bend and cables that drag are not.
- **Can carry: nothing more** means that a battery heavier than the one you counted makes it fail. Say the grams.
- **Look at it** is no problem in the verdict, but the person will see it: hind feet that rise 1 mm, a body that walks nose down.
- **Not tested** is no pass: say what it was.
- What you assumed because nobody told you, a battery, a weight, a servo: name it, so that they can correct you.
