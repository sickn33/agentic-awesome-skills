# Acceptance checks

Add these to the app's tests with synthetic data and a fake queue or provider.

- Exit after approval but before dispatch. Expect zero sends. Reopen the same action, race two approved continuations and count one send.
- Create a continuation before registering the approval. After registration try it without the approval ID, then with another ID. Neither can send.
- Deny the request, then replay the same approval ID. Nothing starts.
- Change the input or owner. Nothing starts and the other owner sees no data.
- Repeat the same client action after losing the preparation reply. Expect the original request ID. A changed input with the same action ID must fail.
- Switch project or environment. Access fails. Change the version or cost before approval. Require a fresh decision. For a mismatched receipt version, retain the run ID and withhold output.
- Try submitting inside a transaction the caller can roll back. Expect no network call before the claim commits.
- Simulate an explicit rejection. Show the refusal. If an earlier attempt lost its reply, keep the outcome unknown even if a later attempt was rejected.
- Drop a remote submission reply and replay the approval continuation. Expect an unknown outcome and one POST total, including SDK retries.
- Kill your own worker, expire its lease, then restart. The same job continues and the old attempt cannot save.
- Fail or time out every attempt. The owner sees a final state and attempts stop.
- Close the chat and restart the app. Read the result without a model call or new submission. Retry a failed lookup. Withhold mismatched runs and missing or malformed results.

## Lost approval response

With synthetic input, drop the response after the decision commits. Reopen the original chat, clear the client error and reload the saved request. Count one decision POST and no new proposal. Compare the original message ID and input, keeping the approval ID distinct. A queued job should remain queued until its authorized worker claims it. A denial stays final. Verify that a different owner cannot read the request and a missing database is never recreated during recovery.

## Two callers, one approved report

In your test, resume the same server-saved approval from two connections. Count entries into the tool separately from writes to the queue. Two executions can follow one human decision.

1. Give the approved revision one stable job key. Bind the owner, approval ID, tool call ID and exact input bytes on the server. Recheck access on each save and read.
2. Race the continuations and discard both replies. Require one save and one read. Reopen the app store and look up the original key without resuming the model. An early read can miss a save still in progress.
3. For a confirmed pending job, finish only that key in a separate test process. Verify the selected result. Revoke access during a read and check that no output escapes.
4. Interrupt between committing the claim and saving to a separate queue. A retry must leave the outcome unknown. Never clear the claim or recreate a missing queue to make a test pass.

For an optional reproduction, use the [pinned AI SDK 7 test](https://github.com/primitivesystemsdev/examples/tree/2d901f87721efaf1c28bff29964a85e87a202a33/examples/own-function/ai-sdk) from Primitive Systems. Get permission before downloading that revision to an empty private review folder. Inspect the files, scripts, hooks, links, binaries, network and credential use, and privileged or destructive operations. Get separate approval before installing dependencies or executing code. Setup can contact npm. Use no credentials or app data.

With the reviewed dependencies present (`ai@7.1.18`, `zod@4.6.7`), run from that examples repository root on Node 24.24+ on 24.x, macOS or Linux.

```sh
node --test examples/own-function/ai-sdk/replay.test.mjs
```

Expect `"controlCalls":2` for the unguarded tool, `"saves":1` with the claim and `"p95Ms":260` after reopening. The test uses a scripted model and local SQLite, starts a worker and removes its temporary folder. It checks a missing queue after completion. Test the earlier crash window and real sign-in separately in your app.

For a lost reply in an app using this adapter, reopen the original app database. Rebuild `reportAction` from the authenticated session and saved revision, then call `await report.read()`. Skip `recordApproval` and `generateText`. For `pending`, check the existing worker before starting anything. For `succeeded`, return only the approved fields. For `unknown` or `not_found`, withhold the result and stop. A missing result gives no permission to submit again.

## Optional example check

In the [pinned example](https://github.com/primitivesystemsdev/examples/tree/fceb35aa7c98e2a50b927c4b143e514a0c793ff1/ai-sdk-worker), `prepareOnce` maps each owner and action to a request. Save the server messages and register the SDK approval with `request.offer(approvalId)` before displaying it. After authenticating the owner and checking the terms, call `request.decide(approvalId, approved)`. A yes alone sends nothing.

After reopening the chat, read back the same offer. Only for a matching yes, resume the saved messages with `request.settings(id, approvalId)`. Stop if the approval ID is missing. The one-argument form is for apps managing their own approvals. Check `request.status()` separately from the decision.

For an optional local check, get permission before downloading that revision to a disposable review directory. Review all files, scripts, hooks, links, binaries, network access, credential use and privileged or destructive operations. Ask again before installing or executing anything. In a clean copy of `ai-sdk-worker` with Node 24.20+ on the 24.x line, the install writes dependencies and may contact npm. Use no credentials. Skip any live deployment or provider checks.

```sh
npm ci --ignore-scripts &&
npm run check &&
npm test &&
node decision-demo.ts
```

Require exit 0 from each command. Four Node processes share a temporary SQLite file. The first saves the proposal, the second records approval and exits, the third sends the job and loses the reply, and the last reopens the chat. Expect `submission_unknown` and one POST to the simulated provider.

The demo scripts the model and approval, intercepts HTTP locally and removes its temporary files. It cannot verify an app's sign-in, budget checks or a provider's billing behavior.
