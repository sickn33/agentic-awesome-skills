# Game Center design review

Two local test players take turns on a shared device.

1. Check which identity owns each score and achievement, how an invitation can be declined and what information is visible in a leaderboard. Respect restrictions on multiplayer and sharing.
2. Switch accounts while a score is queued offline. A pending result must stay bound to the original player or remain unsent.
3. Trace sign-out, reconnection and duplicate score delivery with fictitious player IDs and no real invitations.

Check the target platform against [Apple’s Game Center guidance](https://developer.apple.com/design/human-interface-guidelines/game-center).
