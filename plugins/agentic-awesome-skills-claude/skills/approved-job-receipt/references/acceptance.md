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
