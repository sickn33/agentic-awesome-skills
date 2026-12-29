---
name: validemail-email-verification
description: "Add email verification to a sign-up form or clean an email list with the ValidEmail API, without rejecting uncertain addresses."
category: api-integration
technologies: [Node.js, Python, PHP, Ruby]
risk: critical
source: "https://github.com/ReftechSoftware/validemail-skills/tree/95381c42089fa50de21d3f5b51b35cae14205713/skills/email-verification"
source_repo: ReftechSoftware/validemail-skills
source_type: official
license: MIT
license_source: "https://github.com/ReftechSoftware/validemail-skills/blob/95381c42089fa50de21d3f5b51b35cae14205713/LICENSE"
date_added: "2026-12-29"
author: ReftechSoftware
tags: [email-verification, email-validation, sign-up, deliverability, api]
---

# Email verification with ValidEmail

## Overview

ValidEmail checks whether an email address can receive mail, without sending an email to it.

Checking the format of an address, or that it has an "@", does not tell you that the mailbox exists. A lookup estimates deliverability and cannot establish mailbox ownership. It does not prove that the person typing the address owns it: for that, send a confirmation email as well.

## When to Use

- "Check that the email address is real on our sign-up form."
- "Block fake or throwaway addresses when people register."
- "Clean this list of addresses before we send to it."

Use a different skill to send email, to set up SPF, DKIM and DMARC, or to confirm that a person owns an address.

## Before you start

1. The user needs an API key from https://validemail.net. New accounts get 10 free credits. One check costs 1 credit.
2. Read the key from the `VALIDEMAIL_API_KEY` environment variable. Do not ask the user to paste it into the chat, and never write it into code, logs or a commit.
3. Call the API from a server only. In a browser or a mobile app, anyone could read the key.
4. Checking real addresses spends the user's credits. Before checking a list, say how many addresses it has and wait for a yes. Use a mock in automated tests.
5. Check only addresses of people who gave them to the user. The terms do not allow bought, scraped or guessed lists.

## Read the result correctly

`State` is normally `Deliverable`, `Not Deliverable` or `Unknown`. An address without exactly one `@` gets `INVALID EMAIL FORMAT`. Treat any other value as `Unknown`.

| Result | Meaning | On a sign-up form | Before sending to a list |
|---|---|---|---|
| `State` is `Not Deliverable` or `INVALID EMAIL FORMAT` | Cannot receive mail | Ask for another address | Leave it out |
| `State` is `Deliverable`, `IsValid` is true, `AcceptAll` is false and `Score` is 80 or more | Likely deliverable | Accept | Check consent separately |
| Anything else, including `Unknown` | Not certain | Accept, and check again later | Hold back pending verification |

Two mistakes to avoid:

- **`Unknown` is not a bad address.** `IsValid` is false for it too, so `if (!result.IsValid) reject()` turns real people away. Test `State` first.
- **A failed request says nothing about the address.** When the API is out of reach, credits have run out or a rate limit is hit, let the person continue.

Other useful fields: `Disposable` (a throwaway address), `Role` (a shared inbox such as info@), `AcceptAll` (the domain accepts every address; `Score` is 60 or less unless this exact mailbox was confirmed another way, so the table above still applies) and `Reason`. Whether to refuse disposable addresses is the user's choice: ask, or accept them and say so at the end.

## Check one address

Use the official package if there is one for the language. It handles waiting and rate limits.

**Node.js 18 or newer:** `npm install @validemail/client`

```js
import { ValidEmail, ValidEmailError } from '@validemail/client';

let client;

// Returns 'yes', 'no' or 'not certain'. Refuse the address only on 'no'.
export async function canReceiveMail(email) {
  try {
    client ??= new ValidEmail(process.env.VALIDEMAIL_API_KEY, { timeoutMs: 15000 });
    const result = await client.verify(email, { maxWaitSeconds: 0 });
    if (['Not Deliverable', 'INVALID EMAIL FORMAT'].includes(result.State)) return 'no';
    return result.State === 'Deliverable' && result.IsValid && result.AcceptAll === false && result.Score >= 80 ? 'yes' : 'not certain';
  } catch (error) {
    // The check failed, not the address. Without an API key, the client throws a TypeError.
    console.error('Email check failed:', error instanceof ValidEmailError ? error.code : error.message);
    return 'not certain';
  }
}
```

**Python 3.9 or newer:** `pip install validemail-client`

```python
import os
from validemail_client import ValidEmail, ValidEmailError

def can_receive_mail(email):
    """Returns "yes", "no" or "not certain". Refuse the address only on "no"."""
    key = os.environ.get("VALIDEMAIL_API_KEY", "").strip()
    if not key:
        print("Email check skipped: VALIDEMAIL_API_KEY is not set")
        return "not certain"
    try:
        result = ValidEmail(key, timeout=15).verify(email, max_wait=0)
    except ValidEmailError as error:
        print("Email check failed:", error.code)
        return "not certain"  # the check failed, not the address
    if result["State"] in ("Not Deliverable", "INVALID EMAIL FORMAT"):
        return "no"
    good = result["State"] == "Deliverable" and result["IsValid"] and result.get("AcceptAll") is False and result["Score"] >= 80
    return "yes" if good else "not certain"
```

**PHP:** `composer require validemail/client`, then `(new ValidEmail\Client(getenv('VALIDEMAIL_API_KEY')))->verify($email, maxWait: 0)`. Errors: `ValidEmail\ValidEmailException`.

**Ruby:** `bundle add validemail-client`, then `ValidEmail::Client.new(ENV.fetch("VALIDEMAIL_API_KEY")).verify(email, max_wait: 0)`. Errors: `ValidEmail::Error`.

A wait of 0 suits a form: there is no second request, and the answer may be `Unknown`. A single request can still take about 10 seconds, so show progress or run the check in the background. The packages allow a request 60 seconds by default, too long for a form, so set a shorter limit. In a script, leave the wait out: the package then asks again for up to 150 seconds.

**Any other language:** `GET https://api.validemail.net/?email=<url-encoded address>&token=<key>`

- Check the HTTP status first. Only 200 carries a result. 402 means no credits, 429 means too many requests (wait for `Retry-After`), 401 means a wrong key.
- When `RetryAfterSeconds` is set, wait that long and repeat the same request. This does not use another credit.
- The key is part of the address, so keep full request addresses out of logs.

**On a public form,** check the format first and limit how often one visitor can submit. Otherwise a bot can use up the credits.

**Checking again later:** store "not certain" with the address and offer the user a job that checks those again after a few hours. Such a later check is a new one and can cost 1 credit.

## Test without spending credits

Replace the HTTP call with a mock. In Node.js the package uses the global `fetch`. A result looks like this:

```json
{"IsValid": true, "Score": 95, "Email": "someone@example.com", "State": "Deliverable", "Reason": "ACCEPTED EMAIL", "Domain": "example.com", "Free": false, "Role": false, "Disposable": false, "AcceptAll": false, "Tag": false, "MXRecord": "mx.example.com.", "RetryAfterSeconds": null, "EmailAdditionalInfo": []}
```

Test a good address, a high-scoring accept-all address (expect uncertainty), `Not Deliverable`, `Unknown`, and a failed request. Error codes in the packages include `invalid_api_key`, `no_credits`, `account_inactive`, `rate_limited`, `timeout`, `network_error` and `api_error`.

## Check a list

Up to 40,000 addresses at a time. Run it in a script or a background job: a list can take minutes or longer. Python, PHP and Ruby have this in their packages:

```python
import os
from collections import Counter
from validemail_client import ValidEmail

client = ValidEmail(os.environ["VALIDEMAIL_API_KEY"])
bulk_id = client.submit_list(emails, "October sign-ups")
print("List", bulk_id)  # keep it: you can come back for the results later
client.wait_for_list(bulk_id, on_progress=lambda s: print(s["processed"], "of", s["total"]))
rows = list(client.get_list_results(bulk_id))  # each row has Email, State, Score; every value is text
print(Counter(row["State"] for row in rows))
```

- Print totals only, as above. If the user wants a result per address, save the rows where they say, not in a log.
- `client.get_balance()` is free. Compare it with the size of the list first.
- Never submit a list twice because of a lost connection. It may have arrived, and each address costs a credit. Look in the dashboard first.
- Node.js and other languages: use the bulk calls described at https://validemail.net/Docs/api-bulk. They take the key as `key`, not `token`.
- For a one-time cleaning with no code, the user can upload a CSV file at https://validemail.net.

## Example

```text
User request: Make our sign-up refuse email addresses that cannot receive mail.
Inputs: the sign-up handler; VALIDEMAIL_API_KEY set on the server.
Expected result: "Not Deliverable" is refused with a message asking for another address. Uncertain addresses and failed checks are accepted and marked. Mocked tests cover each case, and no credits are spent.
```

This describes the expected result. It is not a recorded run.

## Limitations

- Some mail servers accept every address or never give a final answer. Those results stay uncertain, and no wording should present them as confirmed.
- A result describes the address at the time of the check. A mailbox can close later.
- It needs a ValidEmail account and network access. After the 10 free credits, checks cost money.

## Safety and side effects

- Each check sends the email address to api.validemail.net and can use a paid credit. Tell the user this before the first real check, and get a clear yes with the number of addresses before a list.
- Email addresses are personal data. Keep them, and the API key, out of logs, commits and replies.
- The code samples write nothing. Changes to the user's app follow the user's normal review.

## When you are done

Tell the user what happens to an address in each of the three cases, and that `VALIDEMAIL_API_KEY` must be set where the app runs.

## Sources and related skills

- Adapted from https://github.com/ReftechSoftware/validemail-skills, written by the makers of ValidEmail
- Related: `mailtrap-sending-emails` for sending, `email-deliverability-gate` for checks before a campaign

- Every field and reason: https://validemail.net/Docs/response-guide
- OpenAPI file: https://validemail.net/openapi.json
- Help: info@validemail.net
