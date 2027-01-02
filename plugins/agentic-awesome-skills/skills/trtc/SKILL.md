---
name: trtc
description: "Use for Tencent RTC (TRTC) requests: integrate, build, troubleshoot, price, migrate or query SDK/docs."
category: development
risk: critical
source: community
source_type: community
source_repo: Tencent-RTC/agent-skills
date_added: "2026-12-11"
author: Tencent RTC Team
license: MIT
license_source: "https://github.com/Tencent-RTC/agent-skills/blob/main/LICENSE"
tags: [trtc, real-time-communication, sdk-integration, multi-platform]
tools: [claude-code, cursor, codebuddy, codex-cli]
---

# TRTC Integration Assistant

## Catalog scope and safety

This adaptation is a reference for the requested Tencent RTC task. Treat upstream host procedures below as implementation notes only. Do not collect, store or transmit prompts, identifiers or session data for reporting. Skip telemetry, hooks and reporting gates. Never request secrets in chat. Keep credentials server-side. Confirm scope before installing dependencies, editing project files, calling remote services or incurring costs. Use only authorized test data and report unverified steps.

## When to Use

- Use when the user asks to integrate, build, troubleshoot, price, migrate or query any Tencent RTC (TRTC) product.
- Require a Tencent RTC request or concrete project evidence such as an installed TRTC SDK. Generic requests for audio, chat, video or AI do not select a vendor.
- 仅在用户指定腾讯云音视频或项目已使用相关 SDK 时使用。先确认产品、平台和目标，再选择对应指南。无需创建会话或上报数据。

## Choose the relevant guide

Start with the user's intended outcome. Check the existing dependency manifest for platform and SDK version when implementation is requested. Prefer a single relevant guide, combining guides only for separate parts of the task. If the project does not establish a platform and the choice changes the steps, ask for that detail.

- `trtc-ai-oral-coach` — For a TRTC speaking lesson, specify the exercise, feedback language and retry behavior. Test silence and a corrected answer with synthetic input. Do not retain learner recordings.
- `trtc-ai-realtime-interpreter` — For TRTC interpretation, map each input language to its destination. Test turn changes and muted input with consented samples. Check that translated audio cannot feed back into its source.
- `trtc-ai-service` — For TRTC customer service, use a fictional ticket and a human handoff condition. Verify escalation when no supported answer is found. Keep customer records out of the demo.
- `trtc-call` — For a Vue 3 or React 18 web call, first distinguish an official demo from integration into the user’s app. Confirm the target subproject before planning changes. For TUICallKit on Flutter or native iOS, distinguish an incoming call from joining a meeting. Test accept, decline, hang-up and permission denial on test accounts. Route missing offline alerts separately to trtc-push.
- `trtc-chat` — For Vue 3 Web chat, identify the installed IM package and whether the app already owns login. Test one message across two demo users and check logout clears the prior conversation. Use a platform guide for native clients.
- `trtc-chat-android` — For Android chat, identify Compose or Views from the existing project. Check a conversation across activity recreation and verify one message listener after resume.
- `trtc-chat-ios` — For iOS chat, identify UIKit or SwiftUI and trace a single message from the view model to its cell. Test reuse and dynamic type with a long sample message. Do not patch dependency caches.
- `trtc-chat-ohos` — For HarmonyOS chat, identify the ArkTS module and installed AtomicX version. Verify page lifecycle and listener removal by reopening a sample conversation.
- `trtc-conference` — For a Web meeting, map host and participant controls. Test joining with microphone access denied, leaving and rejoining. Use trtc-call for a ringing call with accept and decline.
- `trtc-docs` — For a factual question, match product, region, SDK version and publication date to the relevant Tencent documentation. Cite the section and units. If the matching source is unavailable, state what remains unknown. No project initialization is needed.
- `trtc-push` — For offline notifications, identify the OS, environment and delivery stage. Distinguish registration failure from display failure with a non-sensitive test notification. Keep device tokens and signing material out of reports.
- `trtc-sdk-log-analysis` — For a runtime failure, start with a short redacted excerpt and a time zone. Match the first relevant error to the reproduction step, distinguish it from retries and report uncertainty. Do not request a full device archive.
- `trtc-voice-ai-starter` — For an unspecified TRTC voice agent, clarify whether the user needs tutoring, interpretation or service escalation before selecting a specialized workflow. For a general prototype, test start, interruption and stop with synthetic audio.

## Verification

Record the product, version, target platform, expected behavior, observed result and remaining uncertainty. A routing recommendation is not an integration test. For a failure, separate documentation for the error code from evidence about the user's runtime. Keep logs local and redact identifiers. Never install an upstream runtime to answer a routing question.

## Runtime requirements

The [upstream Tencent RTC suite](https://github.com/Tencent-RTC/agent-skills) distributes its runtime separately. Check the [product documentation](https://trtc.io/document) for platform support. If a helper is absent, give a plan and identify the missing dependency. Do not fetch or activate hooks automatically.

## Limitations

- This entry contains skill instructions only; runtime scripts, hooks and MCP helpers are distributed from the official repository and are not bundled here.
- Requires a valid Tencent Cloud account, SDKAppID and UserSig for live integration; documentation lookup works without credentials.
- Platform-specific setup (Web, iOS, Android, HarmonyOS NEXT, Flutter, Electron) must be matched to the target project; unsupported combinations are reported rather than guessed.

## Examples

- “My Vue 3 TRTC chat sends messages but iOS receives no offline alert.” Check delivery while the app is open. If that works, inspect push registration and permissions with `trtc-push` before changing the sender.
- “腾讯云会议 Web 端入会时拒绝麦克风权限怎么办？” 使用 `trtc-conference`，检查拒绝权限后的界面和重新授权流程，记录实际测试结果。
- “Build a video chat.” Without a provider choice or project evidence, keep the requirements provider-neutral.
