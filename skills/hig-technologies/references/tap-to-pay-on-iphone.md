# Tap to Pay on iPhone design review

A merchant accepts payment at a fictional market stall.

1. Separate merchant setup from the customer-facing amount and contactless prompt. Check which side of the screen each person sees, where to present the payment method and how to cancel.
2. Simulate a declined payment and an unknown result after network loss. Check the original status before any retry and keep customer details out of the next sale.
3. Trace merchant handoff, receipt and recovery with a mock terminal. Avoid real cards, credentials or transactions.

Check the target platform against [Apple’s Tap to Pay on iPhone guidance](https://developer.apple.com/design/human-interface-guidelines/tap-to-pay-on-iphone).
