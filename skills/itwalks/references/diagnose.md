# `diagnose`: it is built, and it sinks, shakes, resets, gets hot or falls

```bash
itwalks.py diagnose hexapod --servo MG996R --count 18 --power "4 AA" --symptom shakes --volts-standing 4.1 --json
```

It runs `limits` and the supply check itself, a few seconds, no training. It names possible causes, never a verdict: say "look here first", not "the cause is".

**One question at a time.** Run it with what the person already said. Pass on `before` and `dangers`, then the causes, then ask `question.ask`. Put the answer into `question.option` and run it again
with everything from before. If they cannot tell, add `question.skip`. Stop when `question` is null or a cause is confirmed by its test.

**It asks and weighs, it does not read files.** Before you run it, look at what the person gave you: a sketch, a config, photos. Two cases it knows little about: [there is a sketch](#there-is-a-sketch-read-it-first), and [a leg that does not follow](#a-leg-does-not-follow-or-drags).

Also here: [what goes in](#what-goes-in), [what comes out](#what-comes-out---json), [three examples](#three-examples).

## There is a sketch: read it first

In the six solved cases of one bad leg that we read, it was never the battery: twice the horn or calibration, twice a 360 degree servo, once a broken servo, once the program. The program is what you can check without the person.
Go through these, and work out the pulse or angle that the bad servo really gets, by hand, for one full step:

- The same pin or channel twice, a channel above 15 on one PCA9685, a second board with the same address.
- Two places that write to the same servo in one loop: it jumps between both. Also a missing `else` or `break`.
- Angles outside 0 to 180, a mirrored side without `180 - angle`, a trim added twice.
- Pulses: at 50 Hz a PCA9685 counts 4096 steps in 20 ms, so 1 ms is about 205 and 2 ms about 410. Servos on the board and servos on the Arduino need the same angle to give the same pulse.
- Whole numbers: `1 / 2` is 0, and an `int` on an Uno ends at 32767, so `millis()` does not fit after 33 seconds.
- A `delay` or a long bus transfer inside the step, so that some legs move later than others.
- Libraries that share a timer or stop the interrupts: `Servo` uses timer 1 on an Uno (no `analogWrite` on pins 9 and 10), and `SoftwareSerial` or LED strips disturb its pulses.

Show the wrong value and the line. Then say how to check it in the air, with the body on a box. If the sketch is clean, run `diagnose`.

## A leg does not follow, or drags

It stands, but one leg or a pair does not come up while it walks. Not strength first: a servo that is told a wrong angle, or sits at the end of its range, looks weak.

1. Body on a box, legs free. Send each joint of the bad leg to the lowest, middle and highest angle that the walk uses. The lower joint too, not only the shoulder.
2. Compare with the same joint on the other side, with a ruler or a protractor. Another angle: horn or calibration. It stops early or hums: end of the range, or the leg touches the body.
3. In somebody else's code: its config has centers, directions and ranges for each joint. Compare them with what you measured.
4. Right in the air and wrong on the floor: now weight, balance and volts. Stop it in the middle of a step: does it tip onto the leg that should come up?

## What goes in

| | |
|---|---|
| `BODY` | a robot.json or the nearest built-in body, as for `limits`. Leave it out if there is none: then the load on the servos is not worked out, and `--count` says how many servos there are. From a MuJoCo or URDF file only the supply is checked. |
| `--symptom` | `sinks`, `shakes`, `resets`, `hot`, `falls`, `one_leg`, or the person's words: "collapses", "jitters", "brownout", "gets hot", "can't stand up". Words it does not know stop it, with the list. |
| `--servo` `--weight` `--leg` `--feet` `--power` | as for `limits`. Without `--servo` nothing is worked out for a built-in body: its servos are ours, not theirs. |
| `--count` | how many servos the supply feeds, if not as many as the body has |
| `--volts-rest` | at a servo plug, switched on, no load on the legs |
| `--volts-standing` | at the same plug while it stands or tries to |
| `--volts-battery` | at the battery at that same moment |
| `--lifted-ok yes\|no` | held in the air, do all legs move as they should? |
| `--touch-stops yes\|no` | does the shaking stop when somebody holds the leg lightly? |
| `--swap-follows yes\|no` | two equal servos swapped: did the fault move along? |
| `--alone-ok yes\|no` | does the bad servo work well as the only one plugged in? |
| `--brain-ok yes\|no` | with its own power, does the controller keep running while the servos move? |
| `--at-once yes\|no` | did it smoke or get hot the moment the battery was plugged in? |
| `--tried CAUSE` | what they changed already, and it still happens: `--tried regulator`, `--tried "new cells"` works too if it names a battery, converter, servo or cable. That cause moves to `others`, the next ones move up. It stays on top where the numbers still speak for it: new AA cells are as weak as the old ones |
| `--skip QUESTION` | nobody can answer it: `--skip volts-standing`, also `--skip weight,leg` |

A measured voltage beats our estimate. Input that it cannot read ends with code 2 and one line that says what is wrong.

## What comes out (`--json`)

| key | |
|---|---|
| `symptom`, `label`, `also` | what it understood. `also`: other symptoms in the same words, ask for each by itself |
| `robot`, `servo`, `count` | `servo` is null if nobody named it |
| `before` | what to do first, before anything else, or null. **Say this first** |
| `dangers` | what can burn or break: `id`, `cause`, `why`, `test`, `fix`. While there is one, every test that needs power begins with "Only after the danger above is fixed" |
| `causes` | at most three to look at first, the most likely on top: `id`, `cause`, `why` (with this robot's numbers), `test`, `fix` |
| `others` | the other causes, by name |
| `question` | the one thing to ask next: `fact`, `ask`, `how`, `option` (takes the answer), `skip`. null: nothing important is missing, or it would need a test that is not safe now |
| `limits` | the servos alone, on a supply that keeps its volts: `level`, `load`, `joint`, `mass`, `leg` or `feet`, `max_kg`, and `ours`: sizes that are our guess. Missing if the load was not worked out |
| `supply` | `read` and `unsure`: repeat them, so that the person can correct us. `verdict` null: not checked, and that is no all-clear |
| `notes` | what was left out and why |
| `link` | the same robot, servo and battery on the page. The symptom is not in the link: press "Built it" there |

Without `--json` the same comes as text that can be passed on almost as it is.

## Three examples

**1. A hexapod shakes on 4 AA**

```
$ itwalks.py diagnose hexapod --servo MG996R --count 18 --power "4 AA" --symptom shakes
hexapod, 18x MG996R, 4 AA alkaline cells, straight to the servos. It shakes or twitches.

Look here first:

1. The battery or adapter cannot give enough amps
   Why:  Our estimate: when it walks, roughly 1 to 1.5 V reach the servos.
   Test: Set the multimeter to DC volts, red lead in the V socket, never in the A socket. Push the tips into the back of one servo plug: black on minus, red on plus. They must not touch each other. Read it with the legs in the air, then while the robot stands. Put a box just under the body to catch it, and stop if anything gets hot. If it falls by more than a fifth, measure at the battery too. The battery falls as well: it is too weak or empty. No meter: try new cells, or rechargeable ones fully charged in their own charger. Never charge alkaline cells.
   Fix:  Use a 3S LiPo of about 1500 mAh and a BEC or converter that gives 6 V and 20 A for long (or two, each for half of the servos, their plus wires not joined). Measure its volts before you connect a servo: new ones can be set to anything. A LiPo needs care: a fuse of about 20 A close to its plus side, power wires of 14 AWG or thicker, stop at 3.3 V per cell. Charge it only with a LiPo charger, and stay with it.

2. The controller loses its own power for a moment
   Why:  The same low volts can come from here. The test tells them apart.
   Test: Feed only the controller from USB or its own small battery, and take its plus wire off the servo supply. Leave ground joined. If it now keeps running while the servos move, this was it.
   Fix:  Give the controller its own regulator or battery, with ground joined to the servos. Start the servos one after another. A 1000 to 2200 uF capacitor at the input of the controller helps with short dips. It must be made for at least double the volts there, and plus and minus the right way round, or it bursts.

3. Play in the joint, or a very cheap servo that hunts for its position
   Why:  None of your numbers speaks for or against it yet.
   Test: While it shakes, hold the leg lightly with two fingers. If it stops and starts again when you let go, it is play.
   Fix:  Tighten the servo and its horn. A thin fibre washer or a rubber band on the joint calms it. If it is only one servo, swap it.

Less likely, or nothing speaks for it yet:
 - No common ground, or a disturbed signal
 - The program sends that leg something wrong

The one question to ask next: How many volts reach a servo while the robot stands or tries to?
   How: Measure as in the test above.
   The answer goes into --volts-standing VOLTS. Nobody can tell: --skip volts-standing.

We read the supply as: 4 AA alkaline cells, straight to the servos. We take AA cells as alkaline, not rechargeable.
We cannot see your robot. Several causes can be true at once, and the test tells them apart.
The same robot on the page, under "Built it": https://abdumutalipabay0.github.io/itwalks/#ask=hexapod18,MG996R,,,4+AA
```

**2. Danger first**

```
$ itwalks.py diagnose dog --servo MG996R --power "2S LiPo 2200 mAh 25C" --symptom "gets hot"
dog, 12x MG996R, 2S LiPo 2200 mAh, straight to the servos. It gets hot, smokes or burns.

BEFORE ANYTHING ELSE: Unplug the battery now. Do not use a servo, wire or battery again that smoked, melted or is swollen. Never charge or press a swollen battery. Put it outside, away from anything that burns, and take it to battery recycling.

DANGER: Too many volts for the servos
   Why:  Too many volts: 8.4 V when full, and MG996R may get 6.6 V at most. It can burn. Do not connect it like this.
   Do:   Unplug the servos first. Then set the multimeter to DC volts and measure plus and minus where the servos get their power.
   Fix:  Put a BEC or converter that gives 6 V and 14 A for long (or two, each for half of the servos, their plus wires not joined) between battery and servos. Measure its volts before you connect a servo: new ones can be set to anything.

Then look here:

1. A servo is damaged or worn out
   Why:  None of your numbers speaks for or against it yet.
   Test: Unplug it and take it off the leg. Turn its arm slowly by hand. If it jams at one place, a gear is broken. Do not plug in a servo that smoked.
   Fix:  Put in a new servo of the same type. Before you fasten its arm, let it go to its middle position, and make sure that the leg never pushes against a stop.

2. Plus and minus are swapped, or there is a short circuit
   Why:  None of your numbers speaks for or against it yet.
   Test: Leave the battery unplugged. Compare the colours on both halves of the plug: red must meet red. Then, with the meter on the beep setting, touch plus and minus of the robot side. A lasting beep means a short circuit.
   Fix:  Correct the plug before you connect anything again. Makers do not agree on which side is plus. Put a fuse close to the battery. What smoked has to be replaced.

The one question to ask next: Did it start the moment you plugged in the battery, or after some minutes?
   How: Do not plug it in again to find out.
   The answer goes into --at-once yes|no. Nobody can tell: --skip at-once.

We read the supply as: 2S LiPo 2200 mAh, straight to the servos.
Here its feet stand under the body; further out they need stronger servos.
We cannot see your robot. Several causes can be true at once, and the test tells them apart.
The same robot on the page, under "Built it": https://abdumutalipabay0.github.io/itwalks/#ask=dog12,MG996R,,,2S+LiPo+2200+mAh+25C
```

**3. With a measured voltage, as JSON** (texts cut here)

```
$ itwalks.py diagnose spider12 --servo SG90 --weight 0.6 --feet 0.125 --power "4 AA NiMH" --symptom "can't stand up" --volts-standing 4.6 --json
{
 "symptom": "sinks",
 "label": "sinks or cannot get up",
 "also": [],
 "robot": "spider12",
 "servo": "SG90",
 "count": 12,
 "before": null,
 "dangers": [],
 "causes": [
  {"id": "overload", "cause": "Too much weight or too long a lever for the servos", "why": "At 600 g with its feet 12.5 cm out it is too heavy for SG90. You measured 4.6 V at the servos under load, so they do get their volts.", "test": "Move the feet closer to the body, straight under the ...", "fix": "Feet closer to the body or stronger servos. With its feet ..."},
  {"id": "horn", "cause": "The servo arm sits wrong, or the leg is not calibrated", "why": "None of your numbers speaks for or against it yet.", "test": "Hold the robot in the air and send all servos to their ...", "fix": "Take the arm off that servo, send the servo to its middle, ..."},
  {"id": "servo", "cause": "A servo is damaged or worn out", "why": "None of your numbers speaks for or against it yet.", "test": "Switch off and swap two equal servos between two legs. If ...", "fix": "Put in a new servo of the same type. Before you fasten its ..."}
 ],
 "others": ["The controller loses its own power for a moment", "Volts get lost in thin wires, plugs or a breadboard", "The battery or adapter cannot give enough amps"],
 "question": {"fact": "lifted_ok", "ask": "Does it move as it should when you hold it in the air?", "how": "Hold it by the body, fingers away from the joints.", "option": "--lifted-ok yes|no", "skip": "--skip lifted-ok"},
 "limits": {
  "level": "sinks",
  "load": 0.991,
  "joint": "front1_L",
  "mass": 0.6,
  "max_kg": {"holds": null, "race": null},
  "feet": 0.125,
  "ours": []
 },
 "supply": {
  "read": "4 AA NiMH cells, straight to the servos",
  "unsure": [],
  "verdict": "tight",
  "why": "It is tight: walking leaves roughly 2 to 5 V at the servos."
 },
 "notes": ["Here its feet stand 12.5 cm out from the servos that lift ...", "We cannot see your robot. Several causes can be true at ..."],
 "link": "https://abdumutalipabay0.github.io/itwalks/#ask=spider12,SG90,0.6kg,12.5cm+out,4+AA+NiMH"
}
```

## Where it differs from the page

Causes, order, texts and questions are those of `web/diagnose.js`: `tests/test_itwalks.py` compares them. The command adds or changes this:

- The load is that of the servos alone. A weak supply is a cause of its own.
- If the supply or a voltage is known and the servo is not, it asks for the servo next: only the servo tells whether the volts are a danger.
- For legs out to the side it speaks of how far out the feet stand. For legs that stand like posts it gives no kilograms.
- A voltage under load is not judged if neither the servo nor the voltage without load is known.
- The line about the "Prove it" button names `walk` instead.
