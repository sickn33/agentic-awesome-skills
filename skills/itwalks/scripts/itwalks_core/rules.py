"""The numbers that several parts go by: the control step, when a servo counts as hot or as off, and the exam. Every number of the exam has its reason in validation/EXAM.md.
Nothing is computed here. A number that only one part needs stands at the top of that part."""
from __future__ import annotations

import mujoco

CTRL_DT = 0.02              # the controller runs at 50 Hz, like a hobby servo
SIGNALS = ["roll", "pitch", "heading", "roll_rate", "pitch_rate", "yaw_rate"]
WAVES = ("off", "sin", "cos", "sin2", "cos2")
G = mujoco.mjtGeom
HOT = 0.33                  # a servo that averages more than about a third of its stall torque overheats
OFF = .5                                        # below this share of its strength a servo counts as off, because the chip inside stops: see with_supply
# The exam. Every number has its reason in validation/EXAM.md of the repository; the search never sees these worlds.
EXAM = dict(worlds=100, seconds=10.0, friction=(.5, 1.2), mass=.2, strength=(.7, 1.0), stiff=(5, 10), delay=3, noise=.01, tilt=.03,
            nudge=.2, nudge_time=(4.0, 7.0), nudge_lasts=.1,                 # m/s, s, s
            clean=.9, half=.5,                                               # share of worlds: below `clean` a problem, below `half` it does not walk
            warm=.36, hot=.50,                                               # average torque / stall torque: above `warm` a problem, above `hot` it does not walk
            slow=(.02, .1), still=(.01, .05),                                # m/s and body lengths/s: a problem, does not walk
            few=40, copies=(.45, .60), ladder=(.9, .8, .7, .6, .5, .4, .3), ladder_worlds=20,
            bump=.006, loads=(.1, .2, .3, .4, .5, .75, 1.0), load_worlds=16, load_check=48,
            no_grip=.1, grip=1.0, slippery=.3, grippy=1.2, weak=.7, stand_worlds=16, held=.75, risen=.85, level=.9,
            sunk=.003,                                                       # m that overlapping parts may sink deeper than drawn
            knee=.5, kneel=.1,                                               # how far down its last part a leg has to touch the floor, else it is on its knee; and how much of the time it may be
            clash=.003,                                                      # m that parts of different legs, or a leg and the trunk, may be drawn into each other
            low=.003, lean=8.0,                                              # m, degrees: a foot that rises less and a trunk that leans more are named, never judged
            turns=2.0,                                                       # deg/s: who takes `turn` and turns less does not turn
            warmed=.77)                                                      # share of its strength that a servo keeps when its copper is at 100 C. On the bench it is cold
PRINTED = 600.0             # kg/m3: a 3D-printed part, walls and infill, not solid plastic
