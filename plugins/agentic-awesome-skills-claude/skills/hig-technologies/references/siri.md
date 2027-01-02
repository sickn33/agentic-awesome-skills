# Siri design review

A user asks to add a reminder to one of two lists named “Weekend”.

1. Map the phrase to an App Intent, its entities and any applicable schema. Use a short disambiguation prompt and provide an in-app route when a shortcut is unavailable.
2. Simulate a locked device, an ambiguous list and a failed save. Keep personal details out of spoken feedback and confirm completion only after a successful result.
3. Compare the spoken and visual outcomes in a mock transcript, including cancellation before the write.

Check the target platform against [Apple’s Siri guidance](https://developer.apple.com/design/human-interface-guidelines/siri).
