# Apple Pay design review

A shopper orders flowers from a marketplace with two delivery options.

1. Check the system button, seller identity, currency, fees and delivery estimate. Trace the revised total on the payment sheet when switching between collection and delivery.
2. Model cancellation, an invalid address and a lost order confirmation separately. Reconcile the order before offering a retry whenever the transaction status is uncertain. Never collect card details in the mockup.
3. Compare each line item against the order summary and verify that a confirmed order has one receipt.

Check the target platform against [Apple Pay guidance](https://developer.apple.com/design/human-interface-guidelines/apple-pay).
