"""The Arduino code as text with gaps: the program of a robot, that of one servo on the table, the drivers for each kind of servo, sensor, button and phone.
sketch.py fills the gaps. phone.h, beside itwalks.py, is the page for the phone."""
from __future__ import annotations

SKETCH = '''// {name}: walking gait found by itwalks. {n} servos, {freq:.2f} steps per second.
{note}
//
// FIRST RUN: hold the robot up, feet in the air, and open the Serial Monitor (9600 baud). Nothing moves until you ask.
// {jump}. Send
//   c  setup: every joint goes to {goal}, one servo after another: {middle}.{screw}
//      Then, always for the chosen servo:
//      5 (and Enter)  choose servo 5      n  the next one      + -  turn it by half a degree      f  reverse it
//      t  test: it moves, and the monitor says which way it should go      p  list all{clock_help}
//      S  save for good      R  {forgets}      x  leave setup
//   g  get up: the servos go on one after the other{folded}. After {seconds} s it waits for a command.
//      Once a setup is saved, the robot does this by itself when it gets power.
//   o  all servos off, at any time
//
// REMOTE CONTROL: the same Serial Monitor, or a Bluetooth serial module such as an HC-05 on the same serial port (unplug it
// while you upload). One letter is one command:
{keys}// It stops by itself: when no command came for a while (STOP_AFTER){fall_help}, and on a low battery (BATTERY_PIN).
{includes}#if defined(ARDUINO_ARCH_SAMD) || defined(ARDUINO_ARCH_SAM) || defined(ARDUINO_ARCH_MBED)
#define NO_EEPROM                  // these boards cannot remember the setup: S prints a line to paste below instead
#else
#include <EEPROM.h>
#endif
#ifndef PROGMEM                    // the tables live in flash: an Uno has only 2 KB of RAM
#define PROGMEM
#endif
#ifndef pgm_read_word
#define pgm_read_word(p) (*(const uint16_t *)(p))
#endif
#ifndef pgm_read_byte
#define pgm_read_byte(p) (*(const uint8_t *)(p))
#endif
#define REMOTE Serial              // where the commands come from; Serial2, say, if a Bluetooth module sits there

const unsigned long STOP_AFTER = 5000;    // ms without a command until it stops; 0 = walk until x
const int SERVO_PAUSE = 200;              // ms between two servos when they are switched on: all at once would pull the supply down
const float SLOW = 0.7;                   // rad/s: no servo turns faster while it stands up. Does the board still restart then? A smaller number, and a stronger supply
// Low battery: battery plus - {r1}k resistor - this pin - 10k resistor - ground. Example: BATTERY_PIN = {analog}. -1 = not connected
const int BATTERY_PIN = -1;
const float LOW_BATTERY = {low:.1f};           // volts; {cells}. For another battery: write its own number
const float DIVIDER = {ratio};                  // battery volts for each volt at the pin
#if defined(ESP32)
const float ADC_STEP = 3.3 / 4095;
#elif defined(__AVR__) || defined(ARDUINO_ARCH_RENESAS)
const float ADC_STEP = 5.0 / 1023;
#else
const float ADC_STEP = 3.3 / 1023;
#endif

const int N = {n};
const char NAMES[] PROGMEM = "{names} ";
// Tables in units of {unit:g} rad. One column per joint, in the order of NAMES.
const int16_t HOME_[N] PROGMEM = {{{home}}};      // standing
const int16_t FIRST_[N] PROGMEM = {{{first}}};     // so the servos are switched on: with four legs or more as low as they can bring the body, feet in their places
const int16_t LOW_[N] PROGMEM  = {{{lo}}};
const int16_t HIGH_[N] PROGMEM = {{{hi}}};
const int8_t TEST[N] PROGMEM = {{{tests}}};      // degrees that t moves a {tested}
const int BLOCKS = {blocks};
// Rows: offset, sin, cos, sin of the double angle, cos of the double angle.
// First block: walking forward.{blocks_note}
const int16_t GAIT[BLOCKS][5][N] PROGMEM = {{
{gait}}};
const float UNIT = {unit:g}, FREQ = {freq:.4f};

const bool SET_UP = false;         // true: the numbers below are already right for your robot
struct Setup {{ uint16_t id; int8_t dir[N], trim[N]; }};     // trim in half degrees
Setup cal = {{{id}u, {{{dirs}}},
                 {{{trims}}}}};
{imu_const}
#define say(text) REMOTE.println(F(text))
int16_t table(const int16_t *p) {{ return (int16_t)pgm_read_word(p); }}
float angle(int i, float rad) {{ return cal.dir[i] * rad + cal.trim[i] * 0.00872665; }}     // of the servo, from its middle
{driver}

enum {{ LIMP, STANDING, SETTING, STARTING }};
byte mode = LIMP, after = LIMP;    // after: the mode in which STARTING ends
byte on_ = 0;                      // so many servos are switched on
int waits = 0;                     // steps since the last one was, or since they began to move together
float was[N];                      // where the servos were sent last: from there they move slowly
bool walked = false, low = false;
float want[4] = {{0, 0, 0, 0}};      // the stick: forward, side, turn, go
float now_[4] = {{1, 0, 0, 0}};      // the stick as the legs feel it: a command takes effect over 0.4 s
unsigned long heard = 0, next_ = 0, tick = 0;

void sayName(int i) {{
  char c;
  for (const char *p = NAMES; (c = pgm_read_byte(p)); p++) {{
    if (c == ' ') i--;
    else if (i == 0) REMOTE.write(c);
  }}
}}

void way(int i) {{                  // where the test move should go, seen from the robot
  switch (i) {{
{ways}  }}
}}

void halt() {{ want[0] = want[1] = want[2] = want[3] = 0; }}

void letGo() {{ servosOff(); halt(); mode = LIMP; }}

void slowlyTo(byte then) {{         // gently to the standing pose or, for the setup, to the middle
  on_ = N;
  if (mode == LIMP) {{
    startServos();                  // again: a dip of the supply may have reset the servo board or a servo
    for (int i = 0; i < N; i++) was[i] = then == STANDING ? table(&FIRST_[i]) * UNIT : 0;
    on_ = 0;
  }}
  halt();
  after = then; mode = STARTING; waits = 0;
}}

void standUp() {{
{imu_start}  walked = low = false;
  now_[0] = 1; now_[1] = now_[2] = now_[3] = 0;
  slowlyTo(STANDING);
  next_ = millis();
}}

void middle(int i, float rad) {{    // all joints in the middle, joint i turned by rad
  float u[N];
  for (int k = 0; k < N; k++) u[k] = k == i ? rad : 0;
  sendAll(u, N);
}}

int pick = 0, number = -1;
void show(int i) {{
  REMOTE.print(i); REMOTE.print(' '); sayName(i);{place}
  REMOTE.print(F("  trim ")); REMOTE.print(cal.trim[i]); REMOTE.println(cal.dir[i] < 0 ? F(" reversed") : F(""));
}}

void starting() {{                   // 50 times a second: first the servos one after the other, then all together and slowly
  float u[N], most = 0.001;
  waits++;
  if (on_ < N) {{
    if (waits * 20 >= SERVO_PAUSE) {{ waits = 0; sendAll(was, ++on_); }}
    return;
  }}
  for (int i = 0; i < N; i++) {{ u[i] = (after == STANDING ? table(&HOME_[i]) * UNIT : 0) - was[i]; most = max(most, (float)fabs(u[i])); }}
  float s = min(waits * 0.02 * SLOW / 1.5 / most, 1.0);
  for (int i = 0; i < N; i++) u[i] = was[i] + u[i] * s * s * (3 - 2 * s);
  sendAll(u, N);
  if (s < 1) return;
  memcpy(was, u, sizeof(was));
  mode = after;
  if (mode == STANDING) say("Standing. Waiting for a command.");
  else {{ say("{set_says}"); show(pick); }}
}}

void save() {{
#ifdef NO_EEPROM
  say("This board cannot save. Paste this over the old line, and set SET_UP to true:");
  REMOTE.print(F("Setup cal = {{{id}u, {{"));
  for (int i = 0; i < N; i++) {{ REMOTE.print(cal.dir[i]); REMOTE.print(i < N - 1 ? F(", ") : F("}}, {{")); }}
  for (int i = 0; i < N; i++) {{ REMOTE.print(cal.trim[i]); REMOTE.print(i < N - 1 ? F(", ") : F("}}}};\\n")); }}
#else
  EEPROM.put(0, cal);
#if defined(ESP32) || defined(ESP8266) || defined(ARDUINO_ARCH_RP2040)
  EEPROM.commit();
#endif
  say("Saved.");
#endif
}}

bool load() {{                      // false: never saved, or saved by a robot with other joints
#ifdef NO_EEPROM
  return SET_UP;
#else
#if defined(ESP32) || defined(ESP8266) || defined(ARDUINO_ARCH_RP2040)
  EEPROM.begin(sizeof(Setup));
#endif
  Setup s;
  EEPROM.get(0, s);
  if (s.id != cal.id) return SET_UP;
  cal = s;
  return true;
#endif
}}

void choose() {{
  if (number < 0) return;
  if (number < N) {{ pick = number; show(pick); }} else say("There is no such servo.");
  number = -1;
}}

void setupKey(char c) {{
  if (c >= '0' && c <= '9') {{ number = min((number < 0 ? 0 : number) * 10 + c - '0', 999); return; }}
  choose();
  int8_t &trim = cal.trim[pick], &dir = cal.dir[pick];
  switch (c) {{
    case 'n': pick = (pick + 1) % N; break;
    case '+': if (trim < 60) trim++; break;      // more than 30 degrees: rather move the horn by a tooth
    case '-': if (trim > -60) trim--; break;
    case 'f': dir = -dir; break;
    case 'R': {forget} break;
    case 't':
      sayName(pick); REMOTE.print(F(" moves ")); REMOTE.print({turned}); REMOTE.print(F(" degrees: "));
      way(pick); say(". Other way? Send f.");
      middle(pick, (int8_t)pgm_read_byte(&TEST[pick]) * 0.0174533); delay(1200); middle(pick, 0);
      return;
    case 'p': for (int i = 0; i < N; i++) show(i); return;
{clock_key}    case 'S': save(); return;
    case 'o': letGo(); say("Servos off."); return;
    case 'x': standUp(); return;
    default: return;
  }}
  middle(pick, 0);
  show(pick);
}}

void driveKey(char c) {{
  if (c == 'o') {{ letGo(); say("Servos off."); return; }}
  if (mode == STARTING) return;     // one thing after the other
  if (c == 'g') {{ if (mode == STANDING) halt(); else standUp(); return; }}
  if (c == 'c') {{ slowlyTo(SETTING); return; }}
  if (!strchr("{letters}", c) || !c) return;
  if (mode == LIMP) {{ say("Servos are off. g: get up, c: setup"); return; }}
  if (low) {{ say("Battery low."); return; }}
  if (millis() - heard > 100) {{ want[0] = want[1] = want[2] = 0; want[3] = 1; }}   // after a pause: a new command
  heard = millis();
{cases}  if (c == 'x') halt();
  if (want[3] && !walked) {{ walked = true; tick = 0; now_[3] = 1; }}     // the first step since it stood up: begin as in the simulation
}}

void checkBattery() {{
  static float volts = 0;
  if (BATTERY_PIN < 0) return;
  float v = analogRead(BATTERY_PIN) * ADC_STEP * DIVIDER;
  volts = volts ? volts + 0.02 * (v - volts) : v;           // a jerk of a servo is no empty battery
  if (volts < LOW_BATTERY && !low) {{ low = true; halt(); say("Battery low: stopped. Charge it."); }}
}}

void setup() {{
  REMOTE.begin(9600);
{wire}  bool ready = load();
  startServos();
  for (int i = 0, bad = 0; i < N; i++) if (!answers(i)) {{ if (!bad++) REMOTE.print(F("No answer from: ")); sayName(i); REMOTE.print(i < N - 1 ? F(" ") : F("\\n")); }}
  if (ready) standUp();
  else say("New robot: servos off. Hold it in the air and send c for setup, or g to get up.");
  next_ = millis();
}}

void loop() {{
  if ((long)(millis() - next_) < 0) return;
  next_ += 20;                      // 50 times a second
  if ((long)(millis() - next_) > 100) next_ = millis();     // it was busy with something else: do not hurry after it
  while (REMOTE.available()) if (mode == SETTING) setupKey(REMOTE.read()); else driveKey(REMOTE.read());
  if (mode == SETTING) {{               // a number needs no Enter: a short pause will do
    static byte quiet = 0;
    quiet = number < 0 ? 0 : quiet + 1;
    if (quiet > 25) choose();
  }}
  if (mode == STARTING && after == SETTING) {{ starting(); return; }}
  if (mode == LIMP || mode == SETTING) return;
{imu_loop}  if (mode == STARTING) {{ starting(); return; }}
  checkBattery();
  if (STOP_AFTER && want[3] && millis() - heard > STOP_AFTER) {{ halt(); say("No command: stopped."); }}
  if (walked) for (int k = 0; k < 4; k++) now_[k] += constrain(want[k] - now_[k], -0.05, 0.05);
  float t = tick * 0.02, a = 6.2831853 * fmod(FREQ * t, 1.0);
  if (walked) tick++;
  float ramp = (t < 0.4 ? t / 0.4 : 1) * now_[3];
  float wave[5] = {{1, sin(a), cos(a), sin(2 * a), cos(2 * a)}};
{stick}  int16_t mix[BLOCKS][5];           // whole numbers: float sums over all tables would take an Uno most of its 20 ms
  for (int c = 0; c < BLOCKS; c++) for (int h = 0; h < 5; h++) mix[c][h] = lround(8192 * ramp * e[c] * wave[h]);
{imu_yaw}  float u[N];
  for (int i = 0; i < N; i++) {{
    int32_t s = 0;
    for (int c = 0; c < BLOCKS; c++) for (int h = 0; h < 5; h++) if (mix[c][h]) s += (int32_t)mix[c][h] * table(&GAIT[c][h][i]);
    u[i] = (table(&HOME_[i]) + s / 8192.0) * UNIT;
{imu_use}    u[i] = constrain(u[i], table(&LOW_[i]) * UNIT, table(&HIGH_[i]) * UNIT);
  }}
  sendAll(u, N);
  memcpy(was, u, sizeof(was));
}}
'''
DRIVERS = {
    "pins": ("Servo.h", '''// Boards: {fits}{imu}.
// The signal wires of the servos go straight to the pins of the board (list PINS below, joint 0 first; p shows them). Plus and minus of the servos
// go to their own supply, not to the 5 V pin of the board, and its minus also to a ground pin of the board.
// Library: "Servo", which comes with the Arduino IDE. An ESP32 or a Pico needs none. With a PCA9685 servo board instead: walk ... --board pca9685''', '''
// Signal wire of joint 0, 1, 2...
{pins}#else
#error "This sketch does not know the pins of your board. Delete this line and write them here, one for each joint."
const byte PINS[] = {{}};
#endif
static_assert(sizeof(PINS) >= N, "This board has not enough free pins for all servos. Take a bigger one, or a PCA9685 servo board: walk ... --board pca9685");
{scale}bool on[N];                       // which servos get pulses
#if defined(ESP32)                // the chip makes the pulses itself: 65536 steps in 20 ms
void sendPulse(int i, float us) {{
#if ESP_ARDUINO_VERSION_MAJOR >= 3
  if (!on[i]) ledcAttach(PINS[i], 50, 16);
  ledcWrite(PINS[i], lround(us * 3.2768));
#else
  if (!on[i]) {{ ledcSetup(i, 50, 16); ledcAttachPin(PINS[i], i); }}
  ledcWrite(i, lround(us * 3.2768));
#endif
}}
void noPulse(int i) {{ sendPulse(i, 0); }}
#elif defined(ARDUINO_ARCH_RP2040) || defined(ARDUINO_ARCH_MBED_RP2040)      // here too: 20000 steps in 20 ms
void sendPulse(int i, float us) {{
  int s = pwm_gpio_to_slice_num(PINS[i]);
  if (!on[i]) {{ pwm_set_clkdiv(s, clock_get_hz(clk_sys) / 1e6); pwm_set_wrap(s, 19999); pwm_set_enabled(s, true); gpio_set_function(PINS[i], GPIO_FUNC_PWM); }}
  pwm_set_gpio_level(PINS[i], lround(us));
}}
void noPulse(int i) {{ sendPulse(i, 0); }}
#else
Servo servo[N];
void sendPulse(int i, float us) {{
  if (!on[i]) {{ servo[i].writeMicroseconds(lround(us)); servo[i].attach(PINS[i], PULSE_MIN, PULSE_MAX); }}     // first where to, then on: it would jump to its middle
  servo[i].writeMicroseconds(lround(us));
}}
void noPulse(int i) {{ servo[i].detach(); digitalWrite(PINS[i], LOW); }}       // detached in the middle of a pulse, the pin would stay high
#endif
void servosOff() {{ for (int i = 0; i < N; i++) {{ if (on[i]) noPulse(i); on[i] = false; }} }}       // no pulse: the servo lets go
void startServos() {{
  servosOff();
  for (int i = 0; i < N; i++) {{ pinMode(PINS[i], OUTPUT); digitalWrite(PINS[i], LOW); }}
}}
bool answers(int) {{ return true; }}       // servos on pins cannot say whether they are there
void sendAll(const float *rad, int count) {{       // the first `count` servos; the others stay as they are
  for (int i = 0; i < count; i++) {{ sendPulse(i, {us}); on[i] = true; }}
}}'''),
    "pwm": ("Adafruit_PWMServoDriver.h", '''// Boards: any Arduino or ESP32, plus {boards} PCA9685 servo driver{s}{imu}.
// Library: "Adafruit PWM Servo Driver Library". Servos need their own supply, not the Arduino's pin.
// {channels}''', '''
{list}{scale}// The clock of each PCA9685 should be 25 MHz, but real ones run at 23 to 27, and all pulses are wrong by as much. To measure it: setup,
// choose a servo of that board, wire from its signal pin to CLOCK_PIN, send k. Write the number it prints here and upload again.
const float PWM_CLOCK[] = {{{clocks}}};
const int CLOCK_PIN = 2;
Adafruit_PWMServoDriver board[] = {{{init}}};
float tickUs(int b) {{ return floor(PWM_CLOCK[b] / 204800 + 0.5) * 1e6 / PWM_CLOCK[b]; }}      // length of one of 4096 ticks at 50 Hz
void servosOff() {{ for (int i = 0; i < N; i++) board[{ch} / 16].setPWM({ch} % 16, 0, 4096); }}      // no pulse: the servo lets go
void startServos() {{
  for (int b = 0; b < {boards}; b++) {{ board[b].begin(); board[b].setOscillatorFrequency(PWM_CLOCK[b]); board[b].setPWMFreq(50); }}
  Wire.setClock(400000);          // the usual 100 kHz is too slow for many servos
  servosOff();
}}
bool answers(int i) {{ Wire.beginTransmission(0x40 + {ch} / 16); return Wire.endTransmission() == 0; }}
void sendAll(const float *rad, int count) {{       // the first `count` servos; the others stay as they are
  float us[{boards}];
  for (int b = 0; b < {boards}; b++) us[b] = tickUs(b);
  for (int i = 0; i < count; i++)
    board[{ch} / 16].setPWM({ch} % 16, 0, lround({us} / us[{ch} / 16]));
}}
void measureClock(int i) {{
  int b = {ch} / 16;
  float sum = 0, sent = lround({rest} / tickUs(b)) * tickUs(b);
  board[b].setPWM({ch} % 16, 0, lround({rest} / tickUs(b)));
  pinMode(CLOCK_PIN, INPUT);
  for (int k = 0; k < 20; k++) sum += pulseIn(CLOCK_PIN, HIGH, 50000) / 20.0;
  if (sum < {rest_low} || sum > {rest_high}) {{ REMOTE.println(F("No servo pulse on CLOCK_PIN.")); return; }}
  REMOTE.print(F("PWM_CLOCK of board ")); REMOTE.print(b); REMOTE.print(F(": ")); REMOTE.println((long)(PWM_CLOCK[b] * sent / sum));
}}'''),
    "feetech": ("SCServo.h", '''// These are serial-bus servos: a PCA9685 cannot drive them.
// Boards: a board with a free Serial1 (ESP32, Mega, Teensy), plus a Feetech bus servo adapter{imu}.
// Library: "SCServo" from Feetech. {ids}''', '''
{list}SMS_STS bus;
uint8_t ids[N], acc[N];
int16_t pos[N];
uint16_t vel[N];
int holding = 0;                  // so many servos are switched on
void servosOff() {{ for (int i = 0; i < N; i++) bus.EnableTorque({id}, 0); holding = 0; }}
void startServos() {{
  Serial1.begin(1000000);         // on an ESP32: Serial1.begin(1000000, SERIAL_8N1, RX_PIN, TX_PIN)
  bus.pSerial = &Serial1;
  for (int i = 0; i < N; i++) {{ ids[i] = {id}; acc[i] = 0; vel[i] = 0; }}   // 0: as fast as it can
  servosOff();
}}
bool answers(int i) {{ return bus.Ping({id}) == {id}; }}
void sendAll(const float *rad, int count) {{       // the first `count` servos; the others stay as they are
  for (int i = 0; i < count; i++) pos[i] = constrain({center} + angle(i, rad[i]) * 651.9, 0, 4095);   // 4096 steps a turn
  for (; holding < count; holding++) bus.EnableTorque({next}, 1);
  bus.SyncWritePosEx(ids, count, pos, vel, acc);
}}'''),
    "dynamixel": ("Dynamixel2Arduino.h", '''// These are serial-bus servos: a PCA9685 cannot drive them.
// Board: OpenRB-150 (an Uno or Mega with a DYNAMIXEL Shield does not work with this sketch: the shield takes the port that this sketch talks to you on){imu}. Library: "Dynamixel2Arduino".
// {ids}''', '''
{list}const int DIR_PIN = -1;
Dynamixel2Arduino bus(Serial1, DIR_PIN);
int holding = 0;                  // so many servos are switched on
void servosOff() {{ for (int i = 1; i <= N; i++) bus.torqueOff({nth}); holding = 0; }}
void startServos() {{
  bus.begin(1000000);
  bus.setPortProtocolVersion(2.0);
  servosOff();                    // the mode can only be changed while the servo is off
  for (int i = 1; i <= N; i++) bus.setOperatingMode({nth}, OP_POSITION);
}}
bool answers(int i) {{ return bus.ping({id}); }}
void sendAll(const float *rad, int count) {{       // the first `count` servos; the others stay as they are
  for (; holding < count; holding++) bus.torqueOn({next});
  for (int i = 0; i < count; i++) bus.setGoalPosition({id}, {center} + angle(i, rad[i]) * 57.2958, UNIT_DEGREE);
}}'''),
}
IMU_CODE = '''
// Posture feedback from an MPU6050, mounted flat: its x axis forward, y left, z up.
const float FALLEN = 0.8;                 // rad: leaning further than this for 0.2 s is a fall, and the servos let go
const int16_t GAIN[N][6] PROGMEM = {{{gain}}};    // in 1/1000
const float TC = {c:.4f}, TS = {s:.4f};   // travel direction against the body's x axis
float roll_ = 0, pitch_ = 0, yaw_ = 0, bias[3] = {{0, 0, 0}};
byte down = 0, lost = 0;                  // steps in a row on its side, and without an answer from the sensor

bool readImu(float *a, float *g) {{
  int16_t v[7];
  Wire.beginTransmission(0x68); Wire.write(0x3B); Wire.endTransmission(false);
  if (Wire.requestFrom(0x68, 14) != 14) return false;
  for (int i = 0; i < 7; i++) {{ int hi = Wire.read(); int lo = Wire.read(); v[i] = (int16_t)((hi << 8) | lo); }}
  for (int i = 0; i < 3; i++) {{ a[i] = v[i] / 16384.0; g[i] = v[i + 4] / 131.0 * 0.0174533 - bias[i]; }}
  return true;
}}

bool startImu() {{                         // the robot is still: what the gyro shows now is its error, and gravity says how it leans
  Wire.beginTransmission(0x68); Wire.write(0x6B); Wire.write(0);
  if (Wire.endTransmission()) return false;
  delay(100);
  float a[3], g[3], sum[3], least, most;
  for (byte turn = 0; turn < 5; turn++) {{
    for (int i = 0; i < 3; i++) bias[i] = sum[i] = 0;
    least = 99; most = -99;
    for (int k = 0; k < 100; k++) {{
      if (!readImu(a, g)) return false;
      for (int i = 0; i < 3; i++) {{ sum[i] += g[i] / 100; least = min(least, g[i]); most = max(most, g[i]); }}
      delay(3);
    }}
    if (most - least < 0.3) break;
    REMOTE.println(F("Hold it still..."));
  }}
  for (int i = 0; i < 3; i++) bias[i] = sum[i];
  float ax = TC * a[0] - TS * a[1], ay = TS * a[0] + TC * a[1];
  roll_ = atan2(ay, a[2]); pitch_ = atan2(-ax, sqrt(ay * ay + a[2] * a[2])); yaw_ = 0;
  down = lost = 0;
  return true;
}}

bool posture(float *sig, float dt) {{
  float a[3], g[3];
  if (!readImu(a, g)) return false;
  float ax = TC * a[0] - TS * a[1], ay = TS * a[0] + TC * a[1];
  float gx = TC * g[0] - TS * g[1], gy = TS * g[0] + TC * g[1];
  roll_  = 0.98 * (roll_  + gx * dt) + 0.02 * atan2(ay, a[2]);
  pitch_ = 0.98 * (pitch_ + gy * dt) + 0.02 * atan2(-ax, sqrt(ay * ay + a[2] * a[2]));
  yaw_ += g[2] * dt;
  float s[6] = {{roll_, pitch_, yaw_, gx / 10, gy / 10, g[2] / 10}};
  for (int i = 0; i < 6; i++) sig[i] = constrain(s[i], -1, 1);
  return true;
}}
'''
BUTTON = """
// THE BUTTON, between BUTTON_PIN and ground, no resistor. A press: it walks for BUTTON_WALK. A press while it walks: it stops.
// A press after a fall or after o: it gets up, if a setup is saved. Put it on its feet first.
void button() {                    // called 50 times a second
  static byte seen = 0;            // the last readings: three alike in a row count, so a contact that bounces is one press
  static bool down = true, riding = false;      // held since it got power: not a press
  static unsigned long since = 0;
  seen = seen << 1 | (digitalRead(BUTTON_PIN) == LOW);
  if (down && !(seen & 7)) down = false;
  else if (!down && (seen & 7) == 7) {
    down = true;
    if (mode == LIMP) { if (load()) standUp(); else say("Button: no setup is saved yet. c: setup"); }
    else if (mode == STANDING && want[3]) { halt(); say("Button: stop."); }
    else if (mode == STANDING) { heard = millis() - 1000; driveKey('w'); riding = want[3]; since = millis(); }
  }
  if (!riding) return;
  if (mode != STANDING || !want[3]) riding = false;         // something else stopped it
  else if (millis() - since > BUTTON_WALK) { halt(); riding = false; }
  else heard = millis();           // a press needs no second command
}
"""
ARROWS = dict(w="M12 20V5M5 11l7-7 7 7", s="M12 4v15M5 13l7 7 7-7", q="M20 12H5M11 5l-7 7 7 7", e="M4 12h15M13 5l7 7-7 7", a="M8 4L3 9l5 5M3 9h11a6 6 0 0 1 0 12h-3", d="M16 4l5 5-5 5M21 9H10a6 6 0 0 0 0 12h3")
# One servo on the table. The angles are those of the stick, counted from level: it is put on so that the middle of the servo is level
TEST_SKETCH = '''// One {name}, a stick and a bottle of water: how much does it really lift? Written by itwalks. No real board has run this program yet, only a simulated one.
{note}
//
// Open the Serial Monitor (9600 baud). Nothing moves until you ask. One letter is one command:
//   c  to its place at the bottom. Only now screw the stick on: pointing away from the table, 20 degrees below level
//   t  one lift: slowly up, through level, to 20 degrees above it, a moment there, slowly back
//   r  again and again, with a rest between, until x
//   h  to level, and there it stays until x: with a smaller weight, to see how warm it gets
//   f  the other way round, if t goes down: bottle off first, and put the stick on anew
//   x  back to the bottom      o  servo off, at any time
// {jump}.
{includes}#define REMOTE Serial
#define say(text) REMOTE.println(F(text))

const int N = 1;
const float DOWN = -0.35, UP = 0.35;               // rad from level: 20 degrees
const float SLOW = 0.5;                            // rad/s: 29 degrees a second
const unsigned long HOLD = 1000, REST = 5000;      // ms. Below a weight that it cannot lift it pushes for two or three seconds. Longer would burn it
int way = 1;                                       // -1: the other way round
float angle(int, float rad) {{ return way * rad; }}
{driver}

char job = 'o';                                    // the letter that it works on
float at = DOWN, to = DOWN;                        // where the stick is, and where it goes
unsigned long since = 0, next_ = 0;
int lifts = 0;

void key(char c) {{
  if (!c || !strchr("ctrhfxo", c)) return;
  if (c == 'o') {{ servosOff(); job = 'o'; say("Servo off."); return; }}
  if (job == 'o') {{
    if (c != 'c') {{ say("Send c first."); return; }}
    startServos();
    at = DOWN;
  }}
  if (c == 'f') {{ way = -way; at = -at; say("The other way round. When it stands, put the stick on anew, 20 degrees below level."); }}
  if (c == 'c') say("At the bottom. Put the stick on 20 degrees below level, then the bottle, then t.");
  job = c == 'x' || c == 'f' ? 'c' : c;
  to = c == 't' || c == 'r' ? UP : c == 'h' ? 0 : DOWN;
}}

void setup() {{
  REMOTE.begin(9600);
{wire}  startServos();
  say("c: the servo goes to its place. Nothing hangs on it yet, and your fingers are away?");
}}

void loop() {{
  if ((long)(millis() - next_) < 0) return;
  next_ = millis() + 20;                           // 50 times a second
  while (REMOTE.available()) key(REMOTE.read());
  if (job == 'o') return;
  float step = to - at;
  at = fabs(step) < SLOW * 0.02 ? to : at + (step > 0 ? 1 : -1) * SLOW * 0.02;
  sendAll(&at, 1);
  if (at != to) {{ since = millis(); return; }}
  if (to == UP && millis() - since > HOLD) {{
    to = DOWN;
    REMOTE.print(F("Lift ")); REMOTE.print(++lifts); say(". Did the stick come up past level?");
  }} else if (to == DOWN && job == 'r' && millis() - since > REST) to = UP;
}}
'''
