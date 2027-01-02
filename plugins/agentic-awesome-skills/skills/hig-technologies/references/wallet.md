# Wallet design review

A traveler has two mock passes for different legs of a trip.

1. Make the active leg, departure time, location and status distinct at a glance. Check the add action and where to find details without overcrowding the pass face.
2. Simulate a gate change, an expired leg and an offline device. Show when information may be stale and keep sensitive identifiers out of notifications.
3. Compare lock-screen and full-pass views using dummy data and non-scannable placeholders. Record how to obtain help if a pass is unavailable.

Check the target platform against [Apple’s Wallet guidance](https://developer.apple.com/design/human-interface-guidelines/wallet).
