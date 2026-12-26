"""Writes the program for the board out of the pieces in board_code.py, and plays it back against controller.py before anybody gets it.
It compiles nothing and speaks to no board."""
from __future__ import annotations

import html
import json
import math
import re
import secrets
import types
import zlib
from pathlib import Path

import numpy as np

from .basics import Problem, few, harmless
from .battery import cells_for, divider, named_supply
from .board_code import ARROWS, BUTTON, DRIVERS, IMU_CODE, SKETCH, TEST_SKETCH
from .exam import fold
from .exports import controller
from .files import beside
from .gait import steers
from .rules import CTRL_DT, WAVES
from .servos import bus_of, ratios
from .wiring import BUSY, PINS, board_for, boards_of, button_pin, either, joint_ways, middles, not_reached, pins_of, spare_analog

START = dict(pause=.2, slow=.7)     # of the sketch: SERVO_PAUSE in s, SLOW in rad/s
JUMP = dict(pwm="A servo that gets its first pulse jumps to it at full speed, wherever it stood before. No program can prevent that: keep your fingers away",
            bus="A servo that is switched on goes to its place at full speed, wherever it stood before: keep your fingers away")


def driver_fields(robot, kind, us):
    """What the templates in `DRIVERS` leave open: which plug is whose, and which pulse is which angle. Without `wiring`: joint after joint, and 180 degrees from 500 to 2500 us. us: the shortest pulse."""
    W, dynamixel = robot.wiring, kind == "dynamixel"
    f = dict(list="", ch="i", id="i + 1", next="holding + 1", nth="i", center="180" if dynamixel else "2048", rest="1500", rest_low="1200", rest_high="1800",
             us="constrain(1500 + angle(i, rad[i]) * US_PER_RAD, PULSE_MIN, PULSE_MAX)",
             ids="First use DYNAMIXEL Wizard to give the servos the ids 1, 2, 3... in the order of the joints below, and 1000000 baud." if dynamixel else
                 "First give the servos the ids 1, 2, 3... one at a time, in the order of the joints below.",
             scale=f"""const float US_PER_RAD = 636.6;   // 500-2500 us over 180 degrees. A 270 degree servo: 424.4. Test (t) and measure the angle
const int PULSE_MIN = {us}, PULSE_MAX = {3000 - us};   // us. If a servo hums at the end of its way, bring these closer to 1500
""")
    if not W:
        return f
    row = lambda a: ", ".join(str(int(round(float(v)))) for v in a)
    if W["how"] == "channel":
        f.update(ch="CHANNEL[i]", list=f"const byte CHANNEL[] = {{{row(W['place'])}}};       // of joint 0, 1, 2...{' 16 is channel 0 of the second servo board' * (max(W['place']) > 15)}\n")
    if W["how"] == "id":
        steps, zeros = ("degrees * 10", W["zero"] * 10) if dynamixel else ("4096 for a turn", W["zero"] * 4096 / 360)
        f.update(id="ID[i]", next="ID[holding]", nth="ID[i - 1]", ids="The ids are those of `wiring`, see ID below." + " The servos have to talk at 1000000 baud." * dynamixel,
                 list=f"const byte ID[] = {{{row(W['place'])}}};       // of joint 0, 1, 2...\n")
        if (W["zero"] != 180).any():
            f["list"] += f"const uint16_t CENTER_[N] PROGMEM = {{{row(zeros)}}};      // where each servo stands in the pose of the setup, {steps}\n"
            f["center"] = "pgm_read_word(&CENTER_[i])" + " * 0.1f" * dynamixel
        return f
    lo, hi = (int(a[0]) if (a == a[0]).all() else None for a in (W["least"], W["most"]))
    if (W["zero"] == 1500).all() and (W["per"] == W["per"][0]).all() and lo and hi:
        if (W["per"][0], lo, hi) != (2000 / 180, 500, 2500):
            f["scale"] = f"""const float US_PER_RAD = {math.degrees(W['per'][0]):.1f};   // {lo}-{hi} us over {(hi - lo) / W['per'][0]:g} degrees, as `wiring` says. Test (t) and measure the angle
const int PULSE_MIN = {lo}, PULSE_MAX = {hi};   // us
"""
        return f
    f.update(us="pulseOf(i, rad[i])", rest="pulseOf(i, 0)", rest_low="0.8 * pulseOf(i, 0)", rest_high="1.2 * pulseOf(i, 0)", scale=f"""// For each servo, as `wiring` says: its pulse in the pose of the setup, tenths of a us for each rad, its shortest and its longest pulse
const uint16_t SERVO_[N][4] PROGMEM = {{{', '.join('{' + row(x) + '}' for x in zip(W['zero'], np.degrees(W['per']) * 10, W['least'], W['most']))}}};
float servo_(int i, int k) {{ return pgm_read_word(&SERVO_[i][k]); }}
float pulseOf(int i, float rad) {{ return constrain(servo_(i, 0) + angle(i, rad) * servo_(i, 1) * 0.1f, servo_(i, 2), servo_(i, 3)); }}
const int PULSE_MIN = {int(W['least'].min())}, PULSE_MAX = {int(W['most'].max())};   // us, of all of them
""")
    return f


def first_pose(robot):
    """In which pose the sketch switches the servos on, and how many seconds pass until it stands. The pose is the lowest one from which the exam lets it get up, so that no servo
    has to lift anything alone; from there it stands up slowly, each joint straight to its place: tested with every built-in body, that works as well as the way of `way_up`.
    On fewer than four feet somebody holds it, and nobody examined how it gets up: there it is the standing pose."""
    home = robot.home[robot.qadr]
    first = np.clip(np.round(fold(robot, home)[0][-1], 2), *robot.range.T) if len(robot.feet) >= 4 else home        # coarse, so that the browser gets the same numbers
    if robot.wiring and not_reached(robot, first, first):
        first = home
    return first, robot.nu * START["pause"] + 1.5 * float(np.abs((home - first) * ratios(robot)).max()) / START["slow"]


def needs(header, pins, imu):
    """What a sketch includes for its servos, and what it does with the two wires of a servo board or a sensor before anything else."""
    wire = "  Wire.begin();\n#ifdef WIRE_HAS_TIMEOUT\n  Wire.setWireTimeout(3000, true);     // a loose wire must not freeze the legs\n#endif\n"
    if not pins:
        return f"#include <Wire.h>\n#include <{header}>\n", wire
    return "#include <Wire.h>\n" * imu + """#if defined(ARDUINO_ARCH_RP2040) || defined(ARDUINO_ARCH_MBED_RP2040)
#include "hardware/pwm.h"
#include "hardware/clocks.h"
#elif !defined(ESP32)
#include <Servo.h>
#endif
""", wire * imu


def remote_fits(robot, board, phone, button, imu):
    """Problem if --phone or --button cannot work with this robot, before it learns to walk for minutes."""
    pins, bus = board == "pins", bus_of(robot)[0]
    if (phone or button) and (bus not in DRIVERS or any(s["name"] == "from model" for s in robot.servos.values())):
        raise Problem("--phone and --button belong to the program for the board, and itwalks has none for these servos")
    if pins and imu and robot.wiring:
        taken = [n for n, p in zip(robot.names, robot.wiring["place"]) if p in BUSY[robot.wiring["board"]][1]]
        if taken:
            raise Problem(f"wiring: the motion sensor needs the pins {' and '.join(sorted(map(str, BUSY[robot.wiring['board']][1])))}, and there {' and '.join(taken)} is plugged in. Move the wire, or walk without a sensor: --no-imu")
    if phone and pins and robot.wiring and robot.wiring["board"] != "ESP32":
        raise Problem(f"--phone needs an ESP32, and by `wiring` this robot has a {robot.wiring['called']}")
    if phone and bus == "dynamixel":
        raise Problem("--phone needs an ESP32, and the sketch for DYNAMIXEL servos runs on an OpenRB-150")
    if phone and pins and "ESP32" not in pins_of(robot):
        raise Problem(f"--phone needs an ESP32, and that has pins for {len(PINS['ESP32'][1])} servos, not for {robot.nu}. Use --board pca9685")
    if button:
        button_pin(robot, board, button, bool(phone), imu)


def with_remote(text, robot, board, phone="", button=""):
    """Adds the phone and the button to a sketch. Without them it stays as it is, to the byte."""
    def put(old, new):
        nonlocal text
        if text.count(old) != 1:
            raise RuntimeError(f"the sketch has no single place for the remote control: {old!r}")
        text = text.replace(old, new)
    if not phone and not button:
        return text
    imu, pins, step = "readImu" in text, board_for(robot, board) == "pins", "  while (REMOTE.available()) if (mode == SETTING)"
    remote, setup_, head = next(x for x in text.splitlines(True) if x.startswith("#define REMOTE ")), "void setup() {\n  REMOTE.begin(9600);\n", "//\n// REMOTE CONTROL: "
    remote_fits(robot, "pins" if pins else board, phone, button, imu)
    if phone:
        wires = [] if pins and not imu else [f"SDA to pin 21, SCL to pin 22, 3.3 V (not 5 V) to {'VCC of the servo board' if not pins else 'the motion sensor'}, ground to ground"]
        put(head, f"""//
// PHONE: this one is for an ESP32 (the usual board: DevKit with a WROOM-32 module). It opens its own WiFi: name and password below.
// Join it with the phone, stay connected when the phone says that there is no internet, and open http://192.168.4.1
// If the page does not open, switch off mobile data. It walks as long as a finger holds a button, and stops about 2 s after the phone is gone.
// Only one phone should drive; STOP works from every one. NOT YET TRIED ON A REAL ESP32, only on a computer with stand-ins.
{''.join(f'// Wiring on this board: {w}.' + chr(10) for w in wires)}// Feed the board from a regulator of its own: WiFi pulls up to half an ampere for moments, and a dip restarts it.
""" + head)
        ssid = re.sub(r"[^A-Za-z0-9 _.-]", "-", robot.name)[:32].strip(" -") or "robot"
        put(remote, f"""#define PHONE 1                    // 1: the ESP32 opens a WiFi with a page to steer from. 0: only the serial port
const char WIFI_NAME[] = "{ssid}";
const char WIFI_PASSWORD[] = "{phone}";      // made at random for this robot. Before you give this file away, write another one, at least 8 characters
#if PHONE && !defined(ESP32)
#error "The phone needs an ESP32. For another board write 0 behind PHONE."
#elif PHONE
#include "phone.h"                 // lies beside this file. The Serial Monitor works as before
#define REMOTE phone
#else
{remote}#endif
""")
        text = re.sub(r"// Boards: .*?(, plus|\.\n)", r"// Board: an ESP32\1", text, count=1)
        put("Example: BATTERY_PIN = A0.", "With WiFi on only the pins 32 to 39 can measure: BATTERY_PIN = 34.")
        put(step, """#if PHONE
  if (phone.stopped()) { halt(); heard = millis() - 1000; }      // before every letter that waits
  phone.tell(mode == SETTING ? 'c' : mode == LIMP ? 'o' : mode == STARTING ? 'u' : low ? 'b' : want[3] ? 'w' : 's', BATTERY_PIN < 0 ? 0 : analogRead(BATTERY_PIN) * ADC_STEP * DIVIDER);
#endif
""" + step)
    if button:
        pin, no = button_pin(robot, board, button, bool(phone), imu)
        put(head, f"""//
// BUTTON on pin {pin}: a press, and it walks for some seconds; a press while it walks, and it stops. See BUTTON_PIN.
""" + head)
        stops = "".join(f'#if {PINS[k][0]}\n#error "Pin {pin} is not free on this board: {why}. Write another one behind BUTTON_PIN and delete this line."\n#endif\n' for k, why in no.items())
        put("const unsigned long STOP_AFTER", f"{stops}const int BUTTON_PIN = {pin};\nconst unsigned long BUTTON_WALK = 10000;   // ms that a press lasts\nconst unsigned long STOP_AFTER")
        put(setup_, BUTTON.lstrip("\n") + "\n" + setup_ + "  pinMode(BUTTON_PIN, INPUT_PULLUP);\n")
        if phone:
            put('{ halt(); say("Button: stop."); }', """{
      halt(); say("Button: stop.");
#if PHONE
      phone.stop();                // a finger that holds Forward has to press again
#endif
    }""")
        last = "  if (mode == LIMP || mode == SETTING) return;\n"
        put(last, "  button();\n" + last)
        if pin == 2:
            text = text.replace("const int CLOCK_PIN = 2;", "const int CLOCK_PIN = 3;")
    return text


def phone_file(robot, gait):
    """phone.h, which lies beside a sketch with --phone: the WiFi and its page, with buttons for what this robot has learned."""
    can = steers(gait) or dict(back=0, side=0, turn=0)
    pad = [("a", "Turn left", can["turn"]), ("w", "Forward", 1), ("d", "Turn right", can["turn"]), ("q", "Step left", can["side"]), ("s", "Back", can["back"]), ("e", "Step right", can["side"])]
    wide = not can["turn"] and not can["side"]                       # forward and back alone take the whole width
    buttons = "".join((f'<button data-h={k}{" class=wide" * wide}><svg viewBox="0 0 24 24" aria-hidden=true><path d="{ARROWS[k]}"/></svg>{word}</button>' if on else "" if wide else "<span></span>")
                      for k, word, on in (pad if can["side"] or can["back"] else pad[:3]))
    text = beside("phone.h")
    for k, v in dict(NAME=" ".join(robot.name.split()), TITLE=html.escape(robot.name), PAD=buttons, DRIVE="".join(k for k, _, on in pad if on)).items():
        text = text.replace(f"@@{k}@@", v)
    return text


def wifi_word():
    """What a phone types to join the WiFi of one robot: easy to type, without letters that look alike. It stands in the program, because the board needs it there, and nowhere else: no output, no parts.md."""
    return "-".join("".join(secrets.choice("abcdefghjkmnpqrstuvwxyz23456789") for _ in range(4)) for _ in range(3))


def first_pins():
    """pin 2 of an Uno, ... or pin 13 of an ESP32: where a single servo plugs in."""
    by = {}
    for k, (_, p) in PINS.items():
        by.setdefault(p[0], []).append(k)
    return ", or ".join(f"pin {p} of an {either(names)}" for p, names in by.items())


def sketch_text(robot, gait, board="pca9685"):
    n, dr, mid, ratio_ = robot.nu, steers(gait), middles(robot), ratios(robot)
    fb = np.array(gait["fb"]) * ratio_[:, None]
    imu = bool(fb.any())
    boards, W = boards_of(robot), robot.wiring
    if robot.unwired:
        raise Problem(robot.unwired)
    yaw = math.atan2(robot.R0[1, 0], robot.R0[0, 0])
    kind, mixed = bus_of(robot)
    if kind not in DRIVERS:
        raise Problem(f"no Arduino sketch for {robot.servos[robot.names[0]]['name']}: itwalks cannot speak its bus")
    pins = board_for(robot, board) == "pins"
    remote_fits(robot, "pins" if pins else board, "", "", imu)
    header, note, driver = DRIVERS["pins" if pins else kind]
    lo, hi = np.clip((robot.range - mid[:, None]) * ratio_[:, None], -math.pi, math.pi).T        # from here on in angles of the servo, from its middle
    widest = max(np.abs([lo, hi]).max(), .1)
    us = 600 if widest + (np.radians(np.abs(W["trim"]).max() / 2) if W else 0) < 1.41 else 500                      # 81 degrees each way, or all that a servo has
    fill = dict(boards=boards, channels="Which servo is on which channel: see CHANNEL below." if W else "Joint number i goes to channel i." if boards < 2 else "Joints 0 to 15 go to channels 0 to 15 of the first board, joint 16 to channel 0 of the second, and so on.", s="s" * (boards > 1), imu=", and an MPU6050 motion sensor" if imu else "", **driver_fields(robot, kind, us),
                clocks=", ".join(["25.0e6"] * boards), init=", ".join(f"Adafruit_PWMServoDriver(0x{0x40 + b:02x})" for b in range(boards)),
                fits=either(pins_of(robot)),
                pins="".join(f"#{'el' if i else ''}if {PINS[k][0]}      // {k}\nconst byte PINS[] = {{{', '.join(map(str, p))}}};\n" for i, (k, p) in enumerate((pins_of(robot) if W else {k: p for k, (_, p) in PINS.items()}).items())))
    note = note.format(**fill) + ("\n// WARNING: this robot mixes PWM and serial-bus servos. Only the PWM ones can work with this sketch." if mixed else "")
    if W:
        lost = [x for x, t in zip(robot.names, W["told"]) if not t]
        note += "\n// This robot is wired already: which servo is where, which way it turns and which pulse is which angle come from `wiring` in its file." + (
            f"\n// NOT KNOWN: which way {few(lost, 4)} turn{'s' * (len(lost) == 1)}. In the setup t and f find it. Do that before it stands: with one joint the wrong way round it falls." if lost else "")
    if mid.any():
        note += f"\n// The {'pose of the setup' if W else 'middle of each servo'}, in the angles of robot.xml: " + ", ".join(f"{x} {math.degrees(v):.0f}" for x, v in zip((re.sub(r"[^\w.-]", "_", x) for x in robot.names), mid)) + " degrees."
    can = dict(back=0, side=0, turn=0) if not dr else dr
    keys, case = [("w", "forward")], [("w", "want[0] = 1; want[1] = 0;")]
    if can["back"]:
        keys, case = keys + [("s", "back")], case + [("s", f"want[0] = {-can['back']:g}; want[1] = 0;")]
    if can["turn"]:
        keys += [("a", "turn left on the spot"), ("d", "turn right on the spot")]
        case += [("a", "want[2] = 1; want[1] = 0;"), ("d", "want[2] = -1; want[1] = 0;")]
    if can["side"]:
        keys += [("q", "step left"), ("e", "step right")]
        case += [("q", "want[0] = want[2] = 0; want[1] = 1;"), ("e", "want[0] = want[2] = 0; want[1] = -1;")]
    keys.append(("x", "stop and stand"))
    text = "".join(f"//   {k}  {v}\n" for k, v in keys)
    if can["turn"] and can.get("curve_rate", 2) < 2:              # as in steer_text
        text += "// It hardly turns while it walks: to change its direction send a or d alone.\n"
    elif can["turn"]:
        text += "// Letters sent together add up: wa walks forward in a curve to the left" + (", sd goes back and turns right.\n" if can["back"] else ".\n")
    missing = [v for k, v in (("back", "go backwards"), ("turn", "turn"), ("side", "step sideways")) if not can[k]]
    if missing:
        text += f"// This robot did not learn to {' or '.join(missing)}.\n" if "drive" in gait else "// This gait was made without steering.\n"
    # the tables become whole numbers of two bytes: half the flash, and an Uno adds them up many times faster than floats
    waves = np.array([[gait[k] for k in WAVES]] + (dr["waves"] if dr else [])) * ratio_
    home = (robot.home[robot.qadr] - mid) * ratio_
    top = max(np.abs(waves).max(), np.abs(home).max(), np.abs([lo, hi]).max())
    unit = next(u for u in (1e-4, 2e-4, 5e-4, 1e-3, 1e-2) if top / u < 32767)
    whole = lambda a, u=unit: ", ".join(str(int(round(float(v) / u))) for v in a)
    names = [re.sub(r"[^\w.-]", "_", x) for x in robot.names]
    first, seconds = first_pose(robot)
    ways, said = joint_ways(robot), {}
    for i, (_, words) in enumerate(ways):
        said.setdefault(words, []).append(i)
    volts = {s.get("volts") for s in robot.servos.values()} - {None}
    fed, cells = named_supply(robot.supply), cells_for(max(volts)) if volts else 2
    ratio = divider(fed["full"] if fed else 4.2 * cells)
    low = (3.3 * cells, f"{cells} lithium cells at 3.3 V each") if not fed else (fed["low"], f"{fed['name']}" + (f", {fed['each']} V for each cell" if fed["cells"] > 1 else "")) if fed["cells"] else (
        0.0, f"{fed['name']}: " + ("it switches itself off" if fed["kind"] == "powerbank" else "it does not run empty"))
    where = " ".join([robot.name, *names]) + "".join(f" {v:.2f}" for v in mid if v)             # a setup of another robot, or made with other middles, is worth nothing
    if W:                                                                                       # nor is one that was saved before somebody corrected `wiring`
        where += "".join(f" {k}{i}={v:g}" for k, usual in (("way", 1), ("trim", 0), ("zero", 180 if W["how"] == "id" else 1500), ("per", 1 if W["how"] == "id" else 2000 / 180)) for i, v in enumerate(W[k]) if abs(v - usual) > 1e-9)
    dirs, trims = (", ".join(map(str, W[k] if W else [usual] * n)) for k, usual in (("way", 1), ("trim", 0)))
    ident = zlib.crc32(where.encode()) % 65521 + 1
    includes, wire = needs(header, pins, imu)
    return SKETCH.format(
        name=robot.name, n=n, freq=gait["freq"], includes=includes, wire=wire, note=note, analog=spare_analog(robot),
        place=' REMOTE.print(F("  pin ")); REMOTE.print(PINS[i]);' if pins else f' REMOTE.print(F("  {W["how"]} ")); REMOTE.print({W["how"].upper()}[i]);' if W else "",
        goal="its middle" if not W else "the place that `wiring` describes", screw=" Screw the horns on so that the legs match." if not W else "\n//      The horns are on and stay. A leg stands elsewhere? Send o: its place in `wiring` is wrong, or its horn sits differently.",
        forgets="forget all trims and directions" if not W else "back to the numbers of this file", set_says="Setup. All joints in the middle." if not W else "Setup. Every joint is where the wiring describes it.",
        forget='for (int i = 0; i < N; i++) { cal.dir[i] = 1; cal.trim[i] = 0; } say("All forgotten. S makes it last.");' if not W else
               f'{{ Setup s = {{{ident}u, {{{dirs}}}, {{{trims}}}}}; cal = s; }} say("Back to the numbers of this file. S makes it last.");',
        middle="the pose of the drawing" if not mid.any() else "the angles above, not the standing pose", driver=driver.format(**fill), names=" ".join(names),
        keys=text, letters="".join(k for k, _ in keys), cases="".join(f"  if (c == '{k}') {{ {v} }}\n" for k, v in case),
        home=whole(home), lo=whole(lo), hi=whole(hi), unit=unit, tests=", ".join(str(int(round(a * k))) for (a, _), k in zip(ways, ratio_)),
        turned="abs((int8_t)pgm_read_byte(&TEST[pick]))" if (ratio_ == 1).all() else "lround(abs((int8_t)pgm_read_byte(&TEST[pick])) / GEAR[pick])",
        tested="joint" if (ratio_ == 1).all() else "servo; its joint turns less, by its gear:\nconst float GEAR[N] = {" + ", ".join(f"{k:g}" for k in ratio_) + "};      // turns of the servo for one turn of the joint", first=whole((first - mid) * ratio_), seconds=math.ceil(seconds), folded=" with the legs folded, then it stands up slowly" * bool(np.abs(first - robot.home[robot.qadr]).max() > .01), jump=JUMP["pwm" if kind == "pwm" else "bus"],
        ways="".join("".join(f"    case {i}:" for i in who) + f' REMOTE.print(F("{words}")); break;\n' for words, who in said.items()),
        blocks=len(waves), blocks_note=" Then what the stick adds to it: forward (counted from full speed), side, turn." if dr else "",
        gait="".join(" {\n" + "".join("  {" + whole(r) + "},\n" for r in W) + " },\n" for W in waves),
        id=ident, dirs=dirs, trims=trims, cells=low[1], low=low[0], ratio=ratio, r1=10 * (ratio - 1),
        fall_help=", after a fall (FALLEN: the servos let go)" if imu else "",
        clock_help="      k  measure the clock (see PWM_CLOCK)" if kind == "pwm" and not pins else "",
        clock_key="    case 'k': measureClock(pick); return;\n" if kind == "pwm" and not pins else "",
        stick="  float e[1] = {1};\n" if not dr else
              "  float e[4] = {1, now_[0] - 1, now_[1], now_[2] * (1 - 0.6f * fabs(now_[0]))};   // turns less sharply while it also walks\n",
        imu_const=IMU_CODE.format(gain=", ".join("{" + whole(np.clip(r, -32, 32), 1e-3) + "}" for r in fb), c=math.cos(yaw), s=math.sin(yaw)) if imu else "",
        imu_use="    for (int k = 0; k < 6; k++) u[i] += table(&GAIN[i][k]) * 0.001 * sig[k];\n" if imu else "",
        imu_start="  if (!startImu()) { letGo(); say(\"No motion sensor. Check its wires.\"); return; }\n" if imu else "",
        imu_loop="" if not imu else """  float sig[6] = {0, 0, 0, 0, 0, 0};
  if (posture(sig, 0.02)) lost = 0;
  else if (++lost > 10) { letGo(); say("Motion sensor lost: servos off."); return; }
  down = fabs(roll_) > FALLEN || fabs(pitch_) > FALLEN ? down + 1 : 0;
  if (down > 10) { letGo(); say("Fell: servos off. Put it on its feet and send g."); return; }
""", imu_yaw="" if not imu else "  if (!walked || fabs(e[3]) > 0.02) yaw_ = sig[2] = 0;     // while it turns, any heading is the right one\n" if dr else "  if (!walked) yaw_ = sig[2] = 0;\n")


def replay(text, stick, signals=None):
    """What the servos get from a sketch: its own numbers, computed as its loop() does, with the same rounding and the same limits.
    stick: per step what the letters set (forward, side, turn, go). signals: per step the posture. Returns angles from the servo's middle, in radians, read off the pulses."""
    def numbers(name):
        m = re.search(rf"\b{name}(?:\[\w*\])+ (?:PROGMEM +)?= *(\{{.*?\}});", text, re.S)
        return np.array(json.loads(re.sub(r",\s*\]", "]", m[1].replace("{", "[").replace("}", "]"))), np.int16).astype(np.int64)
    number = lambda name: float(re.search(rf"\b{name} = ([-0-9.e]+)", text)[1])
    home, lo, hi, G_ = (numbers(k) for k in ("HOME_", "LOW_", "HIGH_", "GAIT"))
    unit, freq, gain = number("UNIT"), number("FREQ"), numbers("GAIN") if "GAIN[N]" in text else None
    now, walked, tick, yaw_ref, out = np.array([1.0, 0, 0, 0]), False, 0, 0.0, []
    for k, want in enumerate(np.asarray(stick, float)):
        if want[3] and not walked:
            walked, tick, now[3] = True, 0, 1
        if walked:
            now += np.clip(want - now, -.05, .05)
        t = tick * .02
        tick += walked
        a = 2 * math.pi * math.fmod(freq * t, 1.0)
        ramp = min(t / .4, 1) * now[3]
        e = np.array([1, now[0] - 1, now[1], now[2] * (1 - .6 * abs(now[0]))])[:len(G_)]
        wave = np.array([1, math.sin(a), math.cos(a), math.sin(2 * a), math.cos(2 * a)])
        mix = np.round(8192 * ramp * np.outer(e, wave)).astype(np.int64).astype(np.int16).astype(np.int64)
        u = (home + np.tensordot(mix, G_, 2).astype(np.int32) / 8192) * unit
        if gain is not None and signals is not None:
            sg = np.array(signals[k], float)
            if not walked or len(e) > 1 and abs(e[3]) > .02:
                yaw_ref = sg[2]
            sg[2] -= yaw_ref
            u = u + gain @ np.clip(sg, -1, 1) * .001
        out.append(np.clip(u, lo * unit, hi * unit))
    set_ = re.search(r"\nSetup cal = \{\d+u, \{([^}]*)\},\s*\{([^}]*)\}\};", text)
    way, trim = (np.array(json.loads(f"[{x}]"), float) for x in set_.groups())
    u = np.array(out) * way + trim * .00872665
    if "US_PER_RAD" in text or "SERVO_[N]" in text:
        zero, per, least, most = (1500, number("US_PER_RAD"), number("PULSE_MIN"), number("PULSE_MAX")) if "US_PER_RAD" in text else numbers("SERVO_").T * np.array([[1], [.1], [1], [1]])
        us = np.clip(zero + u * per, least, most)
        us = np.round(us / 4.88) * 4.88 if "PWM_CLOCK" in text else np.round(us)          # a PCA9685 cuts 20 ms into 4096 pieces
        return (us - 1500) * math.pi / 2000
    if "SMS_STS" in text:
        return (np.trunc(np.clip((numbers("CENTER_") if "CENTER_[N]" in text else 2048) + u * 651.9, 0, 4095)) - 2048) * 2 * math.pi / 4096
    return np.radians(np.clip((numbers("CENTER_") * .1 if "CENTER_[N]" in text else 180) + np.degrees(u), 0, 360) - 180)


def same_walk(text, robot, gait):
    """Play the sketch and controller.py through the same walk, with every command the robot knows. Problem if they part."""
    code, dr = types.ModuleType("controller"), steers(gait)
    exec(controller(robot, gait), code.__dict__)
    can = dr or dict(back=0, side=0, turn=0)
    turns = [(0, 0, 0, 0), (0, 0, 1, 1), (0, 0, -1, 1), (1, 0, 1, 1)] if can["turn"] else []
    plan = [((0, 0, 0, 0), 10), ((1, 0, 0, 1), max(150, int(100 / gait["freq"]))), ((0, 0, 0, 0), 40), ((1, 0, 0, 1), 60), *((x, 50) for x in turns),
            *((x, 50) for x in ([(-can["back"], 0, 0, 1)] if can["back"] else []) + ([(0, 1, 0, 1), (0, -1, 0, 1)] if can["side"] else [])), ((0, 0, 0, 0), 40)]
    stick = np.concatenate([np.tile(np.array(x, float), (k, 1)) for x, k in plan])
    t = np.arange(len(stick)) * CTRL_DT
    # a body that sways and turns: roll, pitch, heading and the rates, as the controller reads them out of qpos and qvel and the sketch out of its sensor
    x = np.maximum(t - 10 * CTRL_DT, 0)
    roll, pitch, yaw = .2 * np.sin(5 * x), .15 * np.sin(4 * x), .1 * np.sin(3 * x)
    rates = np.stack([np.cos(5 * x), .6 * np.cos(4 * x), .3 * np.cos(3 * x)], 1)
    c, s = robot.R0[0, 0], robot.R0[1, 0]
    c, s = c / math.hypot(c, s), s / math.hypot(c, s)
    qpos, qvel = np.zeros((len(t), robot.model.nq)), np.zeros((len(t), robot.model.nv))
    half = lambda a, axis: np.stack([np.cos(a / 2), *(np.sin(a / 2) * (axis == i) for i in range(3))], 1)
    times = lambda p, q: np.stack([p[:, 0] * q[:, 0] - (p[:, 1:] * q[:, 1:]).sum(1), *(p[:, :1] * q[:, 1:] + q[:, :1] * p[:, 1:] + np.cross(p[:, 1:], q[:, 1:])).T], 1)
    qpos[:, robot.fq + 3:robot.fq + 7] = times(times(times(half(yaw, 2), half(pitch, 1)), half(roll, 0)), half(np.full(len(t), math.atan2(s, c)), 2))
    qvel[:, robot.fv + 3:robot.fv + 6] = np.stack([c * rates[:, 0] + s * rates[:, 1], c * rates[:, 1] - s * rates[:, 0], rates[:, 2]], 1)
    want = []
    for k, x in enumerate(stick):
        on = x[:3] * x[3]
        u = code.act(t[k], qpos[k], qvel[k], **{a: v for a, v in zip(("forward", "side", "turn"), on) if a == "forward" or can[a]})
        want.append([u[n] for n in robot.names])
    want, mid, ratio = np.array(want), middles(robot), ratios(robot)
    got, W = replay(text, stick, np.column_stack([roll, pitch, yaw, rates / 10])), robot.wiring
    if W:                                                    # what each servo gets, turned back into the angle of its joint by the numbers that somebody wrote down
        no = not_reached(robot, want.min(0), want.max(0))
        if no:
            raise Problem(f"in this walk {no}. Is that right, then give the joint this `range`, and run walk again")
        got = np.degrees(got) + 180 if W["how"] == "id" else 1500 + got * 2000 / math.pi
        got = mid + W["way"] * np.radians((got - W["zero"]) / W["per"] - W["trim"] / 2) / ratio
    else:
        got = got / ratio + mid
    # how far the walk turns each servo away from its middle, against what it has
    has, reach = 180 if bus_of(robot)[0] != "pwm" else 90, np.degrees(np.abs((want - mid) * ratio)).max(0)
    if reach.max() > has + .5 and not W:
        j = int(np.argmax(reach))
        raise Problem(f"the walk turns the servo of {robot.names[j]} up to {reach[j]:.0f} degrees away from its middle, and it has {has} each way. The middle is the middle of the joint's range, "
                      f"{math.degrees(mid[j]):.0f} degrees: give the joint a range of at most {2 * has / ratio[j]:.0f} degrees that lies around the walk, and run walk again")
    off = np.degrees(np.abs(got - want))
    j = int(np.argmax(off.max(0)))
    if np.median(off) > 1 or off.max() > 4:
        raise Problem(f"played back, it does not do what controller.py does: {np.median(off):.1f} degrees apart in the median, {off.max():.1f} at worst, at {robot.names[j]}. Please report this with your robot file")
    return float(np.median(off)), float(off.max())


def sketch(robot, gait, board="pca9685", phone="", button=""):
    """The program for the board. It is played back against controller.py first: a program that does something else is not handed out.
    phone: the password of its own WiFi, for an ESP32; it then needs `phone_file` beside it. button: a pin."""
    text = with_remote(sketch_text(robot, gait, board), robot, board, phone, button)
    same_walk(text, robot, gait)
    return text


def test_sketch(s, board="pins"):
    """The program for one servo on the table. The part that speaks to the servo is that of the robots."""
    kind = s.get("bus", "pwm")
    if kind not in DRIVERS:
        raise Problem(f"no test program for the {s['name']}: itwalks cannot speak its bus")
    pins = kind == "pwm" and board == "pins"
    header, _, driver = DRIVERS["pins" if pins else kind]
    one = types.SimpleNamespace(wiring=None)
    text = driver.format(boards=1, clocks="25.0e6", init="Adafruit_PWMServoDriver(0x40)", **driver_fields(one, kind, 600),
                         pins="".join(f"#{'el' if i else ''}if {test}      // {k}\nconst byte PINS[] = {{{p[0]}}};\n" for i, (k, (test, p)) in enumerate(PINS.items())))
    text = re.sub(r"// The clock of each .*?\n// .*?\n|const int CLOCK_PIN = 2;\n|\nvoid measureClock.*", "", text, flags=re.S)      # a few percent of the angle do not matter here
    supply = "Its plus and minus go to the supply that the robot will get, not to the 5 V pin of the board, and the minus also to a ground pin of the board."
    note = {"pins": f"// Its signal wire goes to {first_pins()}. {supply}\n// Library: \"Servo\", which comes with the Arduino IDE. An ESP32 or a Pico needs none.",
            "pwm": f"// It plugs into channel 0 of a PCA9685 servo board. The supply that the robot will get goes to V+ of that board, its minus also to a ground pin of the Arduino.\n// Library: \"Adafruit PWM Servo Driver Library\".",
            "feetech": "// It needs the id 1, on a Feetech bus servo adapter at Serial1 of an ESP32, a Mega or a Teensy.\n// Library: \"SCServo\" from Feetech.",
            "dynamixel": "// It needs the id 1 and 1000000 baud: DYNAMIXEL Wizard sets both. Board: OpenRB-150. Library: \"Dynamixel2Arduino\"."}["pins" if pins else kind]
    includes, wire = needs(header, pins, False)
    return TEST_SKETCH.format(name=harmless(s["name"]), note=note, jump=JUMP["pwm" if kind == "pwm" else "bus"], includes=includes, wire=wire, driver=text)


def ino_of(robot):
    """The program for the board, seen from the folder of `walk`."""
    name = re.sub(r"[^A-Za-z0-9_-]", "_", robot.name)
    return f"arduino/{name}/{name}.ino"


def write_sketch(robot, gait, out, board, phone=False, button=""):
    """The program into its own folder, as the Arduino IDE wants it. Returns its path, or None and why there is none."""
    ino = Path(out, ino_of(robot))
    if phone:                                       # the phone still knows the password of an earlier run
        old = ino.is_file() and re.search(r'WIFI_PASSWORD\[\] = "([^"\\]{8,63})"', ino.read_text(encoding="utf-8"))
        phone = old[1] if old else wifi_word()
    try:
        text = sketch(robot, gait, board or "pca9685", phone or "", button or "")
    except Problem as e:
        ino.unlink(missing_ok=True)                 # one from an earlier run would belong to another walk
        return None, str(e)
    ino.parent.mkdir(parents=True, exist_ok=True)
    ino.write_text(text, encoding="utf-8")
    if phone:
        ino.with_name("phone.h").write_text(phone_file(robot, gait), encoding="utf-8")
    else:
        ino.with_name("phone.h").unlink(missing_ok=True)
    return ino, ""
