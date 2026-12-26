# `walk`, `exam`, `motors`, `race`: does it walk?

The order of work, from [SKILL.md](../SKILL.md): `check`, `walk` with the battery, change the body, again. This page is for the moment when something is in the way.

| Command | Takes | Leaves |
|---|---|---|
| `check robot.xml --servo MG90S` | 1 s, and up to 15 if the body does not hold | a picture, feet, weight, legs that cut into each other, the pose for the horns if it is not the drawn one; `-o` takes a folder or a FILE.png |
| `walk robot.xml --servo MG90S --power "4 AA NiMH"` | 35 seconds (`--walks 2000 --no-steer --no-video`) to 14 minutes on two threads of a busy laptop, most often two to six. Two legs take longest: more tries, and three to six minutes of steering. It says when it begins with the steering, and every half minute how far it is | a folder, `NAME-walk` or what `-o` says; a file called `robot.xml` is called as in its `model="..."`, else like its folder |
| `exam robot.xml controller.py --trust --servo MG90S --power "4 AA NiMH" -o robot-exam` | 10 to 40 s | the verdict in the first line, a page and a video in `robot-exam` |
| `motors robot.json` | about five minutes for four legs, longer for others | the weakest servo that walks |

Do not sleep for a fixed time: run them in the foreground, or in the background and read the last line.

Contents: [which file](#which-file), [a URDF of somebody](#a-urdf-of-somebody), [servo and battery](#servo-and-battery), [what `walk` writes](#what-walk-writes), [what the verdict means](#what-the-verdict-means),
[what to change after a no](#what-to-change-after-a-no), [it does not turn](#it-does-not-turn), [their own controller](#their-own-controller-exam), [options](#options), [`motors` and `race`](#motors-and-race). How to tell the person: [tell.md](tell.md).

## Which file

- `robot.json` ([robot-json.md](robot-json.md)): the servos' weight is added for you. Terrain, `motors`, `limits` and other servos work best with it.
- `robot.xml` (MuJoCo) or a URDF, yours or somebody's. **The weight stays as in the file**: servos, battery and boards have to be in it. The standing pose is `--stand`, else the keyframe `home` or `stand`, else the first keyframe, else all joints at 0.
  Give every joint a name and a range that the servo can turn, 180 degrees in all for hobby servos.
- **The horns go on in the middle of each joint's range**, which need not be the pose you drew: -45 to 25 degrees means -10. `check` and `walk` say so, `check` also draws that pose. Ranges that reach equally far to both sides of your pose avoid it.
- **Only a joint with a motor is a servo.** In a MuJoCo file that is a joint with an actuator; other hinges stay free, and those tied by `<equality><joint joint1="pin" joint2="hip" polycoef="0 1 0 0 0"/>` follow, as the rods of a parallel leg do.
  In a file without any motor, as every URDF, each hinge gets a servo, except those with `<mimic>`.
- **Servos that are not legs** (head, neck, gripper): `walk` would swing them with the legs. Draw them without a joint, as a part with its weight. Then they are also missing in the program and in `parts.md`: [sketch.md](sketch.md) says where they go.
- Without `--servo` the file's own torque limits count, and a file that has none is refused. A URDF brings effort and velocity; a MuJoCo file mostly has no speed, then 20 rad/s is assumed.
- **A URDF as people publish it** mostly works as it is: see [below](#a-urdf-of-somebody).
- Read the notes that it prints, they are also in the report. Feet without grip, or motors that pull harder one way than the other, are listed as problems.

## A URDF of somebody

`check` mends a copy in memory, the file stays as it is, and prints every repair. Tell the person about those that change the robot: a shape or a range that is missing, an inertia, a weight.

- **Shapes** are found by their names, in whatever folder of the project they are; `package://`, `../` and paths of another computer do not matter. It looks in the folder of the file and in those above that are plainly the same project (up to `.git`,
  a licence, `package.xml` or a folder like `meshes`). It does not search the home folder or the downloads: a URDF that lies there needs its shapes beside it, or in a folder `meshes`. What is missing it names: copy it into the folder of the file.
  MuJoCo reads `.stl` and `.obj`. For a `.dae` it takes the `.stl` or `.obj` with the same name; if there is none, convert it and put the `.stl` beside it, or that part touches nothing. The URDF can stay as it is.
- **Weight** is what the file adds up to. A moving part without any is refused by `walk` and `exam`: ask the person for a kitchen scale, do not make one up.
- **The pose.** A URDF cannot say how its robot stands, and with all joints at 0 some lie on their knees or have legs in the air. `check` says so. Then: `--stand "*knee*=9, *shoulder*=43"`, the same for `check`, `walk` and `exam`. Degrees as the joints count
  them; the exact name counts first, then the first pattern that fits. If the joint on the other side turns the other way round, it gets the other sign. Try it with `check` until the picture is right: seen from the side, every foot below its hip.
  A wrong pose looks like weak servos. One dog with its feet behind the hips got "too weak for the standing pose", with the feet below them the same file walked in 100 of 100 worlds.
- **The front** is +x. For a file that is drawn along y the note has two lines to put into it. Do that before `--stand`, or left and right get the wrong signs.
- **The size.** If size and weight cannot belong together, the note names the factor. Ask for the real length before you change the file.
- A `.xacro` is a template: `xacro robot.urdf.xacro > robot.urdf` in ROS makes the URDF.

It is a stranger's file: itwalks only reads it, runs nothing in it, and opens no file outside its project. Its licence still counts for what you make of it.

## Servo and battery

- `--servo "20 kg cm, 11.1 rad/s, 68 g, 12 V"`: a servo that is not in the table, with its own numbers. Do not take a similar name instead: its strength and speed can be far from yours.
  For a servo that is in the table use its name alone: shops are often too kind, and with their number a robot can pass that falls with ours. If you type a number anyway, the answer names both.
- `--servo-test "300 g at 4 cm"` for `walk`: what the person's own servo lifted. It replaces the strength in our table. Ask for it before they buy the full set, cheap copies can have half of it.
- `walk robot.xml --servos servos.json`, also for `check` and `exam`: one servo per joint, with a gear if there is one: `{"FL_hip": "MG996R", "*_knee": {"name": "MG996R", "ratio": 2}}`. In a `robot.json` each link can have its own `servo`.
- `--weigh 412` for `check`, `walk` and `exam`: what the whole robot weighs on a kitchen scale, in grams, battery included. The difference to the drawing is counted in the trunk, and the verdict is about the real weight.
  Ask for it as soon as something is printed. It also serves for a plan: "what if it weighed 420?"
- `--power "2S LiPo 2200 mAh 25C, 6 V 10 A BEC"`: what feeds the servos and what sits between, in the person's words. The amps of the walk pull the volts down, and the servos get weaker and slower with them. Without it the servos get full volts, and the
  answer says so. Always give it: of 16 robots in our test two failed at a second judge. With full volts one of them still walked in 97 of 100 worlds here, with its own battery in 88.
  A battery that it cannot read stops it; that is no all-clear.

## What `walk` writes

Into `NAME-walk`, or the folder after `-o`. No command writes over a file that itwalks did not write: it stops before it computes, says which file is in the way, and names another place. What it wrote itself, it writes again.

- `robot.html`: the walk in 3D, one file. Open it for the person. **"Drive it"** lets them steer it with the arrow keys, throw a ball at it, pull it, and change weight, grip and motor strength: say so, it is what people play with.
  That part loads MuJoCo from cdn.jsdelivr.net, so it needs internet, and starts it only if both files have the SHA-256 that stands in the page; the replay and the view "Build" work without. `walk.mp4`, or `walk.gif` without `ffmpeg`: the video.
- `arduino/NAME/NAME.ino`: the walk for the board, with setup and remote control, see [sketch.md](sketch.md). If there is none, the output says why.
- `controller.py`: the same in Python with numpy, `act(t, qpos, qvel, forward=1, side=0, turn=0)`. It passes `exam` as it is. It is meant for a Raspberry Pi too; nobody has tried that yet.
- `parts.md`: shopping list without prices, with the battery that you named (for a body of your own only then, else just what the program needs), how much a servo must lift for this robot and a ten-minute test for one, which servo goes on which place, wiring in words, what to check before the first step.
- `report.md`: the exam, what to fix, steering, power (amps and minutes with the battery that you named; without one: regulator and lithium packs), weights, and how much more it can carry.
- `robot.xml`: the MuJoCo model with these servos. `gait.json`, `result.json`: all the numbers; `result.json` has `steering`, `power`, `weights`, `spare_kg`, `nearest` (the changes that would hold) and `walk_looks` (how far the trunk leans, how high each foot rises).
- `changed.json`: only after `--weigh`, `--leg` or `--feet`: the `robot.json` with these changes. Go on with this one.

A gait that walks is then taught to go back, turn and step sideways, and tested with random commands. `Steers` says what it learned, and what not.

## What the verdict means

Every gait takes the same exam. Limits and reasons: `validation/EXAM.md` in the repository.

- **DOES NOT WALK**: it falls in the ideal world; or falls by itself in more than half of 100 worlds with all faults at once (friction, weights, weak and soft servos, delay, loose gears, noise, a small nudge); or hardly moves;
  or cannot hold its own standing pose; or a servo averages more than 50% of its stall torque; or walks in fewer than 50 of the 100 worlds;
  or the battery named with `--power` burns the servos, gives up, or leaves them less than half of their strength. If body or battery alone decide it, `walk` says so in seconds and does not search.
- **WALKS, WITH PROBLEMS**: it walks, but at least one thing is wrong. For example: fewer than 90 of the 100 worlds, falls when it stops, starts or turns, fails on 6 mm bumps, a servo above 36%, cannot get up, stands only with
  fresh servos, creeps, no weight left for the battery, parts that go through each other, a robot with four or more feet that walks on its knees, a full battery above the volts that the servo may get.
- **WALKS**: none of that.

These never change the verdict, but tell the person about them:

- **Needs servos that lift at least 240 g at 4 cm on 5 V: test one first.** Pass this line on in the same breath as the verdict, before they buy a set: how strong their servos really are is the greatest unknown, and a kitchen scale answers it in five minutes.
  `parts.md` says how. It is about the weakest servo with which the verdict does not become DOES NOT WALK. With just that one it is often WALKS, WITH PROBLEMS: servos too hot after some minutes. If theirs lifts less: `--servo-test "200 g at 4 cm"`, or a stronger servo.
- **WALKS, only with good, full cells**: a poor or nearly empty set of the battery that you named leaves less than half of the strength.
- **Only if the converter gives what its label says**: a board sold as 3 A gives 1.2 to 2.7 A for long. A good one carries this walk, a cheap one switches off. The line names one that is enough.
- **Keeps its line**: how far it turns by itself in ten seconds, typically and in 8 of 10 worlds. At 24 degrees, like our dinosaur, it walks in a curve: not for the edge of a shelf.
- **With cheap copies**: 40 worlds with servos that give 45 to 60% of the strength it counts with, and "passes down to".
- **Can carry**: the extra weight that still passed. It decides which battery fits. "Nothing more" with a battery whose weight you guessed: tell them the grams you counted, and that they weigh theirs before they print.
- **Look at it**: a foot that rises less than 3 mm, or a trunk that leans 8 degrees or more while it walks. Open the page at that place and say it: such feet can catch on a carpet.
- **The speed**: expect less from a real one. The 100 worlds spread it, but that is no error bar: [how far it was off](tell.md#the-speed).
- **Not tested**: what the controller cannot be asked, for example to turn. That is not a pass.

**Gets up** starts from lying on its trunk. If it fails, somebody has to lift the robot into its pose, also after every fall. Robots with fewer than four feet are not tested: somebody has to set them up.

## What to change after a no

**The tool tries first.** If the body or its battery is the reason, `check`, `walk` and `exam` name the nearest that holds, one change of each kind: less weight, shorter legs or closer feet (in a MuJoCo or URDF file a straighter pose), a stronger servo, another supply, each with the command that tries it.
That is the sum of standing with a reserve, not a walk. On eight bodies kept for the check 14 of 14 such changes got WALKS from a quick `walk`; of 10 marked "at the edge" 3 got WALKS, 6 WALKS, WITH PROBLEMS and 1 DOES NOT WALK. So run the command before you name the change to the person.
`--leg 0.09` and `--feet 0.08` (meters) change the legs of a `robot.json` without touching the file.

One thing at a time, then `check` and `walk` again. The report lists the problems under "What to fix"; begin with the battery, then with what fails while it only stands.

| It says | Change the body |
|---|---|
| a servo too hot, sinks, cannot get up | feet closer to the servos that lift them (along the floor), shorter or straighter legs, less weight; then the next servo |
| falls in many worlds, also without the nudge | battery first (run it once without `--power`: if it walks then, the supply is too weak), then wider feet, lower trunk |
| falls on bumps, drags feet | round feet, a longer lower leg, more room between trunk and floor |
| creeps | longer legs or more travel in the joint that swings the foot forward |
| legs cut into each other | move the hips apart: no gait repairs a wrong drawing |
| walks on its knees | not the body but the pose: `--stand`, then look at the picture of `check` |
| WALKS, but fragile | `--walks 40000`, or `--seed 1` for another try |

A gait that is not sturdy gets up to two more tries by itself, the last one twice as long, so a bad body takes about four times as long as a good one: let it finish (`--once` turns this off).

**Which no is final for this body?** What fails while it stands, its weight on the servos or its battery, no search can repair: change the body. "Fragile" and "bumps" after a quick run with `--walks 2000` can still be the search: a dog of ours kept
walking in 73 of 100 worlds with 2,000 tries and in 100 with the full search, while two servos held 45% of their strength standing in both.

**When to stop.** Go on as long as a change helps: the dog in our gallery took 18 searches. Three changes in a row without gain, and it is the wish that is in the way, not the drawing. Take the closest body and let the person choose what to give up:
[tell.md](tell.md#when-no-body-passes).

## It does not turn

The verdict can be WALKS and `Steers` still says "it did not learn to turn". For a toy in a living room that is half a robot, so read this line before you hand anything over.
The legs decide it: [which legs can turn](robot-json.md#which-legs-can-turn), measured with MG90S on 26 December 2026, simulation only. With two servos per leg that both swing forward and back, as in a dog or a cat, 21 of 24 walks learned to turn, slowly and on the spot. With a joint that turns the hip or moves the foot sideways all did, faster and in a curve too.

1. The body is not drawn yet, and it has to turn well: take the legs of `robots/spider8.json`, or a third servo per leg as in `robots/dog.json`. With eight servos out to the sides it looks more like a lizard than a dog: say so.
2. It has to look like a dog, a cat or a fox: run `walk` with `--seed 1`, `--seed 2` and `--seed 3`, two or three at a time if the computer has the cores, and keep the one that turns. A quick round has to leave out `--no-steer`, or it cannot tell you.
3. Then less weight, or feet about as far apart across the way as along it.
4. Such a robot turns by letting its feet slip: on a carpet it turns more slowly than on a smooth floor. Tell the person.
5. Still no turning: say it in the first paragraph of the answer.

## Their own controller: `exam`

The file has `act(t, qpos, qvel)`, called 50 times a second. It returns joint angles in radians: a dict `{joint: angle}`, or a list in the order of the motors in the file. It may keep its own clock and its own stop.

- Extra arguments, if it has them, are used: `forward=1` (0 must mean stand still), `turn=0`, `side=0`. Without `forward` or `turn` the exam says that stopping or turning was not tested.
- `controller.py` and `gait.json` of this tool work too.
- **The page again without learning again**, after a change of colours or meshes: `exam robot.xml robot-walk/gait.json --servo MG90S --power "4 AA NiMH" -o robot-page`. With `gait.json` the page keeps "Drive it" and the steering. Joints and standing pose must be the same;
  if `walk` said that it bends the legs or stands with its feet closer, change its own `robot.xml` in the folder instead.
- The robot walks towards +x. Floor, gravity, friction and motors of the file are replaced; it lists what it replaced: pass that on. `--keep-servo` believes the torques in the file instead.
- It hides what a real robot cannot know: place, height and speed over the floor. Tilt and turning rates come with noise.
- `--json` prints all numbers: use it instead of cutting the text apart. `-o result.json` saves them, `-o FOLDER` leaves page and video. Exit code: 0 WALKS, 1 the other two, 2 bad input.
- `own_file` in the answer has the two numbers that put the same servo into their own MuJoCo file. `servo MG90S --model` has all of them with their sources: use these if you must write a simulation.

**Run it early**: as soon as something moves. One agent ran it in minute 38 of 42, and what it found could no longer change the robot.

To tune such a gait change numbers before code, one at a time: a slower step rate first (a servo has less torque the faster it turns), then shorter and lower steps, then straighter legs and less weight, stiffness last. Keep their code.
In a trot of ours two numbers, 1.0 instead of 1.5 steps a second and knees that lift higher, made 100 of 100 worlds out of 76, and 39% of the hottest servo out of 53%: [tell.md](tell.md#it-moves-and-still-does-not-walk).
Give the numbers to change, the distance before and after, and how many settings you tried: that none of those passed does not mean that none can.

## Options

- `--terrain slope:10`, `stairs:0.02`, `rough:0.015` (degrees or meters)
- `--walks 2000 --no-steer --no-video`: a quick round while the body still changes, 40 s with 8 servos on two threads. The gait is slower, the exam is the same. The last run without these three.
- `--walks 40000`: a longer search. `--seed 1`: another try. The same seed gives the same gait. `--start folder/gait.json`: continue from an earlier gait after a small change; that gait stays if the search finds none that does better in 100 new worlds. The steering is learned anew each time, so look at `Steers` again.
- `--max-load 1`: speed above all. The default 0.33 keeps servos cool and costs more than half the speed (our dog, one run each: 0.17 m/s, not 0.65). Only for somebody who wants the fastest walk in simulation: expect DOES NOT WALK, because
  the servos cook, and a robot with that verdict learns no steering. With 0.45 the dog got WALKS, WITH PROBLEMS at 0.26 m/s.
- `--board pins` or `--board pca9685`: how the servos are plugged in. `--wiring wires.json`: how they are plugged in already. Both: [sketch.md](sketch.md).
- `--imu` / `--no-imu`: whether the gait may use a motion sensor. Default: only robots with fewer than four feet.
- `--no-steer`: skip the steering. `--no-video`: no video. `--threads 2`: how many threads.

## `motors` and `race`

`motors robot.json` tries at most eight servos that people really use and that can hold the robot, and names the weakest one that WALKS in two exams. `--servos "SG90,MG90S,MG996R"` tries others, `--servos all` all of the table
(half an hour and more). That is not always the lightest or smallest: it prints weight and size, and what is wrong with the servos that almost pass. Put the chosen servo into `robot.json` and `walk` again before you hand over the sketch.

`race folder1 folder2` puts several walks side by side in one page: designs, or terrains, each walked into its own folder with `-o`.
