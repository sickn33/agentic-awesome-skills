# Sign in with Apple design review

A returning customer first registered with a private relay address.

1. Review the standard button, cancellation and account recovery paths. Use a stable account binding and respect the choice to hide email. Avoid requiring a name anew on every login.
2. Simulate a missing profile field and an existing account with a similar address. Never merge accounts based solely on a matching email. Require proof of control before linking.
3. Trace sign-in, revocation and reconnection with dummy identities. Check that the interface avoids disclosing other accounts.

Check the target platform against [Apple’s Sign in with Apple guidance](https://developer.apple.com/design/human-interface-guidelines/sign-in-with-apple).
