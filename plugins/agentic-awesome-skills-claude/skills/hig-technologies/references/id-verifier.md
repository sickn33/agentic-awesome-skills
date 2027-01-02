# ID Verifier design review

A mock venue needs only an age threshold check.

1. Compare the requested attributes with the purpose. Show both parties what is being requested, why, and how the holder can decline. Avoid retaining identifiers or displaying full birth dates.
2. Use invented outcomes for cancellation, an unsupported credential and an inconclusive scan. Keep each distinct from successful verification and offer an approved alternate route.
3. Record the fields shown on each screen and how they clear between visitors. Never scan an actual identity document.

Check the target platform against [Apple’s ID Verifier guidance](https://developer.apple.com/design/human-interface-guidelines/id-verifier).
