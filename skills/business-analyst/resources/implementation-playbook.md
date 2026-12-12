# Acquisition channel decision brief

## Inputs

Use this playbook when a team compares acquisition costs. Record the decision owner, reporting window, currency, included costs, customer key, conversion event, attribution rule, exclusions, correction policy and time allowed for conversion.

## Procedure

1. Reconcile included spend to the approved source, in a single currency. Sum spend by channel and period separately from customer events. Joining a channel's spend directly to every event would multiply the cost.
2. Count distinct new customers with the same observation window in each channel. Assign a customer once under the agreed rule, or reconcile fractional credits back to the distinct total. Keep unresolved attribution visible.
3. Divide spend by acquired customers for each channel. Report spend and an undefined cost per acquisition when a denominator is zero. Calculate the combined rate from total spend and distinct customers.
4. Compare the result with a pre-agreed ceiling. Test the attribution assumption most likely to reverse the decision before recommending a change.

## Worked example

A hypothetical team wants a cost per new customer of at most $45. Two channels have identical attribution windows and fully observed customers.

| Channel | Spend | Assigned customers | Cost per customer |
| --- | ---: | ---: | ---: |
| A | $2,400 | 60 | $40 |
| B | $1,800 | 36 | $50 |
| Combined | $4,200 | 96 | $43.75 |

The simple average of $40 and $50 gives $45 and overweights the smaller group. The reconciled figure is $4,200 divided by 96.

Eight of A's customers also interacted with B. Moving all eight credits to B would give A 52 customers at $46.15 each and B 44 at $40.91 each. A needs at least 54 customers to stay under the ceiling, so moving seven or more reverses A's classification. The combined figure is unchanged.

## Verification and handoff

Recommend that the owner settle attribution before reallocating spend. Provide the original totals, filters, customer-count reconciliation, counterfactual allocation and the next date when downstream retention can be compared. Keep an authorized reproducible query or source reference. Report actual checks and identify any step still waiting on data.

## Limitations

This sensitivity analysis measures the effect of a credit rule. It cannot establish how many extra customers an additional dollar would bring. Keep acquisition cost separate from customer value and account for attribution uncertainty, conversion lag and retention before extrapolating.
