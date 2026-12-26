# Where the servo numbers come from

This table is written from `servos.json` beside this file, the only place where the numbers are kept. itwalks counts with exactly these. Checked in December 2026.

- **measured**: somebody hung a weight on a real one, or put a meter on it, and published the result.
- **measured on a similar one**: the same, but on a sister model.
- **listed**: a data sheet or a shop says so. Nobody is known to have checked it.
- **estimate**: worked out by us, because no source gives it.

No servo was measured for this project. Test your own: the ten-minute test in `parts.md`, then `--servo-test "300 g at 4 cm"`.
1 kg cm = 0.098 N m. 0.10 s for 60 degrees = 10.5 rad/s.

Listings are often too kind. In [one test of 16 cheap servos](https://www.rockcrawler.de/thread/44471-der-servo-test-thread-ist-den-werksangaben-zu-trauen/) (in German, the numbers are in pictures)
they gave 50 to 116% of what their sellers say, the middle one 74%. Most tests are of a single copy, and yours may differ.

## The table

<!-- servos.json, written by web/make_servos.py: do not edit here -->
| Servo | At | Listed, kg cm | We use, kg cm (N m) | Basis | Speed, rad/s | Stall current | Weight |
|---|---|---|---|---|---|---|---|
| SG90 | 5 V | 1.8 | 1.3 (0.124) | measured: 0.8 (1 copy), 1.7 (a shop) | 8.7 | 0.6 A | 9 g |
| ES08MA-II | 4.8 V | 1.5 | 1.5 (0.148) | listed only | 8.7 | estimate | 12 g |
| MG90S | 5 V | 1.8 | 1.2 (0.118) | measured: 0.5 (20 copies from one shop, 2012), 1.2 (1 copy, 1.0 to 1.5 kg cm), 1.7 (a shop) | 10.5 | 0.7 A | 13.4 g |
| MG92B | 5 V | 3.1 | 3.1 (0.304) | listed only | 8.1 | estimate | 13.8 g |
| MG90D | 4.8 V | 2.1 | 2.1 (0.206) | listed only | 10.5 | 0.7 A | 13 g |
| SG92R | 5 V | 2.5 | 2.5 (0.244) | measured, 1 copy | 10.5 | 0.65 A | 9 g |
| HXT900 | 4.8 V | 1.6 | 1.2 (0.118) | listed only | 8.7 | 0.7 A | 9.1 g |
| SF006PRO | 5 V | 5.0 | 5.0 (0.49); lifts 2.2 (0.216) | listed only | 6.2 | 1.2 A | 13.5 g |
| FS90 | 4.8 V | 1.3 | 1.3 (0.127) | listed only | 8.7 | 0.7 A | 9 g |
| HD-1160A | 4.8 V | 2.0 | 2.0 (0.196) | listed only | 8.7 | 0.68 A | 17 g |
| Mini Pupper servo | 6 V | 3.5 | 3.5 (0.343) | listed only | 10.47 | 1.2 A | 12.5 g |
| S3003 | 4.8 V | 3.2 | 3.2 (0.314) | listed only | 4.55 | 0.43 A | 37 g |
| SG5010 | 5 V | 5.5 | 3.6 (0.356) | measured, 1 copy | 5.51 | 0.6 A | 47 g |
| HS-422 | 6 V | 3.9 | 3.9 (0.382) | listed only | 6.54 | 0.75 A | 45.5 g |
| HS-311 | 6 V | 3.7 | 3.7 (0.363) | listed only | 6.98 | 0.8 A | 43 g |
| HS-475HB | 6 V | 5.5 | 5.5 (0.539) | listed only | 5.82 | 1.1 A | 40 g |
| HS-485HB | 6 V | 6.0 | 6.0 (0.588) | listed only | 5.82 | 1.2 A | 45 g |
| HS-645MG | 6 V | 9.6 | 9.6 (0.941) | listed only | 5.24 | 2.5 A | 55.2 g |
| HS-5645MG | 6 V | 12.1 | 12.1 (1.187) | listed only | 5.82 | 2.4 A | 60 g |
| MG995 | 6 V | 11.0 | 9.8 (0.96) | measured: 8.3 (1 copy), 9.8 (1 copy), 10.1 (1 copy) | 7 | 2 A | 55 g |
| MG996R | 6 V | 11.0 | 9.8 (0.96) | measured on a similar one: 8.3 (1 copy), 9.8 (1 copy), 10.1 (1 copy) | 7 | 2 A | 55 g |
| MG946R | 6 V | 13.0 | 9.8 (0.96) | measured on a similar one: 8.3 (1 copy), 9.8 (1 copy), 10.1 (1 copy) | 6.2 | 2 A | 55 g |
| MG958 | 6.6 V | 20.0 | 18.0 (1.77) | measured, 1 copy | 7 | 5 A | 65 g |
| RDS3115 | 6.8 V | 17.0 | 13.4 (1.31) | our estimate | 7.5 | 2.9 A | 60 g |
| DS3218 | 6.8 V | 21.5 | 17.0 (1.67) | measured: 15.4 (1 copy), 18.7 (1 copy) | 7.5 | 3 A | 60 g |
| DS3218 PRO | 6.8 V | 23.5 | 13.9 (1.36) | our estimate | 10.5 | 3.4 A | 60 g |
| RDS3218 | 6.8 V | 25.0 | 19.8 (1.94) | our estimate | 6.2 | 2.9 A | 60 g |
| DS3225 | 6.8 V | 28.0 | 19.9 (1.95) | measured, 1 copy | 7.5 | 3.5 A | 60 g |
| RDS3225 | 6.8 V | 34.5 | 23.5 (2.3) | our estimate | 6.2 | 3.4 A | 60 g |
| DS3225SG | 7.4 V | 25.5 | 22.9 (2.25) | measured, 1 copy | 11.6 | 1.6 A, we count 4.1 | 60 g |
| DS3230 PRO | 6.8 V | 38.0 | 16.7 (1.64) | our estimate | 11.6 | 4.6 A | 60 g |
| DS3235 | 7.4 V | 35.0 | 22.8 (2.24) | measured: 20.7 (1 copy, type not named), 24.9 (1 copy) | 7.6 | 2.84 A | 60 g |
| DS3240 | 6.8 V | 45.0 | 31.6 (3.1) | our estimate | 6.2 | 4.6 A | 60 g |
| DS5160 | 7.4 V | 65.0 | 42.0 (4.12) | our estimate | 7 | 6.4 A | 158 g |
| DS5180 | 7.4 V | 98.0 | 58.8 (5.77) | our estimate | 5 | 6.4 A | 158 g |
| PDI-6221MG | 6 V | 20.3 | 12.3 (1.21) | measured: 11.9 (1 copy), 12.8 (1 copy) | 6.5 | 3.2 A | 62 g |
| PDI-HV5523MG | 7.4 V | 21.4 | 12.6 (1.24) | our estimate | 6.2 | 3 A | 55.6 g |
| CLS6336HV | 7.4 V | 35.6 | 29.5 (2.89) | measured on a similar one | 9.5 | estimate | 63 g |
| LD-20MG | 7 V | 20.0 | 18.9 (1.853) | measured, 1 copy | 5.24 | 2.5 A | 68 g |
| LD-220MG | 7.4 V | 20.0 | 18.9 (1.853) | measured on a similar one | 6.54 | 2.7 A | 68 g |
| LD-27MG | 7.4 V | 20.0 | 19.4 (1.9) | measured, 1 copy | 6.5 | 2.7 A | 68 g |
| LF-20MG | 6.6 V | 20.0 | 21.7 (2.13) | measured: 21.3 (1 copy), 22.1 (1 LW-20MG) | 6.5 | 3.5 A | 60 g |
| TD-8120MG | 7.2 V | 22.8 | 22.8 (2.24) | listed only | 7.5 | 3.4 A | 56 g |
| EZ-Robot HDD | 7.4 V | 19.0 | 19.0 (1.863) | listed only | 4.76 | 3 A | 70 g |
| STS3215 | 7.4 V | 19.5 | 19.5 (1.91) | listed only | 5.5 | 2.5 A | 55 g |
| STS3215-12V | 12 V | 30.0 | 30.0 (2.94) | measured, 1 copy | 4.7 | 2.7 A | 55 g |
| STS3250 | 12 V | 50.0 | 50.0 (4.9) | measured, 1 copy | 8.1 | 4.7 A | 74.5 g |
| SCS0009 | 6 V | 2.3 | 2.3 (0.226) | listed only | 10.5 | 1 A | 13.2 g |
| STS3032 | 6 V | 4.5 | 4.5 (0.441) | listed only | 11.6 | 1.2 A | 20 g |
| HD-1910 | 7.4 V | 15.0 | 10.8 (1.06); lifts 7.1 (0.7) | our estimate | 11.8 | 2 A | 21 g |
| HL-2915 | 12 V | 14.2 | 14.2 (1.393); lifts 9.1 (0.89) | our estimate | 11.5 | 1.5 A, we count 1.6 | 27.8 g |
| ST3020 | 12 V | 25.0 | 25.0 (2.452) | listed only | 6.3 | 2.7 A | 61.7 g |
| SCS15 | 7.4 V | 15.6 | 15.6 (1.53) | listed only | 6.7 | 2.5 A | 58.2 g |
| LX-16A | 7.4 V | 17.0 | 17.0 (1.667) | listed only | 5.5 | 1.9 A | 52 g |
| HTD-45H | 11.1 V | 45.0 | 45.0 (4.413) | listed only | 5.8 | 3 A | 64 g |
| HTS-30HS | 12 V | 30.0 | 30.0 (2.942) | listed only | 10.5 | 3.2 A | 64 g |
| XL330-M288 | 5 V | 5.3 | 5.3 (0.52) | listed only | 10.8 | 1.47 A | 18 g |
| XL430-W250 | 12 V | 15.3 | 15.3 (1.5); lifts 9.7 (0.95) | measured on a similar one | 6.4 | 1.4 A | 57.2 g |
| AX-12A | 12 V | 15.3 | 15.3 (1.5); lifts 7.6 (0.75) | measured: 6.7 (a shop), 8.5 (a university, AX-12+) | 6.2 | 1.5 A | 54.6 g |
| AX-18A | 12 V | 18.4 | 18.4 (1.8); lifts 9.7 (0.95) | measured, 1 copy | 10.2 | 2.2 A | 55.9 g |
| XL-320 | 7.4 V | 4.0 | 4.0 (0.39) | listed only | 11.9 | 1.1 A | 16.7 g |
| XC330-M288 | 5 V | 9.5 | 9.5 (0.93); lifts 6.9 (0.68) | listed only | 8.5 | 1.8 A, we count 1.9 | 23 g |
| XC330-T288 | 12 V | 10.2 | 10.2 (1); lifts 7.2 (0.71) | measured, 1 copy | 7.4 | 0.88 A | 23 g |
| XC430-W240 | 12 V | 19.4 | 19.4 (1.9); lifts 12.7 (1.25) | measured, 1 copy | 7.3 | 1.4 A | 65 g |
| XM430-W210 | 12 V | 30.6 | 30.6 (3); lifts 19.2 (1.88) | measured, 1 copy | 8.1 | 2.3 A, we count 2.4 | 82 g |
| XM430-W350 | 12 V | 41.8 | 41.8 (4.1); lifts 32.6 (3.2) | listed only | 4.8 | 2.3 A | 82 g |
| MX-28 | 12 V | 25.5 | 25.5 (2.5); lifts 14.7 (1.44) | listed only | 5.8 | 1.4 A, we count 1.4 | 77 g |
| MX-64 | 12 V | 61.2 | 61.2 (6); lifts 39.8 (3.9) | our estimate | 6.6 | 4.1 A | 135 g |
| KRS-2552RHV | 11.1 V | 14.0 | 14.0 (1.373) | listed only | 7.5 | 1.3 A | 41.5 g |

## Every number and its source

### SG90

Two tests disagree: a hobbyist's lifted 0.8 kg cm, a shop's 1.7. We count the middle, 1.3, which is also what a second data sheet lists. Many servos sold under this name are copies.

- torque, measured, volts: **measured**, [source](https://www.fadstoobsessions.com/Learning-Electronics/Component-Testing/SG90-Servo-Motor.php). One Tower Pro at 5 V, weights on a lever: it lifted 410 g at 2 cm, 0.82 kg cm, where the tester stopped to spare the gears. At 4 cm it did not lift more than 160 g.
- torque, measured: **measured**, [source](https://protosupplies.com/product/servo-motor-micro-sg90/). A shop that sells them, at 5 V: about 3.75 pounds at 1 cm, 1.7 kg cm, with 0.36 A blocked. It does not say how many it tried.
- claimed, speed, mass, size, volts_min: **listed**, [source](https://towerpro.com.tw/product/sg90-analog/). The maker: 1.8 kg cm and 0.12 s for 60 degrees at 4.8 V, 9 g, 23 x 12.2 x 29 mm.
- torque, current while turning: **listed**, [source](https://docs.baud-dance.com/assets/files/%E8%88%B5%E6%9C%BASG90%E8%A7%84%E6%A0%BC%E4%B9%A6-a814e35ca5db3b0d4da2ff7ae3dc3d01.pdf). Another SG90 sheet lists only 1.3 kg cm at 4.8 V, and 0.09 A while it turns. The shop above measured 0.1 to 0.25 A.
- speed: **measured**, [source](https://github.com/ArminJo/ServoEasing#speed-of-servo-positioning). One SG90 turned 180 degrees in 0.40 s with 4.2 V left at the servo. That fits the listing.
- stall current, volts_max: **listed**, [source](https://www.kjell.com/globalassets/mediaassets/701916_87897_datasheet_en.pdf). Below 0.6 A, 4.8 to 6 V. We keep 0.6, the shop measured 0.36.

### ES08MA-II

No independent test found. One shop lists 1.6 and 2.0 kg cm, another 1.5 and 1.8. We use the lower.

- torque, claimed, speed, mass, size, volts, volts_max: **listed**, [source](https://amainhobbies.com/emax-es08maii-12g-analog-metal-gear-servo-emx-sv-0275/p667829). 21 oz in = 1.5 kg cm and 0.12 s at 4.8 V, 25.2 oz in = 1.8 kg cm and 0.10 s at 6 V, 12 g, 23 x 11.5 x 24 mm, 4.8 to 6 V.
- torque, volts_max: **listed**, [source](https://elektronicavoorjou.nl/en/product/emax-es08ma-ii-mini-servo). 1.6 kg cm at 4.8 V and 2.0 at 6 V, the same speed, weight, size and volts.
- stall current: **estimate**. Estimate: no page that opened gives it. Taken from torque x speed at 55% efficiency.
- current while turning: **estimate**. Estimate: 14 to 36% of the stall current, the range of the cheap servos whose current somebody measured.

### MG90S

Three tests disagree: of 20 copies from one shop in 2012 two thirds lifted 0.5 kg cm and the others less, one of a student team lifted about 1.2, a shop's own 1.7. We count the middle one. Many are copies of the real one: test yours before you buy more. The MG90 without S is a little slower; 20 of those gave 1.2 as well.

- torque, measured, volts: **measured**, [source](https://habr.com/ru/articles/149038/). 20 copies from one shop in 2012, water on a 6 cm arm at 5 V: two thirds lifted 90 ml, 0.54 kg cm, the others less. 20 MG90 without S lifted about 1.2 of their listed 2.2 kg cm.
- torque, measured: **measured**, [source](https://www.arxterra.com/servo-test/). One of a student team stalled with 148 g and 0.45 A. The arm is 7 cm in one sentence and 10 cm in another: 1.0 to 1.5 kg cm. We count 1.2.
- torque, measured, stall current, current while turning: **measured**, [source](https://protosupplies.com/product/servo-motor-micro-mg90s/). A shop that sells them, at 5 V: about 3.75 pounds at 1 cm, 1.7 kg cm, 0.7 A blocked, 0.12 to 0.25 A while it turns. It does not say how many it tried.
- claimed, speed, mass, size, volts_min: **listed**, [source](https://towerpro.com.tw/product/mg90s-3/). The maker: 1.8 kg cm and 0.10 s at 4.8 V, 13.4 g, 22.8 x 12.2 x 28.5 mm.
- speed: **measured**, [source](https://github.com/ArminJo/ServoEasing#speed-of-servo-positioning). One MG90S turned 180 degrees in 0.33 s with 4.2 V left at the servo. That fits the listing.
- volts_max: **listed**, [source](https://akizukidenshi.com/catalog/g/g113227/). 4.8 to 6 V. The maker also gives a strength at 6.6 V but calls 4.8 V the operating voltage.
- notes: **listed**, [source](https://vorpalrobotics.com/wiki/index.php/Tower_Pro_MG90S_Vs._Clones). A maker of hexapod kits looked at thousands of false ones: usually less than half the strength, and 10 to 15% with bad gears.

### MG92B

No independent test found. For 6 V the maker lists 0.08 s, which does not fit its 0.13 s at 5 V: do not count on that speed.

- torque, claimed, speed, mass, size, volts, volts_max: **listed**, [source](https://towerpro.com.tw/product/mg92b/). The maker: 3.1 kg cm and 0.13 s at 5.0 V, 3.5 kg cm at 6.0 V, 13.8 g, 22.8 x 12 x 31 mm, 5.0 to 6.6 V.
- spline: **listed**, [source](https://www.adafruit.com/product/2307). 20 teeth.
- stall current: **estimate**. Estimate: no page that opened gives it. Taken from torque x speed at 55% efficiency.
- current while turning: **estimate**. Estimate: 14 to 36% of the stall current, the range of the cheap servos whose current somebody measured.

### MG90D

The digital brother of the MG90S, with two ball bearings. No independent test found, and the MG90S gave only two thirds of its listing, so do not rely on 2.1 kg cm. An MG90D sold as 360 degrees turns for ever and cannot be a leg.

- torque, claimed, speed, mass, size, volts, volts_max: **listed**, [source](https://towerpro.com.tw/product/mg90d-2/). The maker: 2.1 kg cm and 0.10 s at 4.8 V, 2.4 kg cm at 6.6 V, 13 g, 22.8 x 12.2 x 28.5 mm, 4.8 to 6.6 V.
- spline: **listed**, [source](https://www.adafruit.com/product/1143). 20 teeth, the same strength and speed.
- stall current, current while turning: **similar**, [source](https://protosupplies.com/product/servo-motor-micro-mg90s/). Nobody lists it for the MG90D. An MG90S, as big and as fast, took 0.7 A blocked and 0.12 to 0.25 A turning at 5 V.

### SG92R

Looks like an SG90 and lifts more. The only test is by a shop that sells it, and it found exactly the listing. For the SG90 the same shop found twice what a hobbyist did, so 2.5 kg cm may be too kind.

- torque, measured, stall current, volts: **measured**, [source](https://protosupplies.com/product/servo-motor-micro-sg92r/). The shop's own test at 5 V: about 5.5 pounds at 1 cm, 2.5 kg cm, 0.65 A blocked, 0.1 to 0.3 A while it moves. It does not say how many it tried.
- claimed, speed, mass, size, volts_min: **listed**, [source](https://towerpro.com.tw/product/sg92r-7/). The maker: 2.5 kg cm and 0.1 s at 4.8 V, 9 g, 23 x 12.2 x 27 mm.
- volts_max: **listed**, [source](https://www.adafruit.com/product/169). 3 to 6 V, 4.8 V nominal.
- current while turning: **estimate**. Estimate: 14 to 36% of the stall current, the range of the cheap servos whose current somebody measured.

### HXT900

From older builds. Two listings disagree, 1.6 and 1.2 kg cm at 4.8 V, and we use the lower. Its case is low: 22 mm, an SG90 has 29.

- torque, claimed, volts, volts_max: **listed**, [source](https://parkflyer.ru/rc/planes/servomashinki/). A comparison, in Russian: HobbyKing gives 1.6 kg cm for 4.8 V, Servo Database gives it for 6 V and 1.2 kg cm for 4.8 V.
- speed, mass, size: **listed**, [source](http://electronics-inf-ua.1gb.ua/P36.files/Hextronik_HXT900.pdf). 0.12 s at 4.8 V, 9.1 g, 21 x 12 x 22 mm. This sheet says 1.6 kg cm.
- stall current, current while turning: **measured**, [source](https://forum.arduino.cc/t/servo-current/136742). One owner: 0.7 A blocked, 0.1 A sweeping without load. Volts and method not given.

### SF006PRO

The servo of the PiDog V2. By its factory's own test it moves a weight of 2.2 kg cm and holds 5. After 5 seconds blocked it cuts its current to a fifth. Its shaft has 40 teeth, so the arms of other servos do not fit.

- torque, lift, claimed, rated, speed, mass, size, stall current, current while turning, volts, volts_max, spline: **listed**, [source](https://docs.sunfounder.com/projects/pidog/en/latest/_downloads/ebc51d6878d71e00c488b9e0bf565462/sf006pro-datasheet.pdf). The factory's sheet, at 5 V: moves at least 2.2 kg cm (weights), at least 5 kg cm blocked (torque meter), rated 0.75, 0.17 s, at most 1.2 A blocked and 0.35 A turning; 13.5 g, 22.8 x 12 x 27.2 mm, 4 to 6 V.

### FS90

A plastic 9 g servo with a complete and modest data sheet. No independent torque test found.

- torque, claimed, speed, mass, size, stall current, current while turning, volts, volts_max, spline: **listed**, [source](https://www.pololu.com/file/0J1435/FS90-specs.pdf). The maker's sheet: 1.3 kg cm, 0.12 s, 0.7 A blocked and 0.1 A turning at 4.8 V; 1.5 kg cm, 0.10 s and 0.8 A at 6 V; 9 g, 23.2 x 12.5 x 22 mm, 20 teeth.
- stall current: **measured**, [source](https://www.pololu.com/product/2818/specs). Pololu's own test: 0.6 A blocked at 6 V, where the sheet says 0.8.

### HD-1160A

A size between micro and standard: it does not fit where an SG90 does. No independent test found.

- torque, claimed, speed, mass, stall current, current while turning, volts, volts_max, spline: **listed**, [source](https://www.pololu.com/file/0J318/HD-1160A.pdf). The maker's sheet: 2 kg cm, 0.12 s, 0.68 A blocked and 0.16 A turning at 4.8 V; 2.7 kg cm, 0.11 s and 0.8 A at 6 V; 17 g, 25 teeth, 4.5 to 6 V.
- size: **listed**, [source](https://www.pololu.com/product/1046/specs). 28 x 13.2 x 29.6 mm. Pololu no longer sells it.

### Mini Pupper servo

Servo of the first MangDang Mini Pupper, 12 in each. MangDang's own post gives the 3.5 kg cm for 5 V, the shop for 6 V. No test found.

- torque, claimed, speed, mass, stall current, current while turning, rated, volts, volts_max, spline: **listed**, [source](https://ozrobotics.com/shop/high-performance-robot-digital-servo/). At 6 V: 3.5 kg cm, rated 1.15 kg cm, 0.1 s, 1.2 A blocked, 0.17 A turning; 12.5 g, 4.8 to 7.4 V, 25 teeth.
- torque, volts_max: **listed**, [source](https://hackaday.io/project/180171/log/199682). The makers of the Mini Pupper: 2.8 kg cm at 3.5 V, 3.5 kg cm at 5 V, 3.5 to 7.4 V.
- size: **estimate**. Estimate: 23.2 x 12 x 25.5 mm, seen only in a search result. The shop's page did not open.

### S3003

Slow, and no longer made. No independent torque test found.

- torque, claimed, speed, mass, volts, volts_max: **listed**, [source](https://futabausa.com/product/s3003/). The maker: 44.4 oz in = 3.2 kg cm and 0.23 s at 4.8 V, 56.9 oz in = 4.1 kg cm and 0.19 s at 6 V, 1.3 oz.
- size, mass: **listed**, [source](https://www.botnroll.com/en/servos/2787-futaba-s3003-servo-motor.html). 39.9 x 20.1 x 36.1 mm, 37 g.
- stall current, current while turning: **measured**, [source](https://www.polytechforum.com/air/futaba-s3003-servo-current-draw-50231-.htm). Two used ones at 5.1 V: 0.43 A blocked, 0.105 A turning.

### SG5010

A shop lifted over 8 pounds on a 1 cm arm, two thirds of the listing. An older listing, 3.1 kg cm at 4.8 V, fits that better. Plastic gears.

- torque, measured, stall current, volts: **measured**, [source](https://protosupplies.com/product/servo-motor-sg-5010/). The shop's own test at 5 V: over 8 pounds at 1 cm, 3.6 kg cm, 0.6 A blocked, 0.1 to 0.3 A while it moves. It does not say how many it tried.
- claimed, speed, mass, size, volts_max: **listed**, [source](https://towerpro.com.tw/product/sg5010-4/). The maker: 5.5 kg cm and 0.19 s at 4.8 V, 47 g, 40.6 x 20.5 x 38 mm, 4.8 to 6 V.
- notes: **listed**, [source](https://forum.arduino.cc/t/54796). A hexapod builder in 2011 quotes 3.1 and 4.5 kg cm for 4.8 and 6 V.
- spline: **listed**, [source](https://www.adafruit.com/product/155). 25 teeth.
- current while turning: **estimate**. Estimate: 14 to 36% of the stall current, the range of the cheap servos whose current somebody measured.

### HS-422

Plastic gears. Shops still print the older 4.1 kg cm. The HS-425BB is the same with ball bearings. No independent torque test found.

- torque, claimed, speed, mass, size, volts, volts_max, stall current, current while turning, spline: **listed**, [source](https://cdn.sparkfun.com/assets/1/1/f/a/3/HCS_HS-422_Specsheet_v2.2__102623.pdf). The maker's sheet of 2023: 3.1 kg cm and 0.21 s at 4.8 V; 3.9 kg cm, 0.16 s, 0.75 A blocked and 0.18 A turning at 6 V; 45.5 g, 40.6 x 19.8 x 36.5 mm, 24 teeth, 4.8 to 6 V.
- stall current, current while turning: **measured**, [source](https://www.phidgets.com/?prodid=150). A shop, on its own controller at 5 V: 0.52 A blocked, 0.13 A turning.

### HS-311

Plastic gears. The HS-322HD has the same numbers and tougher gears. No independent torque test found.

- torque, claimed, speed, mass, size, volts, volts_max, stall current, current while turning, spline: **listed**, [source](https://www.hiteccs.com/actuators/product-details/HS-311). The maker: 3.0 kg cm and 0.19 s at 4.8 V; 3.7 kg cm, 0.15 s, 0.8 A blocked and 0.18 A turning at 6 V; 43 g, 40 x 20 x 36.5 mm, 24 teeth, 4.8 to 6 V.

### HS-475HB

No longer made, the HS-485HB took its place. No independent torque test found.

- torque, claimed, speed, mass, size, volts, volts_max: **listed**, [source](https://www.amainhobbies.com/hitec-hs475hb-heavy-duty-ball-bearing-servo-hrc33475s/p18369). 61.1 oz in = 4.4 kg cm and 0.23 s at 4.8 V, 76.3 oz in = 5.5 kg cm and 0.18 s at 6 V, 40 g, 38.8 x 19.8 x 36 mm.
- stall current, spline: **similar**, [source](https://www.pololu.com/product/695). Its digital sister HS-5475HB, with the same strength, speed and size: 1.1 A blocked at 6 V, 24 teeth.
- current while turning: **estimate**. Estimate: 14 to 36% of the stall current, the range of the cheap servos whose current somebody measured.

### HS-485HB

Plastic (Karbonite) gears. The HS-488HB is the same with 25 teeth. No independent torque test found.

- torque, claimed, speed, mass, size, volts, volts_max, stall current, current while turning, spline: **listed**, [source](https://www.hiteccs.com/actuators/product-details/HS-485HB). The maker: 4.8 kg cm and 0.22 s at 4.8 V; 6 kg cm, 0.18 s, 1.2 A blocked and 0.2 A turning at 6 V; 45 g, 39.8 x 19.8 x 38 mm, 24 teeth, 4.8 to 6 V.
- stall current, current while turning: **measured**, [source](https://www.phidgets.com/?prodid=243). A shop's own test at 5 V: 0.75 A blocked, 0.15 A turning.

### HS-645MG

Seems to keep its promise: with 0 to 2 kg cm on it one copy slowed down in a way that points to 7.2 kg cm at 5 V, where the listing means about 8. The digital HS-5645MG looks the same but is stronger.

- torque, claimed, speed, mass, size, volts, volts_max, current while turning, spline: **listed**, [source](https://www.hiteccs.com/actuators/product-details/HS-645MG). The maker: 7.7 kg cm and 0.24 s at 4.8 V, 9.6 kg cm and 0.20 s at 6 V, 0.35 and 0.45 A turning, 55.2 g, 40.6 x 19.8 x 37.8 mm, 24 teeth, 4.8 to 6 V.
- stall current: **listed**, [source](https://www.horizonhobby.com/product/hs-645mg-high-torque-metal-gear-premium-sport-servo/HRC32645S.html). 2.5 A blocked, volts not stated. A shop measured 1.8 A at 5 V (phidgets.com).
- notes, current while turning: **measured**, [source](http://www.ofremmi.info/Technic/ServoTesting/ServoTestResults/Testresult%20summary%20Hitec%20HS-645MG.JPG). Ola Fremming's bench, one copy at 5 V: 0.219 s for 60 degrees without load, 0.304 s with 2 kg cm; 0.106 A turning, first peak 2.16 A.

### HS-5645MG

The digital version of the HS-645MG, a quarter stronger on paper. No independent torque test found.

- torque, claimed, speed, mass, size, volts, volts_max, current while turning, spline: **listed**, [source](https://www.hiteccs.com/actuators/product-details/HS-5645MG). The maker: 10.3 kg cm and 0.23 s at 4.8 V, 12.1 kg cm and 0.18 s at 6 V, 0.35 and 0.45 A turning, 60 g, 40.6 x 19.8 x 37.8 mm, 24 teeth, 4.8 to 6 V.
- stall current: **listed**, [source](https://www.horizonhobby.com/product/hs-5645mg-standard-digital-high-torque-metal-gear-servo/HRC35645S.html). 2.4 A blocked, volts not stated.

### MG995

Three tests at 6 V gave 8.3, 9.8 and 10.1 kg cm. Shops sell it as 10 to 15 kg.

- torque, measured, stall current, volts: **measured**, [source](https://www.rockcrawler.de/thread/44471-der-servo-test-thread-ist-den-werksangaben-zu-trauen/). One MG995 at 6 V: 9.8 kg cm and 2.0 A, the means of three pulls on a luggage scale. At 7.2 V 10.8 kg cm and 2.6 A.
- torque, measured, at: **measured**, [source](https://www.robot-maker.com/forum/topic/11846-un-banc-de-test-de-couple-moteurservo/page-6). A French builder's bench, one MG995 just under 6 V: 10.1 kg cm. Quoted there from the Servormances bench: 6.7 kg cm at 5 V and 8.3 at 6 V. We count the middle one of the three at 6 V.
- claimed, speed, mass, size, volts, volts_max, spline: **listed**, [source](https://towerpro.com.tw/product/mg995-robot-servo-180-rotation/). The maker: 11 kg cm and 0.15 s at 6 V, 9.4 kg cm and 0.19 s at 4.8 V, 55 g, 40.7 x 19.7 x 42.9 mm, 4.8 to 6.6 V. Futaba arms fit, and those have 25 teeth.
- current while turning: **measured**, [source](https://protosupplies.com/product/servo-motor-mg995/). A shop at 5 V: 0.17 to 0.4 A turning without load, 1.3 to 1.5 A blocked.

### MG996R

The strength is that of three MG995, which have the same data sheet. One MG996R carried 6.5 kg cm at 5 V without trouble; nobody we could read looked for its limit. Shops sell it as 10 to 15 kg.

- torque, stall current, volts: **similar**, [source](https://www.rockcrawler.de/thread/44471-der-servo-test-thread-ist-den-werksangaben-zu-trauen/). One MG995 at 6 V: 9.8 kg cm and 2.0 A, the means of three pulls on a luggage scale. At 7.2 V 10.8 kg cm and 2.6 A.
- torque, at: **similar**, [source](https://www.robot-maker.com/forum/topic/11846-un-banc-de-test-de-couple-moteurservo/page-6). A French builder's bench, one MG995 just under 6 V: 10.1 kg cm. Quoted there from the Servormances bench: 6.7 kg cm at 5 V and 8.3 at 6 V. We count the middle one of the three at 6 V.
- claimed, speed, mass, size, volts, volts_max, spline: **listed**, [source](https://towerpro.com.tw/product/mg996r/). The maker: 11 kg cm and 0.15 s at 6 V, 9.4 kg cm and 0.19 s at 4.8 V, 55 g, 40.7 x 19.7 x 42.9 mm, 4.8 to 6.6 V. Futaba arms fit, and those have 25 teeth.
- current while turning: **measured**, [source](https://protosupplies.com/product/servo-motor-mg996-180-degree-rotation/). A shop at 5 V: 0.17 to 0.4 A turning without load, 1.3 to 1.5 A blocked.
- notes: **measured**, [source](https://forum.arduino.cc/t/628856). One MG996R carried 1.29 kg at 5 cm with 5 V at its plug and nearly 1 A. Behind a breadboard only 2.5 to 3.5 V arrived, and it dropped the same weight.

### MG946R

Listed with 13 kg cm, but that cannot be true: it is more power than its listed 1.2 A bring in. We use the tests of its brother MG995. No test of an MG946R found.

- torque, stall current, volts: **similar**, [source](https://www.rockcrawler.de/thread/44471-der-servo-test-thread-ist-den-werksangaben-zu-trauen/). One MG995 at 6 V: 9.8 kg cm and 2.0 A, the means of three pulls on a luggage scale. At 7.2 V 10.8 kg cm and 2.6 A.
- torque, at: **similar**, [source](https://www.robot-maker.com/forum/topic/11846-un-banc-de-test-de-couple-moteurservo/page-6). A French builder's bench, one MG995 just under 6 V: 10.1 kg cm. Quoted there from the Servormances bench: 6.7 kg cm at 5 V and 8.3 at 6 V. We count the middle one of the three at 6 V.
- claimed, speed, mass, size, volts, volts_max, spline: **listed**, [source](https://towerpro.com.tw/product/mg946r/). The maker: 13 kg cm and 0.17 s at 6 V, 10.5 kg cm and 0.20 s at 4.8 V, 1.2 A blocked, 55 g, 40.7 x 19.7 x 42.9 mm, 4.8 to 6.6 V. Futaba arms fit, and those have 25 teeth.
- current while turning: **similar**, [source](https://protosupplies.com/product/servo-motor-mg995/). An MG995 at 5 V: 0.17 to 0.4 A turning without load.

### MG958

Strong but hungry: a robot dog builder measured 5 A blocked, three times what the maker lists. Size regulators from his number.

- torque, measured, stall current, volts: **measured**, [source](https://github.com/GitHub-Xuming/robot_dog). The builder of a dog with 12 of them: 18 kg cm and 5 A blocked, measured at 6.6 V. Method and number of copies not given.
- claimed, speed, mass, size, volts_max, spline: **listed**, [source](https://towerpro.com.tw/product/mg958/). The maker: 20 kg cm at 6.6 V, 18 kg cm and 0.18 s at 4.8 V, 0.15 s at 6 V, 65 g, 40.2 x 20.1 x 36.8 mm, 4.8 to 6.6 V. Its 1.6 A blocked cannot be true. Futaba arms fit, and those have 25 teeth.
- current while turning: **estimate**. Estimate: 14 to 36% of the stall current, the range of the cheap servos whose current somebody measured.

### RDS3115

Sold as 15 kg, with a second shaft at the back for brackets. The DS3115 is as strong without that shaft. Not for a 2S LiPo without a regulator.

- torque: **estimate**, [source](https://www.rockcrawler.de/thread/44471-der-servo-test-thread-ist-den-werksangaben-zu-trauen/). Estimate, nobody tested this type. Six copies of the maker's other servos gave 79% of their listing on average, here 13.4 kg cm. We count that. Expect 20% more or less.
- claimed, speed, mass, size, volts, volts_max: **listed**, [source](https://evelta.com/content/datasheets/561-RDS3115-180.pdf). The maker's sheet: 17 kg cm and 0.14 s at 6.8 V, 15 kg cm at 5 V, 60 g, 40 x 20 x 40 mm, 4.8 to 6.8 V.
- stall current: **similar**, [source](https://www.rockcrawler.de/thread/44471-der-servo-test-thread-ist-den-werksangaben-zu-trauen/?pageNo=4). The maker lists 2.5 A. A DS3218MG took 3.0 A blocked where its sheet says 2.6, a DS3225MG 3.5 instead of 2.9, so we add 18%.
- spline: **listed**, [source](https://ds-servo.ru/product/servomashinka-rds3115-180-17kg-0-14sek-6-8v-tsifrovaya-s-metallicheskimi-shesternyami/). 25 teeth.
- current while turning: **estimate**. Estimate: 14 to 36% of the stall current, the range of the cheap servos whose current somebody measured.

### DS3218

Two copies gave 15.4 and 18.7 kg cm. The weak one ran unevenly, so a healthy one may give 1.8 N m. The DS3218 PRO and the RDS3218 are other servos. Not for a 2S LiPo without a regulator.

- torque, measured, stall current, at: **measured**, [source](https://www.rockcrawler.de/thread/44471-der-servo-test-thread-ist-den-werksangaben-zu-trauen/?pageNo=4). Two copies at 6.8 V: 15.4 and 18.7 kg cm, 3.0 A both times. The first is on page 1 of the thread. At 6 V they gave 78% of that, at 5 V the better one 71%.
- claimed, speed, mass, size, volts, volts_max: **listed**, [source](https://evelta.com/content/datasheets/561-DS3218-180.pdf). The maker's sheet: 21.5 kg cm and 0.14 s at 6.8 V, 18 kg cm at 5 V, 60 g, 40 x 20 x 40.5 mm, 4.8 to 6.8 V.
- spline: **listed**, [source](https://ds-servo.ru/product/servomashinka-ds3218-180-21-5kg-0-14sek-6-8v-tsifrovaya-vlagozashchishchyennyy-s-metallicheskimi-she/). 25 teeth.
- also: **listed**, [source](https://images-na.ssl-images-amazon.com/images/I/81Lbgu+nG6L.pdf). Miuzei's sheet for its 20 kg servo names the DS3218. ANNIMOS sells it under its own name too.
- volts_max: **measured**, [source](https://groups.google.com/g/stanford-quadrupeds/c/WUP19JcmwEQ). A builder ran them straight from a 2S pack: the leg servos got hot, and one died of a burnt transistor.
- current while turning: **estimate**. Estimate: 14 to 36% of the stall current, the range of the cheap servos whose current somebody measured.

### DS3218 PRO

Listed stronger than the DS3218, but it is geared faster, so it should lift less, not more. Not for a 2S LiPo without a regulator.

- torque: **estimate**, [source](https://www.rockcrawler.de/thread/44471-der-servo-test-thread-ist-den-werksangaben-zu-trauen/). Estimate, nobody tested this type. Six copies of the maker's other servos gave 79% of their listing on average, here 18.6 kg cm. The listed speed and amps allow only 13.9, so we count that. Expect 20% more or less.
- claimed, speed, mass, size, volts, volts_max: **listed**, [source](https://evelta.com/content/datasheets/561-DS3218PRO-180.pdf). The maker's sheet: 23.5 kg cm and 0.1 s at 6.8 V, 21 kg cm at 5 V, 60 g, 40 x 20 x 40.5 mm, 4.8 to 6.8 V, gears 1 to 236.
- stall current: **similar**, [source](https://www.rockcrawler.de/thread/44471-der-servo-test-thread-ist-den-werksangaben-zu-trauen/?pageNo=4). The maker lists 2.9 A. A DS3218MG took 3.0 A blocked where its sheet says 2.6, a DS3225MG 3.5 instead of 2.9, so we add 18%.
- spline: **listed**, [source](https://ds-servo.ru/product/servoprivod-ds3218pro-180-23-5kg-0-1sek-6-8v-tsifrovoy-vlagozashchishchyennyy-s-metallicheskimi-shes/). 25 teeth.
- current while turning: **estimate**. Estimate: 14 to 36% of the stall current, the range of the cheap servos whose current somebody measured.

### RDS3218

Not a DS3218 with a second shaft: it is geared lower, so it is slower and listed stronger, and its case lacks the screw holes of the DS3218. Not for a 2S LiPo without a regulator.

- torque: **estimate**, [source](https://www.rockcrawler.de/thread/44471-der-servo-test-thread-ist-den-werksangaben-zu-trauen/). Estimate, nobody tested this type. Six copies of the maker's other servos gave 79% of their listing on average, here 19.8 kg cm. We count that. Expect 20% more or less.
- claimed, speed, mass, size, volts, volts_max: **listed**, [source](https://evelta.com/content/datasheets/561-RDS3120-180.pdf). The maker's sheet of the RDS3120: 25 kg cm and 0.17 s at 6.8 V, 21.5 kg cm at 5 V, 60 g, 40 x 20 x 40 mm, 4.8 to 6.8 V. The RDS3218 is sold with the same numbers.
- stall current: **similar**, [source](https://www.rockcrawler.de/thread/44471-der-servo-test-thread-ist-den-werksangaben-zu-trauen/?pageNo=4). The maker lists 2.5 A. A DS3218MG took 3.0 A blocked where its sheet says 2.6, a DS3225MG 3.5 instead of 2.9, so we add 18%.
- spline: **similar**, [source](https://ds-servo.ru/product/servomashinka-rds3115-180-17kg-0-14sek-6-8v-tsifrovaya-s-metallicheskimi-shesternyami/). 25 teeth on the RDS3115 of the same series.
- current while turning: **estimate**. Estimate: 14 to 36% of the stall current, the range of the cheap servos whose current somebody measured.

### DS3225

The usual MG type. The RDS3225 and the coreless DS3225SG are other servos. Not for a 2S LiPo without a regulator.

- torque, measured, stall current, at: **measured**, [source](https://www.rockcrawler.de/thread/44471-der-servo-test-thread-ist-den-werksangaben-zu-trauen/?pageNo=4). One copy: 19.9 kg cm and 3.5 A at 6.8 V, 19.3 kg cm at 6 V, 16.1 at 5 V. Blocked, only 5.3 of the 6.8 V reached its board.
- claimed, speed, mass, size, volts, volts_max: **listed**, [source](https://evelta.com/content/datasheets/561-DS3225-180.pdf). The maker's sheet: 28 kg cm and 0.14 s at 6.8 V, 24.5 kg cm at 5 V, 60 g, 40 x 20 x 40.5 mm, 4.8 to 6.8 V. Shops say 25.
- spline: **listed**, [source](https://ds-servo.ru/product/servomashinka-ds3225-180-28kg-0-14sek-6-8v-tsifrovaya-vlagozashchishchyennyy-s-metallicheskimi-shest/). 25 teeth.
- current while turning: **estimate**. Estimate: 14 to 36% of the stall current, the range of the cheap servos whose current somebody measured.

### RDS3225

Sold as 25 kg, with a second shaft at the back for brackets, and not a DS3225. The DS3230, sold as 30 kg, has the same listing without that shaft. The listing promises more power than goes in, which cannot be. Not for a 2S LiPo without a regulator.

- torque: **estimate**, [source](https://www.rockcrawler.de/thread/44471-der-servo-test-thread-ist-den-werksangaben-zu-trauen/). Estimate, nobody tested this type. Six copies of the maker's other servos gave 79% of their listing on average, here 27.3 kg cm. The listed speed and amps allow only 23.5, so we count that. Expect 20% more or less.
- claimed, speed, mass, size, volts, volts_max: **listed**, [source](https://evelta.com/content/datasheets/561-RDS3225-180.pdf). The maker's sheet: 34.5 kg cm and 0.17 s at 6.8 V, 29.5 kg cm at 5 V, 60 g, 40 x 20 x 40 mm, 4.8 to 6.8 V. The DS3230 has the same numbers.
- stall current: **similar**, [source](https://www.rockcrawler.de/thread/44471-der-servo-test-thread-ist-den-werksangaben-zu-trauen/?pageNo=4). The maker lists 2.9 A. A DS3218MG took 3.0 A blocked where its sheet says 2.6, a DS3225MG 3.5 instead of 2.9, so we add 18%.
- spline: **listed**, [source](https://ds-servo.ru/product/servomashinka-ds3230-180-34-5kg-0-17sek-6-8v-tsifrovaya-vlagozashchishchyennyy-s-metallicheskimi-she/). 25 teeth on the DS3230.
- current while turning: **estimate**. Estimate: 14 to 36% of the stall current, the range of the cheap servos whose current somebody measured.

### DS3225SG

Coreless. The measured 1.6 A does not fit its speed, so we count with more. Do not size a regulator from 1.6 A.

- torque, measured, claimed, stall current, at, volts, volts_max: **measured**, [source](https://www.rockcrawler.de/thread/44471-der-servo-test-thread-ist-den-werksangaben-zu-trauen/). One copy at 7.4 V: 22.9 kg cm and 1.6 A. At 6 V: 22.2 kg cm and 2.35 A. Its listing: 25.5 kg cm at 7.4 V, 5 to 7.4 V.
- speed, mass, size, spline: **listed**, [source](https://ds-servo.ru/product/servomashinka-l-ds3225-270-30kg-0-08sek-8-4v-tsifrovaya-s-metallicheskimi-shesternyami/). A DSSERVO shop today: 0.09 s at 7.4 V, 60 g, 40 x 20 x 40.5 mm, 25 teeth, 25 kg cm at 7.4 V, and now up to 8.4 V and 3.2 A. We keep the lower limit.
- current while turning: **estimate**. Estimate: 14 to 36% of the stall current, the range of the cheap servos whose current somebody measured.

### DS3230 PRO

The fast type. Its listing promises 1.6 times the power that goes in, which cannot be: with its own speed and amps it can give little more than half of the 38 kg cm at best. Not for a 2S LiPo without a regulator.

- torque: **estimate**, [source](https://www.rockcrawler.de/thread/44471-der-servo-test-thread-ist-den-werksangaben-zu-trauen/). Estimate, nobody tested this type. Six copies of the maker's other servos gave 79% of their listing on average, here 30.0 kg cm. The listed speed and amps allow only 16.7, so we count that. Expect 20% more or less.
- claimed, speed, mass, size, volts, volts_max: **listed**, [source](https://evelta.com/content/datasheets/561-DS3230PRO-180.pdf). The maker's sheet: 38 kg cm and 0.09 s at 6.8 V, 28.5 kg cm at 5 V, 60 g, 40 x 20 x 40.5 mm, 4.8 to 6.8 V, gears 1 to 221.
- stall current: **similar**, [source](https://www.rockcrawler.de/thread/44471-der-servo-test-thread-ist-den-werksangaben-zu-trauen/?pageNo=4). The maker lists 3.9 A. A DS3218MG took 3.0 A blocked where its sheet says 2.6, a DS3225MG 3.5 instead of 2.9, so we add 18%.
- spline: **listed**, [source](https://ds-servo.ru/product/servoprivod-ds3230pro-180-38kg-0-09sek-6-8v-tsifrovoy-vlagozashchishchyennyy-s-metallicheskimi-shest/). 25 teeth.
- current while turning: **estimate**. Estimate: 14 to 36% of the stall current, the range of the cheap servos whose current somebody measured.

### DS3235

Sold as 35 kg. Two copies gave 25 and 21 kg cm; the second tester does not name the type. Two servos carry this name: the coreless one is blue and takes 5 to 7.4 V (8.4 V by today's listing), the one with an ordinary motor is pink or red, takes 6.8 V at most, and nobody tested it. Look at yours before you connect a 2S LiPo.

- torque, measured, at: **measured**, [source](https://www.rockcrawler.de/thread/44471-der-servo-test-thread-ist-den-werksangaben-zu-trauen/?pageNo=2). One copy of the SG type at 7.4 V: 24.9 kg cm, 22.8 at 6 V, from the supply of a car's speed controller.
- torque, measured, speed, stall current, current while turning: **measured**, [source](https://hackaday.io/project/181045-zues-quadrupedal-robot/details). The builder of the robot dog ZUES, one coreless servo sold as 35 kg at 7.4 V: 20.7 kg cm, 72 rpm, 2.84 A blocked, 0.25 A turning. He does not name the type.
- claimed, mass, size, volts, volts_max: **listed**, [source](https://hajim.rochester.edu/me/sites/kelley/me240/DS3235-270_datasheet.pdf). The maker's older sheet: 35 kg cm at 7.4 V, 60 g, 40 x 20 x 38.5 mm, 5 to 7.4 V. A shop today lists 30 kg cm at 7.4 V, 35 at 8.4 V.
- spline: **listed**, [source](https://ds-servo.ru/product/servomashinka-l-ds3235-180-35kg-0-11sek-8-4v-tsifrovaya-s-metallicheskimi-shesternyami/). 25 teeth, blue, coreless.
- notes: **listed**, [source](https://ds-servo.ru/product/servomashinka-ds3235-180-42kg-0-12sek-6-8v-tsifrovaya-vlagozashchishchyennyy-s-metallicheskimi-shest/). The DS3235 with an ordinary motor: 4.8 to 6.8 V, 42 kg cm listed.

### DS3240

Sold as 40 kg. The listing promises more power than goes in, which cannot be. Try one before you buy more. Not for a 2S LiPo without a regulator.

- torque: **estimate**, [source](https://www.rockcrawler.de/thread/44471-der-servo-test-thread-ist-den-werksangaben-zu-trauen/). Estimate, nobody tested this type. Six copies of the maker's other servos gave 79% of their listing on average, here 35.6 kg cm. The listed speed and amps allow only 31.6, so we count that. Expect 20% more or less.
- claimed, speed, mass, size, volts, volts_max: **listed**, [source](https://evelta.com/content/datasheets/561-DS3240-180.pdf). The maker's sheet: 45 kg cm and 0.17 s at 6.8 V, 36 kg cm at 5 V, 60 g, 40 x 20 x 40.5 mm, 4.8 to 6.8 V.
- stall current: **similar**, [source](https://www.rockcrawler.de/thread/44471-der-servo-test-thread-ist-den-werksangaben-zu-trauen/?pageNo=4). The maker lists 3.9 A. A DS3218MG took 3.0 A blocked where its sheet says 2.6, a DS3225MG 3.5 instead of 2.9, so we add 18%.
- spline: **listed**, [source](https://ds-servo.ru/product/servomashinka-ds3240-180-45kg-0-17sek-6-8v-tsifrovaya-vlagozashchishchyennyy-s-metallicheskimi-shest/). 25 teeth.
- current while turning: **estimate**. Estimate: 14 to 36% of the stall current, the range of the cheap servos whose current somebody measured.

### DS5160

Sold as 60 kg. The same case as the DS5180, much bigger than a standard servo: it needs its own brackets and horns. The listing promises more power than goes in, which cannot be. Our estimate leans on smaller servos of the maker, so try one before you buy more.

- torque: **estimate**, [source](https://www.rockcrawler.de/thread/44471-der-servo-test-thread-ist-den-werksangaben-zu-trauen/). Estimate, nobody tested this type. Six copies of the maker's other servos gave 79% of their listing on average, here 51.4 kg cm. The listed speed and amps allow only 42.0, so we count that. Expect 20% more or less.
- claimed, speed, mass, size, volts, volts_max: **listed**, [source](https://evelta.com/content/datasheets/561-DS5160-180.pdf). The maker's sheet: 65 kg cm and 0.15 s at 7.4 V, 58 kg cm at 6 V, 70 at 8.4 V, 158 g, 65 x 30 x 48 mm, 6 to 8.4 V.
- stall current: **similar**, [source](https://www.rockcrawler.de/thread/44471-der-servo-test-thread-ist-den-werksangaben-zu-trauen/?pageNo=4). The maker lists 5.4 A. A DS3218MG took 3.0 A blocked where its sheet says 2.6, a DS3225MG 3.5 instead of 2.9, so we add 18%.
- spline: **listed**, [source](https://ds-servo.ru/product/servomashinka-rds5160-180-70kg-0-13sek-8-4v-tsifrovaya-s-metallicheskimi-shesternyami/). 18 teeth on the RDS5160.
- current while turning: **estimate**. Estimate: 14 to 36% of the stall current, the range of the cheap servos whose current somebody measured.

### DS5180

Sold as 80 kg. The same case as the DS5160, much bigger than a standard servo: it needs its own brackets and horns. The listing promises more power than goes in, which cannot be. Our estimate leans on smaller servos of the maker, so try one before you buy more.

- torque: **estimate**, [source](https://www.rockcrawler.de/thread/44471-der-servo-test-thread-ist-den-werksangaben-zu-trauen/). Estimate, nobody tested this type. Six copies of the maker's other servos gave 79% of their listing on average, here 77.4 kg cm. The listed speed and amps allow only 58.8, so we count that. Expect 20% more or less.
- claimed, speed, mass, size, volts, volts_max: **listed**, [source](https://evelta.com/content/datasheets/561-DS5180-180.pdf). The maker's sheet: 98 kg cm and 0.21 s at 7.4 V, 85 kg cm at 6 V, 105 at 8.4 V, 158 g, 65 x 30 x 48 mm, 6 to 8.4 V.
- stall current: **similar**, [source](https://www.rockcrawler.de/thread/44471-der-servo-test-thread-ist-den-werksangaben-zu-trauen/?pageNo=4). The maker lists 5.4 A. A DS3218MG took 3.0 A blocked where its sheet says 2.6, a DS3225MG 3.5 instead of 2.9, so we add 18%.
- spline: **listed**, [source](https://ds-servo.ru/product/servomashinka-rds5160-180-70kg-0-13sek-8-4v-tsifrovaya-s-metallicheskimi-shesternyami/). 18 teeth on the RDS5160, which has the same case.
- current while turning: **estimate**. Estimate: 14 to 36% of the stall current, the range of the cheap servos whose current somebody measured.

### PDI-6221MG

Sold as 20 kg cm, gave 12 in two tests by two people.

- torque, measured: **measured**, [source](https://www.rockcrawler.de/thread/44471-der-servo-test-thread-ist-den-werksangaben-zu-trauen/?pageNo=2). Two people, one copy each, at 6 V: 12.8 and 11.9 kg cm. The first is on page 1 of the thread.
- stall current: **measured**, [source](https://www.rockcrawler.de/thread/44471-der-servo-test-thread-ist-den-werksangaben-zu-trauen/). 3.16 A at 6 V.
- claimed, speed, mass, size, volts, volts_max: **listed**, [source](http://www.jx-servo.com/en/Product/STANDARD/SD/555.html). The maker: 20.3 kg cm (20.32) and 0.16 s at 6 V, 17.25 kg cm at 4.8 V, 62 g, 40.5 x 20.2 x 38 mm.
- spline: **similar**, [source](http://www.jx-servo.com/en/Product/STANDARD/W/2026-07-28/689.html). 25 teeth on the PDI-HV5523MG in the same case.
- current while turning: **estimate**. Estimate: 14 to 36% of the stall current, the range of the cheap servos whose current somebody measured.

### PDI-HV5523MG

The usual servo of Spot Micro dogs that run straight from a 2S LiPo. Nobody tested it. The maker's 6 V servos of the same size gave 55 to 63% of their listing, so we count 59% here. The PDI-HV6223MG has the same listing and weighs 62 g.

- torque: **estimate**, [source](https://www.rockcrawler.de/thread/44471-der-servo-test-thread-ist-den-werksangaben-zu-trauen/). Estimate: 59% of the listing. That is what three copies of the PDI-5521MG and PDI-6221MG gave, the maker's 6 V servos in the same case: 11.1, 12.8 and 11.9 of 20.3 kg cm.
- claimed, speed, size, volts, volts_max: **listed**, [source](http://www.jx-servo.com/en/Product/STANDARD/SD/548.html). The maker, for the PDI-HV6223MG: 19.2 kg cm and 0.18 s at 6 V, 23 kg cm and 0.16 s at 8.4 V, 40.5 x 20.2 x 38 mm. In between, at 7.4 V, that is 21.4 kg cm and 0.17 s.
- mass: **listed**, [source](https://100drone.com/product/jx-pdi-hv5523mg-23kg-6-0v-8-4v-high-precision-metal-gear-digital-hv-standard-servo-for-rc-car-airplane-helicopter-parts/). A shop, for the PDI-HV5523MG: the same numbers and 55.6 g.
- stall current: **similar**, [source](https://www.rockcrawler.de/thread/44471-der-servo-test-thread-ist-den-werksangaben-zu-trauen/). The PDI-5521MG and PDI-6221MG took 3.0 and 3.2 A blocked at 6 V.
- spline: **listed**, [source](http://www.jx-servo.com/en/Product/STANDARD/W/2026-07-28/689.html). 25 teeth.
- current while turning: **estimate**. Estimate: 14 to 36% of the stall current, the range of the cheap servos whose current somebody measured.

### CLS6336HV

The strong choice for Spot Micro and the servo of the first Stanford Pupper, which feeds twelve of them from a 2S LiPo. A smaller brother gave 83% of its listing, so we count that here. Copies differ: a French builder found most of his too weak. When hot it may give clearly less.

- torque, at: **similar**, [source](https://groups.google.com/g/stanford-quadrupeds/c/WUP19JcmwEQ). The designer of the Stanford Pupper measured 83% of the listing on the CLS6327HV of the same maker and expects about 29 kg cm from the CLS6336HV.
- claimed, volts, speed, mass, size: **listed**, [source](http://www.jx-servo.com/en/Product/EC/480.html). The maker: 27.8 kg cm and 0.14 s at 6.6 V, 35.6 kg cm and 0.11 s at 7.4 V, 63 g, 40.5 x 20.2 x 40 mm. It gives no lowest or highest voltage and no amps.
- spline: **similar**, [source](http://www.jx-servo.com/en/Product/STANDARD/W/2026-07-28/689.html). 25 teeth on the maker's PDI-HV5523MG. One shop says 25 for the CLS6336HV too (search excerpt).
- volts_max: **listed**, [source](https://pupper.readthedocs.io/en/latest/guide/assembly.html). Not from the maker: the Stanford Pupper feeds its servos straight from a 2S LiPo, and its guide says never more than 8.4 V.
- notes: **measured**, [source](https://www.robot-maker.com/forum/topic/14420-felin-8dof-servo-xl-quadrupede-pour-la-trr-2023/). A builder of racing dogs: most of the CLS6336HV he got for his Pupper did not perform as promised. No numbers.
- notes: **measured**, [source](https://www.arrmaforum.com/threads/best-servo-for-the-kraton-extreme-bash-roller.25881/page-3). A car driver pulled on a 2 cm arm: 13 kg, for a moment 14, so 26 and 28 kg cm. It fell fast and came back only after cooling. Volts not given. Search excerpt, the page did not open.
- stall current: **estimate**. Estimate: nobody lists or measured it. Taken from torque x speed at 55% efficiency, about 6.8 A.
- current while turning: **estimate**. Estimate: 14 to 36% of the stall current, the range of the cheap servos whose current somebody measured.

### LD-20MG

One copy lifted 18.9 kg cm at 7 V, and the builder did not look for the maximum. It needed at least 2.5 A to lift, but only 0.4 A to hold. Sold today as HPS-2018.

- torque, measured, stall current, volts: **measured**, [source](https://hackaday.io/project/52956/log/117795). The builder of Mike's Robot Dog at 7 V: a loaded board of 262 oz in = 18.9 kg cm. Holding it took 0.4 A; with less than 2.5 A from the supply the servo did not turn it. His parts list names the LD-20MG.
- claimed, mass, size: **listed**, [source](https://ozrobotics.com/shop/hiwonder-ld-20mg-full-metal-gear-digital-servo-with-20kg-high-torque-for-robot-rc-car/). Sold as HPS-2018 under the old address of the LD-20MG: 20 kg cm at 7.4 V, 68 g, 40 x 20 x 40.5 mm.
- current while turning, volts_max: **listed**, [source](https://forum.arduino.cc/t/1145332). A builder quotes the maker's page: 6 to 7.4 V, 0.1 A without load.
- speed, spline: **estimate**. Estimate: 0.20 s at 7.4 V and 25 teeth, seen only in a search result for the HPS-2018. The page did not open.

### LD-220MG

The LD-20MG with a second shaft on the back, so we use the test and the weight of the LD-20MG. In a 5 kg hexapod with 38 cm legs some burnt out every time it stood up.

- torque: **similar**, [source](https://hackaday.io/project/52956/log/117795). An LD-20MG lifted 18.9 kg cm at 7 V.
- claimed: **listed**, [source](https://ozrobotics.com/shop/double-shaft-digital-servo-with-metal-gear-horn-and-metal-bracket-ld-220mg/). 20 kg cm at 7.4 V.
- volts, volts_max, stall current, current while turning: **listed**, [source](https://forum.arduino.cc/t/1145332). A builder quotes the maker's page: 6 to 8.4 V, 0.1 A without load, 2.4 to 3 A blocked. We take the middle.
- mass, size: **similar**, [source](https://ozrobotics.com/shop/hiwonder-ld-20mg-full-metal-gear-digital-servo-with-20kg-high-torque-for-robot-rc-car/). The LD-20MG: 68 g, 40 x 20 x 40.5 mm. The second shaft makes it higher.
- speed, spline: **estimate**. Estimate: 0.16 s at 7.4 V, seen only in a search result, and 25 teeth as on its brothers.
- notes: **listed**, [source](https://forum.arduino.cc/t/955627). The builder in 2022: burnout every time it stands. By his own sum the legs hold 3.15 kg, and the robot weighs 5.

### LD-27MG

Kept its promise in a test. The tester's supply showed only 1.4 A, which does not fit its speed; its brother LD-220MG is listed with 2.4 to 3 A, and we count that. Sold today as HPS-2027.

- torque, measured, speed, volts, volts_max, at: **measured**, [source](https://www.rockcrawler.de/thread/44471-der-servo-test-thread-ist-den-werksangaben-zu-trauen/). One copy at 7.4 V: 19.4 kg cm and 1.4 A; 17.5 at 6 V, 18.1 at 6.6 V. Its listing there: 0.16 s at 7.4 V, 6 to 7.4 V.
- claimed, mass, size: **listed**, [source](https://ozrobotics.com/shop/high-torque-digital-servo-motor-hps-2027-20kg-supports-robotic-arm-rc-cars-single-shaft/). Under its new name HPS-2027: 20 kg cm at 7.4 V, 68 g, 40 x 20 x 40.5 mm.
- stall current, current while turning: **similar**, [source](https://forum.arduino.cc/t/1145332). The LD-220MG of the same maker and strength: 2.4 to 3 A blocked, 0.1 A without load, quoted from the maker's page.
- spline: **estimate**. Estimate: 25 teeth, seen only in a search result.

### LF-20MG

Keeps its promise: three copies in the tests of two people gave 19 to 22 kg cm. The LW-20MG is the waterproof type with the same listing.

- torque, measured, stall current, at: **measured**, [source](https://www.rockcrawler.de/thread/44471-der-servo-test-thread-ist-den-werksangaben-zu-trauen/). At 6.6 V one LF-20MG gave 21.3 kg cm and one LW-20MG 22.1 kg cm with 3.5 A. At 6 V 21.6, 19.6 and, by a second person, 19.2 kg cm.
- claimed, speed, mass, size, volts, volts_max: **listed**, [source](https://www.chd.hk/Product_Detail.aspx?id=142). The maker: 20 kg cm and 0.16 s at 6.6 V, 16.5 kg cm at 4.8 V, 60 g, 40.7 x 20.5 x 39.5 mm, 4.8 to 6.6 V.
- current while turning: **estimate**. Estimate: 14 to 36% of the stall current, the range of the cheap servos whose current somebody measured.

### TD-8120MG

Sold as 20 kg. No test found, of this or any other servo of the maker, and for its weight it would be stronger than every standard servo that somebody measured. So take 22.8 kg cm as the most it can give.

- torque, claimed, speed, mass, size, volts, volts_max, current while turning, spline: **listed**, [source](https://cnc1.lv/PDF%20FILES/TD-8120MG_Digital_Servo.pdf). SunFounder's sheet: 22.8 kg cm and 0.14 s at 7.2 V, 0.21 and 0.26 A turning, 56 g, 40 x 20.5 x 40.5 mm, 25 teeth, 4.8 to 7.2 V. It says 2.7 A blocked.
- stall current: **listed**, [source](https://www.tiankongrc.com/sale-51981337-tiankongrc-td-8120mg-20kg-4-8-7-4v-digital-servo-360-degree-waterproof-large-torque-metal-gear-for-d.html). The maker: 3.4 A blocked. On one page it gives two strengths, 22.8 and 26.8 kg cm, and two limits, 7.4 and 7.2 V. We keep the lower.

### EZ-Robot HDD

Servo of the EZ-Robot kits JD and Six. No test found. The size is rounded to half a centimeter.

- torque, claimed, speed, mass, size, volts, volts_max, stall current, spline: **listed**, [source](https://www.ez-robot.com/store/p16/servo-motor/Heavy-Duty-Servo-Motor/DIY-Servo-Motor.html). The maker at 7.4 V: 19 kg cm, 0.22 s, 3.0 A blocked; 4.8 to 8.4 V, 70 g, 4.5 x 3.5 x 2.0 cm, 25 teeth.
- current while turning: **estimate**. Estimate: 14 to 36% of the stall current, the range of the cheap servos whose current somebody measured.

### STS3215

No stall test found for the 7.4 V type. A friction model fitted by others gives about 2.2 N m. Look at the label: the C044 and C046 are sold as STS3215 too, but they are faster and weaker, 16 and 14.4 kg cm.

- torque, claimed, speed, mass, stall current, current while turning, rated, volts, volts_max, at: **listed**, [source](https://files.seeedstudio.com/products/Feetech/108090023_STS3215-C001_Datasheet.pdf). The maker's sheet: 19.5 kg cm, 52 rpm, 2.5 A blocked, 0.15 A turning, rated load 5 kg cm at 7.4 V; 16.5 kg cm and 2 A at 6 V; 55 g, 4 to 7.4 V.
- size, spline: **listed**, [source](https://ftservo.github.io/ftservo-wiki/en/products/models/st-3215-c001/main/). 45.2 x 24.7 x 35 mm, 25 teeth.
- notes: **listed**, [source](https://akizukidenshi.com/goodsaffix/ST-3215-C046%20SEPC.pdf). The C046: 14.4 kg cm and 106 rpm at 7.4 V.

### STS3215-12V

Keeps its promise: 33 kg cm measured, 30 listed. We use the listing.

- measured, torque: **measured**, [source](https://robonine.com/ru/smart-serial-servo-motor-comparison-robotics/). One copy at 12 V: 33 kg cm and 2.8 A. The test is by a firm that sells arms with these servos.
- claimed, speed, mass, size, stall current, current while turning, rated, volts, spline: **listed**, [source](https://ftservo.github.io/ftservo-wiki/en/products/models/st-3215-c018/main/). The maker: 30 kg cm, 45 rpm, 2.7 A blocked, 0.18 A turning, rated load 10 kg cm at 12 V; 55 g, 45.2 x 24.7 x 35 mm, 25 teeth.
- volts_max, current while turning: **listed**, [source](https://docs.waveshare.com/ST3215_Servo). Waveshare: 6 to 12.6 V, 0.2 A turning. The maker's sheet allows 14 V; we use the lower limit, a full 3S battery.

### STS3250

Its protection cuts in after a moment above 25 kg cm. Swinging 20 kg cm it went from 40 to 70 C in 8 minutes.

- torque, measured, stall current: **measured**, [source](https://robonine.com/ru/smart-serial-servo-motor-comparison-robotics/). 52 kg cm and 4.7 A at 12 V. Another test by the same firm: a peak of 48 kg cm. We use the middle.
- speed: **measured**, [source](https://robonine.com/ru/feetech-sts3250-smart-actuator-evaluation-of-accuracy-torque-and-backlash/). 77.6 rpm at 12 V.
- claimed, mass, size, current while turning, rated, volts, volts_max, spline: **listed**, [source](https://ftservo.github.io/ftservo-wiki/en/products/models/st-3250-c001/main/). The maker: 50 kg cm, 75 rpm, 4.2 A blocked, 0.28 A turning, rated load 16 kg cm at 12 V; 74.5 g, 45.2 x 24.7 x 35 mm, 25 teeth, 6 to 12 V. A full 3S battery, 12.6 V, is above that.

### SCS0009

As big as an SG90, with metal gears. No independent torque test found. Our sketch would move it wrongly: 300 degrees in 1024 steps.

- torque, claimed, speed, mass, size, volts, volts_max, stall current, current while turning, rated: **listed**, [source](https://files.seeedstudio.com/products/Feetech/SCS0009-Specifications.pdf). The maker's sheet: 2.3 kg cm, 0.10 s, 1.0 A blocked, 0.15 A turning, rated load 0.75 kg cm at 6 V; 4 to 7.4 V, 13.2 g, 23.2 x 12.1 x 25.3 mm.
- spline, volts_max: **listed**, [source](https://ftservo.github.io/ftservo-wiki/en/products/models/sc-0090-c001/main/). The same numbers, 20 teeth, 4 to 7.4 V.
- speed: **measured**, [source](https://github.com/Trainnr-AI/trainnr/issues/148). One builder saw about 560 degrees a second at 5.8 V, close to the listing.

### STS3032

As big as an MG90S, with steel gears. No independent torque test found. The maker's page allows 6 V, its data sheet 7.4 V. We keep the lower.

- torque, claimed, speed, mass, size, volts, volts_max, stall current, current while turning, rated, spline: **listed**, [source](https://ftservo.github.io/ftservo-wiki/en/products/models/st-3032-c001/main/). The maker: 4.5 kg cm, 0.09 s, 1.2 A blocked, 0.15 A turning, rated load 1.5 kg cm at 6 V, 20 g. The drawing: 23 x 12 x 27.5 mm without the ears, 25 teeth. 4.8 to 6 V.

### HD-1910

Made for small duck robots, and several of them walk on it. The listed 15 kg cm cannot be true: that would give out 1.17 times the power that goes in. Three teams' models say it starts to lift about 6 to 7.5 kg cm.

- lift: **estimate**, [source](https://github.com/LuwuDynamics/xgoduck_rl/blob/main/src/mjlab_microduck/robot/xgoduck/params/1910_m6.json). Estimate, not a stall test: worked out by us from friction models that three teams fitted. Luwu's gives 0.58 N m, DuckBuddy's 0.70, Feetech's own 0.73. We use the middle.
- lift: **estimate**, [source](https://github.com/Animan-AI/DuckBuddy/blob/main/training/bam/params/hd1910/m4.json). Estimate: the model of DuckBuddy, 0.70 N m from rest at 7.4 V.
- torque: **estimate**. Estimate: the most that 2 A at 7.4 V allow at the listed speed, 10.8 kg cm. Heat is counted against this.
- claimed, speed, volts, volts_max, stall current, current while turning, rated, spline: **listed**, [source](https://docs.waveshare.com/CF12-6_Servo). Sold by Waveshare as CF12-6: 15 kg cm, 0.088 s, 2 A blocked, at most 0.21 A turning, rated load 3.7 kg cm at 7.4 V; 4 to 8.4 V.
- mass, size: **listed**, [source](https://github.com/LuwuDynamics/xgoduck_hardware/blob/master/docs/BOM.md). The maker's sheet as a duck project copied it: the same numbers, 21 g, 34 x 20 x 23 mm.

### HL-2915

The 12 V brother of the HD-1910. One duck robot walks on it. A model fitted by that project says it starts to lift about 9 kg cm of the 14 listed.

- lift: **estimate**, [source](https://github.com/Animan-AI/DuckBuddy/tree/main/training/bam/params/hl2915). Estimate, not a stall test: worked out by us from DuckBuddy's fitted model at 12 V, 0.89 N m from rest.
- torque, claimed, speed, mass, size, volts, volts_max, stall current, current while turning, rated, spline: **listed**, [source](https://ftservo.github.io/ftservo-wiki/en/products/models/hl-2915-c001/main/). The maker: 14.2 kg cm, 110 rpm, 1.5 A blocked, 0.16 A turning, rated load 4.5 kg cm at 12 V; 27.8 g, 34 x 20 x 23 mm, 25 teeth. 9 to 12.6 V at the head of the page, 14 V in its table; we keep the lower.

### ST3020

A bus servo in the size of an MG996R. No independent test found. Feetech's own ST-3020-C001 is another type, for 5.5 to 14 V, with other numbers.

- torque, claimed, speed, size, volts, volts_max, stall current, current while turning: **listed**, [source](https://www.waveshare.com/wiki/ST3020_Servo). 25 kg cm, 60 rpm, 2.7 A blocked, 0.2 A turning at 12 V; 6 to 14 V, 40.2 x 20.2 x 40 mm.
- mass, spline: **similar**, [source](https://ftservo.github.io/ftservo-wiki/en/products/models/st-3020-c001/main/). Feetech's ST-3020-C001 in the same case: 61.7 g, 25 teeth.

### SCS15

The cheap bus servo in the size of an MG996R. It turns only 220 degrees. No independent test found. Our sketch would move it wrongly.

- torque, claimed, speed, mass, size, volts, volts_max, stall current, current while turning, rated, spline: **listed**, [source](https://ftservo.github.io/ftservo-wiki/en/products/models/sc-1500-c022/main/). The maker: 15.6 kg cm, 0.156 s, 2.5 A blocked, 0.27 A turning, rated load 5.2 kg cm at 7.4 V; 4 to 8.4 V, 58.2 g, 40.2 x 20.2 x 40 mm, 25 teeth.
- torque, stall current: **listed**, [source](https://www.waveshare.com/wiki/SC15_Servo). Waveshare's SC15: 17 kg cm at 8.4 V, 0.16 s at 6 V, 1.7 A blocked, 0.2 A turning, 210 degrees. Two sellers, two sheets.

### LX-16A

Listed only, nobody's test found. The maker's manuals differ: 17 kg cm in the older one, 19.5 in a newer one. We use the lower. Some listings say 2.4 to 3 A blocked, so leave room when you choose a regulator. Our Arduino sketch cannot drive its bus.

- torque, claimed, mass, volts: **listed**, [source](https://github.com/RoboLabHub/LewanSoul/blob/master/doc/lx-16a%20bus%20servo%20user%20manual.pdf). LewanSoul's manual: 17 kg cm at 7.4 V, 15 kg cm at 6 V, 52 g. A shop that opens today says the same (ozrobotics.com).
- speed, stall current, volts_max: **listed**, [source](https://github.com/tag-designs/hardware/blob/main/Mechanical/ActivityTestStand/DESIGN-NOTES.md). A builder's notes from the maker's page: 0.19 s at 7.4 V, 1.1 to 1.9 A blocked, 6 to 8.4 V.
- size: **listed**, [source](https://github.com/philstenning/Hexapotamaus/blob/main/docs/hardware/lx-16a-dimensions.md). A hexapod builder read the maker's drawing: 45.22 x 24.72 mm, 32 mm high without the shafts, 36.3 mm with them.
- current while turning: **estimate**. Estimate: 0.1 A, as the maker lists for its other servos.

### HTD-45H

The strong bus servo of Hiwonder, in the size of a standard servo. 45 kg cm from 64 g is close to the most its amps allow, and nobody tested it. The maker advises a third to a fifth of it. Our Arduino sketch cannot drive its bus.

- torque, claimed, speed, mass, volts, volts_max, stall current, current while turning, rated: **listed**, [source](https://github.com/leeygang/wildrobot/blob/main/docs/HTD-45H%20Serial%20Bus%20Servo/1.%20HTD-45H%20Servo%20User%20Manual/HTD-45H%20Bus%20Servo%20User%20Manual.pdf). The maker's manual, kept by a robot project: 45 kg cm, 0.18 s, 3 A blocked, 0.1 A turning at 11.1 V, 64 g, 9 to 12.6 V, load a third to a fifth of the stall torque.
- size, spline: **listed**, [source](https://github.com/JohnHuang16/hexapod). A builder, from the maker's drawing: the case is 40 x 20.1 x 40 mm, 25 teeth.

### HTS-30HS

Hiwonder's fast one: 12 of them walk in its robot dog ROSPug. No independent torque test found. The maker advises a third to a fifth of the listing. Our Arduino sketch cannot drive its bus.

- torque, claimed, speed, mass, size, volts, volts_max, stall current, current while turning: **listed**, [source](https://engineering.purdue.edu/477grp4/Files/refs/motors.pdf). The maker's data sheet V1.0, kept by a student project: 30 kg cm and 0.10 s at 12 V, 3.2 A blocked, 0.1 A turning, 64 g, 40 x 20 x 40.5 mm, 9 to 12.6 V.
- rated: **listed**, [source](https://engineering.purdue.edu/477grp4/Files/refs/motors_manual.pdf). The maker's manual: the same strength and speed at 11.1 V, 62 g, load 1/3 to 1/5 of the stall torque.

### XL330-M288

A friction model fitted by others gives about 0.42 N m, so it may be weaker.

- torque, claimed, speed, mass, size, volts, volts_max, stall current: **listed**, [source](https://emanual.robotis.com/docs/en/dxl/x/xl330-m288/). 0.52 N m, 103 rpm, 1.47 A at 5 V, 0.60 N m at 6 V, 18 g, 20 x 34 x 26 mm, 3.7 to 6 V.
- current while turning: **estimate**. Estimate: 6 to 14% of the stall current, as other bus servos draw.

### XL430-W250

Two torques: it moves 0.95 N m, heat is counted against the listed 1.50. The 2XL430 is two of them in one case of 98 g.

- torque, claimed, speed, mass, size, volts, volts_max, stall current: **listed**, [source](https://emanual.robotis.com/docs/en/dxl/x/xl430-w250/). 1.5 N m, 61 rpm, 1.4 A at 12 V, 57.2 g, 28.5 x 46.5 x 34 mm, 6.5 to 12 V: a full 3S battery, 12.6 V, is above that. The maker says that real use is closer to its graph than to the stall torque.
- lift, holds: **similar**, [source](https://arxiv.org/html/2502.00893). ToddlerBot, table 3: its twin, the 2XL430, drives 0.94 N m and holds 1.40 against a push.
- lift, current while turning: **listed**, [source](https://emanual.robotis.com/docs/en/dxl/x/xl430-w250/#performance-graph). The maker's graph, read from the picture: 0.83 N m at 4 rpm, about 0.89 at standstill, 0.15 to 0.22 A with almost no load.

### AX-12A

Holds much more than it can lift: in two tests it raised 6.7 and about 8.5 kg cm of the 15 listed. Our sketch cannot drive it.

- torque, claimed, speed, mass, size, volts, volts_max, stall current, rated: **listed**, [source](https://emanual.robotis.com/docs/en/dxl/ax/ax-12a/). 1.5 N m, 59 rpm, 1.5 A at 12 V, 54.6 g, 32 x 50 x 40 mm, 9 to 12 V. The maker advises loads of a fifth of the stall torque or less.
- lift, holds, measured: **measured**, [source](https://forum.robosavvy.com/viewtopic.php@f=5&t=14222.html). A robot shop, 2016, weights on a 10 cm arm: it still moved 0.66 N m up and held 1.82. Volts and copies not said.
- lift, measured: **measured**, [source](https://www.ri.cmu.edu/pub_files/2009/3/CMU-RI-TR-09-41.pdf). Carnegie Mellon, 2009, AX-12+ at 12 V: holds well over 12 kg cm but stalls at 8 to 9. We use the middle of both tests, 0.75 N m.
- current while turning: **estimate**. Estimate: 6 to 14% of the stall current, as other bus servos draw.

### AX-18A

Holds much more than it can lift: one test raised 9.7 kg cm of the 18 listed. Our sketch cannot drive it.

- torque, claimed, speed, mass, size, volts, volts_max, stall current, rated: **listed**, [source](https://emanual.robotis.com/docs/en/dxl/ax/ax-18a/). 1.8 N m, 97 rpm, 2.2 A at 12 V, 55.9 g, 32 x 50 x 40 mm, 9 to 12 V. The maker advises loads of a fifth of the stall torque or less.
- lift, holds, measured: **measured**, [source](https://forum.robosavvy.com/viewtopic.php@f=5&t=14222.html). A robot shop, 2016, weights on a 10 cm arm: it still moved 0.95 N m up and held 2.55. Volts and copies not said.
- current while turning: **estimate**. Estimate: 6 to 14% of the stall current, as other bus servos draw.

### XL-320

Plastic gears. A friction model fitted by others gives 0.32 N m from rest, close to the listing. It is not the XL330, and our sketch cannot drive it.

- torque, claimed, speed, mass, size, volts, volts_max, stall current, rated, current while turning: **listed**, [source](https://emanual.robotis.com/docs/en/dxl/x/xl320/). 0.39 N m, 114 rpm, 1.1 A blocked and 0.18 A turning at 7.4 V, 16.7 g, 24 x 36 x 27 mm, 6 to 8.4 V. The maker advises loads of a fifth of the stall torque or less.

### XC330-M288

Metal gears in the case of the XL330, for 5 V. Two torques: the maker's own graph ends at 0.59 N m and points to 0.68 at standstill; heat is counted against the listed 0.93.

- torque, claimed, speed, mass, size, volts, volts_max, stall current: **listed**, [source](https://emanual.robotis.com/docs/en/dxl/x/xc330-m288/). 0.93 N m, 81 rpm, 1.8 A at 5 V, 23 g, 20 x 34 x 26 mm, 3.7 to 6 V.
- lift, current while turning: **listed**, [source](https://emanual.robotis.com/docs/en/dxl/x/xc330-m288/#performance-graph). The maker's graph, read from the picture: 0.59 N m at 14 rpm, about 0.68 at standstill, 0.23 to 0.34 A with almost no load.

### XC330-T288

The XC330 for 12 V. It moves about 0.71 N m; heat is counted against the listed 1.0.

- torque, claimed, speed, mass, size, volts, volts_max, stall current: **listed**, [source](https://emanual.robotis.com/docs/en/dxl/x/xc330-t288/). 1.00 N m, 71 rpm, 0.88 A at 12 V, 23 g, 20 x 34 x 26 mm, 6.5 to 12 V.
- lift, holds, measured: **measured**, [source](https://arxiv.org/html/2502.00893). ToddlerBot, table 3: drives 0.76 N m up to 1.8 rad/s and holds 1.75 against a push. Fitted to motion, not a stall test; copies not said.
- lift, current while turning: **listed**, [source](https://emanual.robotis.com/docs/en/dxl/x/xc330-t288/#performance-graph). The maker's graph, read from the picture: 0.64 N m at 4 rpm, 0.66 at standstill, 0.10 to 0.15 A with almost no load. We use the middle of both.

### XC430-W240

Metal gears in the case of the XL430. It moves about 1.25 N m; heat is counted against the listed 1.9.

- torque, claimed, speed, mass, size, volts, volts_max, stall current: **listed**, [source](https://emanual.robotis.com/docs/en/dxl/x/xc430-w240/). 1.9 N m, 70 rpm, 1.4 A at 12 V, 65 g, 28.5 x 46.5 x 34 mm, 6.5 to 14.8 V.
- lift, holds, measured: **measured**, [source](https://arxiv.org/html/2502.00893). ToddlerBot, table 3, its XC430-T240BB, which has the same listing: drives 1.32 N m up to 1.6 rad/s and holds 3.00 against a push. Fitted to motion, not a stall test; copies not said.
- lift, current while turning: **listed**, [source](https://emanual.robotis.com/docs/en/dxl/x/xc430-w240/#performance-graph). The maker's graph, read from the picture: 1.14 N m at 4 rpm, 1.17 at standstill, 0.07 to 0.17 A with almost no load. We use the middle of both.

### XM430-W210

It moves about 1.9 N m: the maker's graph points to 2.15, a robot project found 1.61. Heat is counted against the listed 3.0. The R type uses RS-485 and needs another board.

- torque, claimed, speed, mass, size, volts, volts_max, stall current: **listed**, [source](https://emanual.robotis.com/docs/en/dxl/x/xm430-w210/). 3.0 N m, 77 rpm, 2.3 A at 12 V, 82 g, 28.5 x 46.5 x 34 mm, 10 to 14.8 V.
- lift, holds, measured: **measured**, [source](https://arxiv.org/html/2502.00893). ToddlerBot, table 3, its knees and ankles: drives 1.61 N m, falling with speed, and holds 3.70 against a push. Fitted to motion, not a stall test; copies not said.
- lift, current while turning: **listed**, [source](https://emanual.robotis.com/docs/en/dxl/x/xm430-w210/#performance-graph). The maker's graph, read from the picture: 1.96 N m at 10 rpm, about 2.15 at standstill, 0.14 to 0.20 A with almost no load. We use the middle of both.

### XM430-W350

Two torques: the maker's own graph ends at 3.0 N m and points to 3.2 at standstill; heat is counted against the listed 4.1. Slow. The R type uses RS-485 and needs another board.

- torque, claimed, speed, mass, size, volts, volts_max, stall current: **listed**, [source](https://emanual.robotis.com/docs/en/dxl/x/xm430-w350/). 4.1 N m, 46 rpm, 2.3 A at 12 V, 82 g, 28.5 x 46.5 x 34 mm, 10 to 14.8 V. The maker says that real use is closer to its graph than to the stall torque.
- lift, current while turning: **listed**, [source](https://emanual.robotis.com/docs/en/dxl/x/xm430-w350/#performance-graph). The maker's graph, read from the picture: 2.97 N m at 6 rpm, about 3.2 at standstill, 0.14 to 0.18 A with almost no load.

### MX-28

Two torques: the maker's own graph ends at 1.3 N m and points to 1.44 at standstill; heat is counted against the listed 2.5. Our sketch needs its 2.0 firmware and the T type; the R type uses RS-485.

- torque, claimed, speed, mass, size, volts, volts_max, stall current: **listed**, [source](https://emanual.robotis.com/docs/en/dxl/mx/mx-28-2/). 2.5 N m, 55 rpm, 1.4 A at 12 V, 72 g (T, R) or 77 g (AT, AR), 35.6 x 50.6 x 35.5 mm, 10 to 14.8 V.
- lift, current while turning: **listed**, [source](https://emanual.robotis.com/docs/en/dxl/mx/mx-28-2/#performance-graph). The maker's graph, read from the picture: 1.29 N m at 7 rpm, about 1.44 at standstill, 0.17 to 0.25 A with almost no load.

### MX-64

For big robots. It moves about 3.9 N m by our estimate; heat is counted against the listed 6.0. Our sketch needs its 2.0 firmware and the T type; the R type uses RS-485.

- torque, claimed, speed, mass, size, volts, volts_max, stall current: **listed**, [source](https://emanual.robotis.com/docs/en/dxl/mx/mx-64-2/). 6.0 N m, 63 rpm, 4.1 A at 12 V, 126 g (T, R) or 135 g (AT, AR), 40.2 x 61.1 x 41 mm, 10 to 14.8 V.
- lift: **estimate**, [source](https://github.com/Rhoban/bam/blob/main/bam/params/mx64/m6.json). Estimate: a friction model fitted by Rhoban gives 3.7 N m from rest. The maker's graph stops at 2.9 N m with 25 rpm left; drawn on, it reaches about 4.1. We use the middle.
- current while turning: **listed**, [source](https://emanual.robotis.com/docs/en/dxl/mx/mx-64-2/#performance-graph). The maker's graph, read from the picture: 0.13 to 0.23 A with almost no load.

### KRS-2552RHV

17 of them walk in Kondo's two-legged kit KHR-3HV. No independent test found. Our sketch cannot drive its bus.

- torque, claimed, speed, mass, size, volts, volts_max, stall current: **listed**, [source](https://kondo-robot.com/w/wp-content/uploads/KRS-ServoCatalog20191214.pdf). The maker: 14 kg cm and 0.14 s at 11.1 V, 1.3 A at most, 41.5 g, 41 x 21 x 30.5 mm, 9 to 12 V.
- current while turning: **estimate**. Estimate: 6 to 14% of the stall current, as other bus servos draw.
<!-- end of servos.json -->

## Two torques

A servo can hold more than it can move: friction in its gears helps to hold and hinders lifting. For the XL430 the difference is known. It lifts about 0.95 N m, while its data sheet says
1.5 N m when blocked. itwalks lets it move no more than 0.95, and counts heat and current against 1.5, because the limits for heat come from tests that count that way.

## Current

"Turning" is the current of a servo that moves without load. It is not the few milliamps that a sheet calls idle: those are for a servo that
stands still with nothing to hold. Sources for turning cheap PWM servos differ by a factor of two to four, so itwalks prints currents as a range.

Some measured or listed stall currents cannot be true. Stall torque x speed without load, divided by volts x stall amps, says how much a servo promises for the current it admits.
For a simple motor it cannot pass 1, and gears and friction take their share. Believable servos come out at 0.41 to 0.76. DS3235, DS3225SG and LD-27MG come out above 0.85, even with measured
torque: the speed in the listing is too good, or the supply current of such a servo is not its motor current. itwalks then raises the current until the share is 0.85 and calls it an estimate.
Buy the regulator with room to spare.

Also expect a loss on the way: in one test 1.5 V of 6.8 V were lost between the supply and the servo's board at full pull.

## How much a servo can hold for long

Stall torque is for a moment. Feetech lists a rated load of 5 kg cm for the 7.4 V STS3215, 26% of its stall torque, and 10 kg cm for the 12 V type, 33%
([Waveshare](https://docs.waveshare.com/ST3215_Servo)). The PWM servos above have no rated load; for them itwalks takes a third, which is a rule of thumb.
The 12 V STS3215 held half of its stall torque for an hour and stayed at 48 C ([test](https://robonine.com/testing-of-feetech-sts3215-servomotor-backlash-repeatability-and-torque/)); holding is easier than moving.
In a [test by Dewesoft](https://dewesoft.com/blog/servo-motor-comparison-accuracy-efficiency) a Waveshare MG90S failed after about 15 minutes at half of its maximum torque.

## Cheap copies

- MG90S: 20 copies from one Chinese shop lifted 0.54 kg cm or less, 30% of the listing ([hexapod builder, 2012, in Russian](https://habr.com/ru/articles/149038/)). One shop, one year.
- MG90S: Vorpal Robotics, who built hexapods with them, say that copies typically have less than half the torque and draw more current, and that 10-15% have
  bad gears from the start or soon after ([wiki](https://vorpalrobotics.com/wiki/index.php/Tower_Pro_MG90S_Vs._Clones)). No measurements are shown, and they sold the genuine ones.
- SG90: one sheet lists 1.3 kg cm instead of 1.8 for the same name (the sheet with 0.75 A above). In a
  [comparison at York University](https://www.yorku.ca/professor/drsmith/2026/06/03/microservotests/) one of the cheapest, with "Tower Pro" on its label, was too weak to lift the test board.
- MG996R: a shop lists 13 kg cm and finds that a servo labelled digital and high-speed is neither (ProtoSupplies). The stall currents measured by others go from 1.3 to 3 A:
  different motors under one name.
- DS3218 and stronger are sold with 180 and with 270 degrees of travel under the same name: check it, and set `US_PER_RAD` in the sketch.

The verdict of itwalks weakens motors to 70% at most. A separate line, "With cheap copies", tries 45 to 60% and does not change the verdict. The line under the verdict says how much a servo must lift for this
one robot. To know what yours give, hang a weight on one, then use `--servo-test`.

## Not in the table

- Hiwonder LD-20MG and LD-220MG: the shop pages could not be opened. A search result shows 20 kg cm and 0.16 s at 7.4 V, 66 g, 0.1 A turning, no stall current; another shop says 0.20 s.
- HobbyKing HK15138: the page could not be opened. It is of the same class as the S3003.

Any servo can be used without being in the table: `"servo": {"torque": 1.96, "speed": 6.5, "mass": 0.066, "volts": 7.4}`, with `"amps"` (stall) and `"idle": [least, most]` if you know them.

## The clock of the PCA9685

Adafruit's [servo example](https://github.com/adafruit/Adafruit-PWM-Servo-Driver-Library/blob/master/examples/servo/servo.ino) says that the chip's own clock runs somewhere between about 23 and 27 MHz instead of 25.
All pulses are off by the same share: 8% of 1500 us is 120 us, 11 degrees. In the sketch, `k` in the setup measures it.
