# Photo editing design review

An extension adjusts exposure and crops an example image.

1. Make preview changes distinguishable from saved changes. Keep the system completion and cancel actions reachable and confirm the effect of reverting.
2. Simulate insufficient space during save, followed by cancellation. The original should remain intact and the interface should avoid a success message.
3. Compare dimensions, orientation, metadata choices and the visible edit history before and after the operation on test copies.

Check the target platform against [Apple’s Photo editing guidance](https://developer.apple.com/design/human-interface-guidelines/photo-editing).
