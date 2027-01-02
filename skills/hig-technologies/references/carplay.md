# CarPlay design review

A simulated audio app loses its connection while a playlist is open.

1. Check category eligibility and permitted templates for the target vehicle and OS. Identify the shortest path to pause or resume with large, clearly named controls.
2. In the simulator, change from parked to driving while an extended setup view is open. Remove parked-only tasks and defer anything requiring attention to the phone. Never test while driving.
3. Record the transition, the accessible fallback and which errors can wait until parked.

Check the target platform against [Apple’s CarPlay guidance](https://developer.apple.com/design/human-interface-guidelines/carplay).
