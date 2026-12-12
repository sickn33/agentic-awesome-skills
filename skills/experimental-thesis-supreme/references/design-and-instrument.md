# Study design and data collection instrument

## 1. Choosing the design

Choose the simplest valid design. Complexity costs participants.

| Design | Use when | Watch out for |
|---|---|---|
| Between-subjects, two conditions | Default. One manipulation, one contrast | Needs more participants than a within-subject design |
| Between-subjects, several conditions | Several levels of the same manipulation | Each extra condition costs participants and adds comparisons |
| Factorial (e.g. 2×2) | The interaction between two factors is of interest | Detecting an interaction needs far more participants than a main effect |
| Within-subjects (repeated measures) | Small sample, quick measure, no contamination risk | Order and learning effects: counterbalance condition order |
| Mixed | One factor between, one within | More complex analysis: the student must be able to explain it |
| Vignettes or scenarios | Manipulating information inside a questionnaire | Realism; the manipulation must change one thing only |
| Quasi-experiment | Nonrandom allocation via a threshold, timing or other assignment mechanism | Justify identification and examine competing explanations. Limit causal conclusions to contrasts supported by the design and assumptions. |
| Correlational | No manipulation possible | Associations only; no causal language |

If the study is not a true experiment, state it in the Methods chapter and adjust the language throughout the thesis.

## 2. Randomization

- Define the **unit** of randomization (person, class, shop). If groups are randomized, the analysis must account for it.
- Use the platform's random assignment (for example the Qualtrics randomizer with evenly presented elements) and record the tool and settings.
- After collection, show a **baseline balance** table: means and standard deviations of baseline characteristics by condition.
- State whether participants and the analyst were blind to condition.

## 3. The four validities

Assess the design against each and carry the remaining threats into the limitations.

1. **Construct** — do the measures capture the intended concepts?
2. **Statistical conclusion** — enough power, assumptions met, the right test?
3. **Internal** — is the causal claim warranted? Random assignment, differential attrition, confounding.
4. **External** — to whom and to which contexts does it generalize?

Random assignment gives internal validity; a representative sample gives generalizability. They are independent contributions.

## 4. Writing the questions

- **One construct per item.** "How satisfied are you with the price and quality?" measures two things: split it.
- **Item-specific response options.** "How much do you trust this seller?" with a scale from "not at all" to "completely" is better than "I trust this seller" with agree/disagree: it reduces acquiescence.
- **Neutral language.** No terms that signal a correct answer. If the wording shifts responses, it is a treatment, not a measure.
- **Behaviour when behaviour matters.** If the question concerns real-world consequences, prefer an observed action or recorded choice where appropriate. An answer to “Would you click to buy?” is a self-reported intention. A logged click is an observed action, with its own interpretation limits.
- **Open-ended questions in the pilot** to discover respondents' vocabulary; closed-ended in the main study.
- **Validated scales first.** If a published scale exists for the construct, use it and cite it. If it is needed in another language and no validated version exists, state the translation and how it was checked (for example translation and back-translation), and report its reliability in your own sample.

## 5. Scales and indices

- **Scale points.** Five or seven points is the convention for attitudes. Clear labels on every point matter more than the count.
- **Polarity.** Bipolar (oppose–support) for constructs with a natural midpoint; unipolar (not at all–extremely) for constructs with a natural zero such as frequency or intensity.
- **Balance.** Equal numbers of positive and negative options.
- **Multiple items for latent primary outcomes (conditional on measure type).** When the primary outcome is a latent or self-reported construct (e.g., trust, attitude, purchase intention), use a validated multi-item scale measuring that single construct and specify the scoring rule in advance (keep distinct constructs such as willingness to recommend separate). When the primary outcome is an observed behavioral or operational metric (e.g., conversion, click, completion time, error count, revenue), a single well-defined metric is appropriate—focus instead on logging fidelity, denominator definition, and measurement error. A draft item set is provisional until the scale and its suitability for this population have been checked.
- **Reliability.** Report internal consistency (Cronbach's alpha, or McDonald's omega, preferable for multidimensional scales) with the threshold adopted and its rationale. The 0.70 threshold is a starting convention, not an absolute standard.
- **Rules fixed beforehand.** How the index is built (mean or sum, reverse-scored items, what happens if reliability is low) goes in the protocol, not decided after seeing the data.

## 6. Questionnaire order and flow

1. Informed consent.
2. Simple, non-sensitive warm-up items.
3. **Treatment.**
4. An optional short buffer between treatment and outcome, to reduce demand effects. It is a trade-off: too close makes the link obvious, too far lets the treatment fade.
5. **Primary outcome**, then secondary outcomes.
6. **Manipulation check.**
7. Demographics (at the end, if they could make an identity salient before treatment).
8. Debriefing, especially if deception was used.

Randomize item order within blocks and, where sensible, block order. If an order effect is itself the object of study, manipulate it as a factor rather than randomizing it away.

## 7. Three different checks

| Check | Purpose | Placement |
|---|---|---|
| **Attention** | Catch respondents answering without reading ("Select 'strongly agree'") | One to three, spread through the questionnaire |
| **Comprehension** | Verify the treatment content was understood | Right after the treatment if used as a gate; otherwise after the outcomes |
| **Manipulation** | Verify the independent variable moved | **After** the primary outcome, so as not to reveal the purpose |

Distinguish two different questions when interpreting a manipulation check:

1. **Effect of assignment (intent-to-treat):** *What happened when participants were assigned to message/intervention A versus B?* This comparison remains informative even if the manipulation check fails (e.g., a marketing message failed to raise perceived trust, and the null comparison between the two messages is still a real finding about that intervention).
2. **Mechanism activation:** *Did the intervention activate the intended psychological state or theoretical construct?* A failed manipulation check compromises this theoretical interpretation—a null outcome cannot then be read as evidence against the underlying mechanism.

Fix exclusion rules in advance for failed attention checks and for speeding (a common convention is below one-third of the median completion time, but the cutoff and its rationale belong in the protocol). Report results **with and without** the excluded participants. Do not exclude people who "fail" the manipulation check without a rule fixed beforehand: the primary analysis remains the one on everyone assigned (intention to treat).

## 8. The treatment

- **Strength.** Build the manipulation stronger than seems necessary: a weak manipulation on a heterogeneous sample is statistically invisible. Keep it short, because past a certain point length does not help.
- **One difference only.** Conditions must be identical in everything but the manipulated element: same length, same format, same visual quality.
- **Medium-specificity scenarios.** Concrete enough to engage, not so detailed that they introduce unintended factors. In factorial designs, verify that every combination produces coherent text.
- **Exposure.** If it is essential that the content be read, set a minimum time on the page and record page-level timings.
- **Complete materials in an appendix.** Stimuli, scenarios, images, and exact question wording.

## 9. Sensitive topics

Do not switch to indirect techniques merely because a topic *feels* delicate: they are far less precise than direct questions. Social desirability bias is a real problem when the respondent thinks someone can identify their answer, that this someone prefers a particular answer, and that consequences follow. In most theses, anonymity, self-administration, neutral wording, and a full range of acceptable answers are enough.

## 10. Piloting

Two distinct tests, in sequence:

1. **Content pilot** — question comprehension, response distributions (floor and ceiling effects), whether the manipulation works, timing. Even a few think-aloud interviews reveal most problems; repeat until no new problems emerge.
2. **Soft launch** — flow, skip logic, randomization, rendering on phone and desktop, data saving. Check that the exported file contains every variable the analysis needs, **including the assigned condition**.

Length: for an online questionnaire aim for 10–15 minutes; beyond that, dropout grows. If it is too long, cut secondary measures first.

Pilot data are not merged with main-study data unless that was decided and stated in advance. Document every change made after the pilot.

## 11. Ethics and privacy

- Clear informed consent: general purpose, duration, voluntariness, right to withdraw, data handling, contacts.
- Collect only necessary data. Before calling a survey anonymous, check platform metadata and logs, free text, rare combinations of demographic variables, and any linkage to incentive or contact records. Removing names and email addresses alone is insufficient. While the checks are pending, describe the identifiers omitted and what still needs verification.
- Check whether the university requires ethics committee approval or a simplified procedure for theses, and how long it takes: it can take weeks.
- If deception is used, plan the debriefing.
- For minors or vulnerable groups, involve the supervisor before recruitment or piloting with participants. Confirm the applicable university procedure, safeguards, and any required consent, assent, or approval before distributing the survey. Keep suggested language conditional until those requirements are known. In a message to the supervisor, call the scale provisional until its primary source and suitability have been verified.
- In the text, report only what was actually done and approved.

## Checklist

- [ ] The design is the simplest that can answer the question
- [ ] Randomization unit and procedure defined
- [ ] Conditions differ only in the manipulated element
- [ ] Each item measures one construct
- [ ] Validated scales used and cited where they exist
- [ ] Primary outcome properly operationalized (multi-item scale with fixed index rules for latent constructs; exact logging and denominator definition for behavioral/operational metrics)
- [ ] Attention, comprehension, and manipulation checks distinguished and correctly placed
- [ ] Exclusion rules fixed in advance
- [ ] Content pilot and soft launch run and documented
- [ ] The export contains the assigned condition and every variable in the analysis plan
- [ ] Questionnaire tested on a phone
- [ ] Consent and ethics requirements in order
