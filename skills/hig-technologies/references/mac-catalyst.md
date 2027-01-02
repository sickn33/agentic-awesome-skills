# Mac Catalyst design review

An iPad document editor gains multiple Mac windows.

1. Review menu names, keyboard shortcuts, pointer feedback and resizable layouts. Verify that toolbar actions can also be found when a narrow window hides their icons.
2. Give two mock documents different unsaved changes. Move focus to the second window and invoke the Save command in the storyboard. Check which document receives it.
3. Trace keyboard navigation, active selection and undo history per window, including after closing a sheet.

Check the target platform against [Apple’s Mac Catalyst guidance](https://developer.apple.com/design/human-interface-guidelines/mac-catalyst).
