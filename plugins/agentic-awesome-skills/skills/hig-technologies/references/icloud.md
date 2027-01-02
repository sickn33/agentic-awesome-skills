# iCloud design review

A traveler edits the same note on a phone and tablet while both are offline.

1. Show which copy is saved locally, what is waiting to upload and what can still be edited. Make both drafts recoverable when synchronization resumes.
2. Model a full storage quota and an account change during retry. Prevent a queued draft from crossing into a different account.
3. Compare both versions before and after conflict resolution and record the recovery route if sync stays unavailable.

Check the target platform against [Apple’s iCloud guidance](https://developer.apple.com/design/human-interface-guidelines/icloud).
