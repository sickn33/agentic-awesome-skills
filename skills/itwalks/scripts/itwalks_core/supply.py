"""Understands what somebody says about their battery ("2S LiPo 2200 mAh, 5 A buck") and puts our numbers to it, from battery_table.py.
Says the same as web/power.js in the browser: when you change one, change the other. Whether it is enough for the servos is asked in battery.py."""
from __future__ import annotations

import re

from .basics import Problem, digits, first, rnd, say
from .battery_table import POWER

WORDS = dict(a=1, an=1, one=1, single=1, two=2, dual=2, three=3, four=4, five=5, six=6, seven=7, eight=8, nine=9, ten=10, twelve=12, sixteen=16)
REG = r"(?:u-?bec|s-?bec|bec|step-?down|step-?up|buck-?boost|buck|boosters?|boost|lm2596s?|xl4015|xl4016|mp1584|regulators?|(?:dc-?dc )?converters?)"
LITHIUM = {3.6: 1, 3.7: 1, 4.2: 1, 7.2: 2, 7.4: 2, 8.4: 2, 10.8: 3, 11.1: 3, 12.6: 3, 14.4: 4, 14.8: 4, 16.8: 4, 18.5: 5, 22.2: 6}
BOARD = r"(?:arduino|uno|nano|mega|esp32|esp8266|5 ?v pin|bread ?board|dupont|jumper wires?)"
# "without a regulator", "do I need a buck?", "not through the Arduino": what is not there must not count as there. A 2S LiPo would look safe.
NOT_THERE = (rf"\b(?:no|not|without|w/o|never|dont|don't|doesn't|isn't|instead of|needs?|should i (?:use|add|buy|get)) (?:(?!lipo|life|nimh|nicd|li-ion|aaa?\b|cell|18650|powerbank)[a-z'-]+ |\d+(?:\.\d+)? ?[va] ){{0,4}}?"
             rf"(?:{REG}|{BOARD})s?\b(?: {REG}s?\b)?|\b(?:{REG}|{BOARD})s? (?:is |are |was )?(?:not|missing|later)\b"
             # "2S LiPo, 5 V BEC for the Arduino": the servos get nothing from that one
             rf"|(?:\b\d+(?:\.\d+)? ?[va] ){{0,2}}\b(?:{REG})s? (?:(?:is |only |just )*(?:for|to|powers|powering|feeds|feeding)) (?:only |just )?(?:the |my |an? )?"
             r"(?:arduino|uno|nano|mega|board|logic|esp32|raspberry|pi|controller|receiver)\b(?! 5 ?v| ?(?:and|\+|&) (?:the |my |all )?servos?)")
NUM = r"(?<!\d )(?<!\.)(\d+|" + "|".join(WORDS) + ")"
COUNT = r"(\d+|" + "|".join(list(WORDS)[2:]) + r")(?! ?[va]\b)"               # "20 a" is not one of something


def find(pattern, t):
    return re.search(pattern, t, re.A)


def number_in(t, pattern):
    m = find(pattern, t)
    return float(m[1]) if m else None


def num(w):
    return None if not w else WORDS[w] if w in WORDS else int(w)


def group(pattern, t):
    m = find(pattern, t)
    return num(m[1]) if m else None


def tidy(text):
    t = " " + ("" if text is None else str(text)).lower() + " "
    for a, b in ((r"[\u00a0\u2009\u202f]", " "), (r"[×✕*]", "x"), (r"[\u2018\u2019]", "'"), (r"[\u2013\u2014]", "-"), (r"(\d),(\d{3})(?=\s*mah)", r"\1\2"), (r"(\d),(\d)", r"\1.\2"),
                 (r"(\d)\s*(?:volts?|vdc|v dc)\b", r"\1 v"), (r"(\d)\s*(?:amps?|amperes?)\b", r"\1 a"), (r"(\d)\s*ma\b", r"\1 ma"), (r"(\d)([va])\b", r"\1 \2"),
                 (r"\b(\d+(?:\.\d+)?) ma\b", lambda m: digits(float(m[1]) / 1000) + " a"), (r"\b(\d+(?:\.\d+)?) ?ah\b", lambda m: say(float(m[1]) * 1000, 0) + " mah"),
                 (r"\bli-?po(?:ly)?s?\b|\blithium[- ]poly(?:mer)?\b", "lipo"), (r"\bli-?fe(?:po4?)?\b", "life"), (r"\b(?:li-?ion|lithium[- ]ion|liion)s?\b", "li-ion"),
                 (r"\bni-?mhs?\b|\beneloops?\b|\brechargeables?\b", "nimh"), (r"\bni-?ca?ds?\b", "nicd"), (r"\bdouble[- ]a\b", "aa"), (r"\btriple[- ]a\b", "aaa"),
                 (r"\b18650s\b", "18650"), (r"\bmignon\b", "aa"), (r"(\d)(aaa?)\b", r"\1 \2"), (r"(\d) a[- ]rated\b", r"\1 a"), (r"\bdc ?-? ?dc\b(?! ?(?:step|buck|boost|converter))", "converter"),
                 # "5.3 v-32 v to 1.2 v-32 v 12 a": what a converter could do, not what it is set to
                 (r"\b(\d+) (?:x )?1\.5 v (?=cells?\b|batter)", r"\1 aa "), (r"\b\d+(?:\.\d+)? v ?- ?\d+(?:\.\d+)? v\b", " "), (r"\bpower ?banks?\b", "powerbank"), (r"\bstep (down|up)\b", r"step-\1"), (r"\b(\d+)x(?=[a-z\d ])", r"\1 x "),
                 (r"(\d) ?s(\d) ?p\b", r"\1 s \2 p"), (r"\b(\d+) ?s\b", r"\1 s"), (r"\b(\d+)[- ]?cells?\b", r"\1 cell"), (r"\b(\d+(?:\.\d+)?) ?c\b", r"\1 c"), (r"\s+", " ")):
        t = re.sub(a, b, t, flags=re.A)
    return t


def board_in(t):
    if find(r"(?:through|via|from|off|over|on|by|into) (?:the |my |an? )?(?:arduino|uno|nano|mega|esp32|esp8266|5 ?v (?:pin|rail))|\b5 ?v pin\b|\b(?:arduino|uno|nano|mega)(?:'s)? 5 ?v\b", t):
        return "arduino"
    return "breadboard" if find(r"bread ?board|dupont|jumper wires?", t) else None


def read_between(t):
    """What stands between battery and servos, and the text without it."""
    B = POWER["between"]
    m = find(rf"(?:\b{COUNT} (?:x )?)?((?:\d+(?:\.\d+)? ?[va] ){{0,2}})(?:[a-z]+ ){{0,1}}?({REG})s?\b(?: (?:converters?|regulators?|modules?))?((?: ?(?:set|to|at|with|of|for|output|out|rated|up|max|stay|an?(?= \d)|,|\(|\)|-|=|\d+(?:\.\d+)? ?[va]\b))*)", t)
    if m:
        # its numbers stand right before the word ("12 a buck", "two 20 a bucks", "6 v 3 a bec") or after it ("buck 5 a", "bec set to 6 v")
        # "5 v 5 a bec, 7.4 v lipo": what comes after a comma belongs to the battery, if the regulator's own numbers stood before it
        whole, tail = m[0], m[4]
        if m[2] and "," in tail:
            whole, tail = whole[:len(whole) - len(tail) + tail.index(",")], tail[:tail.index(",")]
        word, near = m[3], f"{m[2]} {tail}"
        volts, before = [float(x) for x in re.findall(r"(\d+(?:\.\d+)?) ?v\b", near, re.A)], number_in(m[2], r"(\d+(?:\.\d+)?) ?v\b")
        own = [v for v in volts if not (v == before and v in LITHIUM and "bec" not in word)]       # "2s lipo 7.4 v buck 5 a": 7.4 V is the battery's
        chip = dict(lm2596=3, lm2596s=3, xl4015=5, xl4016=8, mp1584=3).get(word)
        kind = "bec" if "bec" in word else "boost" if re.search("boost|step-up", word) and "buck" not in word else "buck"
        rest = t.replace(whole, f" {digits(before)} v , " if len(own) < len(volts) else " , ", 1)
        return dict(kind=kind, volts=own[-1] if own else None, amps=first(number_in(near, r"(\d+(?:\.\d+)?) ?a\b"), chip), count=num(m[1]) or 1, **(dict(also=board_in(rest)) if board_in(rest) else {})), rest
    board = board_in(t)
    if board == "arduino":
        return (dict(kind="arduino", volts=B["arduino"]["volts"], amps=B["arduino"]["amps"], count=1),
                re.sub(r"\b(?:5 ?v (?:pin|rail)|(?:arduino|uno|nano|mega)(?:'s)? 5 ?v)\b", " ", t, flags=re.A))
    if board:
        return dict(kind="breadboard", volts=None, amps=B["breadboard"]["amps"], count=1), t
    return dict(kind="straight", volts=None, amps=None, count=1), t


def read_source(t):
    """One battery or supply out of one piece of text, or None."""
    unsure = []
    volts, amps, mah, label = (number_in(t, rf"(\d+(?:\.\d+)?) {p}\b") for p in ("?v", "?a", "?mah", "c"))
    in_groups = rf"\b(?:in|as) {NUM} (?:groups|packs|rows|strings)"
    groups = first(group(in_groups, t), group(rf"\b{NUM} (?:x )?(?:packs?|groups?|sets?|holders?) (?:of|with) ", t))
    side, row = "parallel" in t, bool(find(r"\bseries\b", t))
    rows = first(number_in(t, r"\b(\d+) (?:(?:are|is|cells?|batteries|of|them|each|connected|wired) )*in series\b"), number_in(t, r"\b(\d+) s \d+ p\b"))      # cells of one row, when several rows stand side by side

    # small round cells: "4 aa", "aa x 4", "8 nimh aa", "four aa alkaline"
    # lithium cells in the size of an AA have 3.7 V: four of them are 16.8 V, not 6
    if find(r"\b14500\b", t) or find(r"\baa\b", t) and (find(r"\bli-ion\b", t) and volts != 1.5 or volts in (3.6, 3.7)):
        cells = group(rf"\b{NUM}(?: x)? (?:x )?(?:(?!or |and |in )[a-z.\d-]+ ){{0,3}}?(?:14500|aa)\b", t)
        if not cells or cells > 6:
            return None
        unsure.append("Lithium cells in AA size have 3.7 V, not 1.5 V.")
        return pack("li-ion", "li-ion false", "14500", 1 if side and not row else cells, cells if side and not row else 1, mah, None, unsure)
    if find(r"\baaa?\b", t) and find(r"\blithium\b", t):
        return None                                                          # 1.5 V or 3.7 V? We do not know

    m = find(rf"\b{NUM}(?: x)? (?:x )?(?:1\.[25] v )?(?:(?!or |and |[va] )[a-z.\d-]+ ){{0,2}}?(aaa|aa)\b", t)
    after = None if m else find(r"\b(aaa|aa)(?: (?:batter(?:y|ies)|cells?|nimh|alkaline))* ?x ?(\d+)\b", t)
    if m or after:
        cells, size, parallel = (num(m[1]), m[2].upper(), 1) if m else (num(after[2]), after[1].upper(), 1)
        if not cells or cells > 24 or "nicd" in t and "nimh" not in t:
            return None
        kind = "nimh" if "nimh" in t else "alkaline"
        if kind == "alkaline" and "alkaline" not in t:
            unsure.append(f"We take {size} cells as alkaline, not rechargeable.")
        if (groups or 0) > 1 and find(in_groups, t):
            if cells % groups:
                return None
            cells, parallel = cells // groups, groups
        elif (groups or 0) > 1:
            parallel = groups
        elif rows and rows < cells and cells % rows == 0 and (side or find(r"\b\d+ s \d+ p\b", t)):
            cells, parallel = int(rows), int(cells // rows)
        if side and not row and parallel == 1:
            if cells < 6 or cells % 4:
                return None
            cells, parallel = 4, cells // 4
            unsure.append(f"We take it as {parallel} rows of 4 cells.")
        if cells > 6 and not row and not (volts and abs(volts / cells - 1.35) < .2):
            unsure.append(f"We take all {cells} cells in one row, {say(cells * (1.2 if kind == 'nimh' else 1.5))} V. Two rows side by side give half the volts.")
        return pack(kind, f"{kind} {size}", size, cells, parallel, mah, None, unsure)
    if find(r"\baaa?\b", t):
        return None                                                          # AA, but how many?

    if find(r"\b9 ?v (?:block|batter|cell|alkaline|pp3)|\bpp3\b|\b6lr61\b|\b9 v\b.*\bblocks?\b", t):
        n = group(rf"\b{NUM} (?:x )?9 v", t) or 1
        if n > 1 and row:
            return None                                                      # 18 V and more: not for servos, and nobody means it
        if n > 1 and not side:
            unsure.append(f"We take the {n} blocks side by side.")
        return pack("9v", "9v", "9 V", 1, n, None, None, unsure)

    # lithium: cells by "2s", "3 cell", "2 x 18650", "two li-ion", or by the usual volts
    life, poly, round_cell = (bool(find(p, t)) for p in (r"\blife\b", r"\blipo\b", r"\b(?:18650|21700|li-ion)\b"))
    nickel = "nimh" if find(r"\bnimh\b", t) else "nicd" if find(r"\bnicd\b", t) else None
    if nickel and not round_cell and not poly and not life:
        cells = first(number_in(t, r"\b(\d+) (?:s|cell)\b"), rnd(volts / 1.2, 0) if volts else None)
        of_one = (number_in(t, r"\b(\d+) (?:s|cell)\b") or 0) > 1 and volts and abs(volts - 1.2) < .06      # "8 cells of 1.2 v": the volts of one
        if not cells or cells > 12 or volts and not of_one and abs(volts / cells - 1.2) > .06:
            return None
        big = nickel == "nicd" or cells >= 6 or (mah or 0) > 2900 or bool(find(r"sub-?c|\brc (?:car|pack)", t))
        if not big:
            unsure.append("We take it as a pack of AA size cells.")
        return pack(nickel, f"{nickel} sub-C" if big else f"{nickel} AA", "pack" if big else "AA", int(cells), group(rf"\b{NUM} (?:x )?(?:packs|\d+(?:\.\d+)? v)", t) or 1, mah, None, unsure)
    both = find(r"\b(\d+) (?:in )?series\b.*?\b(\d+) (?:in )?parallel\b", t)                                  # "2 in series, 2 in parallel"
    s, p = first(number_in(t, r"\b(\d+) s\b"), both and both[1], number_in(t, r"\b(\d+) cell\b")), first(number_in(t, r"\b\d+ s (\d+) p\b"), both and both[2])
    s, p = s and int(s), p and int(p)
    if round_cell and not (poly and s):
        n = first(group(rf"\b{NUM} (?:x )?(?:3\.[67] v )?(?:(?!or |and |in |[va] )[a-z]+ ){{0,2}}?(?:18650|21700|li-ion)\b", t),
                  group(r"\b(?:18650|21700|li-ion)(?: (?:batter(?:y|ies)|cells?))?(?: \d+ ?mah)? ?x ?(\d+)\b", t))
        cells, parallel = first(s, n, LITHIUM.get(volts), 3 if volts == 12 else None), first(p, 1)
        if not cells or cells > 6:
            return None
        if not s and side and not row:
            cells, parallel = 1, cells
        elif not s and n == 2 and cells == 2 and not row and not volts:
            unsure.append("We take the two cells in a row, 7.4 V.")
        one = mah / p if p and mah else mah                                  # "2s2p 5000 mah" is the whole pack
        kind = ("li-ion false" if (one or 0) > POWER["cells"]["li-ion"]["true_mah"] and "21700" not in t and "18650" in t else
                "li-ion strong" if find(r"\b(?:25r|30q|vtc\d|hg2|he2|he4)\b|high[- ](?:drain|current)|\b(?:20|25|30|35) ?a\b", t) else "li-ion")
        if kind == "li-ion false":
            unsure.append(f"No 18650 holds {say(one, 0)} mAh. Cells with such labels were measured at about 500 mAh and give little current.")
        if kind == "li-ion":
            unsure.append("18650 cells differ a lot: good ones give 20 A, cheap ones 1.5 A.")
        return pack("li-ion", kind, "21700" if "21700" in t else "18650" if "18650" in t else None, cells, parallel, one, None, unsure)
    if life:
        cells = first(s, int(rnd(volts / 3.3, 0)) if volts else None)
        if not cells or cells > 6 or volts and abs(volts / cells - 3.25) > .1:
            return None
        return pack("life", "life", "pack", cells, first(p, 1), mah, label, unsure)
    named = first(LITHIUM.get(volts), 3 if poly and volts == 12 else None)
    if poly or s or named and not find(r"\b(?:supply|adapt[eo]r|charger|psu|bench|wall|converter)\b", t) and not amps:
        cells = first(s, named)
        if not cells or cells > 6 or s and named and named != s:
            return None
        if not poly:
            unsure.append("We take it as a LiPo.")
        twin = group(rf"\b{NUM} (?:x )?(?:\d+ (?:s|cell)\b|\d+(?:\.\d+)? v|lipo|packs?)", t) or 1
        if twin > 1 and not row and not side and cells == 1:
            unsure.append(f"We take the {twin} cells in a row, {say(3.7 * twin)} V.")
        if twin > 1 and (row or not side and cells == 1):                    # two 2S packs in a row are 4S
            return None if cells * twin > 6 else pack("lipo", "lipo", "pack", cells * twin, 1, mah, label, unsure)
        if twin > 1 and not side:
            unsure.append(f"We take the {twin} packs side by side.")
        return pack("lipo", "lipo", "pack", cells, first(p, twin), mah, label, unsure)

    # not a battery that we can see into
    if find(r"\blead\b|\bcar battery\b|\bsla\b|\bdrill\b|\bsolar\b", t):
        return None
    if find(r"\bpowerbank\b", t):
        return make_supply("powerbank", volts, amps, mah, unsure, bool(find(r"\bpd\b", t)))
    if find(r"\b(?:lab|bench|pc|atx|computer) (?:power )?(?:supply|psu)\b|\bbench\b|\batx\b", t):
        return make_supply("bench", volts, amps, None, unsure) if volts else None
    if find(r"\b(?:usb|phone) (?:wall )?(?:charger|adapt[eo]r|plug)\b|\bcharger\b", t):
        return make_supply("adapter" if volts and abs(volts - 5) > .3 else "charger", volts, amps, None, unsure)
    if find(r"\b(?:supply|adapt[eo]r|psu|wall ?wart|power brick|power source|wall power|mains|barrel)\b", t):
        return make_supply("adapter", volts, amps, None, unsure) if volts else None
    if find(r"\b(?:battery )?pack\b", t) and volts == 5 and amps:
        return make_supply("powerbank", volts, amps, mah, unsure)
    if find(r"\b(?:usb|laptop)\b", t):
        return make_supply("usb", volts, amps, None, unsure, bool(find(r"\bpd\b", t)))
    return None


def pack(kind, type_, size, cells, parallel, mah, label, unsure):
    """Everything about a pack of cells, for the good, the middle and the bad example."""
    c, small = POWER["cells"][type_], size in ("AA", "AAA")
    hold, per_cell = POWER["holders"]["9v" if type_ == "9v" else "AA" if small else "18650" if kind == "li-ion" else "pack"]["ohms"], small or kind == "li-ion"
    by_size = bool(c.get("per_ah"))
    if by_size and not mah:
        unsure.append(f"Size of the pack not given: counted as {c['mah']} mAh.")
    ah, known = (mah or c["mah"]) / 1000 if by_size else 1, not by_size or bool(mah)
    ohms = [((c["ohms"][i] / ah if known else c["ohms"][i] / (ah * [2.5, 1, .5][i])) * cells + hold[i] * (cells if per_cell else 1)) / parallel for i in range(3)]
    # a label can lie upwards, hardly downwards
    amps = [(min(label, c["amps"][i]) if label and by_size else c["amps"][i]) * (ah if known else ah * [.5, 1, 2.5][i]) * parallel for i in range(3)]
    if kind == "nimh" and size == "AA" and (mah or 0) > c["true_mah"]:
        unsure.append(f"Few AA cells hold {say(mah, 0)} mAh. One sold as 2700 gave 2200.")
    return dict(kind=kind, cells=cells, parallel=parallel, size=size, volts=[rnd(c["volts"][0] * cells), rnd(c["volts"][2] * cells)], volts_mid=rnd(c["volts"][1] * cells), ohms=rnd(ohms[1], 4),
                ohms_range=[rnd(ohms[0], 4), rnd(ohms[2], 4)], amps_max=rnd(amps[1]), amps_range=[rnd(amps[0]), rnd(amps[2])], mah=mah or None, basis=c["basis"], type=type_), unsure


def make_supply(kind, volts, amps, mah, unsure, pd=False):
    s = POWER["supplies"][kind]
    a, five = amps or s["amps"], kind in ("powerbank", "charger", "usb")
    # a power bank or USB-C plug that is set to 9 or 12 V gives them, and burns 6 V servos
    high = five and pd and (volts or 0) > 5.5
    if high:
        unsure.append(f"We take it that the servos get the {say(volts)} V of the {s['name']}.")
    elif five and volts and abs(volts - 5) > .5:
        unsure.append(f"A {s['name']} gives 5 V. We left out the {say(volts)} V.")
    v = s["volts"] if five and not high else volts
    if not v or v > 30:
        return None
    if not amps:
        unsure.append(f"Amps not given: counted as {digits(a)} A." if a else "Amps not given: read them on its label.")
    return dict(kind=kind, cells=None, parallel=1, size=None, volts=[v, v], volts_mid=v, ohms=s["ohms"][1], ohms_range=[s["ohms"][0], s["ohms"][2]], amps_max=rnd(a * s["true"][1]) if a else None,
                amps_range=[rnd(a * s["true"][0]), rnd(a * s["true"][2])] if a else None, mah=mah or None, basis=s["basis"], type=kind, label=a), unsure


def find_supply(text):
    """What somebody says about their battery -> {source, between, per, others, read, unsure}, or None when it does not say enough: that is no all-clear.
    "4 AA", "2S LiPo 2200 mAh 25C, 5 A buck", "two 18650", "9 V block", "power bank", "5 V 3 A adapter". read: what was understood; unsure: what had to be assumed."""
    t = re.sub(NOT_THERE, " ", tidy(text), flags=re.A)
    t = re.sub(r"\b(9|12|15|20) ?v (?:usb )?powerbank\b|\bpowerbank (?:with |at |on |set to )?(9|12|15|20) ?v\b", lambda m: f"powerbank pd {m[1] or m[2]} v", t, flags=re.A)
    t = re.sub(r"\s+", " ", t)
    per = group(rf"(?:per|for every|for each) {NUM} servos?\b", t)
    parts = re.split(r"\bor\b|[,;.]? \bthen\b|;|\bvs\b|/(?= ?[a-z])", re.sub(r"(?:per|for every|for each) \w+ servos?\b", " ", t, flags=re.A), flags=re.A)
    found, between, last, readable = [], None, None, False                    # readable: the last part said enough
    logic = r"\b(?:for|to|powers?|powering|feeds?) (?:the |my |an? )?(?:arduino|uno|nano|mega|board|logic|esp32|raspberry|pi)\b"
    for part in parts:
        b, rest = read_between(part)
        if b["kind"] != "straight":
            between = between or b
        # "9 v for the arduino, 4 aa for the servos": the first feeds the board, not the servos
        bits = [x for x in re.split(r",|\+| and (?=[a-z\d])", rest, flags=re.A) if not find(logic, x)]
        own = " ".join(bits) if any(read_source(f" {x} ") for x in bits) else rest.replace(",", " ")
        one = read_source(re.sub(r"\s+", " ", own))
        # "7.2 v nimh or lipo 2400 mah": volts and size are said once for both
        if not one and last and find(r"\b(?:lipo|nimh|nicd|life|li-ion)\b", own) and not find(r"\b\d+ s\b|\d ?v\b", own):
            one = read_source(re.sub(r"\s+", " ", f" {digits(last)} v {own}"))
        last = first(number_in(own, r"(\d+(?:\.\d+)?) ?v\b"), last)
        if not one and b["kind"] == "arduino":
            one = make_supply("usb", None, .5, None, ["We take it that the Arduino gets its power by USB."])
        readable = bool(one)
        if one:
            found.append((*one, b))
    if not found:
        return None
    shared = None if find(r"\bthen\b", t) else between                       # "4s or 6s, two bucks": the converter belongs to both; "4 aa, then ..." does not
    out = []
    for source, unsure, b in found:
        b = b if b["kind"] != "straight" else shared or b
        if b["kind"] in ("buck", "bec", "boost"):
            if not b["amps"]:
                unsure.append("Amps of the regulator not given: read them on it.")
            if not b["volts"]:
                unsure.append("Volts behind the regulator not given: counted as set right for the servo.")
        one = dict(source=source, between=dict(b), per=per or None, others=[], read="", unsure=unsure)
        one["read"] = supply_text(one)
        out.append(one)
    if find(r"\bthen\b", t):                    # "3 AA, then a PC supply": what comes last is what the robot has now
        if readable:
            out.reverse()
        else:
            out[0]["unsure"].append('We could not read what comes after "then", so this is the supply you had before.')
    return {**out[0], "others": out[1:]}


def supply_text(sup):
    s, b = sup["source"], sup["between"]
    n, side, kind = s["cells"], s["parallel"] > 1, s["kind"]
    many = "s" if n and n > 1 else ""
    if kind == "alkaline":
        name = f"{n} {s['size']} alkaline cell{many}"
    elif kind == "nimh":
        name = f"{n} {s['size']} NiMH cells" if s["size"] in ("AA", "AAA") else f"{say(n * 1.2)} V NiMH pack"
    elif kind in ("nicd", "9v", "lipo", "life"):
        name = {"nicd": f"{say(n * 1.2)} V NiCd pack", "9v": "9 V block", "lipo": f"{n}S LiPo", "life": f"{n}S LiFe"}[kind]
    elif kind == "li-ion":
        name = f"{n} {s['size'] or 'Li-ion'} cell{'s in a row' if n > 1 else ''}"
    else:
        name = POWER["supplies"][kind]["name"]
        if kind != "arduino" and not (kind == "usb" and s["volts"][1] == 5):
            name += f" {say(s['volts'][1], 0 if s['volts'][1] == 5.1 else 1)} V" + (f" {say(s['label'])} A" if s["label"] else "")
    size = f" {say(s['mah'], 0)} mAh" if s["mah"] else ""
    numbers = (f" {say(b['volts'])} V" if b["volts"] else "") + (f" {say(b['amps'])} A" if b["amps"] else "")
    way = ({"straight": "straight to the servos", "arduino": "through the Arduino", "breadboard": "through a breadboard or thin jumper wires"}.get(b["kind"])
           or f"through {str(b['count']) + ' x' if b['count'] > 1 else 'a'} {POWER['between'][b['kind']]['name']}{numbers}")
    way += " and " + {"arduino": "the Arduino", "breadboard": "a breadboard or thin jumper wires"}[b["also"]] if b.get("also") else ""
    if side and n == 1 and kind == "li-ion":
        return f"{s['parallel']} {s['size'] or 'Li-ion'} cells{size} side by side, {way}"
    return (f"{s['parallel']} x " if side else "") + name + size + (" side by side" if side else "") + f", {way}" + (f", one for every {sup['per']} servos" if sup["per"] else "")


def supply_asked(text):
    """--power as somebody typed it -> (the text in order, what it means), (text, None) if nothing was said."""
    power = re.sub(r"(?i)(\d) ?(aaa?)s?\b", r"\1 \2", text or "")           # "4AA", "4 AAs"
    supply = find_supply(power)
    if text and not supply:
        raise Problem(f"we cannot read the supply {text!r}, and that is not an all-clear. Name the kind, cells or volts, amps or mAh, and what sits between, like "
                      '"4 AA", "2S LiPo 2200 mAh 25C, 6 V 10 A BEC", "two 18650, 5 A buck", "5 V 3 A adapter", "power bank"')
    return power, supply
