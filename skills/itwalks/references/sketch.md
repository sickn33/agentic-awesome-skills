# The program for the board: setup and driving

Read this before you hand over `arduino/NAME/NAME.ino`, or when somebody asks how to set it up or drive the robot. `walk` writes the sketch; its top lists what this robot can do.
`sketch robot.json folder/gait.json` writes it again in a second, without a new search: for other pins, another `--board`, `--phone` or `--button`. It takes `--servo`, `--stand` and `--power` as `walk` does.

**Say this with it:** the sketch has only been compiled on a computer and run against simulated servo pulses and commands, never on a real board. On the first run hold the robot in the air, and go through the setup (`c`) first.
Fingers away: a servo that gets its first pulse jumps to it at full speed, wherever it stood. No program can prevent that.

A new robot moves nothing until asked. Letters go over the serial port: Serial Monitor at 9600 baud, a Bluetooth module such as an HC-05 (unplug it while you upload), or the page of an ESP32 (`--phone`, below).

## How the servos are plugged in: `--board`

`walk` prints which of the two it took. Change it with `walk robot.xml --servo MG90S --board pca9685`, and look at the list `PINS` in the sketch: joint 0 first, `p` in the setup shows them.

| | When | Boards |
|---|---|---|
| `--board pins` | servos straight on the pins; taken by itself for up to 8 PWM servos | Uno and Nano up to 12 servos, ESP32 up to 13, Raspberry Pi Pico up to 16, Mega up to 24 |
| `--board pca9685` | servos on PCA9685 boards, 16 each; taken by itself for more than 8 | the same, over two wires |

- **The board never feeds the servos.** Their plus wire goes to the servo supply, and the minus of the supply and of the board are joined. That holds for both ways.
- Uno and Nano: the Servo library takes timer 1, so no `analogWrite` on pins 9 and 10.
- Bus servos (Feetech, DYNAMIXEL) sit on their own bus with an adapter; `--board` does not matter for them.

## A robot that is wired already: `wiring`

The program expects servos on its own pins and horns that go on in the setup. On a finished robot that can break something: on a Petoi Bittle the front legs would jump 85 degrees. So ask for its pins and its old program, and write both into `robot.json`:

```json
"wiring": {"board": "Nano", "pulse": 1472, "joints": {
  "fore0_L": {"pin": 2, "direction": 1},
  "fore0_R": {"pin": 4, "direction": -1, "pulse": 1610, "at": 20}, "...": "every joint"}}
```

For a URDF or MuJoCo file the same goes into a file of its own: `--wiring wires.json`, for `check`, `walk`, `exam` and `sketch`. What is the same for all joints can stand once, beside `joints`.

| Key | |
|---|---|
| `pin`, `channel` or `id` | a pin of the board; a channel of a PCA9685 (16 is channel 0 of a second one, at 0x41); the id of a bus servo |
| `board` | with pins: Uno, Nano, Pro Mini, Mega, ESP32 or Pico |
| `pulse` | what the servo gets when the joint stands at `at`, in microseconds. `Servo.write(a)` of the Arduino library is 544 + 10.31 x a: 90 is 1472. For a bus servo write `angle` instead: what it shows there, 180 is its middle |
| `at` | that angle of the joint, in degrees of the robot file. Without it: the standing pose as drawn. `"middle"`: the middle of `range` |
| `direction` | 1: a longer pulse turns the joint the positive way round its `axis` (the twin of `mirror`: as in a mirror). Else -1. Not known? Leave it out, then `t` and `f` find it in the setup |
| `trim` | degrees of the servo, added to that |
| `travel` | how many degrees the servo turns from 500 to 2500 us: 180 if you say nothing, 270 for many large ones. Other pulses: `[120, 900, 2100]` |

The setup then goes to the pose at `at`, and `check` draws it: does theirs look like that? Whatever is missing or cannot be is refused in a sentence: ask the person, do not fill it in. A walk that leaves the pulses of a servo gets no program.
Two examples: [Otto and a spider](https://github.com/abdumutalipabay0/itwalks/tree/main/examples). A robot that keeps its own program: `"wiring": "why"`, a text, and no sketch is written.

## One servo, before anything is designed

`servo MG90S --test-sketch` writes a small program for the servo in the drawer, a stick and a bottle of water, and says how to weigh. It lifts slowly, holds, comes back, repeats. Copies of the MG90S lifted from 0.5 to 1.7 kg cm, so do this first.
What came out goes behind `--servo-test`. `--board pca9685` if the servo plugs into such a board. Nobody has run it on a real board yet.

## When there is no sketch

The output says why. The usual reasons:

- The gait leaves the 180 degrees of a hobby servo: narrow `range` in the robot file, or draw the leg so that the middle of its travel is the middle of the servo.
- Played back on the computer, the sketch differs from `controller.py` by more than 1 degree in the median or 4 at worst. Then no file is written, on purpose: report it, do not repair the numbers by hand.
- A few bus servos have no driver (`itwalks.py servo STS3215` says so if it is one of them), and a robot file that keeps its own motors has no hobby servos at all.
- A gait of their own, from `exam`: you write the program. Take the setup below as a model, and compare its angles with `controller.py` over one full round before you hand it over.

`controller.py` needs only numpy: it is the way for a Raspberry Pi with a servo board. Nobody has tried it there yet.

## Setup, robot in the air

`c` puts all joints to their middle, one servo after another, each at full speed. The middle is the middle of the joint's range, not always the pose of the drawing. Screw the horns on so that it looks like the view "Build" in `robot.html`. Then:

| Letter | Does |
|---|---|
| a number, or `n` | chooses a servo, or the next one |
| `+` `-` | trims it by half a degree |
| `t` | moves it and says which way it should go |
| `f` | reverses it |
| `p` | lists all |
| `S` | saves for good; on boards that cannot remember it prints a line to paste into the sketch |
| `R` | forgets; with `wiring`: back to the numbers of the file |
| `x` | leaves the setup |
| `k` | with a PCA9685: measures its clock |

## Driving

Once a setup is saved the robot gets up by itself when it gets power: the servos go on one by one, 0.2 s apart, with the legs folded, then it stands up slowly and waits. That takes 1 to 7 s, the top of the sketch says how long. `o` works meanwhile.
All servos at once is where cheap supplies break down. The board still restarts? A smaller `SLOW` in the sketch helps a little; the cause is the supply: [diagnose.md](diagnose.md).

| Letter | Does |
|---|---|
| `w` `s` | forward, back |
| `a` `d` | turn left, right |
| `q` `e` | step left, right |
| `wa` | letters sent together add up: a curve to the left |
| `x` | stop |
| `o` | servos off |
| `g` | get up |

It stops 5 s after the last letter, and on a low battery if that is wired (`parts.md` says how; the limit in the sketch is that of the battery named with `--power`). It lets go after a fall if it has a motion sensor. If a power dip left servos limp: `o`, then `g`.

## From the phone: `--phone`, and with a button: `--button PIN`

**Say this with it:** the page has been tried with Chrome at the size of a phone, against a computer that stood in for the board. No real ESP32 and no real phone has run it yet.

`walk robot.xml --servo MG90S --phone` writes the program for an ESP32 (the usual DevKit with a WROOM-32; SDA is pin 21, SCL pin 22). It opens its own WiFi; `walk` prints its name, and in which line of the program its password stands. Hand over the whole
folder `arduino/NAME`: `phone.h` belongs to the sketch.

1. Join the WiFi with the phone. "No internet" is right: stay connected. If the page does not open, switch off mobile data.
2. Open `http://192.168.4.1`: STOP, hold to walk, turn or step sideways, stand up, servos off, the setup, the battery volts (only with `BATTERY_PIN`, a pin from 32 to 39), the words of the sketch.

- It walks while a finger holds a button. Let go, and it stops; if the phone is gone, it stops after about 2 s and waits for a new press. STOP works from every phone in the WiFi and cancels everything that waits, except "Servos off". While it gets up it obeys only "Servos off"; during a test move, about a second, it hears nothing.
- The password is random, a new one for each robot, and stays the same when you run `walk` again into the same folder. Take it out before the sketch is published.
- WiFi pulls up to half an ampere for moments: the board needs a regulator of its own.
- `#define PHONE 0` at the top switches it off. An Uno, Nano, Mega or Pico cannot do this: there an HC-05.

`--button PIN`: a push button between that pin and ground, for a toy without a computer. `--button 4` suits an ESP32, `--button A1` an Uno or Nano; there pin 4 moves a joint when the servos plug into the board. A press, and it walks for 10 seconds (`BUTTON_WALK`); a press while it walks, and it stops. After a fall: set it up, press, and it stands. It works only after the setup was saved once. `walk` says on which boards the pin is taken; there the program stops with an error when you compile it.

## Which board and servo

- **Extra servos** (head, gripper): the sketch does not move them. They fit on free channels or pins, with a few lines of their own. Count their weight in the body and their amps in the regulator.
- **Camera**: an Uno has neither the memory nor the speed for pictures, and an HC-05 or HC-06 is far too slow for video. Take an ESP32-CAM or a Raspberry Pi with a supply of its own; it need not talk to the sketch.
- DYNAMIXEL needs an OpenRB-150; an Uno or Mega with a DYNAMIXEL Shield does not work with this sketch.
- The sketch is written for the servo in `robot.json` or after `--servo`. Another servo: `walk` again with it.
