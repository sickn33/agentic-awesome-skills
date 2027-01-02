# Live Photos design review

A photo picker offers a portrait with a short audio and motion component.

1. Identify the motion asset before playback, provide a discoverable replay action and keep the still frame meaningful when motion is reduced.
2. Simulate exporting to a destination that accepts only still images. Explain which components will be lost before committing and keep the original recoverable.
3. Compare preview, crop and export states with a synthetic asset. Flag unexpected audio or unintentional sharing of motion.

Check the target platform against [Apple’s Live Photos guidance](https://developer.apple.com/design/human-interface-guidelines/live-photos).
