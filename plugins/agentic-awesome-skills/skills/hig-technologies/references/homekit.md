# HomeKit design review

A lighting scene targets two lamps with the same name in different rooms.

1. Show the home and room, the intended action and the distinction between a request in flight and a confirmed change. Preview what other accessories the scene would affect.
2. Have one simulated lamp go offline. A partial response should identify the uncertain device and avoid repeating actions on the working lamp.
3. Trace each accessory from requested to reported state in a mock home. Never operate real devices.

Check the target platform against [Apple’s HomeKit guidance](https://developer.apple.com/design/human-interface-guidelines/homekit).
