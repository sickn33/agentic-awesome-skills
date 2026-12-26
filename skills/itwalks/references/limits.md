# What `limits` says, and how far to trust it

`limits` puts the robot on its servos in the simulation and makes it heavier until its legs give way. Nothing learns. So it answers "will these servos hold it?".
It does not answer "will it walk?". Only `walk` with its exam does.

For a quick question read [how to ask](#how-to-ask), [the sum by hand](#the-sum-by-hand-by_hand) and [how to pass it on](#how-to-pass-it-on), then answer in a few sentences: no design, no page, unless they ask for one.
The rest is for a doubt: [and then `walk`?](#and-then-walk), [the keys of `--json`](#the-answer-key-by-key---json), [where the border comes from](#where-the-border-worth-a-try-comes-from), [how exact it is](#how-exact-is-holds),
[robots that people built](#compared-with-robots-that-people-built), [what it does not know](#what-it-does-not-know), [amps](#amps).

## How to ask

- **Body.** A `robot.json`, or the closest built-in one. Choose by how the legs stand, not by the name. Under the body: `dog` (12 servos), `dog8` (two per leg), `biped`. Out to the side: `hexapod` (18), `hexapod12`,
  `spider12` (four legs, three servos each), `spider8` (four legs, one servo swings and one lifts), `spider` (8 legs, 24), `crab`, `lizard`. Another number of legs: `hexapod-8legs`. Two published robots: `sesame`, `spotmicro`.
  MuJoCo and URDF files are not read here: for these `check` and `walk`.
- **`--servo`.** A name in any spelling, a strength (`"20kg"`), or what one servo really lifted (`"MG996R 600 g at 10 cm"`). Without it the body's own servo counts, ours, and `ours` does not list that: always give it.
  To see what the table knows, or to find a servo: `itwalks.py servo "mg 996"` (or `"20kg"`, `--json`). It prints strength, volts, amps, how it was measured, and links. Use it instead of reading `servos.json`: that file is long.
- **`--weight`.** Everything together in kg, battery and servos included.
- **The size that counts, in m.** Legs out to the side: `--feet`, how far a foot stands from the servo that lifts its leg, along the floor. Ask for this distance, it decides: a spider that could not get up stood after its feet
  were moved from 12.5 to 8.5 cm, with nothing else changed. Legs under the body: `--leg`, upper plus lower leg, as people measure it.
- **Several servos**: `--servo "SG90, MG90S, MG996R"` (at most eight) gives one line for each: strength, `level`, `max_kg`, `times`, amps. Give `--weight` and `--feet` or `--leg` with it, else each servo stands in a robot of its own size.
- **`--carry`.** What it should carry, on top of the robot's own weight, in kg. It counts in the middle of the body, which is too kind for a tall or long load.
- **`--count`.** How many servos the supply of `--power` feeds, if there is one battery for each half of them. Amps, volts and `buy` are then for that part.
- What the person does not know stays out. Then the size is ours, a small body for 9 g servos and a large one for standard servos: `ours` lists it, and you have to say so.
- **`--power`.** What feeds the servos and what sits between, in the person's words: `"4 AA"`, `"2S LiPo 2200 mAh 25C, 5 A buck"`, `"two 18650"`, `"5 V 3 A adapter"`, `"from the Uno"`. Compare batteries by running it once for each.
  If it cannot read the text it stops, and that is not an all-clear.

## The sum by hand (`by_hand`)

Anybody can check it on paper, so it comes before everything that only the simulation says:

    weight on one foot in a step (kg)  x  distance along the floor to the servo that lifts the leg (cm)  =  kg cm

With 4 or 6 legs one foot carries up to half of the total: a robot dog on two legs, or a hexapod on three, where one leg is alone on its side. With 8 legs it is a quarter. For legs under the body the distance is short while it stands and
grows with the step; a level thigh or shin is the worst case. `times` says how much more the servo has. Aim for 2 to 3 times with legs out to the side, and for at least 3 with legs under the body, because `arm` is taken while it stands.
That is a rule of thumb, but it fits the simulation: we put nine bodies on MG90S and on MG996R at the edge of `limits` (17 cases, one had no edge). There the sum gave 0.8 to 1.3 times for hexapods, crabs and spiders with 12 or 24 servos, and 1.6 to 2.0 times for dogs, the spider with 8 servos and the lizard. So
2 was at or above the edge every time, and 1 is the edge at best.
It says nothing for two-legged robots and for legs like posts: then it is `null`.

## How to pass it on

Short. Not every key belongs into an answer.

1. `supply.dangers`, before anything else: do not connect it like this. Repeat `supply.read` and `supply.unsure`, so that the person can correct them.
2. `by_hand`, next to the person's own sum if they made one.
3. The level. **With `--power` read `supply.level` and `supply.alone`, not the first `level`**: that one says `sinks` also when the robot stands and only goes down while it walks. `alone` is the level on a supply that keeps its
   volts, so you see whether the servos or the battery are to blame.
4. `max_kg` as an **edge**: at `race` one of five did not walk, and at `holds` it only stands. "Keep well under 2.3 kg", never "fine up to 2.3 kg".
5. If it is no: `change`. Free ones first (feet closer), then less weight, then another servo. Feet, legs and weight there come out of the same simulation; the servo names come from the sum only, so run them before you name them.
6. `supply.fix`, the first two lines, or one line of `supplies`. For whoever wants no LiPo there is NiMH, LiFe or an adapter among them. With a lithium battery always name the fuse, the wires and the charger.
7. `supply.stand`, `supply.walk`: volts and strength **as a range**, `[bad example, good example]` of the same supply. If `bad_example` and `good_example` differ, say that it depends on the cells. `volts: null` with
   `shuts_down: true`: it switches off or limits, nobody knows the volts then, so do not name any.
8. `test_one`, written out, before somebody buys a set of cheap servos; `copies` at 50% says what a bad set would do.
9. `servo_numbers`: say where the strength comes from: `measured`, `similar` (measured on a similar one), `listed` (only the seller says so) or `yours`, with the link from `sources`. Never turn "listed" into a fact.
10. `published` (Sesame, Spot Micro) and `real`: what builders report. If it differs from our answer, give both. What really happened counts more.
11. `link`: the same question on the web page, with the robot in 3D. Not for a `robot.json` of your own.

An "ok" is for the servos only. A Raspberry Pi or an ESP32 on the same volts restarts at a dip that no servo notices: it needs its own converter or battery. A supply that switches off the moment it is connected: look at `start_up`, what all
servos ask for when they start together. Start them one after another; more capacitors make the first rush larger.

## And then `walk`?

`limits` is for the time before there is a body. With a body `check` and `walk` say more, see [walk-and-exam.md](walk-and-exam.md). By the `level`:

- `sinks`: change servo, legs, weight or battery first; `walk` can only say DOES NOT WALK.
- `doubtful`: change something first. Of 25 such robots that we trained, 14 walked, none without problems.
- `race`: worth it, before somebody buys a set of servos. Of 79 such robots that we trained 74 walked, but only 39 without problems. With legs out to the side and feet that stay where they are: 22 of 22, 13 without problems.

## The answer, key by key (`--json`)

| Key | Meaning |
|---|---|
| `servos`, `servo` | how many, and which |
| `mass`, `leg` | what was asked: total weight in kg; upper plus lower leg in m, without a first piece that only goes out to the side |
| `feet` | only for legs out to the side: how far a foot stands from the servo that lifts its leg, along the floor, in m |
| `level` | `sinks`: its legs give way. `doubtful`: it stands, walking is doubtful. `race`: worth a try with `walk`. It never means "it walks". With `--power` it is `sinks` also where `supply.level` is `drops` |
| `gets_up` | can it rise from lying on its trunk by itself, with a tenth of its strength to spare? false: lift it onto its feet, also after every fall. null: not tested, on two or three feet balance decides |
| `load`, `joint` | how much of its strength the hardest-working servo needs just to stand, and which servo that is |
| `lever` | how far the foot stands from that servo, in m, seen from above |
| `by_hand` | the sum above: `foot` (kg on one foot), `arm` (m), `needs` and `servo` (kg cm), `times` |
| `weighs` | `servos`, `legs`, and what is `left` for body, battery, electronics and load, in kg |
| `max_kg` | two edges. `holds`: the heaviest total that stands. `race`: the heaviest that is worth a try. `null`: even the bare servos and legs are too much |
| `change` | if it is no: one change at a time. `feet` or `leg` (m) and `weight` (kg) with the level they give, and `servo`: the kg cm with that margin, with names from our table |
| `posts` | true: the legs stand like posts, so the servos carry almost nothing. Then `max_kg`, `copies` and `chart` say how strong the drawing is, not the servos: do not pass them on |
| `copies` | the same for servos with 100, 70, 50 and 30% of their strength |
| `chart` | the same for other leg lengths, or with the feet further in and out. `bare`: servos and legs alone, nothing lighter can exist |
| `servo_numbers` | the strength that was used, where it comes from (`basis`), and links |
| `power` | amps of all servos together: `stand`; `walk` and `peak` as [low, high]; `stall`, all of them stalled. An estimate |
| `at_5_volts` | only without `--power`, for servos whose numbers are for 6 V and more: strength, level and `holds` on 5 V |
| `real` | robots that people built with about as many servos of that size, and what feeds them, with links |
| `supplies` | up to six supplies of different kinds that pass the same check for these servos, with verdict and minutes of walking |
| `test_one` | the test of one servo in words: weight, arm, time, what counts as passed, and how to give the result back. `null` if they tested theirs |
| `buy` | one voltage and one current for the regulator, and what this voltage changes |
| `supply` | only with `--power`: see below |
| `ours` | sizes that are ours, because nobody gave them. A built-in body comes smaller on 9 g servos and larger on standard ones |
| `published` | for Sesame and Spot Micro: what builders report |
| `link` | the same question on the web page, for a built-in body. A leg in it counts every piece, also the short one at the hip, so 20.2 cm may read 23.5 cm there: `link_leg` says so |
| `says` | the most important things in sentences |

`supply` holds what was understood (`read`) and assumed (`unsure`), a `verdict` (`ok`, `tight`, `no`, `danger`), `dangers`, and what helps (`fix`, best first). `stand`, `walk`, `peak`, `start_up` and `all_stalled` give amps, and
volts and strength at the servos as [bad example, good example] of the same supply. When `shuts_down` is true they are `null`: the supply switches off or limits, and nobody knows the volts. `gives_up` says in words when that happens.
`count`: how many servos it feeds. `minutes`: how long it walks, from a bad battery with many amps to a good one with few. `most` holds the same moments at the upper end of the amps.
`level` can also be `drops` here: it stands, and goes down when it walks. `alone` is the level on a supply that keeps its volts; `bad_example` and `good_example` are the level at both ends of the range.
A supply that leaves less than half of the strength counts as nothing left, because the chip in the servo stops. That half is our choice.

## Where the border "worth a try" comes from

We trained 64 robots: eight bodies, eight servos, legs from 0.7 to 1.4 times ours, and so much weight that just standing took 18 to 49% of the servos' strength. Each learned once and took the exam once.
How to read the border from the result was written down before the first one started. 19 of the 64, the heavy hexapods, crabs and spiders, had pulled their feet in before they learned, by up to 40% of the way to the hips.

| Standing takes | robots | walked | without any problem |
|---|---|---|---|
| 18 to 25% | 14 | 14 | 12 |
| 25 to 30% | 10 | 10 | 4 |
| 30 to 37% | 15 | 13 | 3 |
| 37 to 45% | 17 | 11 | 0 |
| 45 to 49% | 8 | 3 | 0 |

The border is 37%: there a curve through all 64 says that 4 of 5 walk. So `race` is no promise, and `doubtful` does not mean never. Below about 25% most of them have no problem at all.
Then we drew 40 fresh robots at or below the border. 3 of them failed, all because they barely moved: a biped, a crab and a small dog. 20 had no problem at all.

## When the feet stay where they are

`limits` leaves the feet of spiders, hexapods, crabs and lizards where you say they stand. But 19 of the 64 robots behind the border had pulled theirs in. So we drew 24 more, six bodies on small and
standard servos, feet 3.6 to 13 cm out, standing load between 18% and the border, by a rule written down first. For two of them even the bare servos and legs were too heavy. That left 22 robots whose feet stayed where they were. All
22 walked, 13 without any problem. So the border holds for feet that stay. Most of the 9 with a problem could not get up by themselves, or only with fresh servos.
`walk` still pulls the feet in where it thinks that standing is too hard, and says so. Its estimate is a little too careful for four-legged spiders: the real robot may stand with them further out.

## How exact is "holds"?

The exam stands every robot in many worlds with changed weights. Its answer and ours were compared for 63 cases: they differ by 3% or less in 56 of them, by 11% in the worst one, a spider on long legs.
Real parts never weigh what the drawing says. With 12% less weight than `holds`, 92 of 100 changed robots still stood.

## Compared with robots that people built

Five public cases, with the numbers that their builders gave. With the wrong body, `dog8` for a spider, the first one comes out too kind:

| Case | What happened | We say |
|---|---|---|
| [Spider, 4 legs, 8 Futaba S3003, 0.91 kg, foot 12.7 cm from the lifting servo](https://forum.arduino.cc/t/479774) | could not lift itself; on legs pointing down it walked | `spider8`: sinks. As `dog8`, with legs pointing down: stands, walking doubtful |
| [Hexapod, 18 "20 kg" servos, 5 kg, 38 cm](https://forum.arduino.cc/t/955627) | servos burned while standing | sinks |
| [Spider, 12 SG90, feet 12.5 cm out](https://forum.arduino.cc/t/492845), nobody weighed it, 0.35 kg is our guess | could not push itself up; stood with the feet at 8.5 cm | sinks at 12.5 cm, stands at 8.5, walking doubtful. At 0.4 kg it sinks at 8.5 cm too |
| [4 legs, MG995, 2.5 kg, 8 + 12.2 cm](https://forum.arduino.cc/t/296938) | walks, but wears servos out | `dog`: stands, walking doubtful, 40% load |
| [Hexapod, 18 MG90S that lifted 0.54 kg cm, 0.7 kg](https://habr.com/ru/articles/149038/) | barely stood | sinks. With servos of 1.2 kg cm: stands, walking doubtful |

In one point we were too harsh: at 0.5 kg the last hexapod just managed to stand, and we call it too heavy from 0.46 kg on.
This is no test: we knew these cases, and they are why the tool asks how far out the feet stand. Before, it asked for the length of the legs, pulled the feet in by itself, and called the 5 kg hexapod "worth a try".

## What it does not know

- The way your robot really stands. What counts is how far a foot stands from the servo that lifts it: measure it with a ruler along the floor.
- Your frame: bending parts, loose screws, cables, a battery that hangs to one side.
- Your servos: copies differ more than anything here. [Test one](servos.md) before you buy eighteen.
- Holding. Friction in the gears helps a servo to hold more than it can lift. For six DYNAMIXEL servos somebody measured how much, and there we use it, up to their stall torque. For all others we count what
  they lift, so a robot that you set on its feet may stand a little heavier than we say.
- Low bodies. A robot counts as standing while its trunk keeps three quarters of its height. One that stands wide and low loses that with a small sag, even if its servos could still hold it.
- Heat over a long time. It counts a servo as too hot when standing takes more than half of its strength.
- Nobody has built a robot from these limits yet.

## Amps

For walking we took the middle 80% of the 51 walks that passed: all servos together used 14 to 22% of their strength on average, and 24 to 43% at the hardest moment. On top comes what a servo draws just to turn.
This is a simulation; nobody measured a real robot against it.
The amps are a fixed share of the stall current, whatever the load. So for servos much stronger than the robot needs they come out too high, and so do the battery and the regulator.
