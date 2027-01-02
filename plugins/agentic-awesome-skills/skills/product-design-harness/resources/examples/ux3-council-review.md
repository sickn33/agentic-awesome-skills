# Example: UX3 Council Review

Machine-checkable result: `ux3-council-review.json`.

## Product Direction

Evaluate draft-only assistance with human approval on synthetic workflows.

This fictional prototype review covers bounded R2 discovery. Autonomous customer-facing work remains blocked at R3 with t1 evidence.

## Claim Graph

| ID | Claim | Type | Depends on | Breaks if false |
|---|---|---|---|---|
| c1 | Operators can save preparation time with human-reviewed drafts. | User | None | c2 |
| c2 | Time saved exceeds review, support, and recovery cost. | Business | c1 | direction |

If c1 fails, there is no time saving to offset the review cost.

## Independent Reviews

| Flow | Verdict | Main reason |
|---|---|---|
| User | verify | The problem is plausible, but approval preference and recovery mental model are unclear. |
| Evidence | verify | Current proof is t1: stated pain and support notes without observed delegation behavior. |
| Business | verify | Value is plausible, but trust, review, and exception cost are unknown. |

## Challenge Round

| Reviewer | objection_to | counter_evidence | position_change |
|---|---|---|---|
| User | business_flow | Reported time savings do not prove willingness to delegate customer-facing action. | unchanged |
| Evidence | user_flow | Support requests may ask for speed, not autonomy. | weakened |
| Business | evidence_flow | A draft-only test can measure cycle time and correction cost without autonomy. | strengthened |

The challenge round does not force consensus. It identifies draft-only
assistance as the proof step that can test all three lanes safely.

## Uncertainty Review

| Field | Answer |
|---|---|
| Evidence tier | t1 |
| Confidence level | Low |
| Risk class | R2 |
| Reversibility | High |
| Main uncertainty | Whether reviewed drafts save preparation time after corrections. |
| Proof bar | Compare preparation time, corrections and approvals on five synthetic workflows with and without drafts. |

## Final Result

| Machine field | Answer |
|---|---|
| combined_verdict | verify |
| weakest_flow | evidence |
| main_trade_off | Delay autonomy to protect trust, recovery, and accountability. |
| human_owned_decision | risk |
| next_smallest_action | Compare preparation time, corrections and approvals on five synthetic workflows with and without drafts. |
| context_pack_required | false |

Only the proposed synthetic comparison is in scope, subject to existing authorization.

Execution must not perform customer-facing actions or remove human approval.

## Stop Conditions

- No recurring workflow has a clear operator cost.
- Operators reject draft-only assistance.
- Recovery paths remain unclear.
- Customer-facing mistakes cannot be reversed.
