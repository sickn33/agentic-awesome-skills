---
name: ios-build-and-test
description: "Build, test, launch and screenshot an iOS app on a Mac with Xcode, and report the evidence. Use for builds, Simulator tests, crash checks or PR proof."
category: development
risk: critical
source: https://github.com/MacSwarm/ios-agent-kit/tree/a68b1b3409958b7984348e9fe95e30a4fcb66331/skills/ios-build-and-test
source_repo: MacSwarm/ios-agent-kit
source_type: community
date_added: "2026-12-20"
author: Macswarm
tags: [ios, xcode, ios-simulator, xcodebuild, testing, swift]
tools: [claude, codex]
license: MIT
license_source: https://github.com/MacSwarm/ios-agent-kit/blob/a68b1b3409958b7984348e9fe95e30a4fcb66331/LICENSE
---

# Build and test iOS on a Mac

Imported from [MacSwarm/ios-agent-kit](https://github.com/MacSwarm/ios-agent-kit/tree/a68b1b3409958b7984348e9fe95e30a4fcb66331/skills/ios-build-and-test) at `a68b1b3409958b7984348e9fe95e30a4fcb66331`. Copyright 2026 Macswarm; MIT license retained in LICENSE. AAS adaptation: frontmatter, the When to Use, Examples, Limitations and Safety sections, and the source note.

## Overview

You are on macOS with Xcode installed. Prove changes on a Simulator before you call a task done: a green build is not a passing test, and a passing test is not a screen anyone has looked at.

This skill drives `xcodebuild`, `xcrun simctl` and `xcresulttool` directly, so it works without an MCP server. `ios-debugger-agent` covers a related task through XcodeBuildMCP and focuses on UI interaction and logs; use this skill when the job is to build, run the test suite and collect result bundles and screenshots as evidence.

## When to Use

- Use when a task asks to compile an Xcode project, workspace or Swift package for iOS.
- Use when asked to run unit or UI tests on an iOS Simulator and report pass and fail totals.
- Use when reproducing a crash, checking a changed screen visually, or attaching Simulator screenshots and test results to a pull request.
- Prefer `ios-debugger-agent` when XcodeBuildMCP is connected and the task is interactive UI debugging with taps and runtime logs.

## Prerequisites

- macOS with Xcode and at least one iOS Simulator runtime installed. `xcodebuild` and `xcrun simctl` must be on the PATH.
- An iOS repository checked out locally. No account, network access or paid service is needed for the commands below, apart from whatever package resolution the project itself performs.
- If an XcodeBuildMCP server is connected, you may use its build, test, launch and screenshot tools instead of the commands below. The steps and the evidence you collect stay the same.

## How It Works

### 1. Check the machine

```bash
sw_vers -productVersion
xcodebuild -version
xcrun simctl list runtimes available
```

If `xcodebuild` is missing, stop and report it. Do not install Xcode yourself.

### 2. Find the project, scheme and destination

```bash
ls *.xcworkspace *.xcodeproj Package.swift 2>/dev/null
xcodebuild -list -json                 # add -workspace X.xcworkspace or -project X.xcodeproj
xcrun simctl list devices available --json
```

- Prefer the `.xcworkspace` when one exists (CocoaPods and multi-project setups need it).
- Use the scheme named in the repository's `AGENTS.md` or `CLAUDE.md`. If none is named and there is more than one app scheme, ask before guessing.
- Pick a Simulator by UDID, not by name, so the command does not depend on which device models are installed. Prefer one that is already `Booted`.

Store the choices once for the session. Use one `CONTAINER` value for every `xcodebuild` call: either `-workspace` or `-project`, not both.

```bash
CONTAINER="-workspace App.xcworkspace"   # or CONTAINER="-project App.xcodeproj"
SCHEME="App"
UDID="<udid from simctl>"
DEST="platform=iOS Simulator,id=$UDID"
```

### 3. Build

```bash
xcodebuild $CONTAINER -scheme "$SCHEME" -destination "$DEST" \
  -derivedDataPath .build/DerivedData build 2>&1 | tail -n 80
```

Read the first `error:` line, not the last one. Fix the cause and rebuild. Never commit with a failing build.

On a shared Mac, builds may queue behind other agents. Keep working on something that does not need the compiler while you wait; do not start a second build of the same scheme.

### 4. Test

```bash
xcodebuild $CONTAINER -scheme "$SCHEME" -destination "$DEST" \
  -derivedDataPath .build/DerivedData \
  -resultBundlePath .build/Results.xcresult test 2>&1 | tail -n 80
```

Read the test summary from the result bundle:

```bash
# Xcode 16 and later:
xcrun xcresulttool get test-results summary --path .build/Results.xcresult
# Xcode 15 and earlier (get test-results is unavailable):
xcrun xcresulttool get object --path .build/Results.xcresult --format json
```

- Run only the affected tests first with `-only-testing:Target/Class/testName`, then the full suite before you open a PR.
- When a test fails, quote the failing test name and its assertion message in your report.
- Delete `.build/Results.xcresult` before rerunning; `xcodebuild` refuses to overwrite it.

### 5. Launch and look

```bash
xcrun simctl boot "$UDID" 2>/dev/null || true
APP=$(find .build/DerivedData/Build/Products -name "*.app" -path "*iphonesimulator*" | head -n 1)
BUNDLE_ID=$(/usr/libexec/PlistBuddy -c 'Print CFBundleIdentifier' "$APP/Info.plist")
EXEC_NAME=$(xcodebuild $CONTAINER -scheme "$SCHEME" -destination "$DEST" \
  -derivedDataPath .build/DerivedData -showBuildSettings 2>/dev/null \
  | awk -F' = ' '/^[[:space:]]*EXECUTABLE_NAME = /{print $2; exit}')
# Fallback if build settings omit it:
[ -n "$EXEC_NAME" ] || EXEC_NAME=$(/usr/libexec/PlistBuddy -c 'Print CFBundleExecutable' "$APP/Info.plist")
xcrun simctl install "$UDID" "$APP"
xcrun simctl launch --console-pty "$UDID" "$BUNDLE_ID" &
LAUNCH_PID=$!
sleep 5
mkdir -p .build/screens
xcrun simctl io "$UDID" screenshot ".build/screens/01-launch.png"
kill "$LAUNCH_PID" 2>/dev/null || true
wait "$LAUNCH_PID" 2>/dev/null || true
```

- Take one screenshot per screen you changed, numbered in the order a user reaches them.
- For crashes, collect the log with the app process name, not the scheme name: `xcrun simctl spawn "$UDID" log show --last 5m --predicate "process == \"$EXEC_NAME\""`.
- Reset state between runs with `xcrun simctl uninstall "$UDID" "$BUNDLE_ID"` rather than erasing the device, which other agents may be using.

### 6. Report

Your final message and the PR description include:

1. The scheme, the Simulator (model and iOS version) and the Xcode version.
2. Build result, and test totals from the `xcresulttool` summary.
3. The screenshots, attached or committed under a path the reviewer can open.
4. Anything you could not verify, stated plainly.

Do not commit `.build/`. Add it to `.gitignore` if it is missing.

## Examples

```text
User request: Run the unit tests for the Login scheme and show me a screenshot of the launch screen.
Inputs: an iOS repository with App.xcworkspace, scheme "Login", a booted iPhone Simulator.
Expected result (illustrative): a report naming the scheme, Simulator model, iOS version and Xcode
version, the build result, test totals from the xcresulttool summary, and .build/screens/01-launch.png.
```

## Limitations

- Needs macOS with Xcode; it does not run on Linux or Windows, and it does not install Xcode or Simulator runtimes.
- Simulator builds and tests do not prove behavior on a physical device, signing, or App Store submission.
- A passing build alone is not reported as success; tests and screenshots are separate evidence.
- UI interaction beyond launch and screenshots (taps, typing, gestures) is outside this skill.

## Safety and side effects

- Builds write to `.build/DerivedData`, tests write `.build/Results.xcresult`, and screenshots are written under `.build/screens/`.
- Launching installs the app on the chosen Simulator; resetting uninstalls that app from that Simulator. Do not erase a Simulator that other agents may be using.
- The commands send no data to external services and need no credentials. Do not commit build output.

## Sources and related skills

- Source: [MacSwarm/ios-agent-kit, skills/ios-build-and-test](https://github.com/MacSwarm/ios-agent-kit/tree/a68b1b3409958b7984348e9fe95e30a4fcb66331/skills/ios-build-and-test), MIT.
- Related: `ios-debugger-agent`, `ios-developer`.
- Apple docs: [xcodebuild](https://developer.apple.com/documentation/xcode), [simctl](https://developer.apple.com/documentation/xcode/installing-additional-simulator-runtimes).
