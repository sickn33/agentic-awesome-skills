# Going live, guards, rollback

The first promotion, the monitor that watches it, the two rules about guards and hosted CI, and how each kind of change goes back.

## Go live

The first promotion to production, once: the product moves from a URL shared with nobody to one strangers use. Enter it when the owner says the product is ready for a real audience — after the front door and its legal pages are live (`app-lifecycle` has where this sits on the path).

1. **Production resources, separate from development** (`environments`):
   - the domain, set up in its order (where one site still deploys the product branch, it goes on the host in step 3), and the agent’s provider token scopes recorded without their values (`environments`, `references/domain-and-provider-access.md`);
   - an identity provider **production** instance with its own keys, its email DNS records, and express consent to the legal documents required at sign-up (on Clerk, *Require express consent to legal documents* — `clerk-production`);
   - a real payment account connected to the billing provider when the product bills;
   - a production database project, created empty. Its migrations wait for the go, like every production migration, and are applied in step 3 (checklist § 3);
   - the production values ready for the host, with **generated secrets generated afresh, never copied from development** (`environments`, `references/variables.md`). They go into the host's production environment only in step 3, after the product branch is pinned to development values and the production branch exists: until then the host deploys the product branch to production, so values set early make its next push read and write the production database.

   Retain private, redacted read-backs of dashboard changes.
2. **The first release** follows the checklist's § 1–2 with **the whole product as its range**: round 1 of the review is everything the product holds (`--subject HEAD`, its first commit included: `independent-review` § The subject), run **before** the production branch exists, and the whole-repository audits are proposed. Its brief says nothing is live yet, so every finding is INTRODUCED.

   Run the paid-launch check on the exact commit before production billing exists (§ The paid-launch check).
3. **On the owner's go, creating the production branch is the promotion.** In this order, from a clean checkout at `<cleared>`, the commit the round cleared:

   1. **Apply every migration**, checklist § 3's apply, and read the ledger again. A new project takes every file in one push.
   2. **Pin the product branch to development values** — on Netlify, its branch deploy-context values, or a development site of its own that builds only that branch (`netlify.md § The site`). From here it never builds with production's values, or it starts writing to production.
   3. **Promote the reviewed commit** through the approved repository workflow with required checks and protection. Verify branch identity and CI before directing the host to the production revision.

   4. **Put the production values in the host's production environment, then start a fresh production deploy.** A variable change takes effect only on a new deploy, and a public build-time value only on a rebuild (`environments`, `references/variables.md`), so verify the build received the intended settings. The fresh deploy is the build that goes live; check that it is the one serving before § 4 (a failed build leaves the previous deploy live).
   5. **Attach the custom domain to the production site** if it isn't there yet, wait for its certificate, and check the fresh deploy serves on it (`environments`, `references/domain-and-provider-access.md`, step 3). Repointing a record that already serves something (the apex, `www`, a host the owner's site or mail uses) is named in the go/no-go and waits for that go.

   Then the checklist's § 4. (Both branch names were written into the release doc at the first push.)
4. **Propose hosted CI** as its own change (§ Guards and hosted CI), now that there is an audience.
5. **Done when** the production URL serves the reviewed commit (the added-and-removed probe), every runtime beside the app runs production's build on production's keys, `/health` answers ok, the served pages carry the identity provider's production publishable key (`pk_live_` on Clerk), the sign-up flow is verified with synthetic users on development and any production coverage gaps are stated, every token belongs to one environment with its scopes recorded, time-boxed setup access has expired or been revoked under the approved plan, and existing credentials and sessions have been preserved (`environments`, `references/domain-and-provider-access.md` § Before the first users), nothing sold is unbuilt (production billing waits until that holds), the legal pages match the code, their test green and their text approved by the owner (`legal-pages`), no doc still describes production as unbuilt (swept by phrase, checklist § 1), and the environments doc records the verified production mapping with its date.
6. **Then propose the uptime monitor** on production (§ The health route and the uptime monitor). A public status page's footer link is its own change, reviewed and released like any other once the page's address exists.

## The paid-launch check

**Sell only what runs.** One list in code marks each area of the product live or not yet. Every page that sells or promises reads it, including the plan table and its lines and labels, checkout, terms, privacy policy and footer. What isn't live says *Coming soon*, can't be configured, and shows no sample data that pretends it runs. Hold each legal sentence to the code in both states of every flag (apply `legal-pages` for the pages' unit test).

A test fails while anything sold or promised as live is unbuilt. It runs **outside the normal suite**, as its own command, so no environment variable or skip can turn it off, and it passes on the exact commit before production billing exists and at every promotion after (checklist § 1). **The flag flips the day the thing goes live**, with every "not yet" sentence about it, because a lagging flag lies the other way. Moving an area to "not yet" is a product decision, with its pages to update. (`2026-10-23`, a monitoring product: review rounds found an alert delay, maintenance windows, a third check location and CSV export sold as part of the paid plan, and the terms promising locations, all unbuilt. `2026-10-24`: the day its production checks started, the site still said checks had not started, and the go-live check was first found failing only after the push.) What a screen may claim is the `ui-design` skill.

## The health route and the uptime monitor

`/health` from the first deploy; the monitor proposed at step 6, once step 5's done-when holds, and not before, since development has nothing to watch. The principle: an external probe of one route that proves **configuration and database together**.

- **`/health` answers `200 {"status":"ok","database":"ok"}` only when the configuration parsed *and* the database replied, and `503` otherwise.** Expose only minimal status. Avoid rows, counts and diagnostics. Preserve the authorized monitoring path and its protections (`netlify.md`). Keep it at `/health` and in that shape: a monitoring service that reads the site finds it there and suggests the check itself (the collection's default service does: the `uptime-monitoring` skill's adapter).
- **The monitor: apply the `uptime-monitoring` skill.** A check on `https://<host>/health` that asserts on the `database` field, not the status code alone, confirmed from a second location, a heartbeat for every scheduled job, and an alert route proven by a controlled failure. Until that drill has run, the monitor is reported as not yet proven.
- **The status page** is the owner's call, public, members-only or none, decided before the monitoring service creates one; the monitor is needed either way. A public one is linked from the site footer, in a new tab.
- **Screenshot the monitor's settings, and the status page if there is one**, link them from the integrations doc, and record the status page URL when there is one: what it probes and who it pages live in the monitoring service's dashboard, not in the repository, so that record is the only place the next reader can learn them.
- **Re-point it** if the custom domain arrives after it.

## Guards and hosted CI

- Check the actual branch rules, required jobs, deployment configuration and secret scopes. Verify safeguards before shipping the protected operation. Rehearse new checks in isolation, including missing permissions and failure cases. Keep existing controls active.
- Use hosted checks where required and document any local-only tests. A local pass cannot substitute for a required hosted check. Keep production credentials outside any build running untrusted contributions.

## Rollback

**Each runtime has its own way back, planned before it is needed, and a rollback never rehearsed is named in the go/no-go** of a release that might need it: its first use is its test. Fixing forward through the checklist is the default. (`2026-10-24`, a monitoring product: none of its rollbacks — the app, the schema, the probe boxes, the status edge, the workers — had been rehearsed.)

- **Code:** redeploy the previous deploy from the host's deploy list **once it is known to run against the current schema**. Migrations are forward-only, so if one removed a column or function signature the older build calls, a forward migration tested on development restores it first. Then fix forward on the product branch. Read the deploy list after the next push: whether a hand-published deploy survives it is the host's behaviour, not yours.
- **A runtime the push does not build** (a worker box, an edge, a serverless worker): often only a revert, released through the checklist and then deployed. A box may keep no previous bundle, and a deploy guard that accepts only the release tip refuses an older commit by design — follow the protected rollback workflow or release the reviewed revert. A worker platform's own rollback (Wrangler's `wrangler rollback`, for one) returns the previous version without a build.
- **Schema:** forward-only. Never edit an applied migration; write a compensating one (`supabase-production`).
- **Configuration:** restore the last known-good value, and **rebuild when it is a `NEXT_PUBLIC_*` or other build-time value** — it was compiled into the bundle, so changing the variable alone changes nothing. A screenshot records the intended configuration, not the live value.
- **A suspected leaked key:** follow the authorized incident plan immediately. Identify scope and coordinate revocation and replacement with the credential owner. Either way, update **every copy a deploy reads** — the host's environment, and the `.env` of each operator checkout a worker's deploy uploads its secrets from, or that deploy puts the old value back — redeploy every runtime that holds the key, and write it down in the environments doc's log (`environments`). (`2026-10-24`, a monitoring product: after a rotation, one worker was found still holding the old identity-provider key.)
