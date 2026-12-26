# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy>=1.26"]
# ///
"""Pup: a small dog with 8 MG90S. Print files, test piece, clash check and robot.xml from the same numbers.

    python parts.py     or     uv run parts.py     (10 s: print/, mesh/ and robot.xml, next to this file. Better copy it first)

Then:  itwalks.py check robot.xml --servo MG90S     and     itwalks.py walk robot.xml --servo MG90S --power "4 AA NiMH"
Millimetres and degrees. World: x forward, y left, z up. A leg is drawn lying down, as a servo sees it: x along the leg, z out of the shaft.
"""
import math
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent.parent / "scripts"))          # copied to another place? Put solid.py, print.md and servos.json next to this file
import solid as s  # noqa: E402

m = s.servo("MG90S")                     # after you have measured yours: s.servo("MG90S", ear=18.9, length=14.2)
HIP_X, WALL_Y = 36, 24                   # hip shafts in front of and behind the middle; outer face of the side walls, where the ears of the hip servos rest
THIGH, SHIN, FOOT = 46, 50, 6            # shaft to shaft, shaft to foot, radius of the foot
LEAN = 30                                # degrees that the thigh leans back while it stands
BACK = math.degrees(math.asin(THIGH * math.sin(math.radians(LEAN)) / SHIN))      # the shin leans forward, so that the foot is under the hip
TRAVEL = (-30, 30)                       # how far a joint may turn from there. The same both ways: the sketch takes the middle as the pose in which the horns go on
T = 4                                    # plates
GOLD, CREAM, BLUE, DARK = "#e8a33d", "#f6ead2", "#2f4b7c", "#2b2d42"


# ---- the parts, each where it is in the robot (body) or as its servo sees it (legs)
def at_hip(x, front):
    """From the frame of a servo to the left side of the body. The long end of the case points to the middle of the robot."""
    return x.turn("z", 0 if front else 180).turn("x", -90).move(HIP_X if front else -HIP_X, WALL_Y, 0)


def both(x):
    return x + x.mirror("y")


hips = both(at_hip(m.body, True) + at_hip(m.body, False))
body = s.box((-50, -WALL_Y, -10), (50, WALL_Y, 11), round=2.5) - s.box((-47.5, T - WALL_Y, -20), (47.5, WALL_Y - T, 8.5), round=1)
body = body - both(at_hip(m.pocket(up=20), True) + at_hip(m.pocket(up=20), False))
for x in (-32, 32):                      # a strap round the battery, and the plugs of the servos
    body = body - s.box((x - 1.2, -8, 5), (x + 1.2, 8, 15), round=1) - s.box((x * 1.32 - 4, -7, 5), (x * 1.32 + 4, 7, 15), round=2)
for y in (-4, 4):                        # two screws hold the head: put them in before the servos
    body = body - s.cylinder((40, y, 0), (60, y, 0), 1.1)

low, top = m.low, m.low + T              # the thigh lies on the horn of the hip servo, the knee servo stands in it
knee = m.body.move(THIGH, 0, top)
thigh = s.rod((0, 0, low), (THIGH + 3, 0, low), 9.5, 10.5) & s.box((-20, -20, low), (99, 20, top), round=.8)
thigh = thigh - m.seat() - m.pocket(up=20).move(THIGH, 0, top)

leg = s.rod((0, 0, low), (22, 5, low), 8.5, 5.5).blend(s.rod((22, 5, low), (SHIN, 0, low), 5, 4), 3).blend(s.ball((SHIN, 0, low), FOOT), 3)
shin = (leg & s.box((-20, -20, low), (99, 20, low + T + 1), round=.8)) - m.seat(12)

face = s.ball((61, 0, 24), (17, 16, 15)).blend(s.rod((68, 0, 18), (82, 0, 16), 10, 8), 8).blend(s.rod((52, 0, 0), (60, 0, 18), 10, 12), 8)
ears = both(s.rod((57, 13, 34), (54, 24, 18), 5, 7) & s.box((40, 0, 0), (60, 40, 60)))
dots = both(s.ball((74.5, 7.5, 29.5), 2.6)) + s.ball((90, 0, 19), 3.6)              # eyes and nose, for the picture; paint them
head = (face.blend(ears, 2) & s.box((50, -40, -9), (99, 40, 60))) - both(s.cylinder((40, 4, 0), (57, 4, 0), .8))


def stand(x, lean):
    """From lying to standing: the leg points down and leans back."""
    return x.turn("x", -90).turn("y", 90 + lean)


if __name__ == "__main__":
    # ---- do they meet? Over the whole travel, with the servos in their places
    still = body + hips
    travel = range(TRAVEL[0], TRAVEL[1] + 1, 5)
    hip = lambda x: s.clash(stand(thigh + knee, LEAN).move(x, WALL_Y, 0), still, travel, "y", (x, WALL_Y, 0))
    for name, hits in {"body and hip servos": s.clash(body, hips, [0]), "thigh and knee servo": s.clash(thigh, knee, [0]), "head and body": s.clash(head, still, [0]),
                       "front thigh and body": hip(HIP_X), "rear thigh and body": hip(-HIP_X),
                       "shin and thigh": s.clash(shin.turn("z", -LEAN - BACK).move(THIGH, 0, top), thigh + knee, travel, "z", (THIGH, 0, 0))}.items():
        print(f"{name:<24}{'free' if not hits else hits}")

    # ---- print files: the side that lies on the bed
    out, g = HERE / "print", {}
    m.test_piece().save(out / "TEST_FIRST.stl")
    for name, part, down in (("body_1x", body, "+z"), ("head_1x", head, "-x"), ("thigh_left_2x", thigh, "+z"), ("thigh_right_2x", thigh.mirror(), "+z"),
                             ("shin_left_2x", shin, "+z"), ("shin_right_2x", shin.mirror(), "+z")):
        g[name.split("_")[0]] = part.save(out / f"{name}.stl", down=down)["grams"]

    # ---- robot.xml: the same parts, their weights, and simple shapes that touch the floor and each other: a front leg can reach the rear one
    look = s.Look(HERE / "mesh")
    f = lambda *v: " ".join(f"{x / 1000:.5f}" for x in v)
    solid_box = lambda at, size, grams, color: f'<geom type="box" pos="{f(*at)}" size="{f(*(x / 2 for x in size))}" mass="{grams / 1000}" rgba="{color}" contype="0" conaffinity="0" group="2"/>'
    a, b = math.radians(LEAN), math.radians(BACK)
    knee_x, knee_z = -THIGH * math.sin(a), -THIGH * math.cos(a)
    xml, motors = [look.geom("body", body, g["body"], GOLD), look.geom("head", head, g["head"], GOLD), look.geom("dots", dots, .1, DARK), look.geom("hips", hips, 4 * m.grams, BLUE),
                   solid_box((0, 0, 19), (58, 62, 15), 125, ".25 .27 .3 1"),                                                   # 4 AA cells in a flat holder
                   solid_box((41, 0, 15), (17, 44, 8), 30, ".1 .45 .35 1"),                                                    # Arduino Nano, plugs and wires
                   f'<geom type="box" group="3" pos="0 0 0" size="{f(50, WALL_Y, 11)}" mass="0"/>'], []
    for leg_name, x, side in (("FL", HIP_X, 1), ("FR", HIP_X, -1), ("RL", -HIP_X, 1), ("RR", -HIP_X, -1)):
        lr = "left" if side > 0 else "right"
        turned = lambda part, lean: stand(part, lean) if side > 0 else stand(part, lean).mirror()
        foot_y = side * (low + T / 2)
        xml.append(f'''<body name="{leg_name}_thigh" pos="{f(x, side * WALL_Y, 0)}"><joint name="{leg_name}_hip" axis="0 1 0" range="{TRAVEL[0]} {TRAVEL[1]}"/>
  {look.geom("thigh_" + lr, turned(thigh, LEAN), g["thigh"] + 1, CREAM)}
  {look.geom("knee_" + lr, turned(knee, LEAN), m.grams, BLUE)}
  <geom type="capsule" group="3" fromto="0 {f(side * low)} 0 {f(knee_x, side * low, knee_z)}" size=".006" mass="0"/>
  <body name="{leg_name}_shin" pos="{f(knee_x, side * top, knee_z)}"><joint name="{leg_name}_knee" axis="0 1 0" range="{TRAVEL[0]} {TRAVEL[1]}"/>
    {look.geom("shin_" + lr, turned(shin, -BACK), g["shin"] + 1, GOLD)}
    <geom type="capsule" group="3" fromto="0 {f(foot_y)} 0 {f(SHIN * math.sin(b), foot_y, -SHIN * math.cos(b))}" size=".005" mass="0"/>
    <geom type="sphere" group="3" pos="{f(SHIN * math.sin(b), foot_y, -SHIN * math.cos(b))}" size="{f(FOOT)}" mass="0"/>
  </body></body>''')
        motors += [f'<position name="{leg_name}_{j}" joint="{leg_name}_{j}" kp="1"/>' for j in ("hip", "knee")]
    line = "\n"
    (HERE / "robot.xml").write_text(f'''<mujoco model="pup"><compiler angle="degree"/>
<asset>{look.assets}</asset>
<worldbody><light pos="0 0 2"/><geom type="plane" size="2 2 .1"/>
<body name="body" pos="0 0 {f(FOOT + SHIN * math.cos(b) - knee_z)}"><freejoint/>
{line.join(xml)}
</body></worldbody>
<actuator>{"".join(motors)}</actuator></mujoco>
''', encoding="utf-8")
    print(f"printed parts {g['body'] + g['head'] + 4 * g['thigh'] + 4 * g['shin']:.0f} g; robot.xml written")
