# Example: a Duolingo for an Osaka trip, run by hand

This is what a person gets when the agent follows the [Duolingo blueprint](https://github.com/yuzhang-zhong/AnyAPP-to-PersonalAgents/blob/085ce93687c448114d6574edcaaf545a177f1bb5/skills/anyapp-to-personalagents/catalog/duolingo.json) in AnyApp to Personal Agents by hand and runs no script. The steps are the blueprint's own stages in order. The learner's answers in the session are made up to show how grading works; every Japanese line that is marked confirmed was checked against the source named next to it.

## The request

> Make me a Duolingo for my Osaka trip in March. I know hiragana and about 50 words.

The person pastes one line of their itinerary:

> Land at Kansai Airport 14:10, Nankai to Namba, hotel near Namba. Dinner 19:00 at an izakaya in Dotonbori, booked under Chen.

## Asked once

The blueprint's three `ask_once` questions, with the person's answers:

| Question | Answer |
|---|---|
| Which language, and what will you use it for in the next three months? | Japanese, for a five-day trip to Osaka in March |
| What can you already do in it? | Hiragana, about 50 words, "arigatou" and "sumimasen" |
| How many minutes a day, and at what time? | 10 minutes, 8 in the morning |

## 1. Intake

Eight cards, all drawn from the itinerary (the blueprint's `new_per_day` is 8). The prompt is in the person's language and the answer in Japanese.

| # | Prompt | Answer | Example from the trip |
|---|---|---|---|
| 1 | Where are the Nankai line ticket gates? | 南海線の改札はどこですか。<br>Nankai-sen no kaisatsu wa doko desu ka. | Arriving at Kansai Airport station |
| 2 | Is this the platform for Namba? | なんば行きはこのホームですか。<br>Namba-iki wa kono hōmu desu ka. | Before boarding the Nankai train |
| 3 | I have a reservation, under Chen. | 予約したチェンです。<br>Yoyaku shita Chen desu. | At the izakaya door, 19:00 |
| 4 | A draft beer to start, please. | とりあえず、生で。<br>Toriaezu, nama de. | First order |
| 5 | What do you recommend? | おすすめは何ですか。<br>Osusume wa nan desu ka. | Ordering food |
| 6 | This one, please. | これをお願いします。<br>Kore o onegaishimasu. | Pointing at the menu |
| 7 | Is there an English menu? | 英語のメニューはありますか。<br>Eigo no menyū wa arimasu ka. | If the menu is handwritten |
| 8 | The bill, please. | お会計をお願いします。<br>Okaikei o onegaishimasu. | End of dinner |

## 2. Verify

| Card | Status | Checked against |
|---|---|---|
| 1, 2 | confirmed | [Kansai Airport access page](https://www.kansai-airport.or.jp/access/from-airport/train): Nankai's Rapi:t and Airport Express run from Kansai Airport station to Namba |
| 4, 5, 6, 7, 8 | confirmed | [LIVE JAPAN izakaya phrase guide](https://livejapan.com/ja/in-tokyo/in-pref-tokyo/in-tokyo_train_station/article-a0003257/) |
| 3 | **unconfirmed** | common usage, but not found in a reference during this run; the person is asked to check it |

The blueprint puts a taste check here, so the agent asks before going on:

> Are the trip details and phrases right? Card 3 is the one I couldn't confirm.

The person answers "yes".

## 3. Plan

Nothing is due yet, so all eight are new. Order: the two station cards first (the first thing they will need), then the izakaya cards, ending on an easy one (card 6).

## 4. Session

One item at a time, mixing the four exercise types. A short excerpt:

> **Agent (translate):** "Where are the Nankai line ticket gates?"
> **Learner:** 南海線のホームはどこですか。
> **Agent:** Close, but ホーム is the platform; the ticket gates are 改札 (kaisatsu). → *again*

> **Agent (fill the gap):** なんば行きは＿＿ホームですか。
> **Learner:** この
> **Agent:** Right. → *good*

> **Agent (put the words in order):** で / とりあえず / 生
> **Learner:** とりあえず、生で。
> **Agent:** Right. → *easy*

> **Agent (answer in Japanese):** The staff asks 「何名様ですか？」 and you booked for two under Chen. What do you say?
> **Learner:** 予約したチェンです。二人です。
> **Agent:** Right, and adding 二人です is natural. → *good*

Card 1 is missed a second time later in the session. The blueprint sends a phrase missed twice back to Plan, so the agent splits it: first 改札 (kaisatsu) on its own, then the full sentence.

## 5. Speak

No voice engine is used in this run, so the blueprint's fallback applies: a pronunciation guide in text, and the listening items are skipped.

> kaisatsu: ka-i-sa-tsu, four even beats; the "tsu" is short.
> okaikei: o-ka-i-ke-i, five beats; don't merge "kai" into one sound.

## 6. Wrap

> Today: 8 new phrases. Seven are solid; "ticket gates" (改札) took two tries, so it comes back tomorrow. The rest return in 2 to 4 days. Send me more of the plan, like the hotel check-in or a day trip, and I'll add phrases for it. Once a week you'll also get a short dialogue set at your Dotonbori dinner.

## The state, kept in one plain file

Without the runtime, the agent keeps the profile, the cards and the log in `~/.anyapp/duolingo/state.md` and moves each card through review intervals of 1, 2, 4, 7, 15 and 30 days: *again* means tomorrow, *hard* keeps the interval, *good* moves to the next one and *easy* skips one. A new card graded *good* therefore comes back in 2 days. Illustrative session (not a measured run) — 4 January 2027.

| Card | Last grade | Next review |
|---|---|---|
| 1 南海線の改札はどこですか。 | again | 5 Jan |
| 2 なんば行きはこのホームですか。 | good | 6 Jan |
| 3 予約したチェンです。 (unconfirmed) | good | 6 Jan |
| 4 とりあえず、生で。 | easy | 8 Jan |
| 5 おすすめは何ですか。 | good | 6 Jan |
| 6 これをお願いします。 | easy | 8 Jan |
| 7 英語のメニューはありますか。 | good | 6 Jan |
| 8 お会計をお願いします。 | good | 6 Jan |

## What the runtime adds

The session above needs no script. The full project's generated skill (`app.py`) adds three things on top of it:

- **A recall model.** It fits a half-life per card from the person's own answers (Duolingo's half-life regression, cut down to one person) and practises the cards about to fade, instead of following the fixed ladder alone.
- **Bookkeeping.** It finds what is due, holds back new cards beyond the daily limit, records every grade and gate answer, and turns a send-back that keeps happening into a lesson for the next session.
- **Rendering.** `kit.py` reads sentences aloud for the Speak stage and can export the cards as an Anki deck.
