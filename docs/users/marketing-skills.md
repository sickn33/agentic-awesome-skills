# AI agent skills for marketing

Choose a marketing skill by the decision you need to make. If people visit a signup page but few register, check how the site counts registrations first. Once you trust that measurement, you can examine the page, draft a change or design a test.

## Which marketing skill should I use?

| Question | AAS skill to inspect | Useful input and expected output |
| --- | --- | --- |
| Can people find the page in search? | [seo-audit](https://aaskills.tech/skill/seo-audit/) | Give the agent the target query, page HTML and available search data. Ask for documented indexing or content issues. |
| Are we counting real signups? | [analytics-tracking](https://aaskills.tech/skill/analytics-tracking/) | Supply the event definition and anonymized examples. Ask which actions count, which can repeat and which go unrecorded. |
| Where might the page lose readers? | [page-cro](https://aaskills.tech/skill/page-cro/) | Share the page, traffic source, audience and baseline. Ask for a prioritized list of hypotheses and the evidence for each. |
| How should we explain the offer? | [copywriting](https://aaskills.tech/skill/copywriting/) | Supply approved claims and customer language. Confirm the brief before requesting a headline and call to action. |
| Can we evaluate the change with an experiment? | [ab-test-setup](https://aaskills.tech/skill/ab-test-setup/) | Supply traffic estimates and a verified baseline. Ask for the primary metric, sample assumptions, stopping rule and signs of harm. |

These examples cover different decisions. Read the [skill files and requirements](security-and-antivirus.md) before giving an agent access to a service. You can try the example below with synthetic data and no account access.

## Which writing skill fits my draft?

If you have a draft and it sounds generic, try [avoid-ai-writing](https://aaskills.tech/skill/avoid-ai-writing/). Ask for a line edit that preserves the facts, qualifications and voice. Use [copywriting](https://aaskills.tech/skill/copywriting/) when you still need to decide what to promise and how to ask readers to act. For a series of posts in a consistent brand voice, inspect [content-creator](https://aaskills.tech/skill/content-creator/) with approved examples.

Suppose the draft says “Our innovative, next-generation workshop empowers teams to unlock actionable insights.” The brief confirms a 45-minute class in which each participant builds a dashboard. A more concrete opening is “Build a dashboard in 45 minutes with your team.” If the brief does not confirm the duration, ask the author before including it.

> Mark wording that hides what the reader will actually do. Rewrite the first two sentences using only the supplied brief. Highlight every number and promise so I can check it against the original.

Keep the original beside the edit. A smoother sentence can still change a guarantee, delete a caveat or attribute a result to the wrong person.

## Worked example with a workshop signup page

Imagine a page for a free workshop. It receives 500 visits in one week. The analytics dashboard reports 40 clicks on “Reserve a seat”, while the booking system shows 12 confirmed reservations. One person can click twice, and the booking form opens on another domain.

Start with `analytics-tracking` and give the agent this request.

> We have 500 visits, 40 reservation button clicks and 12 confirmed bookings. A click opens a separate form. Explain what each count measures. Propose a way to verify a successful reservation, a failed submission and a repeat click using test data. List what we still need to learn. Do not change tracking or publish anything.

A useful answer should identify that the 40 clicks may include retries. The 12 confirmations could include bookings from another source. Subtracting the counts and calling the difference 28 lost customers would be misleading.

| Test case | Expected evidence |
| --- | --- |
| A visitor opens the form and leaves | A click with no confirmed booking |
| A visitor submits an invalid form | A validation error with no confirmed booking |
| A visitor clicks twice and books one seat | Two clicks but only one confirmed booking |

Before reporting a conversion rate, check whether you can attribute confirmed bookings to the same eligible visits in the same time window. Without that link, report the counts separately.

## When should I change the copy?

Suppose you verify the tracking and learn from customer interviews that people hesitate because the page omits the workshop duration. Give `copywriting` the confirmed duration and approved offer. A proposed headline for a 45-minute session could be “Build your first dashboard in a free 45-minute workshop.” Check that the workshop really delivers that outcome before publishing.

If traffic is too low to test a plausible improvement in the available time, start with a comprehension check. Ask a reader to explain the offer, time commitment and next step in their own words. Record what they misunderstood and keep any estimate of conversion impact open.

## Can I try these skills without sharing customer records?

Yes. Use synthetic events, aggregate counts and public copy. Remove names, email addresses, booking references and account details. The [AAS Core plugin](https://aaskills.tech/plugins/aas-core/) can search the catalog without access to your analytics account. For an entry with no readable files in the plugin, inspect the source linked from its catalog page. See [how to choose a skill](choosing-agent-skills.md) for a comparison method.
