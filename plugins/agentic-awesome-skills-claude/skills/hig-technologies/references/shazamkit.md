# ShazamKit design review

A radio companion identifies the song playing during a preview.

1. Show the reason for microphone access, an unmistakable listening state and a stop action. Present only available metadata and disclose any proposed remote processing.
2. Model permission refusal, background noise and a result arriving after the listener cancels. Avoid persisting ambient audio or showing a stale result as a new match.
3. Use simulated signatures and responses to check the return path, no-match message and manual search.

Check the target platform against [Apple’s ShazamKit guidance](https://developer.apple.com/design/human-interface-guidelines/shazamkit).
