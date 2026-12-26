# Print files: servo sizes, clearances, a test piece

You draw the parts. No CAD program here? **Do not write a geometry kernel of your own**: `scripts/solid.py` has solids, servo pockets, horn seats, closed STL files, weights, clashes and pictures, and needs only numpy.
For wood or craft sticks give a drawing instead: every length, every hole, and where each servo sits.
For a laser cutter there is no ready example: `prism(points, lo, hi)` makes a plate from an outline, and you write the same points, in mm, into an SVG. Cut a test piece first, because the beam burns away a little. It cannot sink a bed for the horn:
lay the limb flat on it, its inner face at `m.top` instead of `m.low`, with the holes that `m.seat()` makes: for the round metal horn of a large servo one of 8.4 for the middle screw and four of 3.6 on a circle of 14, for a plastic arm one of 5.5 and three of 1.2, at 7, 9.5 and 12 from the shaft.

Contents: [servo sizes](#servo-sizes-in-mm), [drawing](#drawing), [the same parts in robot.xml](#the-same-parts-in-robotxml), [do the parts meet?](#do-the-parts-meet), [the test piece](#the-test-piece-before-anything-else), [another skill draws](#another-skill-draws)

```python
import sys; sys.path.insert(0, "/path/to/skills/itwalks/scripts")
import solid as s
m = s.servo("MG90S")                                          # reads the table below. Yours differs? s.servo("MG90S", ear=18.9)
plate = s.box((-24, -10, -4), (13, 10, 0), round=1) - m.pocket()
plate.save("print/plate.stl", down="-z")                      # prints size, grams, open edges, loose pieces, what hangs over, what is not flat below
m.test_piece().save("print/TEST_FIRST.stl")
s.picture("look.png", plate, m.body, m.horn())                # then look at it. A whole robot: `check robot.xml` draws four views in a second, this needs some 20 s for one
# run: python parts.py       or: uv run --with numpy==2.4.6 parts.py
```

**Copy from [examples/pup/parts.py](../examples/pup/parts.py)**: a dog with 8 MG90S in under 120 lines, print files, clash check and `robot.xml` from the same numbers; in the simulation it walks and turns slowly (6 to 32 degrees a second in four runs), but cannot step sideways: [which legs can turn](robot-json.md#which-legs-can-turn).
Hand `parts.py` over with the STL files, so that the person can type in what they measured. Put `solid.py`, `servos.json` and this page next to it: then it needs no path, and yours does not go out with it.

| | |
|---|---|
| Solids | `box(a, b, round=)`, `cylinder(a, b, r)`, `rod(a, b, r, r2)` with round ends, `ball(at, r)` or an egg with three radii, `prism(points, lo, hi, axis)`, `ngon(6, 6.1)` for a nut |
| Mix | `a + b`, `a - b`, `a & b`, `a.blend(b, 4)` for a soft joint, `a.grow(.3)` for play, `a.hollow(1.6)`, `.move(x, y, z)`, `.turn("z", 30)`, `.mirror("y")` |
| A servo | shaft = z axis, ears rest on z = 0, long end to -x. `m.body`, `m.horn()`, `m.pocket()`, `m.cable()`, `m.seat()` for a limb whose inner face is at z = `m.low`, `m.test_piece()` |
| Check | `s.clash(moving, still, range(-40, 31, 5), axis, at)` gives `[]` when nothing meets, `s.shared(a, b)` in mm3, `part.grams()`, `part.mesh().cuts(start, way)` measures a hole on the mesh |

**Nobody has printed from the numbers on this page yet.** Say that, and let the person print the test piece first.

## Servo sizes, in mm

Heights are measured from the underside of the case. `shaft from end`: from the middle of the shaft to the nearer short side of the case. `holes`: distance along the case x across it.

| Servo | case L x W x H | ears: underside | thick | long over both | holes | hole wide | shaft from end | shaft tip |
|---|---|---|---|---|---|---|---|---|
| MG996R, MG995 | 40.9 x 20 x 37 d | 26.8 d | 2.7 s | 54 d | 49.5 x 10 ~ | 4.4 s | 10.1 s | 42.7 d |
| DS3225, DS3235, DS3218 ~, DS3225SG ~ | 40 x 20 x 40.4 d | 27.7 d | 3 s | 54.5 d | 49.5 x 10 d | 4.4 s | 10.2 s | 45.5 ~ |
| LD-27MG | 40 x 20 x 40.5 ~ | 27.7 ~ | 3.2 ~ | 54.4 ~ | 49.5 x 10 ~ | 4.4 ~ | 9.8 ~ | 45.5 ~ |
| PDI-6221MG | 40.5 x 20.2 x 38 d | 27 e | 2.7 e | 54 e | 49.5 x 10 e | 4.4 e | 10.1 e | 43.5 e |
| S3003 | 39.9 x 20.1 x 36.1 L | 26.6 L | 2.5 L | 55.1 L | 48.5 x 10 L | 4 L | 9.9 L | 41.4 L |
| MG90S | 22.8 x 12.4 x 28.4 d | 18.5 d | 2.4 ~ | 32.1 d | 28.2, one per ear ~ | 2 ~ | 6 ~ | 32.5 d |
| SG90 | 22.7 x 12.2 x 27 d | 17 d | 2.4 s | 32.3 d | 28.2, one per ear s | 2 s | 6 s | 30.3 d |
| MG92B | 22.6 x 12 x 31 d | 22.8 d | 2.4 ~ | 31.5 d | 28.2, one per ear ~ | 2 ~ | 6 ~ | 35 d |

Where each number comes from: `d` a number on the maker's drawing or list. `s` measured off a drawing, with its own numbers as the ruler. `~` from the drawing of a similar servo. `L` from somebody's CAD library. `e` our estimate.
Behind a name `~` means: listed with the same case, its own drawing was not opened.

Copies differ. A builder measured 28.7 instead of 26.8 under the ears of his MG996R, two shops draw the SG90 with 15.6 and 16 instead of 17, and hole distances from 27.1 to 29 exist for the small ones.
So make slots or play in that direction, and ask for calipers. Another servo: its maker's drawing; no drawing, no print files, only a drawing with "measure yours" on it.

| Horn | length from the shaft | wide at the shaft | wide at the tip | thick | outer face above the shaft tip | hub wide |
|---|---|---|---|---|---|---|
| plastic arm | 15 e | 7 e | 4 e | 1.8 e | 0.3 e | 7 e |
| round metal | 10 d | 20 d | 14, circle of the four M3 threads d | 2.5 d | 1.3 e | 9 e |

Large servos take the round metal horn with 25 teeth. It is not in the bag: put it on the shopping list, one per servo. Small servos use the plastic arm from the bag; its numbers are estimates from photos: measure yours.

## Drawing

- **Draw every servo in the middle of its travel**, the pose in which the horns go on. With 25 teeth a horn fits only every 14 degrees; the setup of the sketch trims the rest.
- Gap between the print and what goes into it: 0.3 on every side. An M3 screw gets a hole of 3.6, its nut a bed of 6.1 across the flats, a small screw from the servo bag 1.6.
- The side that lies on the bed: cut it flat last, after `blend()`, which swells a flat face by up to a quarter of its k.
- What `save` prints is a to-do list. `0 mm2 on the bed`: another `down`, or cut a flat side. `LOOSE PIECES`: a cut left a crumb, move the cut. `hang over`: that part needs supports, tell the person which ones do.
- Two colors: cut one solid in two, `head & lower` and `head - lower`. That gives two files, two colors in `robot.xml`, and one line of glue.
- Plates 3.5 to 4 thick for small servos, 5 for large ones, no wall under 0.8.
- The cable leaves at the short side next to the shaft, low on the case. `pocket()` has a notch so that it can pass a plate; where a wall stands there, take `m.cable()` away too.
- **Can it be put together?** A horn goes on from above: the limb needs 4 mm of free way along the shaft. A limb held on both sides of the servo cannot get there: screw its second arm on afterwards.
- A straight way for the screwdriver to the middle screw of every horn, with the servo in its place. A head or tail screwed on from inside the body needs a hole for the screwdriver in the opposite wall, or a glued joint.
- Feet: round, with rubber or TPU. The simulation counts on that grip.
- `H` of the small servos includes the gear tower; the box ends about 5 lower (our estimate).
- Weight: small parts are nearly all wall, 0.8 to 1.2 g per cm3 of volume, not the 0.4 of a filled block. `grams()` counts 0.9 mm of solid PLA skin and 15% infill; for four walls `grams(skin=1.8)`.
  Nobody has put a print on a scale to check it.

## The same parts in robot.xml

So that the simulated robot weighs what the printed one weighs, and the 3D page and the video show it. `look = s.Look("mesh")` writes coarse meshes; `look.geom("thigh", part, grams, "#e8a33d")` gives the `<geom>`, `look.assets` the `<asset>` lines.

- What one sees: meshes with `group="2" contype="0" conaffinity="0"`, with the weight, servos and battery too.
- What touches: simple shapes with `group="3"` and `mass="0"`, a sphere for every foot and a capsule for every thigh and shin. Meshes touch nothing, so without the capsules two legs walk through each other and nobody notices. The page hides group 3 as soon as there is a mesh in group 2. In another group your boxes stand in front of the drawing.

## Do the parts meet?

1. `s.clash` for every joint over its whole travel, with the servos in their places: limb against body, limb against the next limb, front leg against rear leg. Then give the joints in `robot.xml` only the range that is free, and the same both ways from the pose you drew: the sketch takes the middle of the range as the pose in which the horns go on.
2. See it find something once: turn the hip too far on purpose, until the thigh hits the body. A check that always says "free" may be looking at nothing. (A shin beside its thigh, as in pup, never meets it.)
3. `itwalks.py check robot.xml --servo MG90S`, and look at the picture. Its own search for legs inside each other sees boxes, capsules and balls, no meshes. One agent found its legs 23 mm inside each other after two searches for a gait: look before you run `walk`.

## The test piece, before anything else

One pocket with the two ears and one seat for the horn, as in the real part, nothing around it. It is right when

- the servo slides in by hand and does not rattle,
- its screws meet the holes of the ears, and the horn lies flat in its seat,
- the horn turns the whole way without touching.

Too tight or loose: change the gap by 0.1 and print it again. Then one leg, on one tested servo. Then the rest.

## Another skill draws

If a CAD skill is installed, let it make the parts; itwalks takes over where it ends:

1. Ask it for one solid per part, the servo as a part of its own, and joints with axis, range, effort (N m) and velocity (rad/s) from `itwalks.py servo MG90S --model`.
2. Every part needs a material or a mass, servos, battery and boards too. Without them the file has no weights and the simulation is worth nothing.
3. Export the **URDF**, with meshes by relative path. It carries effort and speed; a MuJoCo export mostly lacks the speed.
4. `itwalks.py check robot.urdf`: compare its weight with your own sum. Then `itwalks.py walk robot.urdf --servo MG90S --power "4 AA NiMH"`.
5. If the body has to change, change it in the CAD model, export and `check` again, so that print files and walk stay the same robot.

## Sources

MG996R: [maker](https://towerpro.com.tw/product/mg996r/), [drawing](https://people.ece.cornell.edu/land/courses/ece4760/FinalProjects/f2017/kmv48_rp625/kmv48_rp625/kmv48_rp625/MG996RTowerPro.pdf), [a builder's own](https://github.com/RobinRietdijk/hexapod/blob/main/cad/leg/README.md).
MG995: [maker](https://towerpro.com.tw/product/mg995-robot-servo-180-rotation/). DS3225, also for DS3218 and DS3225SG: [drawing](https://cdn.shopify.com/s/files/1/0331/9994/7908/files/DS3225datasheet.pdf).
DS3235: [drawing](https://hajim.rochester.edu/me/sites/kelley/me240/DS3235-270_datasheet.pdf). LD-27MG, and the shaft tip of the DS servos: [drawing of a HTS-30HS](https://engineering.purdue.edu/477grp4/Files/refs/motors.pdf).
PDI-6221MG: [listing, case only](https://hobbyking.com/en_us/jx-pdi-6221mg-metal-gear-high-torque-digital-servo-20-32kg-0-16sec-62g.html).
S3003: [OpenSCAD library](https://raw.githubusercontent.com/openscad/MCAD/master/servos.scad). MG90S: [maker](https://towerpro.com.tw/product/mg90s-3/). SG90: [maker](https://towerpro.com.tw/product/sg90-analog/),
[drawing](https://static.rapidonline.com/pdf/37-1330t.pdf), [another](https://www.kjell.com/globalassets/mediaassets/701916_87897_datasheet_en.pdf). MG92B: [maker](https://towerpro.com.tw/product/mg92b/).
Horn: [FIT0037](https://core-electronics.com.au/attachments/localcontent/FIT0037Dimension_79188c73844.jpg), [plate and hub](https://evelta.com/25t-round-servo-disc-horn-20-mm-for-robot-car-robotic-arm-and-rc-boat/). Opened on 25 December 2026.
