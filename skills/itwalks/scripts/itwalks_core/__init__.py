"""The parts of itwalks. ../itwalks.py is the command that calls them. Each one says at its top what it does and what it does not do.
A part uses only parts that stand above it in this list, so it can be read from the top.

No part opens a network connection. The page of a walk loads MuJoCo from the web when somebody presses "Drive it" in it.
Three run something else: controllers.py the controller.py that somebody names, sketch.py the one that itwalks wrote, to compare it with the program for the board,
and pictures.py starts ffmpeg, if there is one.
The commands, exports.py, sketch.py, page.py and pictures.py write files. files.py says which ones they may write over.

What all of them use
basics.py          What every other part may use: the two errors that are said without a traceback, numbers and weights as text, and names out of strange files made harmless.
rules.py           The numbers that several parts go by: the control step, when a servo counts as hot or as off, and the exam.
files.py           Files: what lies beside itwalks.py (the page, phone.h, robots/, references/), and what the commands may write over.

Servos and batteries
servo_table.py     The servo table, as data.
battery_table.py   What batteries, regulators and wires really give, as data.
servos.py          Servos: find one by any spelling, by its strength or by a test of your own, and say what it moves, how many amps it takes and what other volts change.
supply.py          Understands what somebody says about their battery ("2S LiPo 2200 mAh, 5 A buck") and puts our numbers to it, from battery_table.py.
battery.py         Battery and servos together: volts and amps have to fit, then it says how much strength is left, for how long, and what is dangerous.

The robot
robot_json.py      robot.json, our own way to describe a robot: checks it and builds the MuJoCo model from it.
body.py            Changes the body of a robot.json: longer legs, feet further out, more pairs of legs, another weight.
urdf.py            Reads a URDF as people publish it: finds its shape files, makes heavy ones coarser, and mends what MuJoCo would refuse.
pose.py            How a robot stands, by its geometry alone: on its feet or on its knees, along x or sideways, and where its lowest point is.
foreign.py         A robot file that somebody else drew, .xml or .urdf: takes out what is not the robot, puts the asked servos in, and says when its weight cannot be right.
ground.py          The ground under the robot: flat, slope, stairs or rough, how hard it is, and light and sky for pictures.
wiring.py          Which servo is plugged in where: pins of the boards, the key `wiring` of a robot that is put together already, and how servo angles belong to joint angles.
robot.py           One robot, whatever it came from: the compiled model, its standing pose, its joints with their servos, and its weight.
load.py            Opens the robot that somebody named: a file, or one that comes along (`crab`, `dog8`), with the servo, weight and legs they asked for.

How it walks
gait.py            The gait: a sine per joint and what the motion sensor adds, in few numbers, and the first guesses of the search.
simulation.py      Runs many copies of a robot at once in MuJoCo, with weak motors, loose gears, other floors and delay, and measures how they walk.
controllers.py     Whose walk is examined: a gait of this tool (`Own`), or a controller.py that somebody wrote (`Outside`).

Whether that is good
verdict.py         What the numbers of the exam mean: WALKS, WALKS, WITH PROBLEMS or DOES NOT WALK, why, and what to change.
exam.py            Examines a walk: changed worlds, standing, getting up, weak copies of the servos, the battery, load, bumps.
limits.py          How heavy a robot may be on its servos, and which servos are worth a try.
nearest.py         When the answer is no, the nearest yes: what to change, one thing at a time, until the body stands with something left for the walk, or until the battery is enough.
fault_finder.py    It is built, and it misbehaves: possible causes for a symptom, the most likely first, each with a safe test, and the one question that would help most.

Learning
learn.py           The search for a gait: tries thousands, keeps the best, in worse and worse worlds.
steering.py        Teaches a robot that walks to turn, go back and step sideways, and finds how hard it may do each.

What a walk leaves
exports.py         What a walk leaves for MuJoCo: robot.xml with its shapes, and controller.py, which plays the gait without itwalks.
board_code.py      The Arduino code as text with gaps: the program of a robot, that of one servo on the table, the drivers for each kind of servo, sensor, button and phone.
sketch.py          Writes the program for the board out of the pieces in board_code.py, and plays it back against controller.py before anybody gets it.
papers.py          The two papers of a walk: report.md, how it did, and parts.md, what to buy, how to wire it and how to test a servo.
pictures.py        Pictures and films of a robot.
page.py            robot.html: puts a walk, its exam and the model into viewer.html, which lies beside itwalks.py.

The commands
cmd_walk.py        The commands `check`, `walk` and `sketch`: they ask the other parts in order, write the files and say what came out.
cmd_exam.py        The commands `exam`, `motors` and `race`: they ask the other parts in order, write the files and say what came out.
cmd_servo.py       The command `servo`: what the table knows about one servo, its numbers for a simulation (--model), and the program to test one (--test-sketch).
cmd_limits.py      The command `limits`: puts the question of the command line together, and says the answer of limits.py in plain sentences or as JSON.
cmd_diagnose.py    The command `diagnose`: understands how somebody says what is wrong, asks fault_finder.py, and says the answer in plain sentences or as JSON.
"""
