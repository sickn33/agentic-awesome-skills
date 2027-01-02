# VoiceOver design review

A cart row contains a title, quantity stepper and remove button.

1. Walk the accessibility tree in order. Verify a useful item name, current value and available actions. Keep decorative content silent and expose a non-gesture route to removal.
2. Remove the middle row in a mock cart and open an error dialog. Focus should move to a sensible neighbor or the dialog, then return to the relevant control on dismissal.
3. Write the expected announcements, including one update for the revised total. Mark anything still requiring VoiceOver testing on the target OS.

Check the target platform against [Apple’s VoiceOver guidance](https://developer.apple.com/design/human-interface-guidelines/voiceover).
