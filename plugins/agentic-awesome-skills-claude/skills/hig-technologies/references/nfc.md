# NFC design review

A museum label opens an exhibit page by tag or printed code.

1. Check when scanning starts and ends, how the reader locates the tag and what the app explains before an App Clip or website opens. Provide a manual route.
2. Simulate an unreadable tag, an unexpected domain and a double read. Treat tag content as untrusted and block silent navigation, payment or device actions.
3. Record scan, cancel and retry states with inert sample payloads. Check whether each path reaches the same exhibit.

Check the target platform against [Apple’s NFC guidance](https://developer.apple.com/design/human-interface-guidelines/nfc).
