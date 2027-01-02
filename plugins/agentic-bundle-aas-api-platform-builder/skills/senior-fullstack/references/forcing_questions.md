# Full-stack architecture questions

Adapted from Alireza Rezvani's full-stack reference, which credits Matt Pocock's *grill-me* questioning technique (MIT). Use these questions for a stack choice or a scaling decision. For an existing feature, first check whether the current architecture already supports the change.

Use evidence from project files and the brief. Ask only about gaps that could change the decision. Keep sensitive staffing and budget details out of shared notes. Save notes only when authorized and use a private location.

## 1. Who will operate the system?

Record current capacity, likely growth and which teams own releases, incidents and schema changes. A range is useful when hiring is uncertain. Before adding a service, identify the operational problem it solves and how it can be tested, deployed and rolled back independently. Compare that cost with a module in the current application.

## 2. How often do changes reach users?

Compare the desired and observed cadence. Trace one recent delivery from change to verification. If review, testing or approval is the bottleneck, assess whether a change to the delivery process would help before proposing a new runtime or service boundary.

## 3. Which journeys and audiences matter?

Map public, internal and marketing journeys separately when they coexist. Preserve accessibility, privacy, authorization and usable performance for every audience. Decide whether static pages, authenticated workflows and common design components can share a deployment by comparing ownership, isolation and change frequency.

## 4. What traffic must the system serve?

Name units, sampling interval and source. For example, a measured p50 of 12 and p99 of 45 requests per second over one-minute windows would project to 36 and 135 at three times the traffic if the distribution stayed proportional. Label the multiplier as a scenario. Check peaks, regional skew, storage growth and concurrency before choosing capacity. Use authorized test environments for load checks.

## 5. Which technologies can the team support?

List experience, training needs, hiring assumptions and available support. For each new dependency, identify a maintainer and an exit path. Use a small prototype to evaluate uncertain integration costs without committing the project to a migration.

## 6. What operating budget has been approved?

Use the team's actual service plans and usage estimates. Include fixed fees, seats, storage, transfer and variable requests in the same currency and time period. Show a baseline and a peak scenario. Flag unknown pricing and require approval before provisioning or incurring charges.

## 7. How will success be verified?

Pair each criterion with a test or observation. Examples include p95 latency below 200 ms at the agreed load, keyboard completion of checkout and rejection of a cross-tenant update without a database change. Agree on the relevant targets and measurement windows for this product.

## Recommendation

Compare feasible options against the same constraints, including keeping the current stack. Record evidence, assumptions, tradeoffs, the smallest reversible step and the condition for revisiting the choice. This reference is self-contained and requires no profile files.
