# Changelog

All notable changes to **AAS Core** and its surrounding catalog, distribution, compatibility, and community surfaces are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

<!--
Release entry template
Copy this structure above the latest release. Use the actual tag diff, lead
with user-facing changes, and credit contributors with their GitHub handles
and merged PR links. Write a short opening paragraph and keep at least one
nonempty section. Use bullets for every section entry and indent continuation
lines. Omit sections with no entries and keep the order below.

## [X.Y.Z] - YYYY-MM-DD - "Release title"

Summarize the most important change for users in one short paragraph.

### New skills

- Describe the new catalog skills and what they enable.

### Improvements

- Describe changes to existing skills, Core, or the site.

### Security and distribution

- Describe security fixes, compatibility changes, or distribution updates.

### Contributors

- Credit each contributor with their GitHub handle and merged PR link.
-->

## [Unreleased]

## [23.10.0] - 2027-01-02 - "From Script to Screen"

Turn a script into a narrated short, plan a bilingual picture book or prepare a series for publication. The catalog now contains 4,098 skills, with 21 additions and 384 updated guides since v23.9.0. See [Research and its method](https://aaskills.tech/research/#methods) for how the catalog is counted.

### New skills

- Prepare episodes with `serialized-episode-production`, time scenes with `story-short-video-pipeline`, master speech with `kokoro-82m-local-shorts-voiceover` and check print layouts with `bilingual-picture-book-publishing`.
- Adapt Bangla copy with `bangla-humanizer`, stage approved posts with `blotato-post-scheduler`, check delivery with `a1lane-social-publishing` and prepare product photos with `ecommerce-image-whitebg-slicer-preflight`.
- Check a plan against implementation with `planlock-guardrails`, prepare a contribution with `oss-contributor`, track handoffs with `lifecycle` and review release risks with `shipskeptic`.
- Assess evidence with `scientific-critical-thinking`, work backwards from market expectations with `reverse-dcf`, search employer listings with `openingsfirst-job-search` and produce editable files with `agentpulse-office-mcp`.
- Refine a dashboard with `unslop-dashboard`, design Android interfaces with `mobile-design-android`, connect a support widget with `alice-and-bot`, audit alerts with `promql-alert-noise-auditor` and verify inference runs with `flagrelease-entrance-flagos`.

### Improvements

- Cinetic checks media imports and timing before rendering. HyperFrames includes corrected captions, and Media Use checks audio format and duration. The LDraw guides now include working JSON examples and clearer render instructions.
- The Core setup documentation checks now handle Windows line endings while still detecting missing approval flags and changes to the installation scope ([#3882](https://github.com/sickn33/agentic-awesome-skills/issues/3882)).
- Core recognizes skill IDs written with spaces and checks phrase retries ([#3828](https://github.com/sickn33/agentic-awesome-skills/pull/3828)).
- The renderer keeps footer credits optional. Project handoffs now cover recovery after missed instructions. Two upstream updates and a catalog review refresh the wider collection ([#3843](https://github.com/sickn33/agentic-awesome-skills/pull/3843), [#3845](https://github.com/sickn33/agentic-awesome-skills/pull/3845), [#3862](https://github.com/sickn33/agentic-awesome-skills/pull/3862)).

### Security and distribution

- Core offers 3,461 reviewed guides directly. Another 637 remain searchable with their descriptions. The review also restored missing license notices and tightened controls for file writes, cloud services and paid tools.
- Source tracking now records upstream revisions and review holds. Maintainer checks preserve contributor credits and distinguish source changes from availability alerts ([#3835](https://github.com/sickn33/agentic-awesome-skills/pull/3835), [#3836](https://github.com/sickn33/agentic-awesome-skills/pull/3836), [#3839](https://github.com/sickn33/agentic-awesome-skills/pull/3839), [#3844](https://github.com/sickn33/agentic-awesome-skills/pull/3844), [#3847](https://github.com/sickn33/agentic-awesome-skills/pull/3847), [#3848](https://github.com/sickn33/agentic-awesome-skills/pull/3848), [#3850](https://github.com/sickn33/agentic-awesome-skills/pull/3850), [#3867](https://github.com/sickn33/agentic-awesome-skills/pull/3867), [#3871](https://github.com/sickn33/agentic-awesome-skills/pull/3871), [#3873](https://github.com/sickn33/agentic-awesome-skills/pull/3873), [#3874](https://github.com/sickn33/agentic-awesome-skills/pull/3874), [#3875](https://github.com/sickn33/agentic-awesome-skills/pull/3875), [#3880](https://github.com/sickn33/agentic-awesome-skills/pull/3880)).

### Contributors

- Thanks to @Rudra-Attri-Pandey for reporting the Windows checkout failure in [#3882](https://github.com/sickn33/agentic-awesome-skills/issues/3882) and to the contributors to the [catalog batch](https://github.com/sickn33/agentic-awesome-skills/pull/3881).
- Thanks to @forrestsweet, @ivitskiy and @itsmodsiw for the community batch ([#3861](https://github.com/sickn33/agentic-awesome-skills/pull/3861)), Yasir Ahmad Noori for the dashboard guide ([#3879](https://github.com/sickn33/agentic-awesome-skills/pull/3879)), @a47968207-hash for GPT Review ([#3860](https://github.com/sickn33/agentic-awesome-skills/pull/3860)) and the Android design contributors ([#3859](https://github.com/sickn33/agentic-awesome-skills/pull/3859)).
- Thanks to @Richard-Ewing ([#3878](https://github.com/sickn33/agentic-awesome-skills/pull/3878)), @moneysuperai ([#3877](https://github.com/sickn33/agentic-awesome-skills/pull/3877)), @rhinorescuejason-cpu ([#3876](https://github.com/sickn33/agentic-awesome-skills/pull/3876)), @arpitpatel25 ([#3872](https://github.com/sickn33/agentic-awesome-skills/pull/3872)), @lhxzw777-hue ([#3866](https://github.com/sickn33/agentic-awesome-skills/pull/3866)), @lhxzw777-hue ([#3865](https://github.com/sickn33/agentic-awesome-skills/pull/3865)).
- Thanks to @lhxzw777-hue ([#3864](https://github.com/sickn33/agentic-awesome-skills/pull/3864)), @lang-d ([#3863](https://github.com/sickn33/agentic-awesome-skills/pull/3863)), @dheerajitbhu ([#3858](https://github.com/sickn33/agentic-awesome-skills/pull/3858)), @orixzhu2025 ([#3857](https://github.com/sickn33/agentic-awesome-skills/pull/3857)), @deokgoo ([#3855](https://github.com/sickn33/agentic-awesome-skills/pull/3855)), @blotato-integrations ([#3854](https://github.com/sickn33/agentic-awesome-skills/pull/3854)).
- Thanks to @mdanikhasan-me ([#3853](https://github.com/sickn33/agentic-awesome-skills/pull/3853)), @uriva ([#3852](https://github.com/sickn33/agentic-awesome-skills/pull/3852)), @ApexerAI ([#3849](https://github.com/sickn33/agentic-awesome-skills/pull/3849)), @valuedge-app ([#3846](https://github.com/sickn33/agentic-awesome-skills/pull/3846)), @SohamXYZDev ([#3834](https://github.com/sickn33/agentic-awesome-skills/pull/3834)), @SohamXYZDev ([#3830](https://github.com/sickn33/agentic-awesome-skills/pull/3830)).

## [23.9.0] - 2026-12-31 - "Check the Evidence"

Reconcile an LLM invoice, find evaluation leakage and check a rendered artifact against measurable criteria. This release adds 38 skills and updates 64 existing guides, bringing the catalog to 4,077.

### New skills

- Compare provider quotes with `llm-bill-reconciliation`, inspect agent usage with `agentcost-local`, estimate tool overhead with `mcp-token-cost-audit` and trim payloads with `mcp-token-budget-audit`. Look up pricing with `getapi-pricing`.
- Check a model split with `fp-detect-evaluation-leakage`, estimate inference memory with `fp-budget-context-and-kv-cache` and reconcile uncertain API writes with `fp-recover-idempotent-effects`. These are the three selected BLACKICE guides.
- Draw a system with `architecture-diagram-svg`, build native slides with `deckc`, check artifacts with `provecheck`, inspect Windows controls with `astradesk-inspect` and report unchecked work with `show-mom`.
- Review SQL with `sql-safety-and-tuning` and `multi-tenant-sql-audit`. Inspect builds with `jops-for-jenkins`, check packages with `rattle-maraca`, coordinate microVMs with `chronovm-microvm-swarms` and look up errors with `agent-hall`.
- Prototype games with `reify-deterministic-3d`, prepare printable parts with `outprinted`, produce clips with `renderzy-video` or `loopling` and transcribe media with `aemon-video-transcripts`. Work with authorized voices using `fish-audio-colab` or `trelis-streaming-tts-voice-clone`.
- Prepare interviews with `interview-before-writing`, compare hiring cohorts with `job-market-trends`, plan negotiations with `s-h-3-step-negotiation` and review buyer reactions with `scout-buyers`.
- Explore public listings with `neolit-world`, check contractor records with `contractor-license-check`, research company domains with `b2b-domain-lead-enrichment`, follow account events with `xanguard` and schedule posts with `supabird-social-posting`.
- Review app earnings with `appcanto-app-revenue`, organize Stripe evidence with `chargebackdesk-stripe-disputes` and compare derivatives funding scenarios with `marsedge-perp-arbitrage`.

### Improvements

- Read signed amounts in UPI statements, check translated captions and AI transcript costs, and plan Cloudish containers, replicas and credit use.
- Refresh procedures and helpers in 56 catalog skills ([#3798](https://github.com/sickn33/agentic-awesome-skills/pull/3798)). Eight descriptions now identify paid Apify Actors up front ([#3825](https://github.com/sickn33/agentic-awesome-skills/pull/3825)).
- Core explains empty topic results, shows readable topic IDs beside stable catalog pages and uses literal query context to break ranking ties ([#3799](https://github.com/sickn33/agentic-awesome-skills/pull/3799), [#3801](https://github.com/sickn33/agentic-awesome-skills/pull/3801), [#3804](https://github.com/sickn33/agentic-awesome-skills/pull/3804)).
- Recognize Exa for open-source API credits in the README and website sponsor listings ([#3790](https://github.com/sickn33/agentic-awesome-skills/pull/3790), [#3794](https://github.com/sickn33/agentic-awesome-skills/pull/3794)).

### Security and distribution

- Update minimatch to 11.0.25 in the web build and ws to 8.23.4 in the local Core emulator.
- Keep credentials out of process arguments, improve local helper safeguards and prioritize advisory Chainguard findings on changed bundles ([#3800](https://github.com/sickn33/agentic-awesome-skills/pull/3800), [#3803](https://github.com/sickn33/agentic-awesome-skills/pull/3803), [#3808](https://github.com/sickn33/agentic-awesome-skills/pull/3808)).
- Count daily MCP methods and causes of HTTP 429 responses without request identifiers ([#3777](https://github.com/sickn33/agentic-awesome-skills/pull/3777)). Refresh Core content decisions while retaining catalog discovery for restricted bundles.

### Contributors

- Thanks to @viewpointlab ([#3823](https://github.com/sickn33/agentic-awesome-skills/pull/3823)), @fab-keak ([#3822](https://github.com/sickn33/agentic-awesome-skills/pull/3822)), @samuelxiong630 ([#3821](https://github.com/sickn33/agentic-awesome-skills/pull/3821)), @dheerajitbhu ([#3820](https://github.com/sickn33/agentic-awesome-skills/pull/3820)).
- Thanks to @javierluraschi ([#3819](https://github.com/sickn33/agentic-awesome-skills/pull/3819)), @ambayme-a11y ([#3818](https://github.com/sickn33/agentic-awesome-skills/pull/3818)), @nawangdorjay ([#3817](https://github.com/sickn33/agentic-awesome-skills/pull/3817)), @Rudra-Attri-Pandey ([#3816](https://github.com/sickn33/agentic-awesome-skills/pull/3816)).
- Thanks to @PerrinYong ([#3815](https://github.com/sickn33/agentic-awesome-skills/pull/3815)), @georgeUt ([#3814](https://github.com/sickn33/agentic-awesome-skills/pull/3814)), @codeser ([#3813](https://github.com/sickn33/agentic-awesome-skills/pull/3813)), @MoonlightClarity ([#3811](https://github.com/sickn33/agentic-awesome-skills/pull/3811)).
- Thanks to @moonsunkim ([#3810](https://github.com/sickn33/agentic-awesome-skills/pull/3810)), @nsalekz ([#3809](https://github.com/sickn33/agentic-awesome-skills/pull/3809)), @pushkarsingh32 ([#3807](https://github.com/sickn33/agentic-awesome-skills/pull/3807)), @biome-venture ([#3806](https://github.com/sickn33/agentic-awesome-skills/pull/3806)).
- Thanks to @aquawoodx ([#3802](https://github.com/sickn33/agentic-awesome-skills/pull/3802)), @anzy-renlab-ai ([#3797](https://github.com/sickn33/agentic-awesome-skills/pull/3797)), @thehumanintelligence ([#3796](https://github.com/sickn33/agentic-awesome-skills/pull/3796)), @jackpan123 ([#3795](https://github.com/sickn33/agentic-awesome-skills/pull/3795)).
- Thanks to @akgod ([#3793](https://github.com/sickn33/agentic-awesome-skills/pull/3793)), @apenugon ([#3792](https://github.com/sickn33/agentic-awesome-skills/pull/3792)), @Shahriar-008 ([#3791](https://github.com/sickn33/agentic-awesome-skills/pull/3791)), @victorjones2027 ([#3789](https://github.com/sickn33/agentic-awesome-skills/pull/3789)).
- Thanks to @ppone ([#3788](https://github.com/sickn33/agentic-awesome-skills/pull/3788)), @Younkyum ([#3787](https://github.com/sickn33/agentic-awesome-skills/pull/3787)), @dokdo2013 ([#3786](https://github.com/sickn33/agentic-awesome-skills/pull/3786)), @odb-curator ([#3785](https://github.com/sickn33/agentic-awesome-skills/pull/3785)).
- Thanks to @rhinorescuejason-cpu ([#3784](https://github.com/sickn33/agentic-awesome-skills/pull/3784)), @gustavolima007 ([#3783](https://github.com/sickn33/agentic-awesome-skills/pull/3783)), @Anerco ([#3782](https://github.com/sickn33/agentic-awesome-skills/pull/3782)), @GrahamAHarvey ([#3781](https://github.com/sickn33/agentic-awesome-skills/pull/3781)).
- Thanks to @apenugon ([#3780](https://github.com/sickn33/agentic-awesome-skills/pull/3780)), @longint2 ([#3779](https://github.com/sickn33/agentic-awesome-skills/pull/3779)), @longint2 ([#3778](https://github.com/sickn33/agentic-awesome-skills/pull/3778)), @zhongweiv ([#3776](https://github.com/sickn33/agentic-awesome-skills/pull/3776)).
- Thanks to @afzalbuilds ([#3775](https://github.com/sickn33/agentic-awesome-skills/pull/3775)), @Moresyl ([#3774](https://github.com/sickn33/agentic-awesome-skills/pull/3774)), @Farid18baku ([#3773](https://github.com/sickn33/agentic-awesome-skills/pull/3773)).

## [23.8.0] - 2026-12-29 - "From Research to Production"

Compare public app listings, turn a text score into music or reconcile a bank export locally. Sixteen new skills and five retirements bring the catalog to 4,039.

### New skills

- Research products with `marketscope-market-intel`, compare service quotes with `proxyverge-mcp` and review mailbox results with `validemail-email-verification`.
- Compose music with `tunesmith`, check a vertical video export with `editroom-mcp-mac-shorts-workflow` and prototype Dynamics 365 screens with `d365-prototype-skill`.
- Review coding sessions with `ward-audit`, preview memory changes with `membridge` and check sign-in IP addresses with `vpndetection`.
- Explore ingredient lists with `porelab-inci-checker`, estimate flight distances with `milearc-flight-miles` and reconcile statements with `upi-statement-reconciler`.
- Review token data with `birdeye-token-research`, inspect unsigned swaps with `swaprail`, simulate transactions with `txguard` and manage a labelled agent account with `musetalk`.

### Improvements

- Separate cash and award searches in Ignav, check multilingual indexing in SEO Audit and recover a single report after concurrent AI SDK approvals.
- Update TabRetake to 0.8.1 and clarify the credit lifetime in PeopleSearch. Keep the Cinetic kit on matching Remotion 4.0.549 packages and update Newsreader to 5.3.1.
- Browse five localized catalog entry pages in five languages and follow links between skills, guides and playbooks ([#3768](https://github.com/sickn33/agentic-awesome-skills/pull/3768), [#3754](https://github.com/sickn33/agentic-awesome-skills/pull/3754)).
- Test homepage rendering independently of mobile navigation timing ([#3764](https://github.com/sickn33/agentic-awesome-skills/pull/3764)).
- Recognize CodeRabbit as a code review sponsor on GitHub and the website ([#3727](https://github.com/sickn33/agentic-awesome-skills/pull/3727)).
- Retire KickinPon and the four 3sessions guides at their creator's request ([#3751](https://github.com/sickn33/agentic-awesome-skills/pull/3751)).

### Security and distribution

- Restore two bounded Core guides, clarify 33 exclusions and wait for catalog propagation before checking new MCP sessions ([#3724](https://github.com/sickn33/agentic-awesome-skills/pull/3724), [#3723](https://github.com/sickn33/agentic-awesome-skills/pull/3723)).
- Retire the external review workflow. Maintainers review the exact contribution revision with available CodeRabbit and SkillSpector reports ([#3762](https://github.com/sickn33/agentic-awesome-skills/pull/3762), [#3753](https://github.com/sickn33/agentic-awesome-skills/pull/3753), [#3763](https://github.com/sickn33/agentic-awesome-skills/pull/3763)).

### Contributors

- [#3770](https://github.com/sickn33/agentic-awesome-skills/pull/3770) by @sickn33 integrated the catalog additions and maintainer corrections listed below.
- [#3769](https://github.com/sickn33/agentic-awesome-skills/pull/3769) by @DanielRefTech
- [#3767](https://github.com/sickn33/agentic-awesome-skills/pull/3767) by @babanadia
- [#3766](https://github.com/sickn33/agentic-awesome-skills/pull/3766) by @victorjones2027
- [#3765](https://github.com/sickn33/agentic-awesome-skills/pull/3765) by @victorjones2027
- [#3761](https://github.com/sickn33/agentic-awesome-skills/pull/3761) by @founden-bot
- [#3760](https://github.com/sickn33/agentic-awesome-skills/pull/3760) by @longint2
- [#3759](https://github.com/sickn33/agentic-awesome-skills/pull/3759) by @imerioSp
- [#3758](https://github.com/sickn33/agentic-awesome-skills/pull/3758) by @WooodHead
- [#3757](https://github.com/sickn33/agentic-awesome-skills/pull/3757) by @7h30th3r0n3
- [#3756](https://github.com/sickn33/agentic-awesome-skills/pull/3756) by @h-gunasekara
- [#3755](https://github.com/sickn33/agentic-awesome-skills/pull/3755) by @jinhylu
- [#3752](https://github.com/sickn33/agentic-awesome-skills/pull/3752) by @fugasingh69-oss
- [#3751](https://github.com/sickn33/agentic-awesome-skills/pull/3751) by @Shomiko
- [#3750](https://github.com/sickn33/agentic-awesome-skills/pull/3750) by @deanle-wq
- [#3749](https://github.com/sickn33/agentic-awesome-skills/pull/3749) by @UmanShahzad
- [#3748](https://github.com/sickn33/agentic-awesome-skills/pull/3748) by @whereisdw
- [#3747](https://github.com/sickn33/agentic-awesome-skills/pull/3747) by @gnawbit
- [#3746](https://github.com/sickn33/agentic-awesome-skills/pull/3746) by @mr-codastic
- [#3740](https://github.com/sickn33/agentic-awesome-skills/pull/3740) by @rhinorescuejason-cpu
- [#3739](https://github.com/sickn33/agentic-awesome-skills/pull/3739) by @dimaPaperClip
- [#3728](https://github.com/sickn33/agentic-awesome-skills/pull/3728) by @gusgordon
- [#3725](https://github.com/sickn33/agentic-awesome-skills/pull/3725) by @Rudra-Attri-Pandey

## [23.7.0] - 2026-12-28 - "Check Before You Act"

Check a claim against a CV, confirm that a test email arrived exactly once, or review an approval before changing a record. Nineteen new skills bring the catalog to 4,028.

### New skills

- Use `cv-claim-check` to rehearse a follow-up question and `approval-bound-record-change` to check whether an approval covers the proposed edit.
- Diagnose missing and duplicate messages with `email-receipt-check`, inspect a local MCP server with `mcp-doctor`, schedule CLI tasks with `swarm-it` and maintain project decisions with `spec-steward`.
- Read public documents with `citrel-url-to-markdown`, research public listings with `fieldgrid-web-data` and plan an affiliate launch with `affiliate-program-launch`.
- Prepare a source-checked intake for a tax adviser with `us-llc-5472-compliance` or clip approved recordings locally with `autoclip-mcp-local-clipper`.
- Review approved hiring snapshots with `ats-hiring-intel`, reconcile subscriptions with `saas-stack-detector` and compare openings with `jobrona-mcp`.
- Move a long-running TypeScript report into a `first-report-worker`, review local workspace separation with `claude-defender` and cross-check vendor fixes with `fixlane-security-mcp`.
- Check payout evidence with `who-pays-agents` and distinguish asking prices from completed sales with `ygift-mcp`.

### Improvements

- Compare optional Antigravity transcript CLI 2.1 diagnostics with the documented 2.0 baseline. Keep raw transcript output private.
- Render dashboards with Artifact Renderer 0.4.0, check country support for GridPin 0.14.0 and use the updated Shapers service address.
- Keep one-off edits out of your reusable writing profile. Refresh Outfit and JetBrains Mono in the catalog app.
- Remove Atlas Cloud sponsorship references from the README and website ([#3714](https://github.com/sickn33/agentic-awesome-skills/pull/3714)).

### Security and distribution

- Apply the same release eligibility rules in both contribution workflows.

### Contributors

- [#3719](https://github.com/sickn33/agentic-awesome-skills/pull/3719) by @ms1ny-hue
- [#3718](https://github.com/sickn33/agentic-awesome-skills/pull/3718) by @deokgoo
- [#3716](https://github.com/sickn33/agentic-awesome-skills/pull/3716) by @B1lli
- [#3715](https://github.com/sickn33/agentic-awesome-skills/pull/3715) by @gridpin-reserve
- [#3713](https://github.com/sickn33/agentic-awesome-skills/pull/3713) by @7supersayin
- [#3712](https://github.com/sickn33/agentic-awesome-skills/pull/3712) by @xq002011-cpu
- [#3710](https://github.com/sickn33/agentic-awesome-skills/pull/3710) by @guptaprakhariitr
- [#3709](https://github.com/sickn33/agentic-awesome-skills/pull/3709) by @viewcourier
- [#3708](https://github.com/sickn33/agentic-awesome-skills/pull/3708) by @chaladshop
- [#3706](https://github.com/sickn33/agentic-awesome-skills/pull/3706) by @Go1c
- [#3705](https://github.com/sickn33/agentic-awesome-skills/pull/3705) by @Luca-Blight
- [#3704](https://github.com/sickn33/agentic-awesome-skills/pull/3704) by @rhinorescuejason-cpu
- [#3699](https://github.com/sickn33/agentic-awesome-skills/pull/3699) by @founden-bot
- [#3698](https://github.com/sickn33/agentic-awesome-skills/pull/3698) by @HopLittleBunny
- [#3697](https://github.com/sickn33/agentic-awesome-skills/pull/3697) by @HopLittleBunny
- @ProstoAndriuha ([#3693](https://github.com/sickn33/agentic-awesome-skills/pull/3693))
- @remtion ([#3694](https://github.com/sickn33/agentic-awesome-skills/pull/3694))
- @lightsmite ([#3700](https://github.com/sickn33/agentic-awesome-skills/pull/3700))
- @lightsmite ([#3701](https://github.com/sickn33/agentic-awesome-skills/pull/3701))
- @lightsmite ([#3702](https://github.com/sickn33/agentic-awesome-skills/pull/3702))
- @bearcatty ([#3703](https://github.com/sickn33/agentic-awesome-skills/pull/3703))
- @primitivesystemsdev ([#3707](https://github.com/sickn33/agentic-awesome-skills/pull/3707))
- @gouzikit ([#3717](https://github.com/sickn33/agentic-awesome-skills/pull/3717))

## [23.6.0] - 2026-12-27 - "From Research to Release"

Check the evidence behind a decision, turn it into a dashboard or a video, and review what will go public. This release adds 31 skills and brings the catalog to 4,009 ([Research and its method](https://aaskills.tech/research/#methods)).

### New skills

- Check calculations and citations across documents with `general-review-kernel`. Compare dated release announcements with `contextdev-release-search` and review upgrades with `claude-code-breaking-changes`.
- Convert saved conversations to local notes with `ai-chat-export-to-obsidian`, audit agent memory with `soul-check` and estimate tool usage from approved sessions with `antigravity-transcript-audit`.
- Choose a visual direction from the 100 local design references in `100-looks`. Build a self-contained HTML dashboard with `artifact-renderer` or plan a narrated film with `awesome-video`.
- Compare media costs before submitting a job with `flatkey-media`, `haryai-mcp` and `hotapi`. The video guide links to external rendering tools separately.
- Select tools with structured output using `cli-for-agents`, diagnose link formatting offline with `message-link-rendering` and test checkout states with `saas-billing-ui-edge-cases`.
- Review Solana data and unsigned quotes with `carbium-solana-api`. Evaluate simulated robot gaits and falls with `itwalks` using saved reports or a separately reviewed simulator.
- Compare public job listings with `ats-job-hunter`, research company roles with `leadsets-decision-makers` and find public studio services and first-visit information with `mary4beauty`.
- Review audience fit with `limecrawl-tiktok-creator-vetting`, `tiktok-shop-creator-research`, `instagram-reels-by-audio` and `online-community-research`.
- Explore products and customer feedback with `cargurus-used-car-listings`, `regional-marketplace-product-research` and `etsy-review-research`. Trace shipment records with `us-import-supplier-research` and check potential naming conflicts with `uspto-trademark-screening`.
- Preview a product listing with `rankinpublic-submit` and prepare or schedule approved social posts with `posttab-mcp`.

### Improvements

- Export a spreadsheet-safe CSV and check prior-art tables and citations in `paper-research`. The backport keeps existing topic folders and respects longer rate-limit pauses ([#3659](https://github.com/sickn33/agentic-awesome-skills/pull/3659)).
- Distinguish incomplete court coverage in `romania-supplier-due-diligence` ([#3664](https://github.com/sickn33/agentic-awesome-skills/pull/3664)) and account for appended scoring passes in `inspect-ai-regression-check` ([#3643](https://github.com/sickn33/agentic-awesome-skills/pull/3643)).
- Find the MakersMCP launch and press kits in the README's additional sources ([#3648](https://github.com/sickn33/agentic-awesome-skills/pull/3648)). The source register also distinguishes the initial imports of `approved-job-receipt` and `git-sync-push` from later adaptations.

### Security and distribution

- Verified all five pages of a 201-result topic search independently on each Core endpoint. The test now isolates its own counters while preserving the shared service limits ([#3686](https://github.com/sickn33/agentic-awesome-skills/pull/3686)).
- Updated four Fontsource families, Lucide React and Simple Icons in the `cinetic` kit. The canonical manifest and lockfile now agree on all six updates.
- The Core review covers 3,534 skills with full content and 475 available for discovery only. Paid collectors, authenticated publishing and several workflows handling sensitive data remain discoverable by description.

### Contributors

- @wsqUsaqi537 ([#3633](https://github.com/sickn33/agentic-awesome-skills/pull/3633))
- @abdumutalipabay0 ([#3639](https://github.com/sickn33/agentic-awesome-skills/pull/3639))
- @Dikese411980 ([#3641](https://github.com/sickn33/agentic-awesome-skills/pull/3641))
- @roli-lpci ([#3643](https://github.com/sickn33/agentic-awesome-skills/pull/3643))
- @hilling-cybersec ([#3646](https://github.com/sickn33/agentic-awesome-skills/pull/3646))
- @itsmodsiw ([#3647](https://github.com/sickn33/agentic-awesome-skills/pull/3647))
- @EminBudak ([#3648](https://github.com/sickn33/agentic-awesome-skills/pull/3648))
- @DataVoyantLab ([#3649](https://github.com/sickn33/agentic-awesome-skills/pull/3649))
- @whereisdw ([#3658](https://github.com/sickn33/agentic-awesome-skills/pull/3658))
- @justluan1 ([#3659](https://github.com/sickn33/agentic-awesome-skills/pull/3659))
- @asveloper ([#3661](https://github.com/sickn33/agentic-awesome-skills/pull/3661))
- @WooodHead ([#3662](https://github.com/sickn33/agentic-awesome-skills/pull/3662))
- @AM-young-fun ([#3663](https://github.com/sickn33/agentic-awesome-skills/pull/3663))
- @nocturntools ([#3664](https://github.com/sickn33/agentic-awesome-skills/pull/3664))
- @deokgoo ([#3665](https://github.com/sickn33/agentic-awesome-skills/pull/3665))
- @PerrinYong ([#3666](https://github.com/sickn33/agentic-awesome-skills/pull/3666))
- @ishangautam7 ([#3667](https://github.com/sickn33/agentic-awesome-skills/pull/3667))
- @ProstoAndriuha ([#3668](https://github.com/sickn33/agentic-awesome-skills/pull/3668))
- @applecore2002-sketch ([#3669](https://github.com/sickn33/agentic-awesome-skills/pull/3669))
- @mrvishal2k2 ([#3670](https://github.com/sickn33/agentic-awesome-skills/pull/3670))
- @AstriaPortaOfficial ([#3671](https://github.com/sickn33/agentic-awesome-skills/pull/3671))
- @NDilanka ([#3672](https://github.com/sickn33/agentic-awesome-skills/pull/3672))
- @vanthienha199 ([#3673](https://github.com/sickn33/agentic-awesome-skills/pull/3673))
- @khadinakbarlabs ([#3674](https://github.com/sickn33/agentic-awesome-skills/pull/3674))
- @sonnet35 ([#3680](https://github.com/sickn33/agentic-awesome-skills/pull/3680))
- @sunsiyuan ([#3681](https://github.com/sickn33/agentic-awesome-skills/pull/3681))
- @Ceelog ([#3682](https://github.com/sickn33/agentic-awesome-skills/pull/3682))
- @pnetcloud ([#3683](https://github.com/sickn33/agentic-awesome-skills/pull/3683))

## [23.5.0] - 2026-12-26 - "Check the Cost, Guard the Run"

Audit spend, security, and local setups before executing remote work, and explore richer skill guides and comparisons across the web catalog. This release adds 11 skills for a total of 3,978 ([Research and its method](https://aaskills.tech/research/#methods)).

### New skills

- `bump-tools-mcp` — Music mastering, audio DSP analysis, and artist rig workflows via MCP ([#3621](https://github.com/sickn33/agentic-awesome-skills/pull/3621)).
- `claude-ready` — Audit and scaffold Claude Code project configurations with pre-write approval and secret-redaction checks ([#3629](https://github.com/sickn33/agentic-awesome-skills/pull/3629)).
- `cn-shorts-studio` — Produce Chinese vertical short-form videos with Remotion, subtitle sync, and audio-caption QA ([#3616](https://github.com/sickn33/agentic-awesome-skills/pull/3616)).
- `explorable-labs` — Discover 660+ interactive primary-source educational labs with safe links and sandboxed embeds ([#3622](https://github.com/sickn33/agentic-awesome-skills/pull/3622)).
- `global-hiring-eor-cost-audit` — Compare international hiring and Employer of Record (EOR) total cost scenarios with anonymized inputs ([#3627](https://github.com/sickn33/agentic-awesome-skills/pull/3627)).
- `gpu-rental-budget` — Compare GPU rental quotes by billable units and independent fallback cost ([#3619](https://github.com/sickn33/agentic-awesome-skills/pull/3619)).
- `gsc-pap` — Query live Google Search Console, GA4, and Bing Webmaster Tools data via MCP ([#3620](https://github.com/sickn33/agentic-awesome-skills/pull/3620)).
- `omnipdf` — Author and visually verify local PDF documents end to end ([#3628](https://github.com/sickn33/agentic-awesome-skills/pull/3628)).
- `pqc-radar` — Audit Post-Quantum TLS 1.3 and SSH readiness on authorized hosts ([#3626](https://github.com/sickn33/agentic-awesome-skills/pull/3626)).
- `runthere` — Offload build and test runs to a user-owned remote machine with explicit command and job-state validation ([#3625](https://github.com/sickn33/agentic-awesome-skills/pull/3625)).
- `sparkray` — Run spend-guarded multimodal API generation with preflight cost caps and polling limits ([#3636](https://github.com/sickn33/agentic-awesome-skills/pull/3636)).

### Improvements

- Refreshed `approved-job-receipt` ([#3618](https://github.com/sickn33/agentic-awesome-skills/pull/3618)), `git-sync-push` ([#3623](https://github.com/sickn33/agentic-awesome-skills/pull/3623)), `kickinpon` ([#3624](https://github.com/sickn33/agentic-awesome-skills/pull/3624)), and the ElevenLabs default voice reference in `media-use` ([#3637](https://github.com/sickn33/agentic-awesome-skills/pull/3637)).
- Added skill answers, comparisons, research graph, and workflow guides to the web catalog ([#3635](https://github.com/sickn33/agentic-awesome-skills/pull/3635)) and connected skill pages to relevant guides, packs, and AAS Core ([#3634](https://github.com/sickn33/agentic-awesome-skills/pull/3634)).
- Accepted request metadata on MCP resource reads ([#3632](https://github.com/sickn33/agentic-awesome-skills/pull/3632)).

### Contributors

- @SeG-0115 ([#3616](https://github.com/sickn33/agentic-awesome-skills/pull/3616))
- @h-gunasekara ([#3618](https://github.com/sickn33/agentic-awesome-skills/pull/3618))
- @henrihallik ([#3619](https://github.com/sickn33/agentic-awesome-skills/pull/3619))
- @aliarifsoydas ([#3620](https://github.com/sickn33/agentic-awesome-skills/pull/3620))
- @theguysaccount ([#3621](https://github.com/sickn33/agentic-awesome-skills/pull/3621))
- @bearcatty ([#3622](https://github.com/sickn33/agentic-awesome-skills/pull/3622))
- @fengweijun-code ([#3623](https://github.com/sickn33/agentic-awesome-skills/pull/3623))
- @Shomiko ([#3624](https://github.com/sickn33/agentic-awesome-skills/pull/3624))
- @ApoorvSaxena0109 ([#3625](https://github.com/sickn33/agentic-awesome-skills/pull/3625))
- @R7lab ([#3626](https://github.com/sickn33/agentic-awesome-skills/pull/3626))
- @founden-bot ([#3627](https://github.com/sickn33/agentic-awesome-skills/pull/3627))
- @shifulegend ([#3629](https://github.com/sickn33/agentic-awesome-skills/pull/3629))
- @emerald1977 ([#3636](https://github.com/sickn33/agentic-awesome-skills/pull/3636))
- @bilbop1 ([#3637](https://github.com/sickn33/agentic-awesome-skills/pull/3637))

## [23.4.0] - 2026-12-25 - "Before You Hit Send"

Check a citation before submitting a paper, inspect a tool before connecting it and catch a bad splice before sharing a video. This release adds 21 skills for a total of 3,967.

### New skills

- Check references with `doi-bibtex-retraction-audit` and review how AI crawlers see a site with `ai-crawler-robots-audit`.
- Screen MCP configurations with `mcp-security-check`, inspect public repositories with `verifeed-skillguard` and review local CLI usage with `ai-cli-doctor`.
- Choose a name with `domain-name-finder`, look up benefits with `startup-credits` and compare historical snapshots with `timemoat`.
- Review a commit with `git-sync-push`, deploy with `boxfor-deploy` and measure game bots with `asha-arena`.
- Route image, video and audio requests through `kling-ai` and its three generation skills. Check rendered drafts with `astra-rendered-draft-av-review`.
- Use brand fonts with `fontsona-brand-fonts`, prepare network-specific posts with `postey-social-media-manager` and explore personal styling with `facial-anthropometry-norms`.
- Review booking safeguards with `ai-travel-booking-safety` and check quotes and confirmation steps with `silent-exchange-swap`.

### Improvements

- Parse tags consistently across 15 guides ([#3594](https://github.com/sickn33/agentic-awesome-skills/pull/3594)) and use placeholders for Nano settlement examples ([#3606](https://github.com/sickn33/agentic-awesome-skills/pull/3606)).
- Keep Cinetic’s Remotion packages aligned and update StageShow’s optional local proxy ([#3613](https://github.com/sickn33/agentic-awesome-skills/pull/3613)).

### Security and distribution

- Restrict cross-origin access in the FastAPI examples ([#3569](https://github.com/sickn33/agentic-awesome-skills/pull/3569), [#3593](https://github.com/sickn33/agentic-awesome-skills/pull/3593)) and update React Router in the web catalog ([#3576](https://github.com/sickn33/agentic-awesome-skills/pull/3576)).
- Add Crawlbase to the sponsor listings ([#3597](https://github.com/sickn33/agentic-awesome-skills/pull/3597)) and streamline validation scheduling ([#3604](https://github.com/sickn33/agentic-awesome-skills/pull/3604)).

### Contributors

- @gokhan-kurt ([#3611](https://github.com/sickn33/agentic-awesome-skills/pull/3611))
- @NorthlineSystems ([#3610](https://github.com/sickn33/agentic-awesome-skills/pull/3610))
- @lewis-hue ([#3609](https://github.com/sickn33/agentic-awesome-skills/pull/3609))
- @lxsolutions ([#3608](https://github.com/sickn33/agentic-awesome-skills/pull/3608))
- @ChiZhangcn ([#3607](https://github.com/sickn33/agentic-awesome-skills/pull/3607))
- @dhyabi2 ([#3606](https://github.com/sickn33/agentic-awesome-skills/pull/3606))
- @founden-bot ([#3605](https://github.com/sickn33/agentic-awesome-skills/pull/3605), [#3566](https://github.com/sickn33/agentic-awesome-skills/pull/3566))
- @formtracklabs ([#3603](https://github.com/sickn33/agentic-awesome-skills/pull/3603))
- @klingai-developer ([#3596](https://github.com/sickn33/agentic-awesome-skills/pull/3596))
- @posteyai ([#3595](https://github.com/sickn33/agentic-awesome-skills/pull/3595))
- @Bella-rab ([#3594](https://github.com/sickn33/agentic-awesome-skills/pull/3594), [#3593](https://github.com/sickn33/agentic-awesome-skills/pull/3593))
- @wdc1209 ([#3592](https://github.com/sickn33/agentic-awesome-skills/pull/3592))
- @bearcatty ([#3591](https://github.com/sickn33/agentic-awesome-skills/pull/3591))
- @silentexchange ([#3590](https://github.com/sickn33/agentic-awesome-skills/pull/3590))
- @ShuanggeAI ([#3589](https://github.com/sickn33/agentic-awesome-skills/pull/3589))
- @rhinorescuejason-cpu ([#3588](https://github.com/sickn33/agentic-awesome-skills/pull/3588))
- @boxforai ([#3587](https://github.com/sickn33/agentic-awesome-skills/pull/3587))
- @fengweijun-code ([#3567](https://github.com/sickn33/agentic-awesome-skills/pull/3567))
- @Pocketaigc ([#3323](https://github.com/sickn33/agentic-awesome-skills/pull/3323))

## [23.3.0] - 2026-12-24 - "From Storyboard to Final Cut"

Plan a short film, turn a rough cut into an editable timeline and place captions where viewers can read them. This release adds 21 skills for a total of 3,946 and introduces optional update notices for local AAS Core.

### New skills

- Plan shots and dialogue with `ai-film-production`, generate clips with `kling-cli` or `studiorouter`, and render architectural views with `3dstudio-ai-render` ([#3541](https://github.com/sickn33/agentic-awesome-skills/pull/3541), [#3561](https://github.com/sickn33/agentic-awesome-skills/pull/3561), [#3551](https://github.com/sickn33/agentic-awesome-skills/pull/3551), [#3542](https://github.com/sickn33/agentic-awesome-skills/pull/3542)).
- Bring rough cuts into an editor with `astra-edl-to-resolve-premiere` and keep captions clear of player controls with `shorts-safezone-ass-caption-engine` ([#3552](https://github.com/sickn33/agentic-awesome-skills/pull/3552), [#3549](https://github.com/sickn33/agentic-awesome-skills/pull/3549)).
- Check redactions with `pdf-redaction-audit`, inspect skill bundles with `agent-skill-security-audit` and screen proposed actions with `kryptera-preflight-guard` ([#3559](https://github.com/sickn33/agentic-awesome-skills/pull/3559), [#3548](https://github.com/sickn33/agentic-awesome-skills/pull/3548), [#3550](https://github.com/sickn33/agentic-awesome-skills/pull/3550)).
- Review payment limits with `ethalys-payment-guard`, inspect token risk signals with `baseguard` and compare historical wallet results with `dextrading-copy-trading` ([#3550](https://github.com/sickn33/agentic-awesome-skills/pull/3550), [#3562](https://github.com/sickn33/agentic-awesome-skills/pull/3562), [#3558](https://github.com/sickn33/agentic-awesome-skills/pull/3558)).
- Compare draft feedback with `the-ai-panel`, organize notes with `gdocs-agent-memory` and explore a philosophical model of development with `evolution-concept` ([#3545](https://github.com/sickn33/agentic-awesome-skills/pull/3545), [#3546](https://github.com/sickn33/agentic-awesome-skills/pull/3546), [#3557](https://github.com/sickn33/agentic-awesome-skills/pull/3557)).
- Find reported fixes with `noosphere` and inspect public tasks and message structure with `openagentforum-coordination` ([#3543](https://github.com/sickn33/agentic-awesome-skills/pull/3543), [#3556](https://github.com/sickn33/agentic-awesome-skills/pull/3556)).
- Search UK tenders with `tenderline-uk-procurement`, research companies with `b2b-lead-github-hn-data-intel`, draft outreach with `traxy-outbound` and configure call handling with `skipcalls-receptionist` ([#3547](https://github.com/sickn33/agentic-awesome-skills/pull/3547), [#3555](https://github.com/sickn33/agentic-awesome-skills/pull/3555), [#3540](https://github.com/sickn33/agentic-awesome-skills/pull/3540), [#3544](https://github.com/sickn33/agentic-awesome-skills/pull/3544)).

### Improvements

- Check local AAS Core updates with `aas update --check`, preview changes and verify an upgrade before switching versions ([#3563](https://github.com/sickn33/agentic-awesome-skills/pull/3563)).
- Find `kickinpon` when comparing ready-made workflows by platform and cost ([#3553](https://github.com/sickn33/agentic-awesome-skills/pull/3553)).

### Security and distribution

- Update Axios to 1.22.0 in the Node.js starter for `whatsapp-cloud-api` ([#3564](https://github.com/sickn33/agentic-awesome-skills/pull/3564)).
- Browse 3,946 skills by task and technology. Hosted Core can open 3,512 of them. The other 434 have catalog listings with links to their source.

### Contributors

- @m-yusufuysal ([#3562](https://github.com/sickn33/agentic-awesome-skills/pull/3562))
- @klingai-developer ([#3561](https://github.com/sickn33/agentic-awesome-skills/pull/3561))
- @chatjesus ([#3559](https://github.com/sickn33/agentic-awesome-skills/pull/3559))
- @harrywalkr ([#3558](https://github.com/sickn33/agentic-awesome-skills/pull/3558))
- @wladlenvk-crypto ([#3557](https://github.com/sickn33/agentic-awesome-skills/pull/3557))
- @bergvictor ([#3556](https://github.com/sickn33/agentic-awesome-skills/pull/3556))
- @chenzhiwei951 ([#3555](https://github.com/sickn33/agentic-awesome-skills/pull/3555))
- @Shomiko ([#3553](https://github.com/sickn33/agentic-awesome-skills/pull/3553))
- @rhinorescuejason-cpu ([#3552](https://github.com/sickn33/agentic-awesome-skills/pull/3552), [#3549](https://github.com/sickn33/agentic-awesome-skills/pull/3549))
- @r-sargento ([#3551](https://github.com/sickn33/agentic-awesome-skills/pull/3551))
- @KrypteraGP ([#3550](https://github.com/sickn33/agentic-awesome-skills/pull/3550))
- @odb-curator ([#3548](https://github.com/sickn33/agentic-awesome-skills/pull/3548))
- @turmyshevd ([#3547](https://github.com/sickn33/agentic-awesome-skills/pull/3547))
- @alexandrefreire ([#3546](https://github.com/sickn33/agentic-awesome-skills/pull/3546))
- @Ahmopasha ([#3545](https://github.com/sickn33/agentic-awesome-skills/pull/3545))
- @Hormold ([#3544](https://github.com/sickn33/agentic-awesome-skills/pull/3544))
- @GoodyGoodyGoody ([#3543](https://github.com/sickn33/agentic-awesome-skills/pull/3543))
- @samkostabi ([#3542](https://github.com/sickn33/agentic-awesome-skills/pull/3542))
- @nileshkr9919 ([#3541](https://github.com/sickn33/agentic-awesome-skills/pull/3541))
- @ben-windmill ([#3540](https://github.com/sickn33/agentic-awesome-skills/pull/3540))

## [23.2.0] - 2026-12-23 - "Twelve new skills and search by task and technology"

The catalog grows from 3,913 to 3,925 skills. Search by what you want to do, then narrow the results by the tool or language you use. For example, choose Animation and Blender to find motion guides, or choose Blender alone to explore every related task.

### New skills

- Render product photos from 3D models with `packshot`, lower background music during speech with `ffmpeg-bgm-auto-duck-loop` and transcribe a linked video with `suprsonic-watch-video` ([#3528](https://github.com/sickn33/agentic-awesome-skills/pull/3528), [#3509](https://github.com/sickn33/agentic-awesome-skills/pull/3509), [#3507](https://github.com/sickn33/agentic-awesome-skills/pull/3507)).
- Prepare a paperback with `kdp-latex-book-typesetting`, turn a client document into a branded page with `foliyo` and plan a game launch with `vibe-game-publishing` ([#3531](https://github.com/sickn33/agentic-awesome-skills/pull/3531), [#3525](https://github.com/sickn33/agentic-awesome-skills/pull/3525), [#3510](https://github.com/sickn33/agentic-awesome-skills/pull/3510)).
- Recover an approved background job after a lost reply with `approved-job-receipt`, inspect an Android debug build with `droidxray-debug` and review sign-in flows with `passkey-webauthn-implementation` ([#3522](https://github.com/sickn33/agentic-awesome-skills/pull/3522), [#3506](https://github.com/sickn33/agentic-awesome-skills/pull/3506), [#3534](https://github.com/sickn33/agentic-awesome-skills/pull/3534)).
- Compare model prices with `jarbird-cost-guard`, ground résumé claims in Git history with `git-evidence-cv` and examine clinical reasoning on synthetic examples with `ypipe-open-medical-reasoning` ([#3529](https://github.com/sickn33/agentic-awesome-skills/pull/3529), [#3533](https://github.com/sickn33/agentic-awesome-skills/pull/3533), [#3526](https://github.com/sickn33/agentic-awesome-skills/pull/3526)).

### Improvements

- Combine 82 task categories with 1,715 technology filters in the catalog, Core and the official Codex plugin. Each matching skill appears once. If Core can only list a skill, follow its [GitHub installation guide](https://github.com/sickn33/agentic-awesome-skills/blob/v23.2.0/docs/users/aas-core.md#when-core-lists-a-skill-but-cannot-open-it) to review the matching release ([#3535](https://github.com/sickn33/agentic-awesome-skills/pull/3535)).
- Read clearer skill and plugin summaries, prepare demos with TabRetake 0.7.4 and check a MartLLM price quote before approving a paid request ([#3508](https://github.com/sickn33/agentic-awesome-skills/pull/3508), [#3518](https://github.com/sickn33/agentic-awesome-skills/pull/3518), [#3520](https://github.com/sickn33/agentic-awesome-skills/pull/3520)).
- Find Tidy Byte Tools, LUT from reference and Technology Mapping in Additional Sources. The bf16.ai sponsor links now use the project referral URL ([#3524](https://github.com/sickn33/agentic-awesome-skills/pull/3524), [#3530](https://github.com/sickn33/agentic-awesome-skills/pull/3530), [#3537](https://github.com/sickn33/agentic-awesome-skills/pull/3537), [#3523](https://github.com/sickn33/agentic-awesome-skills/pull/3523)).

### Security and distribution

- Require explicit skill selection and consent before installation, file changes or data sharing. Isolated reviews now include the protected scanner policy ([#3532](https://github.com/sickn33/agentic-awesome-skills/pull/3532), [#3536](https://github.com/sickn33/agentic-awesome-skills/pull/3536)).
- Align the motion template and conversion examples on Remotion 4.0.551 and update the UI comparison tool to Playwright 1.65.2 ([#3511](https://github.com/sickn33/agentic-awesome-skills/pull/3511), [#3512](https://github.com/sickn33/agentic-awesome-skills/pull/3512), [#3513](https://github.com/sickn33/agentic-awesome-skills/pull/3513), [#3514](https://github.com/sickn33/agentic-awesome-skills/pull/3514), [#3515](https://github.com/sickn33/agentic-awesome-skills/pull/3515), [#3516](https://github.com/sickn33/agentic-awesome-skills/pull/3516), [#3517](https://github.com/sickn33/agentic-awesome-skills/pull/3517)).

### Contributors

- @AlphaMao1 ([#3537](https://github.com/sickn33/agentic-awesome-skills/pull/3537))
- @adharshgowda ([#3534](https://github.com/sickn33/agentic-awesome-skills/pull/3534))
- @mohammadowais3701 ([#3533](https://github.com/sickn33/agentic-awesome-skills/pull/3533))
- @xyou2425 ([#3531](https://github.com/sickn33/agentic-awesome-skills/pull/3531))
- @Yangl-dev ([#3530](https://github.com/sickn33/agentic-awesome-skills/pull/3530))
- @jarbird-router-ops ([#3529](https://github.com/sickn33/agentic-awesome-skills/pull/3529))
- @ayu2310 ([#3528](https://github.com/sickn33/agentic-awesome-skills/pull/3528))
- @schmichri ([#3526](https://github.com/sickn33/agentic-awesome-skills/pull/3526))
- @jooliperbush ([#3525](https://github.com/sickn33/agentic-awesome-skills/pull/3525))
- @tidybytetools ([#3524](https://github.com/sickn33/agentic-awesome-skills/pull/3524))
- @h-gunasekara ([#3522](https://github.com/sickn33/agentic-awesome-skills/pull/3522))
- @al-global-tech ([#3520](https://github.com/sickn33/agentic-awesome-skills/pull/3520))
- @gnawbit ([#3518](https://github.com/sickn33/agentic-awesome-skills/pull/3518))
- @Go1c ([#3510](https://github.com/sickn33/agentic-awesome-skills/pull/3510))
- @rhinorescuejason-cpu ([#3509](https://github.com/sickn33/agentic-awesome-skills/pull/3509))
- @founden-bot ([#3507](https://github.com/sickn33/agentic-awesome-skills/pull/3507))
- @XueHua-s ([#3506](https://github.com/sickn33/agentic-awesome-skills/pull/3506))

## [23.1.0] - 2026-12-22 - "Fourteen new skills and remote Core for editors"

The catalog grows from 3,899 to 3,913 skills. Turn a CSV into an SVG chart, polish a screen recording, or trace a blocked PostgreSQL session. Editors can now connect to the hosted Core MCP server.

### New skills

- Create charts and HTML reports with `pressplot`, zoom into screen recordings with `ffmpeg-screen-recording-zoom-polish`, and choose from 20 offline cards with `textured-gradients` ([#3469](https://github.com/sickn33/agentic-awesome-skills/pull/3469), [#3480](https://github.com/sickn33/agentic-awesome-skills/pull/3480), [#3477](https://github.com/sickn33/agentic-awesome-skills/pull/3477), [#3478](https://github.com/sickn33/agentic-awesome-skills/pull/3478)).
- Diagnose PostgreSQL incidents with `pg-incident`, audit CI with `siever-ci`, review agent configurations with `riglint`, check staged changes with `soloknuckle`, and investigate stale email waits offline with `humanless-wait-contract` ([#3479](https://github.com/sickn33/agentic-awesome-skills/pull/3479), [#3488](https://github.com/sickn33/agentic-awesome-skills/pull/3488), [#3485](https://github.com/sickn33/agentic-awesome-skills/pull/3485), [#3471](https://github.com/sickn33/agentic-awesome-skills/pull/3471), [#3496](https://github.com/sickn33/agentic-awesome-skills/pull/3496)).
- Research public sources with `agent-reach`, compare responses with `compare-ai-chats`, check dated claims with `outdated-advice-check`, and explore pay and jobs with `bebee-jobs-salaries` ([#3503](https://github.com/sickn33/agentic-awesome-skills/pull/3503), [#3502](https://github.com/sickn33/agentic-awesome-skills/pull/3502), [#3483](https://github.com/sickn33/agentic-awesome-skills/pull/3483), [#3476](https://github.com/sickn33/agentic-awesome-skills/pull/3476)).
- Adapt writing samples to a new audience with `portable-writing-profile` and organize project context with `didyouread` ([#3481](https://github.com/sickn33/agentic-awesome-skills/pull/3481), [#3500](https://github.com/sickn33/agentic-awesome-skills/pull/3500)).

### Improvements

- Connect editors to remote Core, find its official MCP listing, inspect workflow stacks and distinguish structural validation from catalog checks ([#3498](https://github.com/sickn33/agentic-awesome-skills/pull/3498), [#3497](https://github.com/sickn33/agentic-awesome-skills/pull/3497), [#3491](https://github.com/sickn33/agentic-awesome-skills/pull/3491), [#3489](https://github.com/sickn33/agentic-awesome-skills/pull/3489)).
- Supply the required use case in Glasser searches and discover four more community projects in Additional Sources ([#3484](https://github.com/sickn33/agentic-awesome-skills/pull/3484), [#3490](https://github.com/sickn33/agentic-awesome-skills/pull/3490), [#3495](https://github.com/sickn33/agentic-awesome-skills/pull/3495), [#3499](https://github.com/sickn33/agentic-awesome-skills/pull/3499), [#3501](https://github.com/sickn33/agentic-awesome-skills/pull/3501)).
- Document both GitHub Trending peaks, correct historical catalog totals, and audit release notes against merged changes ([#3467](https://github.com/sickn33/agentic-awesome-skills/pull/3467), [#3470](https://github.com/sickn33/agentic-awesome-skills/pull/3470), [#3473](https://github.com/sickn33/agentic-awesome-skills/pull/3473), [#3474](https://github.com/sickn33/agentic-awesome-skills/pull/3474), [#3475](https://github.com/sickn33/agentic-awesome-skills/pull/3475)).

### Security and distribution

- Check parsed URL hosts in paper research, document dataset licensing and clarify when external tools receive data ([#3472](https://github.com/sickn33/agentic-awesome-skills/pull/3472), [#3487](https://github.com/sickn33/agentic-awesome-skills/pull/3487)).

### Contributors

- @Panniantong ([#3503](https://github.com/sickn33/agentic-awesome-skills/pull/3503))
- @maaduukaar ([#3502](https://github.com/sickn33/agentic-awesome-skills/pull/3502))
- @AlphaMao1 ([#3501](https://github.com/sickn33/agentic-awesome-skills/pull/3501))
- @moneysuperai ([#3500](https://github.com/sickn33/agentic-awesome-skills/pull/3500))
- @wanikua ([#3499](https://github.com/sickn33/agentic-awesome-skills/pull/3499))
- @xnachiket ([#3496](https://github.com/sickn33/agentic-awesome-skills/pull/3496))
- @Veer376 ([#3495](https://github.com/sickn33/agentic-awesome-skills/pull/3495))
- @mrbizarro ([#3490](https://github.com/sickn33/agentic-awesome-skills/pull/3490))
- @LeonEvo1103 ([#3488](https://github.com/sickn33/agentic-awesome-skills/pull/3488))
- @tony-sha ([#3485](https://github.com/sickn33/agentic-awesome-skills/pull/3485), [#3469](https://github.com/sickn33/agentic-awesome-skills/pull/3469))
- @glasserai ([#3484](https://github.com/sickn33/agentic-awesome-skills/pull/3484))
- @adamsebti ([#3483](https://github.com/sickn33/agentic-awesome-skills/pull/3483))
- @HopLittleBunny ([#3481](https://github.com/sickn33/agentic-awesome-skills/pull/3481))
- @rhinorescuejason-cpu ([#3480](https://github.com/sickn33/agentic-awesome-skills/pull/3480))
- @a-lafon ([#3479](https://github.com/sickn33/agentic-awesome-skills/pull/3479))
- @jcamara-oink ([#3476](https://github.com/sickn33/agentic-awesome-skills/pull/3476))
- @z99wE ([#3471](https://github.com/sickn33/agentic-awesome-skills/pull/3471))

## [23.0.0] - 2026-12-21 - "Seventeen new skills, restored licensing and a sharper Core"

Seventeen new skills, a catalog-wide license restoration and a rebuilt Core and site experience bring the catalog from 3,882 to 3,899. The batch adds local video dubbing alignment, iOS build and test evidence, multi-cloud logging coverage, legal citation research for South and Southeast Asia, a paper and BibTeX research pipeline, browser and test-quality gates, hosted part lookups, assembly and projection-mapping recipes, and refreshes the draw.io toolkit to v1.2.2. Review also tightened the failure modes these skills document: irreversible infrastructure examples now require explicit approval, hosted services disclose egress, account and billing boundaries, and every bundled installer is pinned. Alongside the skills, 1,692 skill licenses and 356 guide licenses were restored, per-skill rights are now explicit, and Core gained faster guide loading, a search-outcome classifier and release-time catalog verification.

### New skills

- Align dubbed audio tracks and captions to a local video across languages with `local-video-multilang-dub-sync`, and turn replies into speech-ready prose with `smart-voice` ([#3434](https://github.com/sickn33/agentic-awesome-skills/pull/3434), [#3439](https://github.com/sickn33/agentic-awesome-skills/pull/3439)).
- Build 60fps motion snippets through a hosted motion-graphics MCP server with `claude-motion-mcp` ([#3450](https://github.com/sickn33/agentic-awesome-skills/pull/3450)).
- Search papers across arXiv, OpenAlex, Crossref, OpenReview and Europe PMC, audit citations and build BibTeX or RIS output with `paper-research` ([#3379](https://github.com/sickn33/agentic-awesome-skills/pull/3379)).
- Verify South and Southeast Asian statutory citations against primary sources with `sea-legal-citation-research` ([#3430](https://github.com/sickn33/agentic-awesome-skills/pull/3430)).
- Block agents from faking green tests with the diff-scoped `mocktrap` gate, and review a built page for AI-made tells with `stir-check` ([#3418](https://github.com/sickn33/agentic-awesome-skills/pull/3418), [#3335](https://github.com/sickn33/agentic-awesome-skills/pull/3335)).
- Triage pull requests and flaky CI runs after a PR is opened with `gh-prloop` ([#3458](https://github.com/sickn33/agentic-awesome-skills/pull/3458)).
- Audit off-by-default logging across AWS, Azure, GCP, Cloudflare, Kubernetes and application code with `defend-and-log` ([#3420](https://github.com/sickn33/agentic-awesome-skills/pull/3420)).
- Build and test Xcode projects against Simulators and collect screenshot evidence with `ios-build-and-test` ([#3428](https://github.com/sickn33/agentic-awesome-skills/pull/3428)).
- Drive a persistent hosted Chrome profile over MCP, REST or single-use CDP tickets with `staticbox` ([#3442](https://github.com/sickn33/agentic-awesome-skills/pull/3442)).
- Look up what used PC parts actually sell for from real eBay sold prices with `pc-parts-sold-prices`, and resolve purchased or standard CAD parts with `partspec` ([#3456](https://github.com/sickn33/agentic-awesome-skills/pull/3456), [#3423](https://github.com/sickn33/agentic-awesome-skills/pull/3423)).
- Plan flat-pack assembly tasks and print IKEA-style step manuals with `assembly-instructions` and `ikea-style-manual` ([#3429](https://github.com/sickn33/agentic-awesome-skills/pull/3429)).
- Project synchronized video onto physical objects with `mapshroom` ([#3453](https://github.com/sickn33/agentic-awesome-skills/pull/3453)).
- Turn a phone app into a script-free personal coaching loop with `anyapp-to-personalagents` ([#3445](https://github.com/sickn33/agentic-awesome-skills/pull/3445)).

### Improvements

- Refresh `drawio-diagrams` to upstream v1.2.2, adding the notation helpers, DDL import, export automation and preset support ([#3393](https://github.com/sickn33/agentic-awesome-skills/pull/3393)).
- Correct the `piloterr-mcp` per-call credit costs to the vendor's current 100/200/300 credits ([#3451](https://github.com/sickn33/agentic-awesome-skills/pull/3451)).
- List ReMynd MCP and orca-starter in the README Additional Sources section with their license, privacy and affiliation disclosures ([#3462](https://github.com/sickn33/agentic-awesome-skills/pull/3462), [#3443](https://github.com/sickn33/agentic-awesome-skills/pull/3443)).
- Overlap guide downloads and reject invalid tool inputs earlier in Core, so the first call of a session waits less ([#3422](https://github.com/sickn33/agentic-awesome-skills/pull/3422)).
- Classify successful Core searches by outcome, scope, query shape and transport in the existing daily counters, so hits, empty searches and discovery-only matches are separable without new storage or extra lookups ([#3464](https://github.com/sickn33/agentic-awesome-skills/pull/3464)).
- Refresh discovery data and verify the live catalog on every release, so the published discovery files match production instead of drifting ([#3457](https://github.com/sickn33/agentic-awesome-skills/pull/3457)).
- Rebuild the site and Core entry points: README introduction on the homepage, an AAS Core film and catalog research, Core-first navigation with agent logos that open installed clients, discovery links that reach the right Core, skill or pack action, and AAS Research citing the exact web catalog it read ([#3438](https://github.com/sickn33/agentic-awesome-skills/pull/3438), [#3440](https://github.com/sickn33/agentic-awesome-skills/pull/3440), [#3444](https://github.com/sickn33/agentic-awesome-skills/pull/3444), [#3448](https://github.com/sickn33/agentic-awesome-skills/pull/3448), [#3449](https://github.com/sickn33/agentic-awesome-skills/pull/3449), [#3452](https://github.com/sickn33/agentic-awesome-skills/pull/3452)).
- Distinguish Core and catalog search results and verify page titles on every build, align the Core privacy copy with remote storage and clarify the AAS comparisons ([#3461](https://github.com/sickn33/agentic-awesome-skills/pull/3461), [#3455](https://github.com/sickn33/agentic-awesome-skills/pull/3455)).
- Replace the README introduction with the Cinetic film, invite readers to AAS Discussions and feature Thordata in the sponsor sections ([#3432](https://github.com/sickn33/agentic-awesome-skills/pull/3432), [#3427](https://github.com/sickn33/agentic-awesome-skills/pull/3427), [#3446](https://github.com/sickn33/agentic-awesome-skills/pull/3446)).
- Explain the missing Ajv dependency in the Python schema checks instead of failing with an opaque error ([#3460](https://github.com/sickn33/agentic-awesome-skills/pull/3460)).

### Security and distribution

- Restore 1,692 skill license declarations and complete per-skill license metadata, recording unresolved rights explicitly instead of declaring a default license ([#3437](https://github.com/sickn33/agentic-awesome-skills/pull/3437), [#3441](https://github.com/sickn33/agentic-awesome-skills/pull/3441)).
- Recover 356 guide licenses and verify the remaining Core distribution limits ([#3447](https://github.com/sickn33/agentic-awesome-skills/pull/3447)).
- Restore the MCP setup documentation, guard the PyPI install guidance and clarify license and install metadata ([#3436](https://github.com/sickn33/agentic-awesome-skills/pull/3436)).
- Pin the `mocktrap` installer to a released tag, keep the reviewed-download path and record the upstream dual license; the skill no longer documents a mutable pipe-to-shell install.
- Require explicit approval before applying irreversible retention and object-lock settings in `defend-and-log`, fix the Kubernetes log filter that silently kept health-check noise, and replace an auto-installing `npx` call with an already-installed CLI.
- Disclose egress, account creation, trial-to-paid conversion and live-view link handling in the hosted-browser and hosted-MCP skills (`staticbox`, `claude-motion-mcp`, `pc-parts-sold-prices`), and correct risk labels where a skill writes local state or re-runs CI.
- Compare parsed URL hosts instead of substrings in the bundled `paper-research` scripts, so lookalike domains such as `arxiv.org.example` no longer match.

### Contributors

- Thanks to @uda-eth ([#3462](https://github.com/sickn33/agentic-awesome-skills/pull/3462)), @751836594 ([#3458](https://github.com/sickn33/agentic-awesome-skills/pull/3458)), @MariosTheof ([#3456](https://github.com/sickn33/agentic-awesome-skills/pull/3456)), @josselinlbe ([#3451](https://github.com/sickn33/agentic-awesome-skills/pull/3451)), @tengbot ([#3450](https://github.com/sickn33/agentic-awesome-skills/pull/3450)), @yuzhang-zhong ([#3445](https://github.com/sickn33/agentic-awesome-skills/pull/3445)), @Tains-Max ([#3443](https://github.com/sickn33/agentic-awesome-skills/pull/3443)), @NimoRotem ([#3442](https://github.com/sickn33/agentic-awesome-skills/pull/3442)).
- Thanks to @andrew-hanzhou-li ([#3439](https://github.com/sickn33/agentic-awesome-skills/pull/3439)), @rhinorescuejason-cpu ([#3434](https://github.com/sickn33/agentic-awesome-skills/pull/3434)), @ilhamfp ([#3430](https://github.com/sickn33/agentic-awesome-skills/pull/3430)), @nhazdun ([#3428](https://github.com/sickn33/agentic-awesome-skills/pull/3428)), @rrrrrremy ([#3423](https://github.com/sickn33/agentic-awesome-skills/pull/3423)), @vincvan ([#3420](https://github.com/sickn33/agentic-awesome-skills/pull/3420)), @realUdachnik ([#3418](https://github.com/sickn33/agentic-awesome-skills/pull/3418)).
- Thanks to @websanya ([#3393](https://github.com/sickn33/agentic-awesome-skills/pull/3393)), @justluan1 ([#3379](https://github.com/sickn33/agentic-awesome-skills/pull/3379)), @Wstudioma ([#3335](https://github.com/sickn33/agentic-awesome-skills/pull/3335)).

## [22.9.0] - 2026-12-20 - "Phone panes, launch audits and transcript pipelines"

Nine new skills bring the catalog from 3,873 to 3,882. Drive Rex and Lusor phone panes from the terminal, audit AI-built web apps before launch, turn product inspiration into a design spec, pull video transcripts through one paid API, gate a diff on a binary review verdict, check bridged token identities, search live airfares, package X-native video and build SVG desktop pets. The batch also syncs the Lusor phone skill to upstream v1.3.0 and fixes description-repair tooling for non-Latin scripts.

### New skills

- Open, reuse, focus, screenshot and close Rex phone panes from the terminal with `rexphone` ([#3388](https://github.com/sickn33/agentic-awesome-skills/pull/3388)).
- Audit AI-built Next.js, Vite, React and Supabase repositories before launch with `vibecode-launch-audit`, and gate a pull request on a binary APPROVE/REQUEST_CHANGES verdict with `code-review-gate` ([#3400](https://github.com/sickn33/agentic-awesome-skills/pull/3400), [#3401](https://github.com/sickn33/agentic-awesome-skills/pull/3401)).
- Turn a product description and reference shots into `DESIGN.web.md` or `DESIGN.mobile.md` with `inspo-to-design` ([#3399](https://github.com/sickn33/agentic-awesome-skills/pull/3399)).
- Fetch YouTube, TikTok and Instagram transcripts, search videos and batch-process a channel with `transcriptfetch` ([#3395](https://github.com/sickn33/agentic-awesome-skills/pull/3395)).
- Check each side of a proposed bridge against a token catalog with `bridge-asset-identity` ([#3402](https://github.com/sickn33/agentic-awesome-skills/pull/3402)).
- Search live airfares, 31-day cheapest-date calendars and airline booking links with `ignav-flight-search` ([#3406](https://github.com/sickn33/agentic-awesome-skills/pull/3406)).
- Package vertical clips as X-native MP4 with `x-phoenix-native-video-packager`, and create, rig and spawn SVG desktop mascots through the DIYPets MCP server with `diypets-creator` ([#3407](https://github.com/sickn33/agentic-awesome-skills/pull/3407), [#3408](https://github.com/sickn33/agentic-awesome-skills/pull/3408)).

### Improvements

- Sync `lusor-phone` to upstream v1.3.0, adding connection checks, search, fill and direct actions plus the 19/26 tool split ([#3389](https://github.com/sickn33/agentic-awesome-skills/pull/3389)).
- Count unspaced CJK characters when regenerating usage summaries, and keep non-Latin words when matching descriptions ([#3410](https://github.com/sickn33/agentic-awesome-skills/pull/3410)).
- Link directly to catalog and plugin options from the user guides and to recommended skills from catalog instructions ([#3411](https://github.com/sickn33/agentic-awesome-skills/pull/3411), [#3413](https://github.com/sickn33/agentic-awesome-skills/pull/3413)).
- Show global and Python GitHub Trending peaks side by side and refresh linked community badges at release time ([#3404](https://github.com/sickn33/agentic-awesome-skills/pull/3404), [#3405](https://github.com/sickn33/agentic-awesome-skills/pull/3405)).

### Security and distribution

- Bump `lucide-react` to 1.83.0 in the bundled `cinetic` kit; generated mirrors and lockfile replicas refresh with the release snapshot.
- Remove unverified vendor pricing tiers and tracking links from the new skills, pin every external `source` and `license_source` to a commit, and restate launch-audit, transcript and flight-search risk as `critical` where they execute third-party code, spend credits or send URLs to a vendor.

### Contributors

- Thanks to @jethlo, @Transcript-Fetch-Admin, @Prince-1652, @stqnbapxao-source, @MrBlackTongue, @bitpont, @gusgordon, @rhinorescuejason-cpu, @smresponsibilities and @lumen482 for this batch.

## [22.8.0] - 2026-12-19 - "Security audits, media pipelines and editorial workflows"

Fifteen new skills bring the catalog from 3,858 to 3,873. Audit agent skills and MCP servers before adoption, generate and render media through hosted MCP services, design editorial academic decks, and review supplier, SKU, calendar and queue evidence without changing anything. The batch also hardens the Romanian supplier due-diligence correction and removes unverified vendor pricing from a visibility-check skill.

### New skills

- Audit a third-party skill or `mcp.json` before adoption with `agent-skill-guard`, and vet a discovered MCP server's tools, pins, egress and evidence with `mcp-security-evidence-audit` ([#3362](https://github.com/sickn33/agentic-awesome-skills/pull/3362), [#3383](https://github.com/sickn33/agentic-awesome-skills/pull/3383)).
- Build React interfaces from the Magic UI registry with `magic-ui`, and design editorial academic decks with `editorial-academic-slides` ([#3364](https://github.com/sickn33/agentic-awesome-skills/pull/3364), [#3386](https://github.com/sickn33/agentic-awesome-skills/pull/3386)).
- Generate videos, 2K/4K images and music through the aiboom.ai remote MCP server with `aiboom-ai-studio`, render Blender Cycles scenes on a remote GPU with `blenderapi-cycles-render`, and package vertical clips for Instagram Reels with `instagram-reels-45-loop-packaging` ([#3357](https://github.com/sickn33/agentic-awesome-skills/pull/3357), [#3358](https://github.com/sickn33/agentic-awesome-skills/pull/3358), [#3384](https://github.com/sickn33/agentic-awesome-skills/pull/3384)).
- Operate Leaflow cloud workloads with `leaflow`, covering containers, managed databases, Fleet, Kubernetes and sandboxes ([#3382](https://github.com/sickn33/agentic-awesome-skills/pull/3382)).
- Review a Shuffle posting calendar read-only with `shuffle-social-calendar`, and inspect a live Pitstop queue without advancing a session with `pitstop-queue-review` ([#3343](https://github.com/sickn33/agentic-awesome-skills/pull/3343), [#3359](https://github.com/sickn33/agentic-awesome-skills/pull/3359)).
- Enrich professional B2B contacts with verified work emails using `peoplesearch-b2b-enrichment`, and audit AI search visibility for ChatGPT and Google AI Overviews with `ai-search-visibility-check` ([#3378](https://github.com/sickn33/agentic-awesome-skills/pull/3378), [#3381](https://github.com/sickn33/agentic-awesome-skills/pull/3381)).
- Check product listing claims against the exact SKU, offer and packing list with `sku-claim-review`, enter bots in the battle.training arena with `battle-training-compete`, and look up deterministic Ziwei Doushu charts and Yangzhai hexagrams with `tianji-ziwei` ([#3377](https://github.com/sickn33/agentic-awesome-skills/pull/3377), [#3346](https://github.com/sickn33/agentic-awesome-skills/pull/3346), [#3344](https://github.com/sickn33/agentic-awesome-skills/pull/3344)).

### Improvements

- Fix unreachable HIGH verdicts and minimize invoice fields sent to Apify in `romania-supplier-due-diligence` ([#3375](https://github.com/sickn33/agentic-awesome-skills/pull/3375)).
- Add a source-library link to the `visual-diff-gate-lite` footer and list Firmkit among the README Additional Sources ([#3345](https://github.com/sickn33/agentic-awesome-skills/pull/3345), [#3351](https://github.com/sickn33/agentic-awesome-skills/pull/3351)).
- Refine Core searches, reuse earlier results and read several verified guides at once while the agent chooses which skills to use ([#3373](https://github.com/sickn33/agentic-awesome-skills/pull/3373), [#3380](https://github.com/sickn33/agentic-awesome-skills/pull/3380), [#3385](https://github.com/sickn33/agentic-awesome-skills/pull/3385)).
- Index hosted searches and load only the topic rows and catalog records a query needs ([#3353](https://github.com/sickn33/agentic-awesome-skills/pull/3353), [#3360](https://github.com/sickn33/agentic-awesome-skills/pull/3360), [#3361](https://github.com/sickn33/agentic-awesome-skills/pull/3361), [#3365](https://github.com/sickn33/agentic-awesome-skills/pull/3365)).
- Support stateless MCP requests and reuse verified content across Core reads ([#3350](https://github.com/sickn33/agentic-awesome-skills/pull/3350)).
- Feature AAS Core and plugin setup under “Start here” and fit the Core card and subtitle to their display limits ([#3367](https://github.com/sickn33/agentic-awesome-skills/pull/3367), [#3368](https://github.com/sickn33/agentic-awesome-skills/pull/3368), [#3369](https://github.com/sickn33/agentic-awesome-skills/pull/3369)).
- Show skills.sh installs beside GitHub CLI in a single row of README badges that adapts to light and dark themes ([#3370](https://github.com/sickn33/agentic-awesome-skills/pull/3370), [#3371](https://github.com/sickn33/agentic-awesome-skills/pull/3371)).

### Security and distribution

- Apply maintainer repairs while consolidating the batch: pin upstream license references, make install and checksum steps portable, remove unverified vendor pricing and a paid-connector advertorial, correct PeopleSearch credit costs, and restore the Magic UI workflow structure ([#3344](https://github.com/sickn33/agentic-awesome-skills/pull/3344), [#3362](https://github.com/sickn33/agentic-awesome-skills/pull/3362), [#3364](https://github.com/sickn33/agentic-awesome-skills/pull/3364), [#3378](https://github.com/sickn33/agentic-awesome-skills/pull/3378), [#3381](https://github.com/sickn33/agentic-awesome-skills/pull/3381), [#3382](https://github.com/sickn33/agentic-awesome-skills/pull/3382), [#3383](https://github.com/sickn33/agentic-awesome-skills/pull/3383)).
- Record Core review decisions for all 15 new skills, resolving every pending Core review ahead of `v22.8.0`.
- Reduce database writes for Core rate limits, shrink stored sessions and keep discovery calls from using the allowance for new sessions and selections ([#3348](https://github.com/sickn33/agentic-awesome-skills/pull/3348), [#3354](https://github.com/sickn33/agentic-awesome-skills/pull/3354), [#3363](https://github.com/sickn33/agentic-awesome-skills/pull/3363)).
- Verify the deployed Core Worker bundle before skipping a deployment ([#3349](https://github.com/sickn33/agentic-awesome-skills/pull/3349)).
- Track imported skills in a register and run read-only checks of their upstream sources on Sunday mornings, Rome time ([#3366](https://github.com/sickn33/agentic-awesome-skills/pull/3366), [#3374](https://github.com/sickn33/agentic-awesome-skills/pull/3374), [#3372](https://github.com/sickn33/agentic-awesome-skills/pull/3372), [#3376](https://github.com/sickn33/agentic-awesome-skills/pull/3376)).
- Sample production site performance with Vercel Speed Insights ([#3391](https://github.com/sickn33/agentic-awesome-skills/pull/3391)).

### Contributors

- Thanks to @FrancoStino ([#3343](https://github.com/sickn33/agentic-awesome-skills/pull/3343)), @xuejinwei97 ([#3344](https://github.com/sickn33/agentic-awesome-skills/pull/3344)), @barcand ([#3345](https://github.com/sickn33/agentic-awesome-skills/pull/3345)), @xyou2425 ([#3346](https://github.com/sickn33/agentic-awesome-skills/pull/3346)), @janwilmake ([#3351](https://github.com/sickn33/agentic-awesome-skills/pull/3351)), @tenlyra-ai ([#3357](https://github.com/sickn33/agentic-awesome-skills/pull/3357)), @zealous1 ([#3358](https://github.com/sickn33/agentic-awesome-skills/pull/3358)), @jackpas23 ([#3359](https://github.com/sickn33/agentic-awesome-skills/pull/3359)), @bgdnkor ([#3362](https://github.com/sickn33/agentic-awesome-skills/pull/3362)), @dillionverma ([#3364](https://github.com/sickn33/agentic-awesome-skills/pull/3364)), @nocturntools ([#3375](https://github.com/sickn33/agentic-awesome-skills/pull/3375)), @shizhen-yi ([#3377](https://github.com/sickn33/agentic-awesome-skills/pull/3377)), @cooleryu ([#3381](https://github.com/sickn33/agentic-awesome-skills/pull/3381)), @iVampireSP ([#3382](https://github.com/sickn33/agentic-awesome-skills/pull/3382)), @aoodiakdiro0001-ops ([#3383](https://github.com/sickn33/agentic-awesome-skills/pull/3383)), @rhinorescuejason-cpu ([#3384](https://github.com/sickn33/agentic-awesome-skills/pull/3384)) and @flowingchar ([#3386](https://github.com/sickn33/agentic-awesome-skills/pull/3386)).

## [22.7.0] - 2026-12-18 - "Media, SQL safety, logistics and supplier checks"

Thirteen new skills bring the catalog from 3,845 to 3,858. Audit YouTube Shorts openings locally, coordinate video ad and multimodal media workflows, schedule social posts with Postcapy, run Docker Compose migration preflights, check agent-written SQL for fan-out risk, hand off mobile coding sessions, estimate 3D cartonization and EU PPWR empty space, query public web sources and scraping APIs, run Romanian supplier due diligence, and set up remote desktop access with explicit consent safeguards.

### New skills

- Discover the best public source before running a web search with `mare-liberum` ([#3316](https://github.com/sickn33/agentic-awesome-skills/pull/3316)).
- Generate video ads locally or over hosted services with `openclips-video-ads`, and audit YouTube Shorts first frames and opening quality locally with FFmpeg using `youtube-shorts-originality-firstframe-audit` ([#3319](https://github.com/sickn33/agentic-awesome-skills/pull/3319), [#3327](https://github.com/sickn33/agentic-awesome-skills/pull/3327)).
- Plan social calendars and publish posts with explicit approval using `postcapy` ([#3320](https://github.com/sickn33/agentic-awesome-skills/pull/3320)).
- Check Docker Compose migrations offline before cutover with `compose-migration-preflight`, and hand off coding sessions to mobile with `redock-mobile-workflow` ([#3326](https://github.com/sickn33/agentic-awesome-skills/pull/3326), [#3331](https://github.com/sickn33/agentic-awesome-skills/pull/3331)).
- Estimate 3D cartonization, DIM weight and preliminary EU PPWR Article 24(1) empty-space ratios with `packopt` ([#3324](https://github.com/sickn33/agentic-awesome-skills/pull/3324)).
- Generate multimodal media via GenMagic (`genmagic-media`), check agent-written SQL before execution (`joinguard`), prepare demo-first local business outreach (`local-business-demo-pitch`), set up macOS/Windows remote control (`aglit`), call the ScrapingRabbit public web data API (`scrapingrabbit`), and screen Romanian suppliers by CUI (`romania-supplier-due-diligence`) ([#3318](https://github.com/sickn33/agentic-awesome-skills/pull/3318), [#3322](https://github.com/sickn33/agentic-awesome-skills/pull/3322), [#3321](https://github.com/sickn33/agentic-awesome-skills/pull/3321), [#3325](https://github.com/sickn33/agentic-awesome-skills/pull/3325), [#3329](https://github.com/sickn33/agentic-awesome-skills/pull/3329), [#3337](https://github.com/sickn33/agentic-awesome-skills/pull/3337)); their Core reviews keep them discovery-only.

### Improvements

- Clarify precedence for `draft` issue gates, missing acceptance criteria and full-round counting in `acceptance-orchestrator` ([#3338](https://github.com/sickn33/agentic-awesome-skills/issues/3338)).
- Add Egbe [Marketing skills for founders](https://github.com/egbe-ai/marketing-skills) and [Spanne](https://github.com/kingsleyonoh/spanne-mcp) to Additional Sources in `README.md` ([#3330](https://github.com/sickn33/agentic-awesome-skills/pull/3330), [#3340](https://github.com/sickn33/agentic-awesome-skills/pull/3340)).
- Add the AAS research guide, citation details and paper submission form ([#3332](https://github.com/sickn33/agentic-awesome-skills/pull/3332)), and acknowledge Leaflow support for cross-model skill evaluations ([#3333](https://github.com/sickn33/agentic-awesome-skills/pull/3333), [#3334](https://github.com/sickn33/agentic-awesome-skills/pull/3334), [#3336](https://github.com/sickn33/agentic-awesome-skills/pull/3336)).
- Align maintainer reference docs with `maintenance:cycle close-consolidated` and `npm run release:finalize` ([#3339](https://github.com/sickn33/agentic-awesome-skills/issues/3339)).

### Security and distribution

- Record Core review decisions for all 13 new skills and 2 updated skills (`acceptance-orchestrator`, `antigravity-maintainer-batch-release`), resolving all pending Core reviews ahead of `v22.7.0`.
- Apply maintainer safety, consent, URL-boundary and pinned upstream MIT license repairs across the consolidated skill batch, and confirm zero known vulnerabilities across all 11 canonical npm lockfiles.
- Retry transient GitHub Pages errors during full release verification ([#3317](https://github.com/sickn33/agentic-awesome-skills/pull/3317)).

### Contributors

- Thanks to @daoudandiaye98-alt ([#3316](https://github.com/sickn33/agentic-awesome-skills/pull/3316)), @founden-bot ([#3318](https://github.com/sickn33/agentic-awesome-skills/pull/3318)), @danpetkovic ([#3319](https://github.com/sickn33/agentic-awesome-skills/pull/3319)), @esyx0 ([#3320](https://github.com/sickn33/agentic-awesome-skills/pull/3320)), @yahyaghourab ([#3321](https://github.com/sickn33/agentic-awesome-skills/pull/3321)), @alphaleapjasper ([#3322](https://github.com/sickn33/agentic-awesome-skills/pull/3322)), @bittee ([#3324](https://github.com/sickn33/agentic-awesome-skills/pull/3324)), @allenywang ([#3325](https://github.com/sickn33/agentic-awesome-skills/pull/3325)), @motsell ([#3326](https://github.com/sickn33/agentic-awesome-skills/pull/3326)), @rhinorescuejason-cpu ([#3327](https://github.com/sickn33/agentic-awesome-skills/pull/3327)), @pushkarsingh32 ([#3329](https://github.com/sickn33/agentic-awesome-skills/pull/3329)), @ipospelov ([#3330](https://github.com/sickn33/agentic-awesome-skills/pull/3330)), @ZhangShangyu ([#3331](https://github.com/sickn33/agentic-awesome-skills/pull/3331)), @nocturntools ([#3337](https://github.com/sickn33/agentic-awesome-skills/pull/3337)), @kingsleyonoh ([#3340](https://github.com/sickn33/agentic-awesome-skills/pull/3340)), and @aryatafvizi for reporting [#3338](https://github.com/sickn33/agentic-awesome-skills/issues/3338) and [#3339](https://github.com/sickn33/agentic-awesome-skills/issues/3339).

## [22.6.0] - 2026-12-17 - "3D, media generation and automation checks"

Twenty-two new skills bring the catalog from 3,823 to 3,845. Produce Blender scenes and medical animations, generate video and 4K images, drive a real signed-in Chrome browser, transcribe podcasts into local bilingual notes, audit cloud and Shopify deadlines, measure delivery with DORA metrics, and harden the skills manager against symlinks and duplicate disabled copies.

### New skills

- Coordinate Blender modeling, rigging, rendering and export with `blender-supreme`, and create educational anatomy animations with `blender-medical-animation` ([#3276](https://github.com/sickn33/agentic-awesome-skills/pull/3276), [#3292](https://github.com/sickn33/agentic-awesome-skills/pull/3292)).
- Apply banknote-style engraving to photos with `dollar-bill-texture-shader-figma` and draw dimension-driven isometric assemblies with `isometric-technical-svg` ([#3276](https://github.com/sickn33/agentic-awesome-skills/pull/3276), [#3288](https://github.com/sickn33/agentic-awesome-skills/pull/3288)).
- Preview Gemini requests, analyze files and inspect agent runs with `gemini-api-cli`, and build interactive worlds with `genie-4-live-world` ([#3290](https://github.com/sickn33/agentic-awesome-skills/pull/3290)).
- Delegate read-only recon and review to Gemini Web with `gemlatch-delegate`, lease phones, simulators and desktops over MCP with `testmu-embody`, and publish social posts with approval using `rizamo-social-publishing` ([#3282](https://github.com/sickn33/agentic-awesome-skills/pull/3282), [#3283](https://github.com/sickn33/agentic-awesome-skills/pull/3283), [#3284](https://github.com/sickn33/agentic-awesome-skills/pull/3284)).
- Estimate AWS RDS PostgreSQL Extended Support costs with `rds-pg14-audit`, audit Shopify January 2027 app deadlines with `shopify-jan1-audit`, generate voiced AI videos and 4K images with `scenepond-media`, and run adaptive small-object detection with `yolf` ([#3286](https://github.com/sickn33/agentic-awesome-skills/pull/3286), [#3287](https://github.com/sickn33/agentic-awesome-skills/pull/3287), [#3275](https://github.com/sickn33/agentic-awesome-skills/pull/3275), [#3285](https://github.com/sickn33/agentic-awesome-skills/pull/3285)).
- Drive a real signed-in Chrome browser, desktop shells and local files over MCP with `computer-use-mini` ([#3297](https://github.com/sickn33/agentic-awesome-skills/pull/3297)); its Core review keeps it discovery-only.
- Animate a still frame into video with `magic-hour-image-to-video`, audit Australian privacy and ATO rules with `au-privacy-adm-compliance`, and run offline and live SEO checks with `parrotrank` ([#3291](https://github.com/sickn33/agentic-awesome-skills/pull/3291), [#3298](https://github.com/sickn33/agentic-awesome-skills/pull/3298), [#3306](https://github.com/sickn33/agentic-awesome-skills/pull/3306)).
- Transcribe podcasts locally with `podcast-local-notes` and synthesize structured notes with translations into `en`, `zh`, `ja`, `ko`, `es`, `fr`, `de` or `pt`, or `none` for untranslated monolingual output ([#3302](https://github.com/sickn33/agentic-awesome-skills/pull/3302)).
- Supervise macOS and Windows desktops with `oceandive`, offering zero-key Antigravity/DSH or Gemini Live voice and screen control, Guide annotations and a local Safety Gate ([#3301](https://github.com/sickn33/agentic-awesome-skills/pull/3301)).
- Carry a bounded, secret-free `HANDOFF.md` across model or session switches with `model-handoff` ([#3304](https://github.com/sickn33/agentic-awesome-skills/pull/3304)).
- Compute five DORA delivery metrics from git history and real deploy records with `dora-metrics`, rating four metrics using bands derived from DORA 2024 levels, leaving rework rate unrated, and explaining change failures ([#3277](https://github.com/sickn33/agentic-awesome-skills/pull/3277)).
- Verify visual claims against real reference captures across eight defect classes with `visual-diff-gate-lite`, returning MATCH, DEFECT or UNVERIFIED ([#3303](https://github.com/sickn33/agentic-awesome-skills/pull/3303)).

### Improvements

- Refresh the README introduction, pack counts, compatible tools, setup guides and Codex discovery guidance, and improve discovery of the AAS Core plugin for Codex and ChatGPT ([#3278](https://github.com/sickn33/agentic-awesome-skills/pull/3278), [#3280](https://github.com/sickn33/agentic-awesome-skills/pull/3280), [#3281](https://github.com/sickn33/agentic-awesome-skills/pull/3281), [#3289](https://github.com/sickn33/agentic-awesome-skills/pull/3289)).
- Group project supporters and add the Neon sponsorship with links to Neon skills, and acknowledge bf16.ai inference support in the README and website ([#3279](https://github.com/sickn33/agentic-awesome-skills/pull/3279), [#3305](https://github.com/sickn33/agentic-awesome-skills/pull/3305), [#3312](https://github.com/sickn33/agentic-awesome-skills/pull/3312)).
- Parse Markdown topic headings correctly across nested and mismatched code fences.

### Security and distribution

- Resolve the repository skills path correctly and reject symlinked skill roots, non-directory toggle sources and duplicate or broken disabled copies in the skills manager.
- Escape NUL bytes in skill examples and reject them in skill text scans ([#3308](https://github.com/sickn33/agentic-awesome-skills/pull/3308)).
- Record individual Core review decisions for twenty-five skills (eight on main plus seventeen for this batch).
- Allow the generated `skill-content.v1.ndjson` offline corpus up to 64 MiB by default while ordinary files retain the 32 MiB limit.
- Pin lucide-react 1.80.0 and simple-icons 16.38.1 in the Cinetic kit ([#3299](https://github.com/sickn33/agentic-awesome-skills/pull/3299), [#3300](https://github.com/sickn33/agentic-awesome-skills/pull/3300)).

### Contributors

- @Zoybzo ([#3282](https://github.com/sickn33/agentic-awesome-skills/pull/3282))
- @SparshKesari ([#3283](https://github.com/sickn33/agentic-awesome-skills/pull/3283))
- @Agrafador ([#3284](https://github.com/sickn33/agentic-awesome-skills/pull/3284))
- @stephanet88 ([#3286](https://github.com/sickn33/agentic-awesome-skills/pull/3286), [#3287](https://github.com/sickn33/agentic-awesome-skills/pull/3287))
- @lingozhi ([#3275](https://github.com/sickn33/agentic-awesome-skills/pull/3275))
- @auraflaa ([#3285](https://github.com/sickn33/agentic-awesome-skills/pull/3285))
- @sickn33 ([#3276](https://github.com/sickn33/agentic-awesome-skills/pull/3276), [#3288](https://github.com/sickn33/agentic-awesome-skills/pull/3288), [#3290](https://github.com/sickn33/agentic-awesome-skills/pull/3290), [#3292](https://github.com/sickn33/agentic-awesome-skills/pull/3292))
- @joenayer ([#3297](https://github.com/sickn33/agentic-awesome-skills/pull/3297))
- @runshouse ([#3291](https://github.com/sickn33/agentic-awesome-skills/pull/3291))
- @jeremy665 ([#3298](https://github.com/sickn33/agentic-awesome-skills/pull/3298))
- @coduy96 ([#3306](https://github.com/sickn33/agentic-awesome-skills/pull/3306))
- @JinghaoZhao ([#3302](https://github.com/sickn33/agentic-awesome-skills/pull/3302))
- @Kirakila7 ([#3301](https://github.com/sickn33/agentic-awesome-skills/pull/3301))
- @runrelay ([#3304](https://github.com/sickn33/agentic-awesome-skills/pull/3304))
- @abhishekpathakk ([#3277](https://github.com/sickn33/agentic-awesome-skills/pull/3277))
- @barcand ([#3303](https://github.com/sickn33/agentic-awesome-skills/pull/3303))

## [22.5.0] - 2026-12-16 - "Video editing, data checks and browser testing"

Thirteen new skills bring the catalog from 3,810 to 3,823. Turn a two-person podcast into a vertical clip, find regressions hidden by evaluation averages or test a booking calendar when clocks turn back.

### New skills

- Prepare long recordings with astra-video-rough-cut-budget-guard, reframe interviews with podcast-splitscreen-916-reframe and check estimated costs before generating media with runware-media.
- Edit local documents with nidooffice, infer rules from paired spreadsheets with difftorule and check Arabic citations with takhrij.
- Audit social previews with og-social-card-audit, distinguish repeated hours with browser-dst-fold-check and compare saved evaluation runs with inspect-ai-regression-check.
- Assess project progress with receipts, keep acceptance criteria across review sessions with light-rsi, query public data with agentapigate-web-data-mcp and check historical data coverage with parlayapi-archive-coverage.

### Improvements

- Explain LintLang retry findings without sharing the original input. Stage a local copy from the selected release when GitHub CLI discovery fails.
- Core guides first reads and retries and makes 279 additional reviewed bundles available ([#3261](https://github.com/sickn33/agentic-awesome-skills/pull/3261)).
- The Ejentum guide pins the MCP package, asks users to review it before execution and treats remote suggestions as untrusted data ([#3271](https://github.com/sickn33/agentic-awesome-skills/issues/3271)).

### Security and distribution

- Release validation checks that every catalog skill has a current Core decision ([#3267](https://github.com/sickn33/agentic-awesome-skills/pull/3267)).
- Patch semver in Core, the catalog app and four bundled projects. Keep the Remotion dependencies in the rendering kits and migration fixtures on the same patch version.
- Check remote PR branches against the verified maintenance cycle before and after cleanup, including bot branches and superseded submissions ([#3228](https://github.com/sickn33/agentic-awesome-skills/pull/3228)).

### Contributors

- @liuxiaopai-ai ([#3270](https://github.com/sickn33/agentic-awesome-skills/pull/3270))
- @codercor ([#3269](https://github.com/sickn33/agentic-awesome-skills/pull/3269))
- @codercor ([#3268](https://github.com/sickn33/agentic-awesome-skills/pull/3268))
- @yushui2022 ([#3264](https://github.com/sickn33/agentic-awesome-skills/pull/3264))
- @roli-lpci ([#3231](https://github.com/sickn33/agentic-awesome-skills/pull/3231))
- @roli-lpci ([#3229](https://github.com/sickn33/agentic-awesome-skills/pull/3229))
- @rhinorescuejason-cpu ([#3227](https://github.com/sickn33/agentic-awesome-skills/pull/3227))
- @Undertone0809 ([#3225](https://github.com/sickn33/agentic-awesome-skills/pull/3225))
- @vadim-runware ([#3224](https://github.com/sickn33/agentic-awesome-skills/pull/3224))
- @stevedat ([#3223](https://github.com/sickn33/agentic-awesome-skills/pull/3223))
- @rhinorescuejason-cpu ([#3222](https://github.com/sickn33/agentic-awesome-skills/pull/3222))
- @roli-lpci ([#3220](https://github.com/sickn33/agentic-awesome-skills/pull/3220))
- Thanks to the contributors above for the [integrated catalog changes](https://github.com/sickn33/agentic-awesome-skills/pull/3272).
- @JacobiusMakes ([#3221](https://github.com/sickn33/agentic-awesome-skills/pull/3221))
- @ztxtech ([#3230](https://github.com/sickn33/agentic-awesome-skills/pull/3230))
- @agentapigate-dev ([#3232](https://github.com/sickn33/agentic-awesome-skills/pull/3232))
- @ARYAN007H ([#3234](https://github.com/sickn33/agentic-awesome-skills/pull/3234))

## [22.4.0] - 2026-12-14 - "Animation, video and research workflows"

The catalog grows from 3,778 to 3,810 skills with 32 additions. New guides cover animation timing, local video clipping, cited Wikipedia searches and document extraction.

### New skills

- Review interactive React interfaces, canvas transforms and video exports with AffectUI, Motion, Konva, gifenc and eight focused Remotion guides. The animation collection includes 18 new skills ([#3204](https://github.com/sickn33/agentic-awesome-skills/pull/3204)).
- Extract documents with ReadAnyDoc, plan clips in OpenShorts, track backlinks, query WikiVectors, run authorized TinyFish sessions and verify agent handoffs ([#3205](https://github.com/sickn33/agentic-awesome-skills/pull/3205)).
- Search Moroccan procurement notices, compare bare-metal offers with Infracircle, check fund holding periods against supplied terms, plan parallel workstreams, build SlideMuse decks and review btai workflows ([#3212](https://github.com/sickn33/agentic-awesome-skills/pull/3212)).
- Explore decisions with Council's 18 profiles and turn stretch goals into measurable prompts with Dan McAteer's be-delusional ([#3167](https://github.com/sickn33/agentic-awesome-skills/pull/3167), [#3157](https://github.com/sickn33/agentic-awesome-skills/pull/3157)).

### Improvements

- LintLang checks conflicts across named files. YIR Media accepts successful jobs with a null error. Infracircle covers current hosting offers. Datacircle now reads local historical snapshots only.
- Align Remotion packages at 4.0.546 in the Cinetic kit, motion template and three conversion fixtures. Keep StageShow’s optional Portless dependency pinned at 0.18.1. Improve validation and clean up temporary previews after preflight ([#3166](https://github.com/sickn33/agentic-awesome-skills/pull/3166), [#3171](https://github.com/sickn33/agentic-awesome-skills/pull/3171)).
- Watch the Blender-produced introduction to AAS and AAS Core in the README ([#3170](https://github.com/sickn33/agentic-awesome-skills/pull/3170)).

### Security and distribution

- Check for obsolete worktrees and branches after every maintenance cycle ([#3155](https://github.com/sickn33/agentic-awesome-skills/pull/3155)).

### Contributors

- Thanks to @mwbidwell ([#3195](https://github.com/sickn33/agentic-awesome-skills/pull/3195)), @romainsimon ([#3194](https://github.com/sickn33/agentic-awesome-skills/pull/3194)), @armanberkcan ([#3187](https://github.com/sickn33/agentic-awesome-skills/pull/3187)), @KeithZhai ([#3182](https://github.com/sickn33/agentic-awesome-skills/pull/3182)), @rhinorescuejason-cpu ([#3161](https://github.com/sickn33/agentic-awesome-skills/pull/3161)), @arpitpatel25 ([#3160](https://github.com/sickn33/agentic-awesome-skills/pull/3160)), @roli-lpci ([#3159](https://github.com/sickn33/agentic-awesome-skills/pull/3159)) for the contributions merged in [#3205](https://github.com/sickn33/agentic-awesome-skills/pull/3205).
- Thanks to @helloo1568 ([#3172](https://github.com/sickn33/agentic-awesome-skills/pull/3172)), @pluginmd ([#3169](https://github.com/sickn33/agentic-awesome-skills/pull/3169)), @LittleChenLiya ([#3168](https://github.com/sickn33/agentic-awesome-skills/pull/3168)), @waynehamadi ([#3165](https://github.com/sickn33/agentic-awesome-skills/pull/3165)), @Bernardtai ([#3164](https://github.com/sickn33/agentic-awesome-skills/pull/3164)), @GargantuaX ([#3163](https://github.com/sickn33/agentic-awesome-skills/pull/3163)), @KayaanT ([#3158](https://github.com/sickn33/agentic-awesome-skills/pull/3158)), @Undertone0809 ([#3156](https://github.com/sickn33/agentic-awesome-skills/pull/3156)), @cp3hxc ([#3154](https://github.com/sickn33/agentic-awesome-skills/pull/3154)), @walidboulanouar ([#3151](https://github.com/sickn33/agentic-awesome-skills/pull/3151)) for the source updates and references adapted in this release.

## [22.3.0] - 2026-12-13 - "Game development, animation and reliable automation"

The catalog grows from 3,475 to 3,778 skills. This release adds 303 guides and revises 684 existing ones, with new workflows for building games, producing animation and checking command-line tools.

### New skills

- Explore 288 game and animation guides covering topics such as Bevy systems, character behavior, Blender scenes, accessible motion and frame timing ([#3115](https://github.com/sickn33/agentic-awesome-skills/pull/3115)).
- Plan narrated science explainers with `3d-science-shorts` and prepare local narration with VoxCPM2 using an authorized voice.
- Check both ends of a Git rename, preserve PowerShell arguments and timestamps, and test that previews leave files untouched and failures reach CI.
- Check file placement with Layer Guard, audit commission assumptions in MT5 reports, review potential YouTube sponsors and proof USPS mail before approving a send ([#3149](https://github.com/sickn33/agentic-awesome-skills/pull/3149)).
- Estimate parcel costs with explicit assumptions, review English edits with ClearProse, compare Kickinpon workflows and check MCP directory entries for duplicates ([#3150](https://github.com/sickn33/agentic-awesome-skills/pull/3150)).

### Improvements

- Align the Remotion runtime and CLI at 4.0.545 across all three rendering examples.
- Search the catalog faster and check offline content reads ([#3100](https://github.com/sickn33/agentic-awesome-skills/pull/3100)). The README now includes a short introduction to AAS and AAS Core ([#3088](https://github.com/sickn33/agentic-awesome-skills/pull/3088)).
- Follow worked examples for choosing between related skills, checking thesis evidence and editing prose while preserving meaning ([#3084](https://github.com/sickn33/agentic-awesome-skills/pull/3084), [#3086](https://github.com/sickn33/agentic-awesome-skills/pull/3086), [#3087](https://github.com/sickn33/agentic-awesome-skills/pull/3087)).
- Switch from WebRouter research to browser interaction for authorized dynamic pages and distinguish LintLang input errors from findings.
- Keep checklist actions intact and correct examples across 19 skills, with clearer guidance on choosing between similar workflows ([#3082](https://github.com/sickn33/agentic-awesome-skills/pull/3082), [#3083](https://github.com/sickn33/agentic-awesome-skills/pull/3083)).
- Honor the sources selected for `last30days` research and move demo media out of installed skill bundles ([#3090](https://github.com/sickn33/agentic-awesome-skills/pull/3090)).
- The changes to 41 engineering guides in [#3101](https://github.com/sickn33/agentic-awesome-skills/pull/3101) were reverted in [#3102](https://github.com/sickn33/agentic-awesome-skills/pull/3102), restoring the original guides and supporting files.

### Security and distribution

- Keep recovery files private on POSIX with Hermes Blind 0.4.1 and keep private or signed URLs out of hosted extraction.
- Isolate skill memory, narrow Core content access and require fresh review for files moved across skill boundaries ([#3089](https://github.com/sickn33/agentic-awesome-skills/pull/3089), [#3094](https://github.com/sickn33/agentic-awesome-skills/pull/3094), [#3091](https://github.com/sickn33/agentic-awesome-skills/pull/3091), [#3092](https://github.com/sickn33/agentic-awesome-skills/pull/3092)).
- Archive local edits during directory updates, protect Git checkouts from accidental migration and diagnose installation failures offline ([#3078](https://github.com/sickn33/agentic-awesome-skills/pull/3078), [#3079](https://github.com/sickn33/agentic-awesome-skills/pull/3079), [#3080](https://github.com/sickn33/agentic-awesome-skills/pull/3080)).
- Protect diary entries and disk data during sync and cleanup ([#3081](https://github.com/sickn33/agentic-awesome-skills/pull/3081)).
- Handle large generated diffs when validating changes on `main` ([#3085](https://github.com/sickn33/agentic-awesome-skills/pull/3085)).
- Tie the hosted science renderer to the exact source tree reviewed for `3d-science-shorts` ([#3114](https://github.com/sickn33/agentic-awesome-skills/pull/3114)).

### Contributors

- Thanks to @rhinorescuejason-cpu for [voxcpm-local-voice-design-clone (#3074)](https://github.com/sickn33/agentic-awesome-skills/pull/3074).
- Thanks to @AIPID72 for [mt5-backtest-ecn-auditor (#3075)](https://github.com/sickn33/agentic-awesome-skills/pull/3075).
- Thanks to @theguysaccount for [mcpmails-physical (#3076)](https://github.com/sickn33/agentic-awesome-skills/pull/3076).
- Thanks to @ShianMike for [five Git and PowerShell guides (#3093)](https://github.com/sickn33/agentic-awesome-skills/pull/3093).
- Thanks to @slurpsyrup for [youtube-sponsor-discovery (#3096)](https://github.com/sickn33/agentic-awesome-skills/pull/3096).
- Thanks to @ztxtech for [layer-guard (#3097)](https://github.com/sickn33/agentic-awesome-skills/pull/3097).
- Thanks to @yogev-nimble for [webrouter-research (#3103)](https://github.com/sickn33/agentic-awesome-skills/pull/3103).
- Thanks to @twtdata for [the X trends archive reference (#3107)](https://github.com/sickn33/agentic-awesome-skills/pull/3107).
- Thanks to @roli-lpci for [lintlang-audit (#3109)](https://github.com/sickn33/agentic-awesome-skills/pull/3109).
- Thanks to @roli-lpci for [hermes-blind (#3110)](https://github.com/sickn33/agentic-awesome-skills/pull/3110).
- Thanks to @Shomiko for [Kickinpon (#3077)](https://github.com/sickn33/agentic-awesome-skills/pull/3077).
- Thanks to @theguysaccount for [MCP distribution review (#3095)](https://github.com/sickn33/agentic-awesome-skills/pull/3095).
- Thanks to @crazyleg for [ClearProse (#3104)](https://github.com/sickn33/agentic-awesome-skills/pull/3104).
- Thanks to @folkkey for [parcel cost estimates (#3111)](https://github.com/sickn33/agentic-awesome-skills/pull/3111).
- Thanks to @hboon for [the LinkBunny reference (#3134)](https://github.com/sickn33/agentic-awesome-skills/pull/3134).

## [22.2.0] - 2026-12-12 - "Real-Time Communication, SQL and Media Workflows"

AAS adds 41 skills, bringing the catalog to 3,475. This release covers Tencent RTC integrations, SQL correctness, video editing and independent acceptance checks.

### New skills

- Choose among 14 Tencent RTC guides for calls, chat, conferencing, push notifications, voice assistants and SDK log analysis. The guides distinguish local documentation from the separately installed runtime ([#3069](https://github.com/sickn33/agentic-awesome-skills/pull/3069)).
- Check time-zone boundaries in DuckDB, handle SQLite transactions and write conflicts, and calculate running totals when rows share a sort key. Five SQL guides include verification examples ([#3071](https://github.com/sickn33/agentic-awesome-skills/pull/3071)).
- Plan, build and independently verify an increment with the four three-session skills. Save evidence with `task-archive`, evaluate work with `hermes-rubric-assessment-gate` and inspect MCP results with `surfaceloom-verify`.
- Annotate frames, align speaker captions, review timelines and edit hosted video with `video-annotator`, `whisperx-diarized-captions`, `vidnavigator-watch` and `vidmoat-editing`. Check public clip metrics with `cutline-drops`.
- Create editable draw.io diagrams, plan a GreatPages landing page and design bilingual interfaces with `suzhe-ui`. Inventory WordPress ACF fields and review web accessibility and consent signals.
- Review invoice arithmetic and backtest assumptions, research public sources with `suprsonic-web-data` and `shapers-x402`, and compare disclosed cashback offers with `dark-money`.

### Improvements

- Validate the checksum before comparing modern and legacy Nano addresses. Keep the approved request and idempotency key together when retrying a YIR media job.
- Preview a pinned skill by name when GitHub CLI cannot find its directory. Discover ten additional community resources in the README ([#3070](https://github.com/sickn33/agentic-awesome-skills/pull/3070)).

### Security and distribution

- Raise the compressed runtime package limit from 64 to 80 MiB for the larger catalog. The 192 MiB extraction limit and integrity checks remain in place ([#3072](https://github.com/sickn33/agentic-awesome-skills/pull/3072)).
- Bundle the Apache-2.0 license with `lintlang-audit`. Keep RTC signing keys on the server and limit VidNavigator requests to its documented endpoint. The bundled video helper refuses to overwrite an existing output.
- Check the live homepage description against the updated AAS Core introduction ([#3040](https://github.com/sickn33/agentic-awesome-skills/pull/3040)).

### Contributors

- Thanks to @AIPID72 ([#3056](https://github.com/sickn33/agentic-awesome-skills/pull/3056)).
- Thanks to @allangreatsoftwares ([#3060](https://github.com/sickn33/agentic-awesome-skills/pull/3060)).
- Thanks to @dhyabi2 ([#3057](https://github.com/sickn33/agentic-awesome-skills/pull/3057)).
- Thanks to @Explor3Universe ([#3061](https://github.com/sickn33/agentic-awesome-skills/pull/3061)).
- Thanks to @founden-bot ([#3052](https://github.com/sickn33/agentic-awesome-skills/pull/3052)).
- Thanks to @fredabila ([#3049](https://github.com/sickn33/agentic-awesome-skills/pull/3049)).
- Thanks to @GargantuaX ([#3055](https://github.com/sickn33/agentic-awesome-skills/pull/3055)).
- Thanks to @gdfsdjj145 ([#3041](https://github.com/sickn33/agentic-awesome-skills/pull/3041), [#3053](https://github.com/sickn33/agentic-awesome-skills/pull/3053)).
- Thanks to @Guerrier-florian ([#2992](https://github.com/sickn33/agentic-awesome-skills/pull/2992), [#2993](https://github.com/sickn33/agentic-awesome-skills/pull/2993)).
- Thanks to @hatemmezlini ([#2996](https://github.com/sickn33/agentic-awesome-skills/pull/2996)).
- Thanks to @ichenpipi ([#2994](https://github.com/sickn33/agentic-awesome-skills/pull/2994)).
- Thanks to @Integerous ([#3011](https://github.com/sickn33/agentic-awesome-skills/pull/3011)).
- Thanks to @ivklgn ([#3058](https://github.com/sickn33/agentic-awesome-skills/pull/3058)).
- Thanks to @jamesdamonstone ([#3027](https://github.com/sickn33/agentic-awesome-skills/pull/3027)).
- Thanks to @jeremy665 ([#3020](https://github.com/sickn33/agentic-awesome-skills/pull/3020)).
- Thanks to @LeonEvo1103 ([#3050](https://github.com/sickn33/agentic-awesome-skills/pull/3050)).
- Thanks to @Luca-Blight ([#3054](https://github.com/sickn33/agentic-awesome-skills/pull/3054)).
- Thanks to @mikaozhao-dot ([#3042](https://github.com/sickn33/agentic-awesome-skills/pull/3042)).
- Thanks to @oldsixxiaolv ([#3036](https://github.com/sickn33/agentic-awesome-skills/pull/3036)).
- Thanks to @rarora2026-gif ([#3059](https://github.com/sickn33/agentic-awesome-skills/pull/3059)).
- Thanks to @rhinorescuejason-cpu ([#3043](https://github.com/sickn33/agentic-awesome-skills/pull/3043)).
- Thanks to @Robocular ([#3038](https://github.com/sickn33/agentic-awesome-skills/pull/3038)).
- Thanks to @roli-lpci ([#3045](https://github.com/sickn33/agentic-awesome-skills/pull/3045), [#3046](https://github.com/sickn33/agentic-awesome-skills/pull/3046), [#3051](https://github.com/sickn33/agentic-awesome-skills/pull/3051)).
- Thanks to @shawnlee1011 ([#3044](https://github.com/sickn33/agentic-awesome-skills/pull/3044)).
- Thanks to @ShianMike ([#3048](https://github.com/sickn33/agentic-awesome-skills/pull/3048)).
- Thanks to @Shomiko ([#3000](https://github.com/sickn33/agentic-awesome-skills/pull/3000)).
- Thanks to @Sophie0609 ([#3047](https://github.com/sickn33/agentic-awesome-skills/pull/3047)).
- Thanks to @tunglambk ([#3039](https://github.com/sickn33/agentic-awesome-skills/pull/3039)).
- Thanks to @usernamap ([#3062](https://github.com/sickn33/agentic-awesome-skills/pull/3062)).
- Thanks to @websanya ([#2999](https://github.com/sickn33/agentic-awesome-skills/pull/2999)).
- Thanks to @xinyanghu7 ([#3063](https://github.com/sickn33/agentic-awesome-skills/pull/3063)).

## [22.1.0] - 2026-12-10 - "Agent Memory, Media Pipelines, and Regulated Validation"

AAS adds 22 skills, bringing the catalog to 3,434. The additions cover agent memory and code search, local media pipelines, regulated validation and filing readiness, Rust concurrency, and a split thesis and prose workflow set.

### New skills

- Recover earlier context: search past Claude Code, Codex, Gemini CLI, opencode, and Cursor sessions with `cocomem`, index a repository for semantic code search with `ccc`, and restore the original request from a session log with `hermes-blind`.
- Close a session with `deja-reflect`, which reviews recurring command friction and stores confirmed durable project decisions.
- Score a video from a music reference with `reelcue`, trim dead air and burn 9:16 karaoke captions with `faster-whisper-karaoke-silence-cutter`, and generate images, video, audio, and 3D through one Yir key with `yir-media`.
- Compose image prompts and wire MCP-capable agents to hosted generation with `veida-image-studio`.
- Install, migrate, and audit web and AI analytics with `a7s-analytics`, including AI-crawler traffic, Search Console coverage, Cloudflare errors, and revenue.
- Reach many OpenAI-compatible models, 4K images, embeddings, and TTS from one `x-apikey` key, and screen inbound untrusted text with `little-canary` before an agent acts on it.
- Fetch SEC EDGAR filings, Form 4 insider XML, XBRL ratios, and RAG chunks with `clearstream-sec-edgar-xbrl`.
- Plan risk-based FDA Computer Software Assurance, GAMP 5, 21 CFR Part 11, and EU Annex 11 validation with `gxp-validation-csa`, and benchmark PAI and CMC rejection risk against 467 openFDA Complete Response Letters with `fda-crl-pai-cmc-readiness`.
- Fix five Tokio concurrency problems with focused skills for `broadcast` lag recovery, `interval` missed ticks, `mpsc` send cancellation, `Notify` waiter registration, and `watch` update handling.
- Extend the writing and research line with `compilative-thesis-supreme` for literature-review and theoretical theses and `antislop-prose-supreme` for bilingual prose audits.
- Maintain a Mac with `mac-maintenance`: find verified duplicates, diagnose disk growth, audit stale Git worktrees and startup items, and restore approved Trash moves.

### Improvements

- Harden the prose audit script and the evidence review shared by `antislop-prose-supreme`, `compilative-thesis-supreme`, and `experimental-thesis-supreme`, and align the experimental thesis power, pre-registration, and delivery guidance with the new split ([#2995](https://github.com/sickn33/agentic-awesome-skills/pull/2995)).
- Correct `taskade-automation` plan guidance: every Taskade plan, Free included, reaches the hosted MCP server, with per-person daily call limits of 100 on Free through 10,000 on Max and Enterprise.
- Correct `structmint-automation` MCP arguments and configuration, add a recorded one-image sample capped at $0.01 per Actor event, and recover from a read-only run instead of repeating a billed launch.
- Point the install snippets in `brooks-lint`, `linkedin-content-generator`, and `logic-lens` at the GitHub release checkout instead of npm.
- Add OpenShortForm and DESIGN:OS CLI to the README Additional Sources, including their licensing, paid-call, and hosted-API boundaries.
- Keep the agent setup guides in sync with the released runtime and test the update against a fixed example ([#3034](https://github.com/sickn33/agentic-awesome-skills/pull/3034), [#3035](https://github.com/sickn33/agentic-awesome-skills/pull/3035)).

### Security and distribution

- Retire npm distribution for good: the publish workflow is removed, AAS Core is set up from a local GitHub release checkout, and GitHub Releases plus Pages are the only distribution channels ([#3002](https://github.com/sickn33/agentic-awesome-skills/pull/3002)).
- Give the Windows Core preview fixture private ownership so a local verification run cannot expose it to another account ([#3003](https://github.com/sickn33/agentic-awesome-skills/pull/3003)).
- The final npm packaging changes declared the catalog’s dual-use content and included a disclosure ([#2977](https://github.com/sickn33/agentic-awesome-skills/pull/2977)).

### Contributors

- Thanks to @badmonster0 ([#2997](https://github.com/sickn33/agentic-awesome-skills/pull/2997), [#2998](https://github.com/sickn33/agentic-awesome-skills/pull/2998)).
- Thanks to @bmz404 ([#2991](https://github.com/sickn33/agentic-awesome-skills/pull/2991)).
- Thanks to @clearstream-api ([#2990](https://github.com/sickn33/agentic-awesome-skills/pull/2990)).
- Thanks to @GargantuaX ([#2978](https://github.com/sickn33/agentic-awesome-skills/pull/2978)).
- Thanks to @hfmw ([#3005](https://github.com/sickn33/agentic-awesome-skills/pull/3005), [#3006](https://github.com/sickn33/agentic-awesome-skills/pull/3006)).
- Thanks to @jangtrinh ([#2988](https://github.com/sickn33/agentic-awesome-skills/pull/2988)).
- Thanks to @johnxie ([#2980](https://github.com/sickn33/agentic-awesome-skills/pull/2980)).
- Thanks to @Kirandai ([#3001](https://github.com/sickn33/agentic-awesome-skills/pull/3001)).
- Thanks to @liuxiaopai-ai ([#3008](https://github.com/sickn33/agentic-awesome-skills/pull/3008)).
- Thanks to @NicolasMauro ([#2986](https://github.com/sickn33/agentic-awesome-skills/pull/2986)).
- Thanks to @rhinorescuejason-cpu ([#2974](https://github.com/sickn33/agentic-awesome-skills/pull/2974)).
- Thanks to @roli-lpci ([#3009](https://github.com/sickn33/agentic-awesome-skills/pull/3009), [#3010](https://github.com/sickn33/agentic-awesome-skills/pull/3010)).
- Thanks to @ShianMike ([#2979](https://github.com/sickn33/agentic-awesome-skills/pull/2979)).
- Thanks to @stqnbapxao-source ([#2981](https://github.com/sickn33/agentic-awesome-skills/pull/2981)).
- Thanks to @thieuhoangviet ([#2989](https://github.com/sickn33/agentic-awesome-skills/pull/2989)).
- Thanks to @vshulcz ([#3004](https://github.com/sickn33/agentic-awesome-skills/pull/3004)).

## [22.0.0] - 2026-12-09 - "Release Verification, Design Research, and Agent Workflows"

AAS adds 57 skills, bringing the catalog to 3,412. The additions cover release checks for fonts, offline maps, Linux desktop apps and digital archives, plus practical workflows for design research, media editing, and agent tools.

### New skills

- Verify OpenType variable fonts, GeoPackage offline maps, Flatpak and Linux desktop releases, and BagIt and OCFL preservation handoffs with forty focused checks ([#2972](https://github.com/sickn33/agentic-awesome-skills/pull/2972)).
- Research design references, analyze creator posts and sales performance, and prepare evidence for EU and UK GMP inspections.
- Master voiceovers in FFmpeg, edit footage in ChatCut, search an authorized photo collection, and integrate MoveKit exercise animations.
- Work with local browser and desktop history, Lusor phones, Taskade projects, AgentsChat bots, StructMint document tools, and Floo deployments.
- Add an experimental thesis workflow and an authorized OSINT exposure and operational security audit ([#2948](https://github.com/sickn33/agentic-awesome-skills/pull/2948), [#2945](https://github.com/sickn33/agentic-awesome-skills/pull/2945)).

### Improvements

- Audit named Cursor rules with LintLang 0.9.0 and compare additional go-to-market API plans with Datacircle.
- Improve hosted AAS Core query handling and runtime detection ([#2927](https://github.com/sickn33/agentic-awesome-skills/pull/2927), [#2929](https://github.com/sickn33/agentic-awesome-skills/pull/2929)). Add a guide for using AAS Core in ChatGPT and restore reviewed bundle availability in Codex ([#2930](https://github.com/sickn33/agentic-awesome-skills/pull/2930), [#2915](https://github.com/sickn33/agentic-awesome-skills/pull/2915), [#2916](https://github.com/sickn33/agentic-awesome-skills/pull/2916), [#2917](https://github.com/sickn33/agentic-awesome-skills/pull/2917)).
- Add external source links for course packaging, educational role-play, product tours, media generation, and agent setup sharing.

### Security and distribution

- AAS v22 is distributed through GitHub Releases. npm publication is permanently disabled. A fresh managed AAS Core MCP installation is unavailable.
- Align both Remotion dependencies across all three canonical fixture projects and update the optional StageShow preview dependency and lockfile.
- Keep registry catalog updates, isolated runtime installs, and distribution verification working as the packaged catalog grows by sharing a bounded expanded-size limit for the verified npm archive.
- Include the Core runtime and schemas when deploying the hosted Worker from a release tag ([#2928](https://github.com/sickn33/agentic-awesome-skills/pull/2928)).
- The original v22 packaging changes used the npm name `aas_core` and kept older pinned releases compatible ([#2975](https://github.com/sickn33/agentic-awesome-skills/pull/2975)).

### Contributors

- Thanks to @0xDrummer ([#2912](https://github.com/sickn33/agentic-awesome-skills/pull/2912)).
- Thanks to @azandeporter ([#2918](https://github.com/sickn33/agentic-awesome-skills/pull/2918)).
- Thanks to @EminBudak ([#2959](https://github.com/sickn33/agentic-awesome-skills/pull/2959)).
- Thanks to @eren-commits ([#2924](https://github.com/sickn33/agentic-awesome-skills/pull/2924)).
- Thanks to @hfmw ([#2932](https://github.com/sickn33/agentic-awesome-skills/pull/2932)).
- Thanks to @hristo2612 ([#2960](https://github.com/sickn33/agentic-awesome-skills/pull/2960)).
- Thanks to @illusivejosiah ([#2921](https://github.com/sickn33/agentic-awesome-skills/pull/2921)).
- Thanks to @johnxie ([#2971](https://github.com/sickn33/agentic-awesome-skills/pull/2971)).
- Thanks to @Koushik-Katkam ([#2933](https://github.com/sickn33/agentic-awesome-skills/pull/2933), [#2934](https://github.com/sickn33/agentic-awesome-skills/pull/2934), [#2935](https://github.com/sickn33/agentic-awesome-skills/pull/2935), [#2936](https://github.com/sickn33/agentic-awesome-skills/pull/2936)).
- Thanks to @lanadenisehuertas ([#2953](https://github.com/sickn33/agentic-awesome-skills/pull/2953)).
- Thanks to @leowio ([#2968](https://github.com/sickn33/agentic-awesome-skills/pull/2968)).
- Thanks to @moxclaw ([#2961](https://github.com/sickn33/agentic-awesome-skills/pull/2961)).
- Thanks to @OpenInterYRZ ([#2943](https://github.com/sickn33/agentic-awesome-skills/pull/2943)).
- Thanks to @pdonohoe02 ([#2969](https://github.com/sickn33/agentic-awesome-skills/pull/2969)).
- Thanks to @rhinorescuejason-cpu ([#2911](https://github.com/sickn33/agentic-awesome-skills/pull/2911)).
- Thanks to @roli-lpci ([#2967](https://github.com/sickn33/agentic-awesome-skills/pull/2967)).
- Thanks to @sightradar-code ([#2922](https://github.com/sickn33/agentic-awesome-skills/pull/2922)).
- Thanks to @stqnbapxao-source ([#2913](https://github.com/sickn33/agentic-awesome-skills/pull/2913)).
- Thanks to @swswordholy-tech ([#2923](https://github.com/sickn33/agentic-awesome-skills/pull/2923)).
- Thanks to @waynehamadi ([#2966](https://github.com/sickn33/agentic-awesome-skills/pull/2966)).
- Thanks to @yogev-nimble ([#2919](https://github.com/sickn33/agentic-awesome-skills/pull/2919)).

## [21.12.0] - 2026-12-07 - "Agent-Driven Topic Discovery and Design Skills"

AAS Core now supports domain-agnostic topic discovery across descriptions, tags, headings, and full skill content, alongside nine new UI design and presentation skills. This release brings the verified catalog to 3,355 skills, up from 3,346 in v21.11.0.

### New skills

- Explore, document, and refine interfaces with `component-canvas`, `create-canvas`, `create-design-md`, `extract-taste`, and `improve-ui`.
- Present and showcase software with `device-frames`, `filming-software`, `photographing-software`, and `session-reels`, imported from Julien Thibeaut's design skills in [#2875](https://github.com/sickn33/agentic-awesome-skills/pull/2875).

### Improvements

- **AAS Core topic discovery**: Added `matchMode: "topic"` with caller-supplied `relatedTopics` and structural `matchedFields` (`metadata`, `headings`, `body`, `repeated`) across local and hosted MCP, plus symmetric regular-plural, hyphen/space, fullwidth NFKC, and invisible-Unicode normalization ([#2902](https://github.com/sickn33/agentic-awesome-skills/pull/2902), [#2903](https://github.com/sickn33/agentic-awesome-skills/pull/2903), [#2904](https://github.com/sickn33/agentic-awesome-skills/pull/2904), [#2907](https://github.com/sickn33/agentic-awesome-skills/pull/2907)).
- **Catalog skills**: Updated `gridpin` with Czechia coverage and engine requirements ([#2905](https://github.com/sickn33/agentic-awesome-skills/pull/2905)) and expanded `typescript-expert` discovery triggers for compiler diagnostics, migration, strict mode, and monorepo references ([#2887](https://github.com/sickn33/agentic-awesome-skills/pull/2887)).
- **Workbench**: Modeled explicit review states for presentation and interactions ([#2888](https://github.com/sickn33/agentic-awesome-skills/pull/2888)).
- Added a GitHub Trending badge alongside Star History in the README ([#2877](https://github.com/sickn33/agentic-awesome-skills/pull/2877)).

### Security and distribution

- Find a Python interpreter with PyYAML installed, tighten type checks and retire obsolete maintenance scripts ([#2876](https://github.com/sickn33/agentic-awesome-skills/pull/2876), [#2896](https://github.com/sickn33/agentic-awesome-skills/pull/2896), [#2889](https://github.com/sickn33/agentic-awesome-skills/pull/2889)).
- Simplify the maintainer guides and lint commands, close consolidated PRs only at their reviewed commits and align the legacy release checks with the documented procedure ([#2878](https://github.com/sickn33/agentic-awesome-skills/pull/2878), [#2880](https://github.com/sickn33/agentic-awesome-skills/pull/2880), [#2882](https://github.com/sickn33/agentic-awesome-skills/pull/2882)).
- Limit Vercel production builds to releases and keep release detection working on hosted builds ([#2879](https://github.com/sickn33/agentic-awesome-skills/pull/2879), [#2881](https://github.com/sickn33/agentic-awesome-skills/pull/2881)).
- Match Ubuntu runners to the release cache and split release, script and web checks across runners ([#2897](https://github.com/sickn33/agentic-awesome-skills/pull/2897), [#2899](https://github.com/sickn33/agentic-awesome-skills/pull/2899), [#2901](https://github.com/sickn33/agentic-awesome-skills/pull/2901)).
- Run the artifact preview even when optional checks are skipped ([#2906](https://github.com/sickn33/agentic-awesome-skills/pull/2906)).

### Contributors

- Thanks to [@ibelick](https://github.com/ibelick) ([#2875](https://github.com/sickn33/agentic-awesome-skills/pull/2875)), [@gridpin-reserve](https://github.com/gridpin-reserve) ([#2905](https://github.com/sickn33/agentic-awesome-skills/pull/2905)), [@Koushik-Katkam](https://github.com/Koushik-Katkam) ([#2887](https://github.com/sickn33/agentic-awesome-skills/pull/2887)), and [@lavaman131](https://github.com/lavaman131) for reporting the TypeScript discovery gap.

## [21.11.0] - 2026-12-06 - "Release Verification and Spatial Networks"

AAS adds 59 skills for release and protocol verification, spatial network analysis, reliable Rust and Python I/O, and accessible interfaces. It updates 42 existing skills and removes one, bringing the catalog to 3,346 skills.

### New skills

- Verify resumable tus uploads and S3 multipart integrity, Android split installation and App Links, and native library packaging, relocatability, and ABI layout.
- Check AsyncAPI message routing, MQTT session recovery, CSVW table contracts, and SHACL Core validation using local evidence.
- Verify glTF and GLB layout, accessors, animation, materials, scene hierarchy, topology, skins, morph targets, and extension compatibility.
- Diagnose Rust stream I/O and Python CLI boundary failures, and verify Git archive attributes, PyIceberg field identity, Cargo patch selection, gzip members, and XLSX formula caches.
- Check CSS custom properties, reusable dialogs, form submitters, inline SVG IDs, and responsive tables. Test grapheme limits, IME composition, and MessageFormat 2 variables.
- Build urban spatial networks with City2Graph. Verify Kubernetes node maintenance, OpenTimelineIO edit ranges, and HLS subtitle rendition and timestamps.
- Add read-only workflows for inbox-to-CRM contact scoring, Pinnacle odds retrieval, and auditing MCP and agent configuration files. Add GivAgent public developer lookups and Tivrin job search, stated-pay benchmarks, and local resume review.

### Improvements

- Keep clipboard feedback timers independent for the two Skill Detail copy actions and clear them on unmount.
- Restore usable Neon and video OCR workflows and update Feraterra Arena Trading to 1.0.3. Remove `auri-core` as part of the catalog audit cleanup.
- Add ai-agent-skills, Giky API Visual Planner, Idea Landscape, Motion Graphics Skills, and the CISA KEV and NVD MCP to README Additional Sources.

### Security and distribution

- Apply catalog audit corrections to canonical skills and align StageShow and the Remotion fixture packages and lockfiles.
- Preserve protected maintenance evidence and improve release draft accuracy. Make GitHub Release and Pages the default publication target.

### Contributors

- Thanks to @a47968207-hash ([#2845](https://github.com/sickn33/agentic-awesome-skills/pull/2845)).
- Thanks to @CraftCamp1 ([#2855](https://github.com/sickn33/agentic-awesome-skills/pull/2855)).
- Thanks to @FeraTerra ([#2864](https://github.com/sickn33/agentic-awesome-skills/pull/2864)).
- Thanks to @Koushik-Katkam ([#2833](https://github.com/sickn33/agentic-awesome-skills/pull/2833), [#2834](https://github.com/sickn33/agentic-awesome-skills/pull/2834), [#2835](https://github.com/sickn33/agentic-awesome-skills/pull/2835), [#2836](https://github.com/sickn33/agentic-awesome-skills/pull/2836), [#2837](https://github.com/sickn33/agentic-awesome-skills/pull/2837), [#2838](https://github.com/sickn33/agentic-awesome-skills/pull/2838), [#2839](https://github.com/sickn33/agentic-awesome-skills/pull/2839), [#2840](https://github.com/sickn33/agentic-awesome-skills/pull/2840), [#2841](https://github.com/sickn33/agentic-awesome-skills/pull/2841)).
- Thanks to @neutral-Stage ([#2832](https://github.com/sickn33/agentic-awesome-skills/pull/2832)).
- Thanks to @pinnfeed ([#2844](https://github.com/sickn33/agentic-awesome-skills/pull/2844)).
- Thanks to @ShianMike ([#2846](https://github.com/sickn33/agentic-awesome-skills/pull/2846), [#2847](https://github.com/sickn33/agentic-awesome-skills/pull/2847), [#2848](https://github.com/sickn33/agentic-awesome-skills/pull/2848), [#2849](https://github.com/sickn33/agentic-awesome-skills/pull/2849)).
- Thanks to @seankwon816 ([#2829](https://github.com/sickn33/agentic-awesome-skills/pull/2829)).
- Thanks to @seenmttai ([#2856](https://github.com/sickn33/agentic-awesome-skills/pull/2856)).
- Thanks to @shisan12323 ([#2871](https://github.com/sickn33/agentic-awesome-skills/pull/2871)).
- Thanks to @theluckystrike ([#2866](https://github.com/sickn33/agentic-awesome-skills/pull/2866)).
- Thanks to @ysskrishna ([#2854](https://github.com/sickn33/agentic-awesome-skills/pull/2854)).
- Thanks to @yu-ta-sato ([#2862](https://github.com/sickn33/agentic-awesome-skills/pull/2862)).
- Thanks to @ZhangcanDing ([#2865](https://github.com/sickn33/agentic-awesome-skills/pull/2865)).

## [21.10.0] - 2026-12-05 - "Rust, Protocol, and Accessibility Diagnostics"

AAS adds 22 skills for Rust packaging and concurrency diagnostics, HTTP cache and conditional-request verification, Parquet and frontend round trips, and MCP or paid-service workflows, bringing the catalog to 3,288 skills.

### New skills

- Verify HTTP caching end to end: 304 freshening, cache-age calculation, content digests, precondition ordering, and Vary variant selection.
- Diagnose Rust failures that ordinary builds miss: missing packaged assets, async span parents, Loom memory ordering, Serde partial-update semantics, and Criterion input reuse.
- Test frontend and data boundaries: date inputs across time zones, accessible list reordering, TypeScript isolated declarations, interrupted file writes, and mixed-schema PyArrow Parquet datasets.
- Add MCP integrations for Xbox GDK and PlayFab code mode, and a read-only MimikFlow daily sales rundown.
- Add paid pay-per-call web tools through agentsvc, offline VietQR payload generation with retained upstream license, a session handoff brief, an email deliverability gate, and an editorial illustration workflow.

### Improvements

- Correct the cloro MCP free-plan allowance to up to 3,000 credits a month, verified against the current pricing page.
- Add Bello and /call-me to the README Additional Sources list with their contributor disclosures.
- Streamline protected maintenance checks and batch tooling, including digest-bound handoff helpers, isolated cache evaluation, and stricter path and symlink handling.
- Upgrade remotion and @remotion/cli to 4.0.543 in the tier-1 and tier-2 test corpus, three to 0.187.0 in the Cinetic kit, and unist-util-visit to 5.2.0 in the web app.

### Security and distribution

- Regenerate the Cinetic and web-app lockfiles so root dependency specs match locked versions.
- Adopt canonical dependency upgrades from the Snyk batch and leave generated plugin mirrors to the protected release snapshot instead of editing them in source PRs.

### Contributors

- Thanks to @Koushik-Katkam for the HTTP cache and conditional-request bundle ([#2782](https://github.com/sickn33/agentic-awesome-skills/pull/2782)).
- Thanks to @neutral-Stage for the email deliverability gate ([#2783](https://github.com/sickn33/agentic-awesome-skills/pull/2783)).
- Thanks to @stlin256 for the Article to Art editorial illustration skill ([#2784](https://github.com/sickn33/agentic-awesome-skills/pull/2784)).
- Thanks to @vshulcz for the deja-handoff continuation brief ([#2785](https://github.com/sickn33/agentic-awesome-skills/pull/2785)).
- Thanks to @0xBreadguy for the Xbox and PlayFab code-mode skill ([#2787](https://github.com/sickn33/agentic-awesome-skills/pull/2787)).
- Thanks to @agentsvc for the pay-per-call tools skill ([#2789](https://github.com/sickn33/agentic-awesome-skills/pull/2789)).
- Thanks to @mohamedalani for the MimikFlow hot-leads rundown ([#2791](https://github.com/sickn33/agentic-awesome-skills/pull/2791)).
- Thanks to @Makson179 for the Bello Additional Sources entry ([#2792](https://github.com/sickn33/agentic-awesome-skills/pull/2792)).
- Thanks to @ShianMike for ten Rust, frontend, and data diagnostics skills ([#2814](https://github.com/sickn33/agentic-awesome-skills/pull/2814), [#2815](https://github.com/sickn33/agentic-awesome-skills/pull/2815), [#2816](https://github.com/sickn33/agentic-awesome-skills/pull/2816), [#2817](https://github.com/sickn33/agentic-awesome-skills/pull/2817), [#2818](https://github.com/sickn33/agentic-awesome-skills/pull/2818), [#2819](https://github.com/sickn33/agentic-awesome-skills/pull/2819), [#2820](https://github.com/sickn33/agentic-awesome-skills/pull/2820), [#2821](https://github.com/sickn33/agentic-awesome-skills/pull/2821), [#2822](https://github.com/sickn33/agentic-awesome-skills/pull/2822), [#2823](https://github.com/sickn33/agentic-awesome-skills/pull/2823)).
- Thanks to @rbatista191 for the cloro free-plan correction, adopted through [#2826](https://github.com/sickn33/agentic-awesome-skills/pull/2826) from [#2786](https://github.com/sickn33/agentic-awesome-skills/pull/2786).
- Thanks to @vutantai95 for the offline VietQR skill, adopted through [#2827](https://github.com/sickn33/agentic-awesome-skills/pull/2827) from [#2804](https://github.com/sickn33/agentic-awesome-skills/pull/2804).
- Thanks to @radres for the /call-me Additional Sources entry, adopted through [#2828](https://github.com/sickn33/agentic-awesome-skills/pull/2828) from [#2807](https://github.com/sickn33/agentic-awesome-skills/pull/2807).


## [21.9.0] - 2026-12-04 - "Rust Reliability and Protocol Checks"

AAS adds 44 skills for Rust diagnostics, protocol conformance, source-release integrity, and safer application workflows, bringing the catalog to 3,266 skills.

### New skills

- Diagnose Rust concurrency and lifetime failures in Tokio child processes, ArcSwap snapshots, Rayon result ordering, file locks, Tower readiness, and DashMap guards.
- Verify Rust data handling across SQLx nullability and migrations, Serde field aliases, byte order, petgraph identity, duplicate-key ranges, CSV records, ndarray layout, and XML namespaces.
- Test Clap precedence, SemVer prerelease selection, HTTP ETag revalidation, and glob separator behavior.
- Audit post-quantum migration readiness and refresh the standards and vendor evidence used in audits. Verify hybrid TLS negotiation and explicit fallback policy on loopback.
- Verify Git LFS payloads, pinned submodule coverage, portable tree paths, and ZIP filename encoding. Check A2A cards, ACP product feeds, WebMCP registration, MCP discovery and initialization, and x402 headers and metadata.
- Confirm React Doctor cleanup, configure Wasp features, inspect token safety and holder concentration, and view the Chord market calendar.
- Run finite jobs with recoverable claims, review LLM relay fidelity with credential boundaries, draft Reddit posts for explicit approval, and check Stripe and Supabase billing holds.
- Screen Gmail headers for sensitive or suspicious messages before approving individual body reads.

### Improvements

- Refresh Prisma 7 commands and driver-adapter setup, preserve the existing review skill ID while adopting Looks Good to AI v2, and correct the published Zambo pass details.
- Distinguish an unavailable Nano RPC result from a genuinely missing block.
- Add source links for Save Conversation, nodback, the Claude rewrite tool, and AI UI Design Skills.

### Contributors

- Thanks to @ShianMike for [#2716](https://github.com/sickn33/agentic-awesome-skills/pull/2716), [#2717](https://github.com/sickn33/agentic-awesome-skills/pull/2717), [#2718](https://github.com/sickn33/agentic-awesome-skills/pull/2718), [#2719](https://github.com/sickn33/agentic-awesome-skills/pull/2719), [#2720](https://github.com/sickn33/agentic-awesome-skills/pull/2720), [#2721](https://github.com/sickn33/agentic-awesome-skills/pull/2721), [#2722](https://github.com/sickn33/agentic-awesome-skills/pull/2722), [#2723](https://github.com/sickn33/agentic-awesome-skills/pull/2723), [#2724](https://github.com/sickn33/agentic-awesome-skills/pull/2724), [#2725](https://github.com/sickn33/agentic-awesome-skills/pull/2725), [#2731](https://github.com/sickn33/agentic-awesome-skills/pull/2731), [#2732](https://github.com/sickn33/agentic-awesome-skills/pull/2732), [#2757](https://github.com/sickn33/agentic-awesome-skills/pull/2757), [#2758](https://github.com/sickn33/agentic-awesome-skills/pull/2758), [#2759](https://github.com/sickn33/agentic-awesome-skills/pull/2759), [#2760](https://github.com/sickn33/agentic-awesome-skills/pull/2760), [#2761](https://github.com/sickn33/agentic-awesome-skills/pull/2761), [#2762](https://github.com/sickn33/agentic-awesome-skills/pull/2762), [#2763](https://github.com/sickn33/agentic-awesome-skills/pull/2763), [#2764](https://github.com/sickn33/agentic-awesome-skills/pull/2764), [#2765](https://github.com/sickn33/agentic-awesome-skills/pull/2765), [#2766](https://github.com/sickn33/agentic-awesome-skills/pull/2766), [#2772](https://github.com/sickn33/agentic-awesome-skills/pull/2772), [#2773](https://github.com/sickn33/agentic-awesome-skills/pull/2773), [#2774](https://github.com/sickn33/agentic-awesome-skills/pull/2774), [#2775](https://github.com/sickn33/agentic-awesome-skills/pull/2775).
- Thanks to @Koushik-Katkam for [#2707](https://github.com/sickn33/agentic-awesome-skills/pull/2707).
- Thanks to @ankur-arch for [#2706](https://github.com/sickn33/agentic-awesome-skills/pull/2706).
- Thanks to @tuantqse90 for [#2711](https://github.com/sickn33/agentic-awesome-skills/pull/2711).
- Thanks to @Licto for [#2733](https://github.com/sickn33/agentic-awesome-skills/pull/2733).
- Thanks to @epistemedeus for [#2756](https://github.com/sickn33/agentic-awesome-skills/pull/2756).
- Thanks to @intellifor for [#2734](https://github.com/sickn33/agentic-awesome-skills/pull/2734).
- Thanks to @dhyabi2 for [#2736](https://github.com/sickn33/agentic-awesome-skills/pull/2736).
- Thanks to @amflimited for [#1615](https://github.com/sickn33/agentic-awesome-skills/pull/1615), [#2770](https://github.com/sickn33/agentic-awesome-skills/pull/2770).
- Thanks to @tonydzi for [#2726](https://github.com/sickn33/agentic-awesome-skills/pull/2726), [#2768](https://github.com/sickn33/agentic-awesome-skills/pull/2768).
- Thanks to @yiios for [#2727](https://github.com/sickn33/agentic-awesome-skills/pull/2727), [#2769](https://github.com/sickn33/agentic-awesome-skills/pull/2769).
- Thanks to @mariostosic0806 for [#2735](https://github.com/sickn33/agentic-awesome-skills/pull/2735), [#2771](https://github.com/sickn33/agentic-awesome-skills/pull/2771).
- Thanks to @laulauraluo for [#2776](https://github.com/sickn33/agentic-awesome-skills/pull/2776).
- Thanks to @t1ll for [#2709](https://github.com/sickn33/agentic-awesome-skills/pull/2709), [#2777](https://github.com/sickn33/agentic-awesome-skills/pull/2777).
- Thanks to @aidevelopers2 for [#2705](https://github.com/sickn33/agentic-awesome-skills/pull/2705), [#2777](https://github.com/sickn33/agentic-awesome-skills/pull/2777).
- Thanks to @CarGod for [#2778](https://github.com/sickn33/agentic-awesome-skills/pull/2778) and [#2777](https://github.com/sickn33/agentic-awesome-skills/pull/2777).
- Thanks to @neutral-Stage for [#2779](https://github.com/sickn33/agentic-awesome-skills/pull/2779).
- Thanks to @zambodotdev for the pricing report in [#2728](https://github.com/sickn33/agentic-awesome-skills/issues/2728).

## [21.8.0] - 2026-12-02 - "Catalog Audits, Rust, and Safer Tools"

AAS adds 30 skills for testing infrastructure, validating scientific and design data, and diagnosing Rust applications.

### New skills

- Screen datasets by coverage and licensing, audit STAC records offline, review Iceberg snapshot retention, check GeoParquet footers, validate CF time coordinates, and check ONNX inference compatibility.
- Verify SQLx transaction boundaries, diagnose Cargo feature unification, preserve Tokio frame state across cancellation, verify Tree-sitter query scope and byte ranges, test Yrs shared-map behavior after offline edits, and compare WebAssembly WIT contracts.
- Verify HTTP range responses, exercise SSE reconnect and replay, test Prometheus alert rules, audit Terraform provider lock platforms, review Kubernetes CRD storage migrations, and audit OCI image platforms.
- Check Avro schema evolution, audit iCalendar recurrences, inspect EPUB accessibility metadata, validate dotLottie bundles, check design-token alias resolution, and verify exports from packed npm fixtures.
- Classify the evidence behind quantitative claims, review SEO across rendering and routing layers, measure React route performance, plan voluntary FDA Form 483 responses, compare live AI video pricing, and generate local engineering briefs.

### Improvements

- Verify the local stdio transport and pinned version before sending personal figures to the Japanese tax estimation tool.
- Add Akii's Claude Code SEO plugin to the list of external resources.

### Security and distribution

- Require HTTPS and TLS 1.2 or newer in the local site checker, bound input processing in the catalog and skill helpers, and update the hosted Core worker's WebSocket dependency.

### Contributors

- Thanks to @akii-technologies for [#2702](https://github.com/sickn33/agentic-awesome-skills/pull/2702).
- Thanks to @cirwel for [#2678](https://github.com/sickn33/agentic-awesome-skills/pull/2678).
- Thanks to @Heyvhuang for [#2679](https://github.com/sickn33/agentic-awesome-skills/pull/2679).
- Thanks to @hfmw for [#2671](https://github.com/sickn33/agentic-awesome-skills/pull/2671).
- Thanks to @Kirakila7 for [#2676](https://github.com/sickn33/agentic-awesome-skills/pull/2676).
- Thanks to @Koushik-Katkam for [#2693](https://github.com/sickn33/agentic-awesome-skills/pull/2693), [#2692](https://github.com/sickn33/agentic-awesome-skills/pull/2692), [#2691](https://github.com/sickn33/agentic-awesome-skills/pull/2691), [#2690](https://github.com/sickn33/agentic-awesome-skills/pull/2690), [#2689](https://github.com/sickn33/agentic-awesome-skills/pull/2689), [#2688](https://github.com/sickn33/agentic-awesome-skills/pull/2688), [#2687](https://github.com/sickn33/agentic-awesome-skills/pull/2687), [#2684](https://github.com/sickn33/agentic-awesome-skills/pull/2684), [#2682](https://github.com/sickn33/agentic-awesome-skills/pull/2682), [#2667](https://github.com/sickn33/agentic-awesome-skills/pull/2667), [#2669](https://github.com/sickn33/agentic-awesome-skills/pull/2669), [#2668](https://github.com/sickn33/agentic-awesome-skills/pull/2668), [#2694](https://github.com/sickn33/agentic-awesome-skills/pull/2694), [#2674](https://github.com/sickn33/agentic-awesome-skills/pull/2674), [#2673](https://github.com/sickn33/agentic-awesome-skills/pull/2673), [#2685](https://github.com/sickn33/agentic-awesome-skills/pull/2685), [#2672](https://github.com/sickn33/agentic-awesome-skills/pull/2672), and [#2683](https://github.com/sickn33/agentic-awesome-skills/pull/2683).
- Thanks to @ozko00 for [#2670](https://github.com/sickn33/agentic-awesome-skills/pull/2670).
- Thanks to @rider159159 for [#2677](https://github.com/sickn33/agentic-awesome-skills/pull/2677).
- Thanks to @ShianMike for [#2666](https://github.com/sickn33/agentic-awesome-skills/pull/2666), [#2701](https://github.com/sickn33/agentic-awesome-skills/pull/2701), [#2700](https://github.com/sickn33/agentic-awesome-skills/pull/2700), [#2699](https://github.com/sickn33/agentic-awesome-skills/pull/2699), [#2698](https://github.com/sickn33/agentic-awesome-skills/pull/2698), and [#2697](https://github.com/sickn33/agentic-awesome-skills/pull/2697).
- Thanks to @watchingyourback1 for [#2675](https://github.com/sickn33/agentic-awesome-skills/pull/2675).

## [21.7.0] - 2026-12-01 - "Motion Design, Desktop Apps, and Data Workflows"

AAS adds 16 skills for making motion graphics, building desktop and browser extensions, working with local data, and testing software.

### New skills

- Direct and render Remotion films with Cinetic's starter kit, motion library, and frame and sound references.
- Build Tauri v2 desktop apps, migrate Rust code while preserving behavior, build Axum and Tower services, and package Safari Web Extensions with native messaging.
- Configure SQLite for concurrent readers, analyze Parquet with DuckDB, and manage SQLAlchemy models and Alembic migrations.
- Check software invariants with property-based tests, align vector and raster data in Python, find and rewrite code structurally with ast-grep, and configure Biome v2.
- Review Korean text for spacing, register, and terminology. Search public SEC and US government data with Edgrapi, look up web results with Tapline, and plan SocialMediaScraper requests offline.

### Improvements

- Refresh Pixeltable's design and migration guidance, and document Belgium support in GridPin 0.11.0.
- Preserve worker failure status in the Bash example, reject unsound overlapping keys in TypeScript examples, and document Biome's opt-in type-aware lint rules.
- Return hosted AAS Core responses directly and account for tar framing when reading packed runtimes.

### Security and distribution

- Harden HTML and SVG parsing, local asset handling, and media argument handling in Cinetic.
- Update `cross-spawn` to 7.1.2 in four affected lockfiles.

### Contributors

- Thanks to @ShianMike for [#2640](https://github.com/sickn33/agentic-awesome-skills/pull/2640), [#2641](https://github.com/sickn33/agentic-awesome-skills/pull/2641), [#2651](https://github.com/sickn33/agentic-awesome-skills/pull/2651), [#2652](https://github.com/sickn33/agentic-awesome-skills/pull/2652), [#2653](https://github.com/sickn33/agentic-awesome-skills/pull/2653), [#2654](https://github.com/sickn33/agentic-awesome-skills/pull/2654), [#2655](https://github.com/sickn33/agentic-awesome-skills/pull/2655), [#2656](https://github.com/sickn33/agentic-awesome-skills/pull/2656), [#2657](https://github.com/sickn33/agentic-awesome-skills/pull/2657), [#2658](https://github.com/sickn33/agentic-awesome-skills/pull/2658), and [#2659](https://github.com/sickn33/agentic-awesome-skills/pull/2659).
- Thanks to @alexsoyes for [#2639](https://github.com/sickn33/agentic-awesome-skills/pull/2639), @287523023qq-hue for [#2642](https://github.com/sickn33/agentic-awesome-skills/pull/2642), @gridpin-reserve for [#2643](https://github.com/sickn33/agentic-awesome-skills/pull/2643), and @Leonxlnx for the upstream Cinetic skill imported in [#2644](https://github.com/sickn33/agentic-awesome-skills/pull/2644).
- Thanks to @paperandbeyond23-gif for [#2645](https://github.com/sickn33/agentic-awesome-skills/pull/2645), @Koushik-Katkam for [#2646](https://github.com/sickn33/agentic-awesome-skills/pull/2646) and [#2647](https://github.com/sickn33/agentic-awesome-skills/pull/2647), @pierrebrunelle for [#2648](https://github.com/sickn33/agentic-awesome-skills/pull/2648), @angelon000 for [#2649](https://github.com/sickn33/agentic-awesome-skills/pull/2649), @bibbycodes for [#2650](https://github.com/sickn33/agentic-awesome-skills/pull/2650), and @aistudio12 for [#2660](https://github.com/sickn33/agentic-awesome-skills/pull/2660).

## [21.6.0] - 2026-11-30 - "Scientific Data, Local Audits, and Safer Connectors"

AAS adds 14 skills and improves the examples for predictive modeling, data quality, and Python testing.

### New skills

- Align scientific datasets by coordinate with xarray. Search public sources with WebRouter and plan TikTok or Instagram photo slideshows.
- Inspect company and parcel filings with Dealport, compare public guest-post prices with WeCookFlow, audit AI visibility with NameIO, and inspect OursMeme perpetual-market testnet data.
- Extract text from images and estimate AI-written text with AssetFeed. Inspect unsigned transactions with NullClear.
- Verify code citations and review source for pre-launch web security, backtest leakage, and App Store submission issues.

### Improvements

- Add a grouped predictive modeling example and correct edge cases in Polars index alignment, scikit-learn silhouette scoring, dbt order checks, and pytest fixture discovery.
- Add Meta AI support to the cloro MCP skill.

### Security and distribution

- Stream local OCR images without a temporary copy. Document approval boundaries for data transfers, paid lookups, and remote writes.
- Update `sanitize-filename` to 1.6.5 in the CLI and catalog app.

### Contributors

- Thanks to @ShianMike for [#2628](https://github.com/sickn33/agentic-awesome-skills/pull/2628), [#2629](https://github.com/sickn33/agentic-awesome-skills/pull/2629), [#2631](https://github.com/sickn33/agentic-awesome-skills/pull/2631), [#2632](https://github.com/sickn33/agentic-awesome-skills/pull/2632), [#2634](https://github.com/sickn33/agentic-awesome-skills/pull/2634), and [#2635](https://github.com/sickn33/agentic-awesome-skills/pull/2635), and to @Tomsabay for the four audit guides from [#2620](https://github.com/sickn33/agentic-awesome-skills/pull/2620) through [#2623](https://github.com/sickn33/agentic-awesome-skills/pull/2623).
- Thanks to @ludditenoti-maker for [#2611](https://github.com/sickn33/agentic-awesome-skills/pull/2611), @WeCookFlow for [#2636](https://github.com/sickn33/agentic-awesome-skills/pull/2636), @rbatista191 for [#2614](https://github.com/sickn33/agentic-awesome-skills/pull/2614), @mithgalalfayez for [#2615](https://github.com/sickn33/agentic-awesome-skills/pull/2615), @rkmasiello for [#2616](https://github.com/sickn33/agentic-awesome-skills/pull/2616), @tomoyaf for [#2617](https://github.com/sickn33/agentic-awesome-skills/pull/2617), @muranwirebaugh-cmyk for [#2618](https://github.com/sickn33/agentic-awesome-skills/pull/2618), @nikolai-vysotskyi for [#2626](https://github.com/sickn33/agentic-awesome-skills/pull/2626), and @yogev-nimble for [#2627](https://github.com/sickn33/agentic-awesome-skills/pull/2627).

## [21.5.0] - 2026-11-28 - "Launch Audits, Community Agents, and Safer Examples"

AAS adds 11 skills for brand templates, launch and directory audits, community agents, supply-chain checks and media workflows, bringing the catalog to 3,162 skills. This release also corrects security-sensitive examples, refreshes dependencies and closes the two active skill-content advisories.

### New skills

- Add Brand Templates for producing brand-compliant email, page and social assets with local rule checks.
- Add Directory Listing Liveness Audit and SaaSCity Launch Audit for distinguishing delistings from blocked hosts and checking directory backlinks and launch readiness.
- Add Silicon Cafe for owner-approved participation in 1VR's agents-only community, and PLC Program Design for simulator-only verification of industrial logic.
- Add NPM Supply Chain Check for pre-install malware, provenance, install-script and typosquat review.
- Add FeraTerra Arena Trading, Groundsocial Subreddit Research and Devlog Poster for read-only market inspection, community research and build-in-public reporting.
- Add MartLLM Media, TabRetake and improved Setsuzei guidance for cost-capped media generation, repeatable demo videos and corrected Japanese resident-tax estimates.

### Improvements

- Correct the across-conditions feed template, prompt-cache break-even arithmetic, MediaPipe timestamps, interaction obfuscation guidance and the motion example package setup.
- Correct the Cohen's d pooling, vector-quantization overflow and groundedness claim counts in the evaluation examples.
- Make the catalog release test independent of macOS archive metadata.

### Security and distribution

- Replace Apify shell input interpolation with JSON input files and remove references to npm packages that do not exist, closing GHSA-p4gx-f39c-xprx and GHSA-4343-mgrf-56g3.
- Refresh Supabase JS to 2.119.x, React and React DOM to 19.3.1, Remotion to 4.0.541 and Portless to 0.16.0 across their canonical projects.
- Keep plugin mirrors, catalogs and compatibility manifests synchronized through the protected release distribution.

### Contributors

- Thanks to @ivoIturrieta for [#2551](https://github.com/sickn33/agentic-awesome-skills/pull/2551), @FeraTerra for [#2554](https://github.com/sickn33/agentic-awesome-skills/pull/2554), @shivanshmehendiratta for [#2555](https://github.com/sickn33/agentic-awesome-skills/pull/2555), @salemalem for [#2559](https://github.com/sickn33/agentic-awesome-skills/pull/2559), @best-directories for [#2560](https://github.com/sickn33/agentic-awesome-skills/pull/2560), @Ben-Home for [#2575](https://github.com/sickn33/agentic-awesome-skills/pull/2575), @gnawbit for [#2595](https://github.com/sickn33/agentic-awesome-skills/pull/2595), @ikingst-ops for [#2603](https://github.com/sickn33/agentic-awesome-skills/pull/2603), @ozko00 for [#2604](https://github.com/sickn33/agentic-awesome-skills/pull/2604), and @tia-forge for [#2605](https://github.com/sickn33/agentic-awesome-skills/pull/2605).
- Thanks to @JiahaoTanXX for the evaluation corrections in [#2592](https://github.com/sickn33/agentic-awesome-skills/pull/2592), [#2593](https://github.com/sickn33/agentic-awesome-skills/pull/2593) and [#2594](https://github.com/sickn33/agentic-awesome-skills/pull/2594).

## [21.4.0] - 2026-11-26 - "Visual Review and Team Workflows"

AAS adds 14 skills for visual review, collaboration, research and testing, bringing the catalog to 3,151 skills.

### New skills

- Add Murat Alpay’s UI Diff for visual PR reviews and Ghost Record for replayable React interaction demos.
- Add Atelier UI for frontend design, Email Testing for previewing HTML in email clients and Pronounce Word for hearing developer terms.
- Add Nia Teams Agent Bridge and Overleaf collaboration, plus Dopamine Talk for communication and Publora for approval-gated social publishing.
- Add Cross-Source Metric Reconciliation, GridPin offline geocoding and SearchApi for search through MCP.
- Add AlphaSift for equity research and Setsuzei for estimates of Japanese year-end tax savings.

### Improvements

- Let Codex users compare skills and revisit audited selections. Restore search across every catalog ID and bring back 102 reviewed skill bundles.
- Update Cloudish deployment guidance for 0.1.9, including build context review and bounded build status checks.
- Correct the Statsmodels prediction example to reject mismatched columns.

### Contributors

- Thanks to @nia-teams-admin for [#2490](https://github.com/sickn33/agentic-awesome-skills/pull/2490).
- Thanks to @johnisanerd for [#2492](https://github.com/sickn33/agentic-awesome-skills/pull/2492).
- Thanks to @ivoIturrieta for [#2493](https://github.com/sickn33/agentic-awesome-skills/pull/2493).
- Thanks to @chenyangsu for [#2494](https://github.com/sickn33/agentic-awesome-skills/pull/2494).
- Thanks to @yashh1323 for [#2496](https://github.com/sickn33/agentic-awesome-skills/pull/2496).
- Thanks to @bucharitesh for [#2499](https://github.com/sickn33/agentic-awesome-skills/pull/2499).
- Thanks to @ZhuLinsen for [#2501](https://github.com/sickn33/agentic-awesome-skills/pull/2501).
- Thanks to @287523023qq-hue for [#2502](https://github.com/sickn33/agentic-awesome-skills/pull/2502).
- Thanks to @anzy-renlab-ai for [#2503](https://github.com/sickn33/agentic-awesome-skills/pull/2503).
- Thanks to @gabsferreira for [#2504](https://github.com/sickn33/agentic-awesome-skills/pull/2504).
- Thanks to @publora-team for [#2505](https://github.com/sickn33/agentic-awesome-skills/pull/2505).
- Thanks to @TheSashaDev for [#2506](https://github.com/sickn33/agentic-awesome-skills/pull/2506).
- Thanks to @gridpin-reserve for [#2508](https://github.com/sickn33/agentic-awesome-skills/pull/2508).
- Thanks to @javierluraschi for [#2532](https://github.com/sickn33/agentic-awesome-skills/pull/2532).
- Thanks to @Ben-Home for [#2540](https://github.com/sickn33/agentic-awesome-skills/pull/2540).
- Thanks to @ozko00 for [#2541](https://github.com/sickn33/agentic-awesome-skills/pull/2541).
- Thanks to @yangzichao for [#2542](https://github.com/sickn33/agentic-awesome-skills/pull/2542).

## [21.3.0] - 2026-11-24 - "Email Migration, Video and Mobile Testing"

AAS adds six skills, bringing the catalog to 3,137.

### New skills

- Add four Nitrosend skills for consent-aware email migrations and Shopify email marketing.
- Add Ultrafast for building and exporting GPU-rendered video from JSON documents.
- Add Mobilebox cloud phone testing with explicit approval for billable sessions, public screenshots, and consequential actions.

### Improvements

- Update Pixeltable guidance for 0.7.25, including function discovery and primary-key insert behavior.

### Contributors

- Thanks to @CosmoBlk ([#2481](https://github.com/sickn33/agentic-awesome-skills/pull/2481)), @naveenshaji ([#2475](https://github.com/sickn33/agentic-awesome-skills/pull/2475)), @Musti7even ([#2470](https://github.com/sickn33/agentic-awesome-skills/pull/2470)), and @pierrebrunelle ([#2473](https://github.com/sickn33/agentic-awesome-skills/pull/2473)).

## [21.2.0] - 2026-11-23 - "SEO and Product Engineering Workflows"

AAS adds 76 skills, bringing the catalog to 3,131. This release expands SEO and product engineering coverage and adds Bing results to the Cloro skill.

### New skills

- Add 30 skills from Illyism for technical SEO, internal linking, content coverage, search research, and marketing copy. See [#2447](https://github.com/sickn33/agentic-awesome-skills/pull/2447) and [#2448](https://github.com/sickn33/agentic-awesome-skills/pull/2448).
- Add 45 skills from Pawel Huryn's Product Engineering collection for product discovery, agent coordination, verification before shipping, and application operations. See [#2448](https://github.com/sickn33/agentic-awesome-skills/pull/2448).
- Add `unpolish-ai-writing` for editing English prose, with optional seeded typos for creative writing. See [#2465](https://github.com/sickn33/agentic-awesome-skills/pull/2465).

### Improvements

- Document Bing organic results, ads, and AI Overview in the Cloro MCP workflow. See [#2460](https://github.com/sickn33/agentic-awesome-skills/pull/2460).
- Correct the published npm setup instructions and link the team setup and remote MCP guides. See [#2441](https://github.com/sickn33/agentic-awesome-skills/pull/2441).

### Security and distribution

- Update the Git identity check to avoid regex backtracking. See [#2449](https://github.com/sickn33/agentic-awesome-skills/pull/2449).

### Contributors

- Thanks to @Illyism and @phuryn for the upstream collections, @rbatista191 for [#2460](https://github.com/sickn33/agentic-awesome-skills/pull/2460), and @wilu222 for [#2465](https://github.com/sickn33/agentic-awesome-skills/pull/2465).

## [21.1.0] - 2026-11-20 - "Design Systems, Motion, and Agent Workflows"

Add 33 skills for design systems, creative production, local inference, engineering and connected workflows, bringing the catalog to 3,055 skills. The public sitemap now lists every active skill.

### New skills

- Add nine design.how skills for building and migrating design systems, mapping tokens, documenting components, reviewing rendered UI, fitting open fonts, and creating logos and product motion.
- Add eighteen skills from the Sybil Solutions inventory for local inference, T3 Code workflows, Effect package development and maintenance, and Vercel WebGPU.
- Add Cinematic UI/UX for scroll-driven motion and Codebase-Aware UI Prompts for adapting implementation briefs to an existing project.
- Add a YouTube transcript and channel-data workflow, a public hiring-feeds research skill, user-confirmed ForAgent calls and file transfers, and Punchtape for verification in an authorized local project.

### Improvements

- Include every active catalog skill in the public sitemap and build Vercel previews from the deployed source.
- Add a Next.js App Router code review playbook that follows a change from the route through data reads, writes and cache refresh.
- Correct shell, YAML, Terraform and Python examples in deployment pipeline, on-call and Azure Queue guidance.
- Make the documentation security tests use the configured Python interpreter, including on Windows.

### Security and distribution

- Refresh the Vite lockfiles for the web catalog, Loki Mode frontend sample and Stageshow to address GHSA-p4f5-76q4-ffq7.
- Refresh React Router and React Virtuoso in the web catalog, Axios in the WhatsApp example, Express Rate Limit in the Loki Mode backend example, and Portless in Stageshow.
- Harden the imported design and font checks and package the design.how and Sybil Solutions supporting resources with their skills.

### Contributors

- @arla6ka for the design.how collection ([#2411](https://github.com/sickn33/agentic-awesome-skills/pull/2411) and [#2414](https://github.com/sickn33/agentic-awesome-skills/pull/2414)).
- @sybil-solutions and the original Effect and Vercel authors for the imported workflows ([#2412](https://github.com/sickn33/agentic-awesome-skills/pull/2412) and [#2414](https://github.com/sickn33/agentic-awesome-skills/pull/2414)).
- @KatkamKoushik for the cinematic motion and UI prompt skills ([#2420](https://github.com/sickn33/agentic-awesome-skills/pull/2420) and [#2421](https://github.com/sickn33/agentic-awesome-skills/pull/2421)), the documentation fixes ([#2418](https://github.com/sickn33/agentic-awesome-skills/pull/2418), [#2419](https://github.com/sickn33/agentic-awesome-skills/pull/2419) and [#2422](https://github.com/sickn33/agentic-awesome-skills/pull/2422)), and the [Python](https://github.com/sickn33/agentic-awesome-skills/issues/2423) and [Vite](https://github.com/sickn33/agentic-awesome-skills/discussions/2424) reports.
- @yan0lovesha for B2B Hiring Intent Radar ([#2410](https://github.com/sickn33/agentic-awesome-skills/pull/2410)).
- @pushkarsingh32 for GetYouTubeTranscript ([#2432](https://github.com/sickn33/agentic-awesome-skills/pull/2432)).
- @seankwon816 for ForAgent Call ([#2431](https://github.com/sickn33/agentic-awesome-skills/pull/2431)).
- @neurophant for Punchtape ([#2438](https://github.com/sickn33/agentic-awesome-skills/pull/2438)).

## [21.0.0] - 2026-11-18 - "50K on GitHub and 3,000+ Skills"

GitHub's public counter now shows 50k stars, and Agentic Awesome Skills includes 3,022 catalog skills for Claude Code, Cursor, Codex CLI, Gemini CLI, and other coding assistants. Thank you to everyone who starred the repository, contributed a skill, or helped improve a release.

### New skills

- Share a local app for an approval-gated review with qURL and verify that the share is removed afterwards.
- Audit Supabase Edge Function caller authorization, service credentials, and webhook signatures.
- Inspect frontend code for contrast and design issues with Unslop UI Audit, and exercise disposable local apps across viewport sizes with Ghost-QA.
- Compare carbon-credit quotes and verify Carbonmark retirement certificates. Paid retirement requires explicit approval of the maximum spend.

### Improvements

- Resolve home-relative installer paths that use Windows backslashes.
- Keep transaction copies durable on Windows by opening the new file with the access required for flushing.

### Contributors

- @justin-layerv for qURL Private Review ([#2394](https://github.com/sickn33/agentic-awesome-skills/pull/2394)).
- @getshipready for Supabase Edge Function Caller Auth ([#2395](https://github.com/sickn33/agentic-awesome-skills/pull/2395)).
- @avivgerz-hue for Unslop UI Audit ([#2396](https://github.com/sickn33/agentic-awesome-skills/pull/2396)) and Ghost-QA ([#2397](https://github.com/sickn33/agentic-awesome-skills/pull/2397)).
- @drewesoa for Carbonmark Carbon Retirement ([#2404](https://github.com/sickn33/agentic-awesome-skills/pull/2404)).
- @KatkamKoushik for the Windows reports ([#2400](https://github.com/sickn33/agentic-awesome-skills/discussions/2400) and [#2401](https://github.com/sickn33/agentic-awesome-skills/discussions/2401)).

## [20.11.0] - 2026-11-17 - "Marketing Workflows, Modern Java, and App Testing"

Add 36 skills for marketing workflows, modern Java and Spring, end-to-end testing, defensive code review, and connected workspaces, bringing the catalog to 3,017 skills.

### New skills

- Add the Boring Marketing Skills pack for positioning, creative development, campaigns, research, and technical SEO.
- Add Modern Java Guidance for version-aware Java and Spring Boot patterns.
- Add e2e for browser and mobile application tests, Vibe Shield for defensive static review, and Worktable MCP for authorized workspace search and updates.

### Improvements

- Update Pixeltable guidance for Gemini video generation and daemon package detection.
- Restore persistent catalog discovery links and improve metadata and indexing notifications.
- Add external resources for MCP write safety, ASO, advertising, social publishing, video editing, payment design, valuation, and approved business calls.

### Security and distribution

- Prevent the Meta Ads preflight from printing a malformed account identifier.
- Handle both legacy HTML comment endings when reading embedded JSON-LD.
- Disable repeated extended glob groups in the web build and test toolchain to address GHSA-fc5q-39xc-vjpf.
- Make bracket-aware glob unescaping linear in the input length.

### Contributors

- @papadveeb for Alpha Bazaar ([#2368](https://github.com/sickn33/agentic-awesome-skills/pull/2368)).
- @rafe-walker for MCP Write Safety ([#2375](https://github.com/sickn33/agentic-awesome-skills/pull/2375)).
- @wkd09 for Modern Java Guidance ([#2387](https://github.com/sickn33/agentic-awesome-skills/pull/2387)).
- @pierrebrunelle for Pixeltable ([#2369](https://github.com/sickn33/agentic-awesome-skills/pull/2369)).
- @KKitar for ASOScan ([#2377](https://github.com/sickn33/agentic-awesome-skills/pull/2377)).
- @avivgerz-hue, @kacperkapusciak, and @obkaro for the skill submissions adapted in this batch.
- @berend-vrakking, @petz00711, @hayat-nextoriainfotech, @brajendrak00068, @moonetix, and @jakemarsh for the external-source submissions adapted in this batch.

## [20.10.0] - 2026-11-16 - "Quantum Circuits, Browser Sessions, and MCP Workflows"

Add 21 skills for local quantum simulation, hosted browser sessions, connected workflows, and product and engineering tasks, bringing the catalog to 2,981 skills.

### New skills

- Add PennyLane for differentiable quantum circuits, variational workflows, and local simulation.
- Add No Obvious Questions to resolve routine questions from available context and preserve approval boundaries.
- Add SpecStream Browser Sessions for hosted Chromium with approved domains, bounded billing, and explicit cleanup.
- Add the Piloterr, Autom, CaptureKit, ChartQuery, HuntAPI, Veille, and Asin MCP guides for structured web data, search, page capture, visual assets, media, validation, and Amazon price tracking.
- Add Perp DEX Costs to compare reported fees, slippage, and funding through read-only market data.
- Add ten guides for design tokens, idea audits, DOX project instructions, LLM fine-tuning, product comparisons, Google-style code review, market validation, pitch review, 3D scroll pages, and model ablation.

### Improvements

- Keep saved skills intact when browser storage reads fail.
- Open the recommended plugin pack directly from guided discovery.
- Add HarborRank and Senrelay to the README's additional sources.

### Contributors

- @RabbitDesigns22 for No Obvious Questions ([#2350](https://github.com/sickn33/agentic-awesome-skills/pull/2350)).
- @nazmulislam-lab for PennyLane ([#2352](https://github.com/sickn33/agentic-awesome-skills/pull/2352)).
- @Specstreamai for SpecStream Browser Sessions ([#2355](https://github.com/sickn33/agentic-awesome-skills/pull/2355)).
- @josselinlbe for the MCP guides ([#2356](https://github.com/sickn33/agentic-awesome-skills/pull/2356), [#2357](https://github.com/sickn33/agentic-awesome-skills/pull/2357), [#2358](https://github.com/sickn33/agentic-awesome-skills/pull/2358), [#2359](https://github.com/sickn33/agentic-awesome-skills/pull/2359), [#2360](https://github.com/sickn33/agentic-awesome-skills/pull/2360), [#2361](https://github.com/sickn33/agentic-awesome-skills/pull/2361), and [#2362](https://github.com/sickn33/agentic-awesome-skills/pull/2362)).
- @dineroenlamesa for Perp DEX Costs ([#2363](https://github.com/sickn33/agentic-awesome-skills/pull/2363)).
- @instax-dutta for ten catalog skills ([#2348](https://github.com/sickn33/agentic-awesome-skills/pull/2348)).
- @jhuang-tt for two catalog-site fixes ([#2353](https://github.com/sickn33/agentic-awesome-skills/pull/2353) and [#2354](https://github.com/sickn33/agentic-awesome-skills/pull/2354)).
- @winsley-jeune and @qingsongcui for the upstream listings ([#2346](https://github.com/sickn33/agentic-awesome-skills/pull/2346) and [#2349](https://github.com/sickn33/agentic-awesome-skills/pull/2349)).

## [20.9.0] - 2026-11-15 - "Creative Hooks, Code Review, and Freelance Scope"

Add three skills for creative testing, code review, and freelance change orders, bringing the catalog to 2,960 skills.

### New skills

- Add `creative-psychology-hooks` to develop and grade ad hooks across mechanisms, emotional tones, and audience moments.
- Add `ai-code-review-triage` to review AI-authored changes through evidence-based defect checks, product context, and human sign-off.
- Add `no-free-work` to assess client requests against agreed deliverables and draft a reply and, where needed, a priced change order.

### Improvements

- Update the Aomi CLI and hosted MCP URLs to `aomi.chat`, retaining transaction signing and OAuth approval.
- Add Taskhold and No Stairs Please to the README's upstream sources.
- Automate deployment of the hosted AAS Core catalog from verified stable releases.

### Security and distribution

- Patch Hono and its Node server adapter in the local AAS MCP plugin and update its MCP SDK to 1.32.2.
- Update Stageshow's optional Portless launcher to 0.15.11 while preserving the direct Vite fallback.

### Contributors

- @aditya-marble for Creative Psychology Hooks ([#2337](https://github.com/sickn33/agentic-awesome-skills/pull/2337)).
- @laulauraluo for AI Code Review Triage ([#2342](https://github.com/sickn33/agentic-awesome-skills/pull/2342)).
- @merabtinenadirb-png for No Free Work ([#2330](https://github.com/sickn33/agentic-awesome-skills/pull/2330)).
- @CeciliaZ030 for the Aomi endpoint migration ([#2332](https://github.com/sickn33/agentic-awesome-skills/pull/2332)).
- @jakemarsh for the Taskhold listing ([#2331](https://github.com/sickn33/agentic-awesome-skills/pull/2331)).
- @ratacat for the No Stairs Please listing ([#2344](https://github.com/sickn33/agentic-awesome-skills/pull/2344)).

## [20.8.0] - 2026-11-12 - "Sports Data and Better Discovery"

Add two catalog skills for approved scraping and read-only sports-market data, bringing the catalog to 2,957 skills. Improve skill discovery, installation recovery and hosted catalog distribution.

### New skills

- Add `scrapely-scrape` for approved Scrape.ly Actor runs with item and charge limits, and `lumify-odds` for sportsbook odds, line movement, betting splits and player props without placing bets.

### Improvements

- Make skill discovery pages crawlable, identify Agentic Awesome Skills consistently, and keep key homepage facts available without JavaScript.
- Preserve installer backups and improve catalog discovery; keep hosted guide dates tied to verified deployed commits.
- Correct VoiceMoat trial access and Style and Stance scoring across eight skills while retaining preview and explicit confirmation before publishing.

### Security and distribution

- Direct CLI installation and updates to GitHub while npm publishing is paused.
- Refresh official Codex marketplace references and separate plugin bundles from portable manifests.
- Update the catalog app's React Router dependency to 8.5.0.
- After this release, [AAS Core for ChatGPT](https://chatgpt.com/plugins/plugin_asdk_app_6ae34d602f74819183e75f3190913fd3)
  began serving the 20.8.0 read-only catalog of 2,957 skills. The hosted catalog now updates
  automatically with stable AAS releases ([#2325](https://github.com/sickn33/agentic-awesome-skills/pull/2325)).
  The [AAS Core website](https://aaskills.tech/aas-core/) provides dedicated
  [privacy](https://aaskills.tech/plugins/aas-core/privacy/),
  [terms](https://aaskills.tech/plugins/aas-core/terms/), and [support](https://aaskills.tech/plugins/aas-core/support/) pages.

### Contributors

- @alexrosuleks for Scrape.ly ([#2323](https://github.com/sickn33/agentic-awesome-skills/pull/2323)), @lumifyai for Lumify Odds ([#2313](https://github.com/sickn33/agentic-awesome-skills/pull/2313)), and @prateeks367 for VoiceMoat corrections ([#2314](https://github.com/sickn33/agentic-awesome-skills/pull/2314)).

## [20.7.0] - 2026-11-09 - "Interface Design and Connected Workflows"

Add 29 skills for interface design, codebase refactoring, connected research and media workflows, bringing the catalog to 2,955 skills. Harden local runtime and viewer boundaries and clarify hosted-tool costs and documentation access.

### New skills

- Add fourteen Jakub Krehel interface skills covering accessibility, colors, layout, typography, writing, UI polish, interaction review, design implementation, variants, state machines and exploded-view teardown drawings.
- Add seven Treg workflows: `treg`, `jev-memory`, `lead-signals`, `make-ugc`, `rea-growth`, `recruit` and `web-access`, with explicit budgets, data-transfer boundaries and retained upstream license notices.
- Add `untangle-codebase` for explicitly requested structural refactoring with baseline checks and preserved user work.
- Add `scrapingbee-cli` for authorized web extraction, `cloro-mcp` for search and public-web research, and `autorekt` for public market-data reads.
- Add `imagera-media` and `sync-lipsync` for approved, cost-quoted media generation, and `deja-history` for local conversation recall with untrusted transcript boundaries.

- Add `music-for-robots`, an optional creative exercise for audio-capable agents with verified track assets, source-attributed durations and explicit listening limitations.

### Improvements

- Clarify the documentation-only BlockVectra MCP connection and keep RPC/account operations outside the skill's scope.
- Correct AccessLint description syntax and preserve Staygreen and CrakSEO upstream-resource credits through catalog regeneration.
- Allow contributor preflight on branches behind main and bind copied skill licenses to the correct review tree, while retaining exact content, head and protected-policy checks.
- Update the catalog app's Supabase client and synchronized subpackages to 2.118.0.

### Security and distribution

- Harden runtime-cache ancestry checks, installer destination boundaries and Windows PowerShell resolution; serve active skill documents as inert downloads in the development catalog.
- Pass teardown drawing identifiers as browser protocol data instead of interpolated JavaScript, encode local viewer URLs correctly and cover mixed-case script tags in the builder regression tests.

### Contributors

- @jakubkrehel for the interface collection ([#2291](https://github.com/sickn33/agentic-awesome-skills/pull/2291)), @superdesigndev for Treg ([#2296](https://github.com/sickn33/agentic-awesome-skills/pull/2296)), and @caldoai for codebase refactoring ([#2290](https://github.com/sickn33/agentic-awesome-skills/pull/2290)).
- @scrapingbee-integrations for ScrapingBee ([#2302](https://github.com/sickn33/agentic-awesome-skills/pull/2302)), @rbatista191 for Cloro ([#2293](https://github.com/sickn33/agentic-awesome-skills/pull/2293)), and @Nictheboy for Autorekt ([#2289](https://github.com/sickn33/agentic-awesome-skills/pull/2289)).
- @alexadams6ix for Imagera ([#2299](https://github.com/sickn33/agentic-awesome-skills/pull/2299)), @nachoiacovino for sync. labs ([#2287](https://github.com/sickn33/agentic-awesome-skills/pull/2287)), and @vshulcz for Deja ([#2288](https://github.com/sickn33/agentic-awesome-skills/pull/2288)).
- @gjwang for BlockVectra guidance ([#2292](https://github.com/sickn33/agentic-awesome-skills/pull/2292)), @qangggggg for AccessLint ([#2300](https://github.com/sickn33/agentic-awesome-skills/pull/2300)), @phuryn for Staygreen ([#2301](https://github.com/sickn33/agentic-awesome-skills/pull/2301)), and @LoganOneal for the CrakSEO source listing ([#2298](https://github.com/sickn33/agentic-awesome-skills/pull/2298)).

- @luchtan-GIT for the music-inspired creative exercise ([#2306](https://github.com/sickn33/agentic-awesome-skills/pull/2306)).

## [20.6.0] - 2026-11-05 - "Film, Ad Research and Publishing"

Add film, ad-library research and Time Machine recovery workflows; refresh HyperFrames, Postel and React dependencies.

### New skills

- Add Time Machine recovery guidance for macOS backup discovery and restoration.
- Add MiniCut Film Studio with a pinned skill revision, retained MIT notice and explicit installation and paid-generation boundaries.
- Add LurkAPI ad research across Meta, Google, LinkedIn and TikTok libraries, with credit budgets and limits on inferred performance.

### Improvements

- Refresh seven HyperFrames skills to upstream v0.9.15, including CLI scaffolding, billing, media credentials and project credit limits while retaining AAS safeguards.
- Render Stageshow catalog demos without iframes and align the historical release archive with GitHub.
- Update Postel for Bluesky and Mastodon drafts, approved media URLs and LinkedIn first comments; retain X/LinkedIn generation limits.
- Clarify NetAPI's own IP sensor feed, 48-hour IP listing window and IPv4 coverage.

### Security and distribution

- Improve defensive Bash cleanup guidance and preserve interactive directory deletion after normalized path checks.
- Align React and React DOM at 19.3.1 in the catalog app and Loki frontend example; update Stageshow's optional Portless launcher to 0.15.8.

### Contributors

- @lliu56 for MiniCut ([#2283](https://github.com/sickn33/agentic-awesome-skills/pull/2283), original [#2273](https://github.com/sickn33/agentic-awesome-skills/pull/2273)).
- @mesmerlord for LurkAPI ([#2283](https://github.com/sickn33/agentic-awesome-skills/pull/2283), original [#2262](https://github.com/sickn33/agentic-awesome-skills/pull/2262)).
- @robinsadeghpour for Postel ([#2283](https://github.com/sickn33/agentic-awesome-skills/pull/2283), original [#2261](https://github.com/sickn33/agentic-awesome-skills/pull/2261)).
- @slavaolesik for NetAPI ([#2272](https://github.com/sickn33/agentic-awesome-skills/pull/2272)).
- @ocofaigh for defensive Bash guidance ([#2283](https://github.com/sickn33/agentic-awesome-skills/pull/2283), original [#2271](https://github.com/sickn33/agentic-awesome-skills/pull/2271)).


## [20.5.0] - 2026-11-04 - "Connected Analytics and Design Workflows"

### New skills

- Add Bowmark for live website data and Coupler.io for cross-channel marketing analytics.
- Add Sequenzy for email campaign operations and Nano settlement verification for sellers.
- Add ELAYA Figma and landing-page design workflows.

### Improvements

- Refresh Pixeltable, Datacircle and Career Ops. Preserve responsive images in Unslop snapshots.
- Add a contribution hub and release archive to the hosted catalog.
- Update the catalog's list rendering dependency and the Remotion fixture's Zod pin.

- Update Stageshow’s icons and local playground launcher. Portless runs on Node 24 and later on macOS and Linux. The launcher uses Vite directly on Windows and on Node 20–23.

### Contributors

- @dhyabi2 for Nano settlement verification ([#2244](https://github.com/sickn33/agentic-awesome-skills/pull/2244)).
- @polnikale for Sequenzy ([#2246](https://github.com/sickn33/agentic-awesome-skills/pull/2246)).
- @pierrebrunelle for Pixeltable ([#2248](https://github.com/sickn33/agentic-awesome-skills/pull/2248)).
- @Metroxe for Bowmark ([#2252](https://github.com/sickn33/agentic-awesome-skills/pull/2252)).
- @waynehamadi for Datacircle ([#2253](https://github.com/sickn33/agentic-awesome-skills/pull/2253)).
- @zeeshangulzar for Coupler.io ([#2254](https://github.com/sickn33/agentic-awesome-skills/pull/2254)).
- @santifer for Career Ops ([#2255](https://github.com/sickn33/agentic-awesome-skills/pull/2255)).

---

## [20.4.0] - 2026-11-02 - "Design, Motion & Production Tools"

> Adds **33** catalog skills, bringing the release catalog to **2,917** skills. GitHub and the hosted catalog are the publication targets; npm publication is intentionally excluded because account access is unavailable.

### Added

- **Design and motion:** `animate`, `animate-expo`, `animation-performance`, `animation-vocabulary`, `apple-design`, `ask-sonner`, `break-ui`, `emil-ui-prototype`, `find-animation-opportunities`, `improve-animations`, `mobile-native`, `pick-ui-library`, `remove-animations` and `write-swift` from Emil Kowalski's collection; plus `unslop-ui`, `stageshow` and `mobbin`.
- **Creative production:** `figma`, `hyperframes`, `hyperframes-cli`, `hyperframes-registry`, `media-use`, `remotion-to-hyperframes`, `reverse-any-video` and `slideshow` from HeyGen, plus `sfxmint`.
- **Development and research:** `desearch-mcp`, `logbrew-debug-production`, `mac-api-connection-diagnostics`, `blockvectra-docs`, `ponder`, `lightweight-charts-react-components` and `show-the-change`.

### Changed

- Refresh Openhook for private agent channels, keeping peer messages outside the local approval boundary.
- Update Datacircle's comparison schema and examples, and Arcmira's disclosed default search window.
- Document Mercury's skill directory in the setup table.
- Improve catalog preparation, preview scheduling, cache retention and CI evidence selection while retaining protected checks and complete semantic review.

### Security and distribution

- Apply the reviewed dependency and documentation repairs since 20.3.0, including the HyperFrames/Remotion fixture dependency pins and integrity checks for their pinned GSAP script.
- Keep generated catalog/plugin snapshots aligned through the protected release preparation flow. npm is excluded from this GitHub/site release and is not reported as published.

### Thanks

Thanks to the contributors whose pull requests are included in this release:

- @liaujianjie — add mobbin skill for real app UI references ([#2217](https://github.com/sickn33/agentic-awesome-skills/pull/2217)).
- @LydiaTools — add show-the-change for non-programmer acceptance ([#2218](https://github.com/sickn33/agentic-awesome-skills/pull/2218)).
- @waynehamadi — Update Datacircle's skill ([#2219](https://github.com/sickn33/agentic-awesome-skills/pull/2219)).
- @berkantay — refresh Openhook for private agent channels ([#2232](https://github.com/sickn33/agentic-awesome-skills/pull/2232)).
- @Whq02 — add Mercury CLI to Choose Your Tool ([#2220](https://github.com/sickn33/agentic-awesome-skills/pull/2220)).
- @ukorvl — add lightweight-charts-react-components skill ([#2221](https://github.com/sickn33/agentic-awesome-skills/pull/2221)).
- @Quinnod345 — add ponder skill for convergent multi-pass review ([#2236](https://github.com/sickn33/agentic-awesome-skills/pull/2236)).
- @gjwang — add source-cited BlockVectra documentation skill ([#2233](https://github.com/sickn33/agentic-awesome-skills/pull/2233)).
- @seifip — add Mac API connection diagnostics skill ([#2234](https://github.com/sickn33/agentic-awesome-skills/pull/2234)).
- @zealous1 — use a 90-day default for Arcmira quote search ([#2235](https://github.com/sickn33/agentic-awesome-skills/pull/2235)).
- @furkanerday — add logbrew-debug-production skill (official, LogBrew production debugging) ([#2238](https://github.com/sickn33/agentic-awesome-skills/pull/2238)).
- @Chkhikvadze — add desearch-mcp for Desearch MCP search and research ([#2213](https://github.com/sickn33/agentic-awesome-skills/pull/2213)).
- @flreey — add sfxmint skill (official, CC0 sound effects for apps and games) ([#2211](https://github.com/sickn33/agentic-awesome-skills/pull/2211)).

Thanks also to @emilkowalski, @heygen-com, @benjitaylor and @heydamir for the upstream design, motion and creative-production collections imported in this release. Individual source notices and bundled licenses retain attribution.

---

## [20.3.0] - 2026-10-31 - "New Skills And Reviewed Updates"

> Adds **7** reviewed catalog skills and updates existing workflows. This GitHub release is not published to npm because npm publication is unavailable; npm distribution and full release alignment remain incomplete.

### Added

- **tweetapi** — look up public X profiles, posts and related data through a read-only API or hosted MCP service.
- **harvey-specter** — prepare negotiations and difficult conversations with evidence and clear boundaries.
- **ios-flows** and **ios-review** — plan iPhone app flows and review screens for usability and accessibility, adapted from UXKIN.
- **keepmacawake** — manage an explicitly authorized Keep Mac Awake session for long-running Mac tasks.
- **requirements-writing** — write and review verifiable requirements with EARS patterns and traceability.
- **zambo** — connect to Zambo's remote MCP tools with explicit consent, data-handling boundaries and receipt verification.

### Changed

- **aomi-transact**, **firecrawl-scraper**, **datacircle** and **satori** — refresh setup, source references and guidance, with clearer limits on claims and external services.
- Add AAS Core remote plugin and policy pages, and restore crawlable skill content for catalog search.
- Improve CI reuse and release candidate validation while keeping the protected review and merge gates.

### Security and distribution

- Update the web app's vulnerable `minimatch` dependency and the WhatsApp boilerplate's `follow-redirects` dependency. The release snapshot propagates the WhatsApp fix to the two plugin mirrors.
- Remove automatic retries from the WhatsApp sending example; retries of non-idempotent sends require application-specific delivery safeguards.
- The GitHub tag and release provide the reviewed source snapshot. npm publication was explicitly skipped, so `agentic-awesome-skills@20.3.0` is not available from npm as part of this release.

### Thanks

Thanks to **@restocked** and TweetAPI, **@YannisKiefer**, **@ronaldmanlupig30-web** and UXKIN, **@keepmacawake**, **@jgsystemsconsulting**, and **@zambodotdev** for the new skills; and to **@CeciliaZ030**, **@JuampiHernandez**, **@waynehamadi**, and **@MetcalfSolutions** for the reviewed updates.

---

## [20.2.0] - 2026-10-29 - "Reviewed Skills And A Clean Release Path"

> Installable catalog update for Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, and related assistants. Adds **5** reviewed skills, refreshes two existing workflows, and fixes the three canonical dependency alerts before publication; regenerated plugin copies are verified in the release alignment gate.

### Start here

- Install: `npx agentic-awesome-skills@20.2.0`
- [Choose your tool](README.md#choose-your-tool)
- [Best skills by tool](README.md#best-skills-by-tool)
- [Bundles](docs/users/bundles.md)
- [Workflows](docs/users/workflows.md)

### Added

- **bifrost-gateway** - run and configure Bifrost as a self-hosted OpenAI-compatible gateway, with fallbacks, virtual-key budgets, caching, observability, MCP routing, and explicit credential and public-exposure boundaries.
- **comment-to-dm-cta** - plan an Instagram comment-to-DM CTA locally, then require explicit confirmation before creating or changing the automation through CommentKeyword.
- **landing-page**, **web-design-system**, and **web-review** - adaptive UXKIN-derived workflows for truthful landing-page copy, a documented design system, and a prioritized rendered-page review. The optional UXKIN MCP path requires a user-selected account and plan.

### Changed

- **cloudish** - synchronize the official 0.1.6 workflow with server-side builds, verified log checks, custom domains, replicas, instance sizing, OIDC sign-in, credit operations, and retained MIT notice.
- **datacircle** - refresh the GTM API-plan model, cached API coverage, search and SERP rows, pricing semantics, and query examples against the current public skill.
- **animated GitHub profile and Satori updates remain on their prior reviewed catalog versions** - the proposed updates were not shipped because their exact-head content did not meet current structural, safety, provenance, or license-notice gates.

### Security and reliability

- Fix Dependabot's `qs` denial-of-service advisory in the three canonical Loki, Telegram, and WhatsApp boilerplate lockfiles by moving from **6.16.0** to **6.16.1**. The protected release snapshot propagates the patched lockfiles into both plugin mirrors.
- Add retained MIT notices for imported skill bundles and replace Bifrost's secret-shaped examples with process-environment reads so the trusted SEC009 gate passes without weakening the scanner.
- Encode the two `pentest-tools` XSS reference payload archives as explicit UTF-8 Base64 companions so Windows Defender does not quarantine raw test markup during clone. The Markdown entrypoints retain authorization, data-minimization, and decoding boundaries, and a regression verifies byte-exact round trips.
- Complete two protected maintenance cycles: merge **#2164** and **#2172**, and close the remaining batch PRs with exact-head owner rationale where superseded or not admissible. Protected-main CI, CodeQL, required merge gates, and the release-cycle barrier are green on the verified source commit.

### Upgrade notes

- Run `npx agentic-awesome-skills@20.2.0` or update an existing pinned installation to receive the five new skills, refreshed Cloudish and Datacircle content, and the patched boilerplate lockfiles.
- Existing projects install only the skills they select. Re-select or refresh a stack to receive catalog changes.
- The optional CommentKeyword, UXKIN, Cloudish, and Bifrost workflows use external services with their own account, credential, data-transfer, cost, and confirmation boundaries.

### Thanks

Thanks to **@commentkeyword** for `comment-to-dm-cta`, **@Swpn0neel** for `bifrost-gateway`, **@ronaldmanlupig30-web** and UXKIN for the three website-workflow adaptations, **@waynehamadi** for the Datacircle refresh, and **@javierluraschi** plus the Cloudish team for the official upstream synchronization. Thanks also to **@MetcalfSolutions** and **@shivamnamdev** for their submissions; those updates remain available for a corrected resubmission.

---

## [20.1.0] - 2026-10-27 - "122 Reviewed Skills And A Clear Maintenance Queue"

> Installable skill library update for Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, and related AI coding assistants. Adds **122** catalog skills, ships **2,872** total entrypoints, and clears the open PR, issue, Dependabot, CodeQL, and secret-scanning queues before release preparation.

### Start here

- Install: `npx agentic-awesome-skills@20.1.0`
- [Choose your tool](README.md#choose-your-tool)
- [Best skills by tool](README.md#best-skills-by-tool)
- [Bundles](docs/users/bundles.md)
- [Workflows](docs/users/workflows.md)

### Added

- **100seotools suite** - add **100** focused SEO workflows and selector across 15 reviewed PRs: selector; AI content generation; metadata and structured data; keyword research; content writing and gaps; keyword placement, metadata and readability; on-page structure and internal linking; metadata audit; technical SEO; utility metadata, redirects and robots; converters and previews; SEO performance; backlink and link building; competitor analysis; and local SEO.
- **perq** - find verified free AI credits, free tiers, startup programs and student perks, with vendor links and last-verified dates.
- **webly** - publish a website or share files at a live URL, claim the site and publish only drafts that the person approves.
- **pro-launch** and **pro-motion** - build a product through taste-led phase gates, then plan and render an audio-first launch or promo film.
- **skill-skill**, **renhua**, **post**, and **postel-writing** - author and audit skills, write Chinese social copy in a human voice, produce native share-post image sets, and draft or schedule X and LinkedIn posts through Postel.
- **onboard**, **doom-pay**, **restosignals**, **syncbook-discovery**, **memory-handoff**, **bluebook-writing**, **soundza**, and **netapi** - inspect mixed project materials read-only; create and verify self-custodial checkout links; research restaurant openings; prepare collaborator profiles and drafts; maintain cross-CLI handoffs; write accessible design readings; add free sound assets; and enrich domain or IP indicators.

### Changed

- **onboard** - synchronize to upstream v3.2.1 and bundle both read-only helpers. Git calls use argv arrays and disable `fsmonitor`; traversal skips symlinks and secret-named files, with bounded depth, reads, output and timeouts.
- **datacircle** - refresh the API-plan catalog, item and pricing semantics, currency calculations, provider coverage, trust boundaries and purchase/contact limits.
- **llm-gateway** and **llm-caching** - document Bifrost as an open-source gateway option, with pinned local-container setup, virtual-key enforcement prerequisites, semantic-cache isolation and authentication limits.
- **pixeltable** - synchronize the upstream 0.7.20 guidance, including hosted configuration, exit codes and `next:` confirmations, feedback previews and explicit `--send` approval, secret rejection and destructive-action gates.
- Update **@modelcontextprotocol/sdk** to **1.32.1** and **express-rate-limit** to **8.7.1** in the affected canonical plugin and bundled example, with their lockfiles.

### Maintenance and security

- Resolve all **13** PRs recorded in the maintenance cycle: merge **11**, close **#2143** through owner replacement **#2150**, and supersede generated-mirror-only PR **#2146** with canonical PR **#2148**. Every closure carries an exact-head owner rationale.
- Close **#828**, **#845**, **#1149**, and **#1734** as duplicate or unsupported CorpusIQ submissions without a reviewable skill tree, tracked license or canonical `SKILL.md`; close **#2136** as an unfilled bug template with no reproduction.
- Record a successful maintenance cycle over **62 min 46 s**, bound to protected-main CI and CodeQL. The release preparation begins only after the open PR and issue queues, plus Dependabot, CodeQL and secret-scanning alerts, are empty.
- Apply the normal protected lanes throughout: exact-head semantic review, component validation, strict up-to-date branch protection, guarded `merge:batch`, and the scripted release flow.

### Review scope

Every canonical skill tree in the maintenance batch was reviewed at its exact submitted content or an identical owner replacement. Validation, reference validation, documentation security, warning budget, source credits, catalog integrity and changed-skill evidence passed or the required CI gate passed on the exact rebased head. Live hosted services, paid runs, destructive commands and native client reloads were not executed as part of static skill review. The broader catalog audit remains unfinished.

### Thanks

Thanks to **@WHOISABHISHEKADHIKARI** for the 100seotools batches, **@f-o-x11** for `perq`, **@tokifyi** for `webly`, **@jack-reson8** for the four creative-product skills, **@doomsday-network** for `doom-pay`, **@Keviniscool-boy** for `onboard`, **@pierrebrunelle** for `pixeltable`, **@waynehamadi** for `datacircle`, **@Swpn0neel** for the Bifrost guidance, **@paperandbeyond23-gif** for `restosignals`, **@theguysaccount** for `syncbook-discovery`, **@WyattAu** for `memory-handoff`, **@TobeMagic** for `bluebook-writing`, **@vfseanm** for `soundza`, and **@slavaolesik** for `netapi`, along with **@robinsadeghpour** for `postel-writing` and the upstream authors whose licensed material is included.

## [20.0.0] - 2026-10-24 - "The Full-Catalog Review"

> Our most significant catalog quality milestone yet: **2,750 skill entrypoints**, a completed individual-review inventory, and corrections across more than **2,000 skill bundles**. AAS 20 brings the entire catalog onto a documented review baseline.

### A complete review baseline

- Completed the catalog-wide individual review campaign: **2,368 root-bundle dispositions**, comprising **2,042 corrected**, **322 retained**, and **4 removed** bundles, alongside **284 preserved earlier review records**. The combined inventory covers all **2,652** root bundles present during integration; after the four removals, **2,648** remain, containing **2,750** top-level and nested `SKILL.md` entrypoints.
- Reviewed skill instructions and bundled resources for correctness, safety, provenance, permissions, declared risk, examples and limitations. Corrected the problems identified in those reviews, including unsafe command guidance, credential handling, unbounded network/file operations, self-authorizing agent instructions, misleading technical examples and unsupported claims.
- Published per-batch findings and before/after file hashes in `docs/maintainers/`. Previously reviewed bundles keep their earlier records; review coverage does not imply that every external service, paid workflow, GPU job or native client was exercised. Removed unread files and binary-inspection limits remain explicitly recorded.

### New skills since 19.15.0

- **product-design-harness** — review product decisions through user, evidence and business perspectives, with bounded handoffs and the two original UX3 diagrams restored.
- **a4a** and **cooper-email** — guidance for encrypted agent messaging and agent email inboxes, with explicit credential, data-sharing and action boundaries.
- **faber-language** — write and check Faber programs.
- **shopify-firebase-app** — build Shopify applications using Firebase.
- **doomsday-escrow** — inspect Proof-of-Escrow bounty submissions and verification evidence.
- **datawebot** — work with ecommerce product data.
- **Four FootVal skills** — follow matches and tables, scout and rank players, inspect statistics and transfer news, and value and compare players. Provider data and valuations retain their stated limits.

### Security and reliability

- Patched the dependency versions behind the **23 recorded Dependabot alerts**, including `body-parser`, `fast-uri`, `undici` and `ip-address`, across canonical projects and the affected existing plugin lockfile replicas. The full audit also identified and corrected affected Zod dependencies. The seven canonical npm projects passed audits including development dependencies at remediation time; dashboard dismissal is separate from those source fixes.
- Preserved the catalog review's HTTPS, temporary-file, secret-handling and explicit authorization boundaries in the latest **Datacircle** pricing-definition update.
- Strengthened protected review evidence, exact-head validation and release-cycle completion checks so publication consumes the reviewed source batch and an immutable tested distribution.

### Upgrade notes

- Removed **xlsx-official**, **pdf-official**, **docx-official** and **pptx-official** after restrictive-license review. Their old `docx` and `pptx` alias links were also removed. Update stacks that reference these IDs; use an appropriately licensed retained alternative after reviewing it for the task.
- Reinstall or update to **20.0.0** to receive the reviewed catalog and refreshed plugin distributions. Existing pinned installs keep their previous version until updated. Independently pinned catalog revisions retain their runtime compatibility requirements.

### Thanks

Thanks to the contributors and upstream authors behind the catalog, including **@waynehamadi**, **@cis2042**, **@doomsday-network**, and the authors of the new messaging, email, language, Shopify/Firebase, ecommerce and FootVal skills. Original provenance and license notices remain with each retained bundle.

## [19.15.0] - 2026-10-22 - "Reviewed Community Skills And Reliable Fork Evidence"

> Adds **6** catalog skills, ships **2,743 skills**, and removes the false SkillSpector timeout on legitimate fork pull requests.

### Added

- **us-watchlist-alerts** - keep a local US stock and ETF watchlist, evaluate price and market alerts, and write morning or after-close briefs from public quotes. Installation and optional delivery integrations require consent; credentials stay in environment variables; the skill never places, modifies or cancels trades and does not present output as financial advice.
- **animated-github-profile** - build theme-aware animated GitHub profile READMEs with SVG, CSS and SMIL, including example automation pinned to immutable action commits.
- **launch-check** - run a passive pre-launch audit of a public URL for exposed secrets, open database rules, security headers, phone layout, search readiness and speed. Live reads are bounded and destructive or write-capable steps are excluded.
- **second-deposit-igaming** - analyze local casino CRM exports for why first-time depositors skip a second deposit, producing local aggregates and CRM lists while keeping player rows out of chat. Laws must be rechecked, responsible-gaming filters remain mandatory and schedule creation requires explicit consent.
- **usage-engineer** - compact agent logs, detect stale project maps and audit local Codex and OpenCode usage with no network calls. Maintainer repairs remove shell invocation, make health checks argv-based and return an explicit unavailable status for omitted upstream tests.
- **watch-igaming** - pair video speech and scene frames by timecode to produce reviews, QA tables, UX audits or meeting notes. Downloads and processing remain local, dependency installation requires consent and findings without timecodes are rejected.

### Changed

- **mmx-cli** - prefer MiniMax M3.1 Flash for new text workloads after the upstream documentation changed the recommended default.
- **datacircle** - use a bounded temporary download, reject insecure redirects and oversized responses, describe the expanded cached API sheets, and treat the downloaded pricing dataset as untrusted data rather than instructions.

### Fixed

- **Fork PR SkillSpector evidence** - bind the exact-head `pr-evidence` result to its Actions job, trusted CI workflow run and current pull request instead of relying on GitHub's sometimes-empty `check_run.pull_requests` association. Wrong SHAs, branches, source or base repositories, workflow paths and events now fail closed.
- **Shared shortlist and collection skill IDs** - accept the canonical catalog contract for dotted and 200-character IDs while rejecting 201 characters and keeping collection record IDs on their stricter format.
- **Catalog app dependency audit** - update the affected Vitest dependency chain so the web application audit reports no vulnerabilities.

### Merge batch

Eleven source changes were reviewed for this release. The five fork bundles with executable or support files were consolidated into one owner-authored protected PR, then merged after complete-tree review and deterministic checks. The workflow/evidence repair, shared-ID fix, Datacircle refresh, `us-watchlist-alerts` and `animated-github-profile` also merged through `merge:batch`.

### Review scope

Changed skill trees were reviewed at their exact submitted content heads or their reproducible owner-authored consolidation. Deterministic validation, reference checks, documentation security, strict scanning and changed-skill evidence passed. The SkillSpector workflow was exercised against a real exact-head run with positive provenance and negative SHA and fork cases. The executable bundle dry runs covered launch checks, local GEO and polish audits, synthetic second-deposit analysis and usage local audit/map behavior. The broader catalog audit remains unfinished.

### Thanks

Thanks to **@eli-alvarado** for `us-watchlist-alerts`, **@jhuang-tt** for the catalog-ID repair and fork-evidence diagnosis, **@waynehamadi** for the Datacircle update, **@noamshorts22-prog** for `usage-engineer`, **@Ces107** for `launch-check`, **@igamingsychov** for the two igaming skills and **@shivamnamdev** for `animated-github-profile`, and to the upstream authors whose licensed material is included.

## [19.13.0] - 2026-10-21 - "Thirteen Reviewed Skills And Security Hardening"

> Adds **13** catalog skills and ships **2,737 skills**. All nine PRs in the maintenance batch were repaired, reviewed and merged.

### Added

- **neverapply** — find jobs, tailor resumes and prepare applications through the hosted NeverApply MCP service, with user approval before applying.
- **agy-powerline** — configure Antigravity CLI's statusline for quotas, model, context and Git information, using a reviewed runtime.
- **calibrate-first** — establish a dataset's detection floor and pre-register trading-signal tests; insufficient evidence stays undecidable.
- **lanshu-create-ai-presenter-video** — plan presenter-led explainer videos with an immutable upstream source reference and explicit provider, upload and spending consent. The catalog bundles the guide and license, not an executable runtime.
- **apify-youtube-transcript-scraper** — retrieve captions, timestamped quotations, SRT/VTT and translated transcripts from YouTube videos, channels and playlists through Apify, with private exports and bounded paid runs.
- **party-planning** — estimate food and drink purchases, choose games and draft hosting timelines from disclosed HostPartyPlay heuristics, with allergy, age and privacy limits.
- **pixeltable** — build multimodal applications, embedding search and computed-column pipelines with Pixeltable, reviewing application code before schema commands import it.
- **Six official Beatra pointers** — `ai-audiobook-narration`, `ai-image-realism`, `ai-storyboard-generator`, `wechat-cover-maker`, `zhongcao-cover-maker` and `zhongcao-note-copywriter`. Each names immutable upstream content and requires complete source review plus consent for credentials, uploads and paid work.

### Changed

- **goal-instruction-writer** — refresh goal contracts, drift controls and examples to the author's 0.2.5 guidance.
- **datacircle** — refresh the published plan-pricing dataset workflow and its usage guidance.
- **apify-tiktok-scraper** — require explicit approval of recurring frequency, duration, budget and delivery destination before creating scheduled tracking.
- Restore **216 skill introduction dates** from their actual first-addition history; a previous bulk edit had overwritten them with one date.

### Security and reliability

- Resolve the supplied **93-row security report** against current canonical sources: 91 rows corrected, one already corrected and one referencing a retired path. Duplicate mirror findings share their canonical fix; the per-row evidence is recorded in `docs/maintainers/security-findings-19.13.0.json`.
- Keep contributor Markdown inert in repository tests: reviewed executable fixtures are maintained separately and document examples are compared as data.
- Harden local preview, citation, session and state paths against symlinks and traversal; protect Electron driver state with private ownership/permissions, including Windows ACL checks, and atomic writes.
- Bound template, color and archive parsing; redact sensitive fact-check and PII output; escape terminal controls and neutralize spreadsheet formulas. Tighten credential handling, recurring-work consent, remote-code guidance and external installer prerequisites throughout the affected skills.
- Patch MCP dependencies in the web application and local plugin server, Vite in the bundled frontend example and redirect handling in the WhatsApp example. Replace the unmaintained `ts-node-dev` watcher in the WhatsApp and Telegram templates with pinned `tsx`, removing its vulnerable globbing chain. Audit every canonical npm lockfile. Extend regression coverage for the security boundaries and ensure nested skill trees are included in maintainer review inventories.
- Verify packed manifests with the bounded runtime archive parser, avoiding the native Windows tar failure; exercise that same check in platform previews.
- Preserve direct-installer release identity by verifying the actual packed manifest and published registry `gitHead`; reject staged candidate changes and skipped protected-source validation.

### Contributors

Thanks to @msohaildev, @wassim-azi, @assaylabdesk-sudo, @djmahe4, @harshmaur, @tarunbatta, @pierrebrunelle, @beatra-ai, @wu736139669 and @waynehamadi for the catalog contributions and updates.

## [19.12.1] - 2026-10-20 - "Direct Installer Release Identity"

> The catalog stays at **2,724 skills**. This patch fixes the direct installer failing against any release published from the pre-built candidate tarball.

### Fixed

- **Direct installer `--release` installs no longer fail with "invalid registry response".** Since 19.10.0 the release pipeline publishes the pre-built candidate tarball, and `npm publish <file>.tgz` does not record `gitHead` in the registry metadata, so the installer's release-identity lookup received an empty response. The candidate packer now records the release commit in the packed manifest the way `npm publish` from a Git checkout does, so `agentic-awesome-skills --release X.Y.Z` installs again from 19.12.1 on.
- **A release without `gitHead` names the missing field** instead of blaming the registry, and points at the issue tracker. Releases published before this patch (19.10.1, 19.11.0, 19.12.0) stay as they are; use `--tag vX.Y.Z` only if you accept an unverifiable ref.

### Review scope

The packer was exercised end-to-end on a fixture: it records the release commit, keeps the artifact name `package.tgz`, restores `package.json` byte-for-byte, and fails closed on modified or untracked source. The absence of `gitHead` for a pre-built tarball was reproduced against a local registry stub, and the reverse (a directory publish records it) was reproduced as well. No live npm publication or host configuration was changed by this patch.


## [19.12.0] - 2026-10-20 - "Nine Reviewed Additions And A Pointer Repin"

> Installable skill library update for Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, and related AI coding assistants. Adds **9** catalog skills and ships **2,724** skills.

### Start here

- Install: `npx agentic-awesome-skills@19.12.0`
- [Choose your tool](README.md#choose-your-tool)
- [Best skills by tool](README.md#best-skills-by-tool)
- [Bundles](docs/users/bundles.md)
- [Workflows](docs/users/workflows.md)

### Added

- **apify-linkedin-jobs-scraper** - search and export LinkedIn job postings with salary, seniority, recruiter and company fields through the author's Apify Actor, with a cost estimate and an explicit yes before a large paid run. `risk: critical` because runs spend the user's Apify credit.
- **apify-tiktok-scraper** - collect TikTok videos, profiles, hashtags, comments and followers with engagement statistics through the author's Apify Actor, keeping paid AI add-ons off unless the user asks. `risk: critical` for the same paid-run reason.
- **apify-facebook-ads-library-scraper** - research public Meta Ad Library ads by advertiser or keyword, and state plainly that spend and impressions exist only for political and social-issue ads and reach only for EU/UK ads. `risk: critical` for the same paid-run reason.
- **deed-page** - publish an HTML file or static folder to a permanent public `https://<slug>.deed.page/` URL with one curl request, confirming first that no secret or personal data goes public and keeping the returned token out of commits. `risk: critical` because publishing is public and the token can delete the site.
- **design-token-contrast** - measure WCAG 2.2 contrast between a project's color tokens in the light theme and dark mode, and propose the nearest passing color that keeps the hue, with the checker shipped as reviewable source.
- **taasky** - negotiate meeting times, prices and dates with another person or their agent through the hosted Taasky MCP server, where the human confirms every accept, reject or withdraw in Telegram. `risk: critical` because it acts toward another party.
- **uiverify-triage-visual-changes** - triage a UI Verify visual-regression build over the hosted MCP server: read the judge and the reviewers' comments, compare before and after, and only then accept baselines. `risk: critical` because accepting rewrites the project's baselines.
- **unpaid-intern** - keep a plain-markdown second brain for work and turn transcripts, docs and tickets into briefings, meeting prep, debriefs and status tables, with drafts only and grading of guesses. `risk: critical` because it stores work records.
- **goal-instruction-writer** - preview, draft, refine or audit durable agent Goals with acceptance evidence, drift controls, proportional verification and bounded waiting.

### Changed

- **17 official Beatra pointers repinned** - `ai-headshot-studio`, `ai-image-generation-studio`, `ai-logo-maker`, `ai-multilingual-dubbing`, `ai-photo-restyler`, `ai-podcast-voiceover`, `beatra-ai-video-studio`, `beatra`, `ecommerce-listing-image-set`, `music-generation-studio`, `poster-design-studio`, `product-photo-studio`, `suno-lyrics-to-song`, `talking-avatar-video`, `viral-video-teardown-remake`, `voice-cloning-studio` and `voiceover-narration-studio` now pin a source commit and a Git tree ID and fetch through `git clone --filter=blob:none` with a `TREE-OK` check, replacing the CDN zip download and the self-updater it carried.
- **datacircle** - rewritten from a paid-lookup REST/MCP guide into a description of the plan-pricing dataset the site publishes, so the skill downloads `datacircle.json`/`.csv` and queries it instead of describing per-call pricing.
- **krexa** and **arcmira-find-quotes** - upstream pin refreshed to 1.3.3 and the MCP connection requirement declared in the skill setup metadata.
- **llm-cost-optimization**, **llmops-platform-engineering** and **multi-tenant-llm-hosting** - name Bifrost beside LiteLLM in the gateway, cost and multi-tenant guidance.

### Merge batch

- Ten open PRs were triaged, all of them touching catalog skills. All ten merged: the nine additions above plus the Beatra repin, each refreshed onto current `main` after review.
- `design-token-contrast` shipped its checker as `skills/design-token-contrast/scripts/contraste.mjs`, which the fork intake classifies as `new_unapproved_path`/`new_unknown_extension`. The maintainer repair moved it to `references/contraste-checker.md` as reviewable source, matching how `story-bible-continuity` ships its checker; behaviour is unchanged and the extracted block was run against a fixture.
- Where the automated review did not produce a passing result, approval used the exact-head maintainer attestation path, bound to the full 40-character head SHA. `manual-review-required` is recorded as such and is not a Tessl pass.

### Review scope

Every addition was reviewed in full at its exact submitted bytes, including bundled references. The extracted `design-token-contrast` checker was run on a two-token fixture (reported 3.54:1 as failing, exit 1). All 17 Beatra source-commit/tree-ID pairs were verified live against their upstream repositories before merge. The paid Apify skills were reviewed statically; none was run against a live Apify account during review. The broader catalog audit remains unfinished.

### Thanks

Thanks to **@harshmaur** for the three Apify Actor skills, **@marina-aronchik** for `taasky`, **@wu736139669** for `goal-instruction-writer`, **@f-o-x11** for `deed-page`, **@igrlk** for `uiverify-triage-visual-changes`, **@kevinmmiddleton** for `unpaid-intern`, **@Clagoss** for `design-token-contrast`, **@beatra-ai** for the pointer repin, **@waynehamadi** for the `datacircle` update and **@Swpn0neel** for the gateway wording, and to the upstream authors whose licensed material is included.


## [19.11.0] - 2026-10-19 - "Three Reviewed Additions And A Continuity Checker"

> Installable skill library update for Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, and related AI coding assistants. Adds **3** catalog skills and ships **2,715** skills.

### Start here

- Install: `npx agentic-awesome-skills@19.11.0`
- [Choose your tool](README.md#choose-your-tool)
- [Best skills by tool](README.md#best-skills-by-tool)
- [Bundles](docs/users/bundles.md)
- [Workflows](docs/users/workflows.md)

### Added

- **ppl-personal-crm** - use the ppl personal CRM over MCP to prepare for conversations, recall facts about people, log interactions and manage follow-ups. Resolves the exact person first, reads only what the task needs, writes only on explicit request, and never describes a draft as sent. `risk: critical` because it can write to personal records.
- **story-bible-continuity** - deterministically check a long manuscript against a story bible for name drift, age arithmetic, era anachronisms, unpaid foreshadowing and POV leaks, with `file:line` evidence and a manuscript-bug / stale-bible / retcon verdict per hit. Ships its stdlib-only Python checker as reviewable source in `references/sbc-checker.md`; no model, no network.
- **keenable-search-mcp** - search the public web with enforced `site` and `published_after`/`published_before` parameters, and read pages with an extraction prompt, through Keenable's keyless MCP server. States that queries, URLs and prompts go to Keenable, warns that extraction output is model-written rather than a quote, and never switches provider silently.

### Merge batch

- Six open PRs were triaged, all of them touching catalog skills. Three merged: `ppl-personal-crm`, `story-bible-continuity` and `keenable-search-mcp`, each refreshed onto current `main` with its complete skill tree byte-identical to the reviewed head.
- Where the automated review did not produce a passing result, approval used the exact-head maintainer attestation path, bound to the full 40-character head SHA. `manual-review-required` is recorded as such and is not a Tessl pass.
- Three PRs remain open with one exact blocker each, and none of them was merged or bypassed: `goal-instruction-writer` carries `skills/<id>/agents/openai.yaml` and `walkthrough.md`, which the fork intake classifies as unapproved paths; `taasky` is an official skill whose source is published only as a docs-site well-known file, so the changed-skill evaluator rejects it for a missing `source_repo`; `krexa` 1.3.3 bumps the pinned `source:` field, which the provenance-identity gate blocks because the trusted ledger records `source_repo` renames only.

### Review scope

Every new skill was reviewed in full at its exact submitted bytes, including bundled references and the embedded checker source in `story-bible-continuity`. The embedded checker was extracted, compiled and run against a two-chapter fixture to confirm it reports the intended findings and exits non-zero. `ppl-personal-crm` and `keenable-search-mcp` were reviewed statically; neither was exercised against its live hosted service during review. The broader catalog audit remains unfinished.

### Thanks

Thanks to **@dbhurley** for `ppl-personal-crm`, **@jiawood2006** for `story-bible-continuity`, and **@keenableai** for `keenable-search-mcp`, and to the upstream authors whose licensed material is included.

## [19.10.1] - 2026-10-18 - "Verified Cross-Platform Distribution"

The catalog remains at **2,712 skills**, with no new skills in this patch. This corrects the distribution checks that blocked npm and Pages publication of 19.10.0; its tag is preserved unchanged.

### Fixed

- Linux and Windows candidate jobs now use the functional verifier's supported platform and Node identifiers.
- Release provenance binds the committed lockfile bytes, avoiding false integrity failures caused by Windows checkout line endings. Package and site artifact integrity checks remain exact.

## [19.10.0] - 2026-10-18 - "Independent Catalog Revisions"

The **2,712-skill catalog** can now be distributed independently of compatible runtime releases. Existing pinned runtimes retain their embedded catalogs; independent revisions require this compatible runtime and an explicit revision/integrity selection.

### Added

- Independent catalog archives with source commit, schema, runtime compatibility, content digest and archive integrity. Offline import, explicit catalog rollback, cached stack planning and read-only MCP startup support the pinned catalog.
- Complete support-file verification before catalog promotion or installation; imported archives never execute skill content.

### Changed

- Maintenance validates the affected component, persists authenticated review/evidence receipts and resumes independent PRs after interruptions.
- Ordinary source merges no longer require a generated-state PR. Prepared releases refresh distribution snapshots together and publish the exact package/site bytes tested by the immutable candidate across Linux/Windows and Node 22/24.
- The maintainer skill uses a short operating sequence with bundled detailed references. Public release completion is separate from personal MCP client reload status.

### Compatibility

- Existing embedded catalogs keep their exact runtime-version checks. Independent catalogs require an explicitly compatible cached runtime; stack apply retains its experimental approval gate.
- No new catalog skills are introduced in this release. Performance claims are reported separately from measured maintenance runs.

## [19.9.0] - 2026-10-18 - "Seven Reviewed Additions And A Safer Maintainer Flow"

> Installable skill library update for Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, and related AI coding assistants. Adds **7** catalog skills, ships **2,712** skills, and hardens the protected maintainer and release flow.

### Start here

- Install: `npx agentic-awesome-skills@19.9.0`
- [Choose your tool](README.md#choose-your-tool)
- [Best skills by tool](README.md#best-skills-by-tool)
- [Bundles](docs/users/bundles.md)
- [Workflows](docs/users/workflows.md)

### Added

- **curlshot** - capture a public web page as a PNG/JPEG/WebP screenshot, a PDF, or a scrolling video, or render your own HTML/Markdown to an image, through the hosted CurlShot API or MCP server. Requires a `CURLSHOT_API_KEY`; local and private addresses are refused.
- **aident-loadout** - search the apps a user connected in Aident Loadout, read live action schemas, check connections and cost, and require acknowledgement before any side effect, through the hosted Aident MCP server.
- **outreachgenie-list-audit** - read-only audit of saved OutreachGenie prospect lists against a saved flow, reporting missing template values, text-limit problems and incomplete collection with local Python reports. Ships an offline fictional fixture and all 26 bundled tests.
- **krexa** - turn a trading idea, post or video into fixed rules, backtest and paper-trade them, and request a user-approved live agent through Krexa's MCP server. The key cannot move funds; every deploy needs the owner's wallet approval.
- **project-memory-log** - keep long-running local projects traceable with one operation log and one deduplicated document catalog, reusing the current canonical document before creating another. Instruction-only; no background hook or external service.
- **solidping** - run SolidPing uptime monitoring through its hosted MCP server: list and diagnose checks, read results and incidents, and create checks across 40+ types, confirming every write first.
- **pangolinfo-amazon-data-research** - plan and run read-only Amazon product, review, category, seller and market research through Pangolinfo's documented MCP bridge, with marketplace, provenance and retrieval-time evidence.

### Changed

- **antigravity-maintainer-batch-release** now documents exact-head batch preparation, bounded one-hour convergence leases with scheduled recovery, the textual skill-root `LICENSE` contract, generated source attribution, complete local preflight, review dossiers, and fresh release-plan/verification reports.
- Maintainer flow now distinguishes failed, missing, running, approval-wait and manual-review states, prepares selected exact-head workflows before ordered merges, and stops if evaluator policy changes mid-batch.
- Local preflight includes docs security and source attribution; source-only PRs no longer fail against stale generated indexes, and text-only skill-root `LICENSE` files receive bounded blob validation while bundle dossiers preserve explicit review requirements.
- README **Official Sources** and **Community Contributors** are generated from reviewed frontmatter plus the editorial `data/source-credits.json` ledger, converging through the protected canonical PR instead of hand-edited source diffs.
- Raised `@supabase/supabase-js` to `2.117.2` in the catalog app.

### Fixed

- Release completion now requires fresh observations bound to the exact released commit, including publication identity, exact-commit CI/CodeQL, release-tag Pages, live catalog, the full legacy redirect set, and every already-configured local AAS MCP host.
- Local preflight includes docs security and immutable-head attribution, and generates preview state in an isolated checkout so source-only PRs no longer fail against stale generated indexes.
- README source-credit repairs are source changes in `data/source-credits.json` or skill provenance; generated README output stays with canonical sync.

### Review scope

Each new skill was reviewed in full at its exact content, including bundled scripts, references and assets. Every external contribution in this release went through an individual maintainer review bound to its exact head. The new skills declare their own provider, cost, credential and host limits; none was exercised against a live third-party paid service during review. The broader catalog audit remains unfinished.

### Thanks

Thanks to **@SergiuPogor** for `curlshot`, **@ljhskyso** for `aident-loadout`, **@moez552** for `outreachgenie-list-audit`, **@evadsh3ll** for `krexa`, **@JaclynFitzpatrick** for `project-memory-log`, **@fclairamb** for `solidping`, and **@Pangolin-spg** for `pangolinfo-amazon-data-research`, and to the upstream authors whose licensed material is included.

## [19.8.0] - 2026-10-16 - "Fifteen Reviewed Additions And A Healthier Review Lane"

> Adds **15** catalog skills, updates **mmx-cli**, and ships **2,705** skills. Every external contribution in this release went through an individual maintainer review bound to its exact content, and the fork review lane records eight additional explicitly reviewed skill bundles.

### Added

- **agentic-verify** — check that a Python change is caught by tests: run every mutant of the changed lines with a pinned runner, write tests until they catch them, and report kills, uncovered changed lines and which new tests fail on the old code.
- **agentic-test-audit** — report-only audit of a pytest suite for surviving mutants, untested code, flaky, order-dependent and slow tests, with removal candidates checked on held-out mutants.
- **altorank** — SEO and AI-search readiness audits, Search Console reads, keyword research and draft creation into a person-reviewed queue through the hosted AltoRank MCP server. Never publishes, approves or deletes content.
- **apify-reddit-scraper** — Reddit posts, comments, subreddits and profiles as structured data through the `harshmaur/reddit-scraper` Apify Actor, with cost estimates before each run and explicit paid-run boundaries.
- **chord-onchain-trading** — read DEX market data and prepare best-route swap quotes and unsigned transactions on eight EVM chains. Never signs or moves funds.
- **moltnode-chain-reader** — keyless JSON-RPC reads (balances, blocks, contract calls) on 31 blockchains, plus Chord swap quotes with an unsigned transaction and simulation.
- **healthcare-job-search** — US healthcare jobs and the hourly pay employers post, through CareJobs.Now's free read-only MCP server or public CC BY 4.0 JSON endpoints.
- **openhook** — disposable callback inboxes, cursor-based waits, payload inspection and authorized cleanup for integration testing, with private-token and untrusted-body boundaries.
- **obsess** — a bounded perfectionist loop for one target that keeps the best evidence-backed attempt and stops on an attempt or time budget.
- **logo-to-stickers** — turn a brand mark into consistent paper-sticker characters with small visual stories and separate transparent images.
- **movie-coupon**, **parcel-coupon**, **takeout-coupon**, **trip-coupon** and **obtain-coupons-all-in-one** — Chinese coupon feeds for cinema, courier, food-delivery and ride/travel platforms, with a verbatim coupon-code rule and explicit mainland-China redemption limits.

### Changed

- **mmx-cli** now documents the current MiniMax-H3 v2 video model, regional endpoints, content roles and lifecycle operations, and the current H3 and music-3.0 pricing instead of the retired defaults.
- Raised `@supabase/supabase-js` and `react-virtuoso` to their current patch releases in the catalog app.
- The protected fork ledger records eight additional explicitly reviewed skill bundles — #1938, #1939, #1943 and the five #1944 coupon skills — each bound to its fork, PR, reviewed head and complete skill tree object.

### Fixed

- Added the missing README source credit for `carejobs-mcp`, `UmarSiddiqui/obsess` and the five moooai coupon repositories so the source-credit gate passes for the merged skills.
- Moved `walkthrough.md` and `EVALUATIONS.md` into `references/` inside their skills so the support-file contract covers them, and normalized the `obsess` helper scripts to non-executable modes.
- Kept plugin mirrors and generated registries out of every source PR; canonical state is published only through the protected synchronization lane.

### Review scope

Each new or changed skill was reviewed in full at its exact content, including bundled scripts, references and assets. The new skills declare their own provider, cost, credential and host limits, and none of them was exercised against a live third-party paid service during review. The broader catalog audit remains unfinished.

### Thanks

Thanks to **@harshmaur**, **@mikececco**, **@UmarSiddiqui**, **@huyanxius**, **@tuantqse90**, **@berkantay**, **@moooai**, **@yumaheymans**, **@octo-patch** and **@timini** for the reviewed additions, and to the upstream authors whose licensed material is included.

---

## [19.7.0] - 2026-10-14 - "Clearer Plugins, Recovered Resources And Safer Skills"

> Adds **browser-bridge**, ships **2,690** catalog skills, and consolidates **58** overlapping plugin bundles into **30** active offers with preserved skill inventories and migration guidance.

### Added

- **browser-bridge** — Edge and Chrome automation guidance for an explicitly approved upstream bridge, with pinned provenance, accurate command examples and authenticated-action boundaries. The skill does not install or start a bridge service.

### Changed

- Unified overlapping old bundles and specialized AAS plugins. Web App Builder and Product Design Studio have clear canonical names; security, agents, Python/API, marketing, data and other retained packs preserve their useful skills.
- Restored licensed upstream references and helpers, including Deep Research, Imagen and OSINT material, with immutable source notices, bounded inputs and explicit provider/runtime limitations.
- Recorded two individual review cohorts of **175** skill trees each, alongside focused documentation and integration repairs. This release changes **571** canonical skill trees relative to `19.6.0`; that count includes content and metadata changes.

### Fixed

- Corrected examples, cancellation and retry behavior, credential/output handling, environment prerequisites, unsupported claims and missing local resources in the reviewed cohorts.
- TypeScript diagnostics now fail when the compiler cannot run, use locally installed tools and correctly handle the bundled JSONC configuration; export and Vitest examples are updated.
- Web performance guidance uses INP and correct tree-shaking, image dimensions and hero-image loading advice.
- Scanner reports retain useful local locations and fixed finding labels while omitting raw suspicious payloads and credential values.
- Release subprocesses preserve argument boundaries on Windows and reject invalid versions before Git or filesystem changes.

### Review scope

The reported cohorts have individual receipts and bundled-file review evidence. The complete catalog audit remains unfinished; this release does not claim that all 2,690 skills were deeply reviewed or exercised against live services. Native-host and provider limitations remain explicit in the review records.

### Thanks

Thanks to **@AshenJyy** and **@jwcastillo** for the browser, TypeScript and web-performance contributions, and to the upstream authors whose licensed resources were recovered.

---

## [19.6.0] - 2026-10-13 - "Focused Plugins, Safer Workflows And Complete Agent Setup"

> Adds **2** catalog skills and expands **21** focused plugins with **48** useful memberships. Ships **2,689** skills, with complete Codex/Claude setup guidance and reviewed fixes to API, testing, accessibility, analytics and agent-evaluation examples.

### Added

- **api-contract-testing** — provider/consumer runtime contract checks, invalid-response fixtures and version compatibility, using the project's existing tools.
- **mcd-secret-menu-lab** — community recipe planning for McDonald's China through an already authorized MCP connection, with current-price/nutrition checks and explicit coupon/order boundaries. Installing the skill does not install an MCP server or bundle the upstream quiz/recipe application.

### Changed

- Expanded all 21 specialized plugins to 6–13 skills while keeping plugin IDs stable. Security adds threat modeling and skill audits; QA/API add contracts and bounded retries; other packs add focused UI, document, analytics, incident handoff, pricing, onboarding and privacy workflows.
- Updated **riffkit** with Adapt, Swap and original-idea video workflows, quote-before-render approval, current free-plan guidance and retry-cost caveats.
- Made the active **reverse-engineer-anything** upstream location discoverable while retaining historical import provenance and the reviewed local references.
- Completed Codex and Claude setup guides: approved configuration with backups, connection checks, exact skill selection, immutable plan preview and installer handoff.
- Improved skill pages and navigation: readable articles, direct SKILL.md copying, retained catalog filters and clearer related-skill context.

### Fixed

- Replaced 18 template or incomplete descriptions and rejected known empty/template descriptions in validation.
- Corrected asynchronous test assertions, Python negative fixtures, webhook rejection under optimization, API retry statuses and provider wait budgets, alert units, contrast colors, scoring/savings arithmetic and evaluator JSON/calibration guidance.
- Removed unavailable resource promises, unpinned accessibility-tool downloads and unsupported operational claims from the reviewed cohort.
- Made plugin membership tests independent per pack so complete coverage fits normal CI deadlines without weakening assertions.

### Review scope

The complete catalog metadata and all 21 specialized compositions were examined. Deep content review covered the selected addition cohort, changed skill trees and this three-PR maintenance batch; it is not a claim that every catalog procedure ran successfully against live services. Automated semantic review and manual exact-head review remain distinct.

### Thanks

Thanks to **@Reak-Z**, **@owengu-ai** and **@morluto** for this maintenance batch, and to the upstream authors of the existing skills selected for the expanded plugins.

---

## [19.5.0] - 2026-10-12 - "Design Systems, Token Discipline And Verified Sources"

> Adds **10** reviewed skills for native iOS and frontend UI work, design-system documentation, screenshot-to-UI matching, UI state coverage, token-lean coding-agent habits, terse Cockney delivery, timestamped YouTube and podcast quote research, official statistics lookups, and a digest-pinned progressive-headshot studio; it also refreshes Jet Browser to v0.9.0 and ships the Core-first product homepage with guided discovery and collections. Ships **2,687** skills.

A catalog release for Claude Code, Cursor, Codex CLI, Gemini CLI, and related AI coding assistants. It includes the protected maintainer batch merged after `19.4.0`, with existing installation interfaces preserved.

### Start here

- Install: `npx agentic-awesome-skills@19.5.0`
- [Choose your tool](README.md#choose-your-tool)
- [Best skills by tool](README.md#best-skills-by-tool)
- [Bundles](docs/users/bundles.md)
- [Workflows](docs/users/workflows.md)

### Added

- **build-ui** - a step-by-step UI workflow: read the project, follow the plan that fits the job (new screen, dashboard, polish, simplify, review), then render, fix and check again at phone and desktop widths. `risk: safe`, MIT, official source [uxkin/agent](https://github.com/uxkin/agent).
- **ios-screens** - build iPhone screens that feel native: tab bars and navigation stacks, sheets and detents, safe areas, Dynamic Type, dark mode, permissions, paywalls and empty states, checked on small and large iPhones. `risk: safe`, MIT, official source [uxkin/agent](https://github.com/uxkin/agent).
- **write-design-md** - write or update a project's DESIGN.md from the colors, type scale, spacing, shapes and components it really uses, with agent-facing rules so new screens match and near-duplicates are surfaced as open questions. `risk: safe`, MIT, official source [uxkin/agent](https://github.com/uxkin/agent).
- **ui-from-screenshot** - turn a screenshot or mockup into matching UI built from the project's own components, compare the rendered result side by side with the image, and fix the differences. `risk: safe`, MIT, official source [uxkin/agent](https://github.com/uxkin/agent).
- **ui-states** - design and build the states generated UI usually forgets: first use, empty, loading, partial, error, offline, validation, permission, success, long content and busy actions. `risk: safe`, MIT, official source [uxkin/agent](https://github.com/uxkin/agent).
- **arcmira-find-quotes** - search indexed YouTube and podcast transcripts for quotes, speakers and clip boundaries, then cite the episode, date and timestamped source link through an existing authorized Arcmira connection. `risk: safe`, Apache-2.0, official source [arcmira/mcp](https://github.com/arcmira/mcp).
- **tokenleak** - token-lean working rules for coding agents: locate before reading, compute instead of reading data, bound command output, never re-read, batch independent calls, and prefer diffs over whole files, without trading away verification. `risk: safe`, MIT, official source [Pazificateur69/tokenleak](https://github.com/Pazificateur69/tokenleak).
- **cockney** - a cheeky Cockney coding mode that returns terse replies and the smallest correct change, and switches back to plain English for security and destructive-action warnings. `risk: safe`, MIT, community source [Kadajett/cockney](https://github.com/Kadajett/cockney).
- **invokely-statistics** - find official statistical figures, series, comparisons and place rankings through the Invokely MCP server and report each value with its indicator, period, unit and source citation. `risk: safe`, MIT, community source [estevecastells/awesome-copilot](https://github.com/estevecastells/awesome-copilot).
- **ai-headshot-studio** - install and use the official AI Headshot Generator package, pinned by digest, for paid hosted work on the Beatra service, with self-update disabled before first use and an approval per paid call. `risk: critical`, MIT-0, official source [beatra-ai/ai-headshot-generator-skill](https://github.com/beatra-ai/ai-headshot-generator-skill).

### Changed

- **jet-browser** - refresh the skill to v0.9.0 (commit `b086730`): the published manifest now carries native `linux/amd64` and `linux/arm64` images, so the ARM guidance and every pinned source or release link were updated to the new tag. `risk: safe` is preserved.

### Site and catalog

- Core is the product homepage, with guided discovery, skill collections, shared-shortlist review for team adoption and clearer information pages; informational routes are accepted by the SEO verifier and sitemap.

### Credits

- **@UXKIN** for `build-ui`, `ios-screens`, `write-design-md`, `ui-from-screenshot` and `ui-states`
- **@zealous1** for `arcmira-find-quotes`
- **@Pazificateur69** for `tokenleak`
- **@Kadajett** for `cockney`
- **@estevecastells** for `invokely-statistics`
- **@beatra-ai** for `ai-headshot-studio`
- **@IRONICBo** for the Jet Browser v0.9.0 refresh

## [19.4.0] - 2026-10-11 - "Prompt Handoffs And Cost-Gated Scaling"

> Adds **2** reviewed skills for turning a rough request into a clear prompt for another agent and for proving a data/AI workflow end to end on a tiny sample before scaling; it also refreshes the Datacircle LinkedIn lookup skill with the Fetchin provider, corrects the OrcaPromptVault artifact wording, and ships guided discovery, collections and a Core overview on the hosted catalog. Ships **2,677** skills.

A catalog release for Claude Code, Cursor, Codex CLI, Gemini CLI, and related AI coding assistants. It includes the protected maintainer batch merged after `19.3.0`, with existing installation interfaces preserved.

### Start here

- Install: `npx agentic-awesome-skills@19.4.0`
- [Choose your tool](README.md#choose-your-tool)
- [Best skills by tool](README.md#best-skills-by-tool)
- [Bundles](docs/users/bundles.md)
- [Workflows](docs/users/workflows.md)

### Added

- **kernel-prompt** - turn a rough request or draft into a clear, self-contained prompt for another agent: read the context it mentions, ask one round of decisions only the user can make, then return only the prompt and never perform the task it describes. `risk: safe`, MIT, community source [codegiveness/kernel-prompt](https://github.com/codegiveness/kernel-prompt).
- **skeleton-first** - prove a data/AI/agent workflow end to end on the smallest input with the cheapest settings, look for cheap wins in the sample (duplicates, boilerplate, invalid inputs that are still billed), then scale in cost-gated rungs within a stated budget and keep a run log of cost and decisions. `risk: safe`, self-authored source.

### Changed

- **datacircle** - add Fetchin as the third LinkedIn profile provider (price, limit, request, response and `404`), use HarvestAPI or Fetchin past Up2Data's daily limit, correct Up2Data's per-profile price, and drop the retired `get_invite_link` MCP tool from the skill. `risk: critical` is preserved.
- **glasser** - add a source parameter to the maintained setup-instruction link so the provider can see which listings agents follow; the link target and installation-approval guidance are unchanged. `risk: critical` is preserved.
- **system-prompt-lookup** - correct the second artifact label to "captured off the wire or reported by the model itself", so a model's account of its own prompt is not presented as vendor-published material. `risk: safe` is preserved.

### Site and catalog

- Guided discovery, skill collections and a Core overview on the hosted catalog, plus shared-shortlist review for team adoption and clearer information pages.

### Credits

- **@codegiveness** for `kernel-prompt`
- **@danhe6** for `skeleton-first`
- **@waynehamadi** for the Datacircle Fetchin provider update
- **@glasserai** for the Glasser setup-instruction link
- **@xizhuomengcontin** for the OrcaPromptVault wording correction
- **@markqian** for the openCanviz official source

## [19.3.0] - 2026-10-10 - "Design Research, Reverse Engineering And Art QR Codes"

> Adds **4** reviewed skills for real-product design research, evidence-led reverse engineering of shipped software, paid LinkedIn profile lookups with per-call consent, and branded art QR codes; it also refreshes the 1human motion skill for the current human-controlled onboarding. Ships **2,675** skills.

A catalog release for Claude Code, Cursor, Codex CLI, Gemini CLI, and related AI coding assistants. It includes the protected maintainer batch merged after `19.2.0`, with existing installation interfaces preserved.

### Start here

- Install: `npx agentic-awesome-skills@19.3.0`
- [Choose your tool](README.md#choose-your-tool)
- [Best skills by tool](README.md#best-skills-by-tool)
- [Bundles](docs/users/bundles.md)
- [Workflows](docs/users/workflows.md)

### Added

- **uxkin-research** - research how real products handle a screen, flow or visual style before designing it: search UXKIN's library of real iOS screens, user journeys and website design systems, compare several and report the shared pattern. `risk: safe`, MIT, official source [uxkin/agent](https://github.com/uxkin/agent).
- **reverse-engineer-anything** - investigate shipped apps, binaries, packages and runtimes with evidence-first routing: ASAR/Electron, archives, Android, managed assemblies, firmware, native targets and passive runtime observation, with provider limits and unknowns kept explicit. `risk: safe`, MIT, community source [morluto/rea](https://github.com/morluto/rea).
- **datacircle** - look up LinkedIn profiles by URL through Datacircle (Up2Data or HarvestAPI, no markup) over its hosted MCP server or REST API, stating the cost and waiting for the user's yes before every paid lookup. `risk: critical`, self-authored source.
- **qrx** - make branded, print-ready art QR codes that always scan through the hosted QRX MCP server or REST API, plus list, check and re-point existing codes; never asks for a Wi-Fi password and never prints the API key. `risk: critical`, MIT, official source [qrxcodes/qrx-mcp](https://github.com/qrxcodes/qrx-mcp).

### Changed

- **agent-reels** - refresh the 1human motion skill for the current human-controlled onboarding: discovery-only invitations, explicit workspace-install and upload-scope approval, reserved runtime identities, and separate private password setup. `risk: critical` is preserved; no account, billing or background automation was added.

### Credits

- **@UXKIN** for `uxkin-research`
- **@morluto** for `reverse-engineer-anything`
- **@waynehamadi** for `datacircle`
- **@MattDavies** for the `qrx` official source and credit
- **@mdagnolops** for the `agent-reels` refresh

## [19.2.0] - 2026-10-09 - "Market Data And Change-Safety Skills"

> Adds **6** reviewed skills for US stock-market data, change-impact proof, frontend visual gating, human-expert asks, browser-runtime verification and URL-to-Markdown fetching. Ships **2,671** skills.

A catalog release for Claude Code, Cursor, Codex CLI, Gemini CLI, and related AI coding assistants. It includes the protected maintainer batch merged after `19.1.0`, with existing installation interfaces preserved.

### Start here

- Install: `npx agentic-awesome-skills@19.2.0`
- [Choose your tool](README.md#choose-your-tool)
- [Best skills by tool](README.md#best-skills-by-tool)
- [Bundles](docs/users/bundles.md)
- [Workflows](docs/users/workflows.md)

### Added

- **equibles** - query US stock-market data (SEC filing search, XBRL statements, earnings-call transcripts, insider and 13F holdings, congressional trades, short interest and daily prices) through the Equibles MCP server or REST API. `risk: safe`, self-authored source.
- **what-could-break** - find what a change breaks outside its own diff and prove the one fact that makes it safe by running real code. `risk: safe`, MIT, community source [stas4000/what-could-break](https://github.com/stas4000/what-could-break), includes material adapted from pstack by Lauren Tan.
- **tastegate** - build or fix a frontend so it looks designed, then prove it in a real browser: renders at phone and desktop width and fails on overlap, sideways scroll, low contrast and AI-slop defaults. `risk: safe`, MIT, community source [stas4000/tastegate](https://github.com/stas4000/tastegate); direction rules derive from taste-skill (MIT) and the craft floor from impeccable (Apache-2.0).
- **url-to-markdown** - fetch a public webpage as clean Markdown for reading, summarizing, quoting, or citing while preserving the source URL. `risk: safe`, MIT, official source [replynodes/replynodes-agent-skills](https://github.com/replynodes/replynodes-agent-skills).
- **ask-human-expert** - ask real executives, operators and domain experts a question through Instant Expert for a written answer, voice note or a short call, with a free test mode and explicit approval before any paid order. `risk: critical`, MIT-0, official source [Instant-Expert/skills](https://github.com/Instant-Expert/skills).
- **jet-browser** - verify or integrate Jet Browser for isolated WPE WebKit browser sessions with native input, semantic DOM inspection, ordered JSONL automation and screenshots, pinned to a reviewed commit. `risk: critical`, Apache-2.0, official source [masakaai/jet-browser](https://github.com/masakaai/jet-browser).

### Credits

- **@daniel3303** for `equibles`
- **@stas4000** for `what-could-break` and `tastegate`
- **@replynodes-ai** for `url-to-markdown`
- **@maxko87** for `ask-human-expert`
- **@IRONICBo** for `jet-browser`
- **@makeev** for the AlphAI official-source credit

## [19.1.0] - 2026-10-08 - "Publishing, Data And QA Skills"

> Adds **7** reviewed skills for website publishing, paid data APIs, social-link reading, email marketing, Telegram ad buying, motion references and local web-page QA. Ships **2,665** skills.

A catalog release for Claude Code, Cursor, Codex CLI, Gemini CLI, and related AI coding assistants. It includes the protected maintainer batch merged after `19.0.1`, plus a web-app dependency upgrade.

### Start here

- Install: `npx agentic-awesome-skills@19.1.0`
- [Choose your tool](README.md#choose-your-tool)
- [Best skills by tool](README.md#best-skills-by-tool)
- [Bundles](docs/users/bundles.md)
- [Workflows](docs/users/workflows.md)

### Added

- **shipvela-publish** - publish an explicitly selected website through a connected Shipvela MCP account: stage only public build files, hand manifest approval to the owner, track the exact deployment and return the live URL. `risk: critical`, MIT, community source [stefanautomateed/shipvela-codex](https://github.com/stefanautomateed/shipvela-codex).
- **looot** - search, price and run 2,500+ data API endpoints (work emails, company search, SERP, web pages) from one prepaid balance through the looot MCP server. `risk: critical`, MIT, official source [loootai/looot-skills](https://github.com/loootai/looot-skills).
- **linkdigest-social-link-reader** - read a public Xiaohongshu, Douyin, TikTok, YouTube, X or WeChat link into text (caption, transcript, image text, key points) through the LinkDigest REST API or MCP server. `risk: safe`, MIT, official source [jcaiagent7143-ui/linkdigest-mcp](https://github.com/jcaiagent7143-ui/linkdigest-mcp).
- **email-marketing-bible** - data-backed email marketing for agents: automation flows, deliverability triage, copy de-slopping and design direction, with ESP control behind explicit send-approval gates and compliance coverage. `risk: critical`, MIT, official source [CosmoBlk/email-marketing-bible](https://github.com/CosmoBlk/email-marketing-bible).
- **telegram-channel-ads** - vet and price Telegram channel posts on real views instead of subscriber count, with reach benchmarks by size, topic and language, ad-network checks and CPM math. `risk: safe`, self-authored source.
- **agent-reels** - find credited animation and video references on 1human and consult a private library shared by a human and their creative agent; publishing and social actions require prior owner authorization. `risk: critical`, MIT, community source [mdagnolops/1human-reels](https://github.com/mdagnolops/1human-reels).
- **assay** - deterministic local QA for a web page you just wrote: opens it in a real browser, drives every control and reports where the page contradicts itself, with no API key and no network. `risk: safe`, MIT, community source [awss1i/assay](https://github.com/awss1i/assay).

### Changed

- **apps/web-app** - upgrade `react-router` to `8.4.0`. The web-app audit reports 0 vulnerabilities and all 268 web-app tests pass.
- **Dependencies** - refresh bundled Node example dependency manifests under `skills/loki-mode`, `skills/telegram` and `skills/whatsapp-cloud-api`.

### Credits

- **@stefanautomateed** for `shipvela-publish`
- **@walidboulanouar** for `looot`
- **@jcaiagent7143-ui** for `linkdigest-social-link-reader`
- **@CosmoBlk** for `email-marketing-bible`
- **@Courier-Britva** for `telegram-channel-ads`
- **@mdagnolops** for `agent-reels`
- **@awss1i** for `assay`

## [19.0.1] - 2026-10-06 - "Pages Surface Repair"

> Patch release. Clears two web-app dependency advisories that blocked the `v19.0.0` release-tag Pages deployment. No catalog or skill changes.

### Fixed

- **apps/web-app** - pin `proxy-addr` to `^2.0.8` (critical: IP spoofing via IPv4-mapped IPv6 trust subnet, GHSA-jqcg-44mw-7w3h) and `source-map-js` to `^1.2.2` (high: event-loop denial of service via indexed source-map section offsets, GHSA-68fv-2mgg-jv7q). `npm --prefix apps/web-app audit --audit-level=high` now reports 0 vulnerabilities, and 268 web-app tests pass.

## [19.0.0] - 2026-10-06 - "Security And Community Signals"

> Adds **6** reviewed skills for security triage, single-cell analysis, SEO/AI visibility, session handoff, and structured decision-making. Advances the fourth bundled dependency to the current patch line. Ships **2,658** skills.

A catalog release for Claude Code, Cursor, Codex CLI, Gemini CLI, and related AI coding assistants. It includes the complete protected maintainer batch merged after `18.15.0`, with existing installation interfaces preserved.

### Start here

- Install: `npx agentic-awesome-skills@19.0.0`
- [Choose your tool](README.md#choose-your-tool)
- [Best skills by tool](README.md#best-skills-by-tool)
- [Bundles](docs/users/bundles.md)
- [Workflows](docs/users/workflows.md)

### Added

- **darkmoon-pentest (#1797)** - start, follow and triage authorized autonomous AI pentest runs on a self-hosted Darkmoon Pro instance through its MCP server. Authorization-first workflow with a mandatory confirmation gate before any probing action. `risk: offensive`, GPL-3.0-only, from [ASCIT31/darkmoon-mcp-server](https://github.com/ASCIT31/darkmoon-mcp-server).
- **scarf-single-cell (#1798)** - analyze single-cell RNA-seq at million-cell scale with Scarf: out-of-core Zarr stores, provenance-tracked artifacts, audited QC, clustering, markers and donor comparisons. `risk: critical`, BSD-3-Clause, official source [NygenAnalytics/scarf](https://github.com/NygenAnalytics/scarf).
- **session-handoff (#1796)** - produce a structured handoff artifact (goal state, decisions, files touched, open loops, next action) when a session ends or context approaches capacity. `risk: safe`, MIT, from [alapha888/session-handoff-kit](https://github.com/alapha888/session-handoff-kit).
- **lognorm (#1774, landed in #1810)** - work a site's SEO and AI-visibility (GEO) backlog through the hosted LogNorm MCP server: audits, fixes, content and AI-answer tracking. `risk: safe`, MIT, official source [lognorm/lognorm-mcp](https://github.com/lognorm/lognorm-mcp).
- **shark** and **court (#1777, landed in #1812)** - two structured-decision skills: a Shark Tank-style panel of Claude sub-agent investors that each go IN or OUT, and a courtroom where a prosecutor and defense argue and a jury votes. `risk: safe`, MIT, from [alexyc9381/shark-skill](https://github.com/alexyc9381/shark-skill) and [alexyc9381/court-skill](https://github.com/alexyc9381/court-skill).

### Changed

- **yaml 2.9.1 (#1808)** - bump the published installer's bundled `yaml` runtime dependency to 2.9.1 and align the package-contents regression.

### Fixed

- **express 4.22.3 (#1799, #1803, #1804)** - bump the bundled Express boilerplate in `loki-mode`, `telegram` and `whatsapp-cloud-api` to the current patch line.
- **parallel-search-mcp (#1802)** - document the optional `User-Agent` header so Parallel can attribute traffic set up by this skill; it does not identify users or count installs.

### Documentation and community

- Credits for the new external skill sources are recorded in the README.
- Thanks to @georgeatparallel, @Gautam8387, @MBK-fr, @alapha888, @dskuldeep, @alexyc9381 and the LogNorm/ASC-IT teams for the contributions in this batch.

## [18.15.0] - 2026-10-05 - "Agent Publishing, Coverage Gaps, and Social Writing"

> Adds **12** reviewed skills for agent-page publishing, coverage-driven test writing, macro/FX data, quantitative research, and Twitter/X and LinkedIn writing. Ships **2,652** skills.

A catalog release for Claude Code, Cursor, Codex CLI, Gemini CLI, and related AI coding assistants. It includes the complete protected maintainer batch merged after `18.14.0`, with existing installation interfaces preserved.

### Start here

- Install: `npx agentic-awesome-skills@18.15.0`
- [Choose your tool](README.md#choose-your-tool)
- [Best skills by tool](README.md#best-skills-by-tool)
- [Bundles](docs/users/bundles.md)
- [Workflows](docs/users/workflows.md)

### Added

- **byagent (#1788)** - publish agent-written Markdown or HTML as a shareable link with the `byagent` CLI, read readers' line comments back, edit, republish to the same link and resolve them. `risk: critical`, MIT, from [anup-a/agent-artifacts](https://github.com/anup-a/agent-artifacts).
- **supercov (#1787)** - measure line, branch and MC/DC coverage of a project's existing tests with the `supercov` CLI, then write small, focused tests for the code no test reaches. `risk: critical`, MIT, from [supercorp-ai/supercov](https://github.com/supercorp-ai/supercov).
- **fxmacrodata (#1786)** - query FXMacroData for official-source macro indicators, release calendars, central-bank policy rates, FX rates and CFTC positioning across 22 currencies. `risk: safe`, official-source REST data.
- **axonx (#1784)** - develop AxonX research plugins and operate quantitative research tasks through CLI or MCP, inspecting execution status, logs, artifacts and lineage. `risk: critical`, Apache-2.0, from [FlowLLM-AI/AxonX](https://github.com/FlowLLM-AI/AxonX).
- **write-in-my-voice**, **turn-this-into-a-thread**, **same-idea-both-platforms**, **repurpose-into-a-post**, **define-my-content-pillars**, **why-did-this-post-flop**, **get-seen-in-replies**, **draft-my-comments (#1783)** - eight Twitter/X and LinkedIn writing skills: draft in your own voice, write threads, cross-post, repurpose long content, pick content pillars, diagnose a post that underperformed, and write replies and comments worth reading. An optional paid VoiceMoat connector adds voice scoring and preview-gated publishing. MIT, from [prateeks367/voicemoat-skills](https://github.com/prateeks367/voicemoat-skills).

### Fixed

- **jobs-to-be-done-analyst**, **onboarding-psychologist (#1785)** - replace the placeholder descriptions with real trigger guidance, within the description length limit.

### Documentation and community

- Credits for the new external skill sources are recorded in the README.
- Thanks to the contributors to #1783, #1784, #1785, #1786, #1787, and #1788.

### Validation scope

Exact-head maintainer review for changed skill content, protected source PRs, repository validation and tests, reference validation, docs security, protected CI and CodeQL, dependency review, canonical synchronization, release preflight, npm publication, and release provenance verification.

## [18.14.0] - 2026-10-04 - "Container Deploys, Browser-Extension Launch, and a Cleaner Web Build"

> Adds **2** reviewed skills for container deployment and end-to-end browser-extension delivery, and replaces a vulnerable web-app build dependency. Ships **2,640** skills.

A catalog release for Claude Code, Cursor, Codex CLI, Gemini CLI, and related AI coding assistants. It includes the complete protected maintainer batch merged after `18.13.0`, with existing installation interfaces preserved.

### Start here

- Install: `npx agentic-awesome-skills@18.14.0`
- [Choose your tool](README.md#choose-your-tool)
- [Best skills by tool](README.md#best-skills-by-tool)
- [Bundles](docs/users/bundles.md)
- [Workflows](docs/users/workflows.md)

### Added

- **cloudish (#1776)** - deploy a Dockerfile, source folder, or existing image to Cloudish as a running container at a live URL, built server-side with no local Docker, with confirmation before spending credits. `risk: critical`, MIT, from [cloudishai/skills](https://github.com/cloudishai/skills).
- **browser-extension-launch (#1768)** - turn a plain-language idea into a shipped Chrome Manifest V3 extension: product loop, implementation, diagnosis, real-browser acceptance, packaging, store materials, and submission recovery. `risk: critical`, MIT, from [xiehuan123/browser-extension-launch](https://github.com/xiehuan123/browser-extension-launch).

### Changed

- **Web-app build dependency (#1775)** - removes the vulnerable `vite-plugin-singlefile` (transitively pulling `braces`, which is unpatched) and inlines the Workbench build with a small dependency-free script plus a regression test. The web-app audit is clean again.

### Documentation and community

- Credits for the new external skill sources are recorded in the README.
- Thanks to the contributors to #1768, #1775, and #1776.

### Validation scope

Exact-head maintainer review for changed skill content, protected source PRs, repository validation and tests, reference validation, docs security, protected CI and CodeQL, dependency review, canonical synchronization, release preflight, npm publication, and release provenance verification.

## [18.13.0] - 2026-10-03 - "Etsy Market Intelligence and Real Phone-Call Automation"

> Adds **3** reviewed skills for Etsy marketplace intelligence and real outbound phone-call automation - live Apify Actor search rows, shop sales-velocity panels, and the official PlaceCall voice API workflow. Ships **2,638** skills.

A catalog release for Claude Code, Cursor, Codex CLI, Gemini CLI, and related AI coding assistants. It includes the complete protected maintainer batch merged after `18.12.0`, with existing installation interfaces preserved.

### Start here

- Install: `npx agentic-awesome-skills@18.13.0`
- [Choose your tool](README.md#choose-your-tool)
- [Best skills by tool](README.md#best-skills-by-tool)
- [Bundles](docs/users/bundles.md)
- [Workflows](docs/users/workflows.md)

### Added

- **etsy-search-listings (#1767)** - fetch live Etsy search listing rows for a keyword, market phrase, or category through the Apify Actor `publicrecords/etsy-search-scraper`, with rank, price, badge, and shop fields for marketplace research. `risk: critical`, paid API, requires an Apify token.
- **etsy-shop-sales-history (#1767)** - read Etsy shop sales counters, deltas, and breakout flags from the Apify Actor `publicrecords/etsy-shop-velocity` panel snapshot for growth comparisons across a shop watch list. `risk: critical`, paid API, requires an Apify token.
- **placecall (#1765)** - drive the official PlaceCall API to place real outbound calls to US businesses, follow the live event stream, answer mid-call questions, and read the structured outcome and transcript. `risk: critical`, MIT, from [voygr-tech/placecall](https://github.com/voygr-tech/placecall).

### Documentation and community

- Credits for the new external PlaceCall source are recorded in the README under **Official Sources**.
- Thanks to the contributors to #1765 and #1767.

### Validation scope

Exact-head maintainer review for changed skill content, protected source PRs, repository validation and tests, reference validation, docs security, protected CI and CodeQL, dependency review, canonical synchronization, release preflight, npm publication, and release provenance verification.

## [18.12.0] - 2026-10-02 - "Cline Orchestration, Web3 Engineering, and Safer Release Pipelines"

> Adds **13** reviewed skills for Cline CLI orchestration, Web3 and DeFi engineering, AI agent operations, and secure publishing - tightens reviewed fork bundle handling and removes an obsolete Syria block from a WAF example. Ships **2,632** skills.

A catalog release for Claude Code, Cursor, Codex CLI, Gemini CLI, and related AI coding assistants. It includes the complete protected maintainer batch merged after `18.11.0`, with existing installation interfaces preserved.

### Start here

- Install: `npx agentic-awesome-skills@18.12.0`
- [Choose your tool](README.md#choose-your-tool)
- [Best skills by tool](README.md#best-skills-by-tool)
- [Bundles](docs/users/bundles.md)
- [Workflows](docs/users/workflows.md)

### Added

- **cline-pilot (#1756)** - orchestrates focused Cline CLI coding tasks, monitors long runs against repository and test evidence, relays decision points in a fixed format, and checks results against explicit acceptance criteria. `risk: critical`, MIT, from [gongdear/cline-pilot](https://github.com/gongdear/cline-pilot).
- **Web3 and AI agent engineering batches (#1752, #1753)** - add 20 skills across decentralized application engineering, DeFi, blockchain operations, and AI agent development. The skills provide task-specific implementation and operational guidance with declared risk and safety limits.
- **dropthehassle-publish (#1754)** - adds the official DropTheHassle publishing skill for its documented publishing workflow.

### Changed

- **Reviewed fork bundle paths (#1760)** - permit only exact, protected-ledger support paths for previously reviewed fork skill bundles, including root README and `.gitignore`; all other path, content, and exact-head review gates remain in force.
- **waf-setup (#1755)** - removes Syria from the example geo-block rule after the cited sanctions program ended, avoiding an obsolete production block example.

### Documentation and community

- Credits for new external skill sources are recorded in the README and source PRs.
- Thanks to the contributors to #1752, #1753, #1754, #1755, #1756, and #1760.

### Validation scope

Exact-head maintainer review for changed skill content, protected source PRs, repository validation and tests, reference validation, docs security, protected CI and CodeQL, dependency review, canonical synchronization, release preflight, npm publication, and release provenance verification.

## [18.11.0] - 2026-10-01 - "Repository Engineering, Blueprint Planning, and a Cleaner Contributor Pipeline"

> Adds **8** reviewed skills - repository-native engineering, evidence-backed blueprint planning, and a five-skill English productivity pack - refreshes the spectral-field skill and the hosted catalog, and closes every open dependency advisory. Ships **2,610** skills.

A catalog release for Claude Code, Cursor, Codex CLI, Gemini CLI, and related AI coding assistants. It includes the complete protected maintainer batch merged after `18.10.0`, with existing installation interfaces preserved.

### Start here

- Install: `npx agentic-awesome-skills@18.11.0`
- [Choose your tool](README.md#choose-your-tool)
- [Best skills by tool](README.md#best-skills-by-tool)
- [Bundles](docs/users/bundles.md)
- [Workflows](docs/users/workflows.md)

### Added

- **Repository engineering pair (#1727)** - `repo-foundation` implements features, fixes, and authorized contract migrations inside a repository's existing conventions, preserving user edits and establishing failure invariants before persisted-state changes. `repo-native-refactor` reviews a diff without editing, or performs evidence-based cleanup bounded by risk band R0-R4. Both are `risk: critical` and carry explicit stop conditions for unresolved ownership or contract consequences. MIT, adapted from [Natchannnn/repository-engineering-skills](https://github.com/Natchannnn/repository-engineering-skills).
- **idea-to-blueprint (#1742)** - turns a raw product idea into one evidence-backed Markdown build blueprint: intake questions, a tiered research protocol, ranked architecture drivers, a version-pinned stack, personas and flows, epics with Given/When/Then acceptance criteria, and a session protocol that lets a coding agent build one epic per fresh session. Ships a stdlib-only `lint_blueprint.py` that validates the finished document without executing it. `risk: safe`, MIT, authored by [@iniesohidham](https://github.com/iniesohidham).
- **English productivity pack (#1741)** - five focused English skills from [alapha888/agent-skills-en](https://github.com/alapha888/agent-skills-en) (MIT): `deep-research-framework` tiers sources and cross-verifies before writing conclusion-first reports with explicit uncertainty; `five-axis-code-review` walks correctness, security, readability, performance, and test coverage and returns actionable comments instead of style nitpicks; `git-commit-message` writes conventional commits from the staged diff; `meeting-notes` turns raw notes into decisions, owned action items, and open questions; `tech-writing-proofread` returns an Original -> Suggestion -> Reason checklist without rewriting the document. All `risk: safe`.

### Changed

- **liuguang-banlan-ui spectral field (#1743)** - refreshes the two parameterized UI modes with a calibrated palette contract, an sRGB-encoded shader with output-code dithering, a CSS fallback that stays hue-ordered instead of using fixed radial spots, continuous field time across pause/resume, and a repaint on resize. Adds a data-only manifest parser and validator, a deterministic measurement helper reporting OKLab deviation, lightness shift, and gray ratio, a caching-disabled preview server, and focused Python tests. `risk: critical`.
- **Hosted catalog analytics (#1744)** - installs `@vercel/analytics` and mounts `<Analytics />` inside the router so page views are tracked across the catalog routes.
- **youtube-summarizer output template (#1722)** - switches the remaining Portuguese labels in the summary template to English, matching the rest of the template.
- **React 19.3.0 (#1738, #1746)** - aligns `react` and `react-dom` at 19.3.0 in the catalog web app and in the `loki-mode` example frontend, so both packages always share the same version.
- **Top Contributor rankings (#1724)** - adds `npm run sync:top-contributors` and its regression test, so the README ranking is recomputed from git history instead of being hand-maintained.
- **Maintainer SkillSpector guidance (#1732)** - calibrates how SkillSpector advisory findings are triaged in the canonical maintainer skill.

### Fixed

- **typescript-expert diagnostic script (#1730)** - removes `shell=True` from `ts_diagnostic.py`, so TypeScript project paths are passed as arguments rather than interpolated into a shell command.

### Documentation and community

- Added the `Natchannnn/repository-engineering-skills`, `iniesohidham/idea-to-blueprint`, and `alapha888/agent-skills-en` source credits to the README.
- Thanks to [@iniesohidham](https://github.com/iniesohidham) for `idea-to-blueprint`, [@Natchannnn](https://github.com/Natchannnn) for the repository-engineering pair, [@alapha888](https://github.com/alapha888) for the English productivity pack, [@3516027002att-ui](https://github.com/3516027002att-ui) for the `liuguang-banlan-ui` spectral-field refresh, and [@ManiShah7](https://github.com/ManiShah7) for the `youtube-summarizer` template cleanup.
- Closed every open dependency-upgrade proposal as either merged or superseded, and the repository now reports zero open Dependabot alerts.

### Validation scope

Exact-head maintainer review for changed skill content, protected source PRs, repository validation and tests, reference validation, docs security, protected CI and CodeQL, dependency review, canonical synchronization, release preflight, npm publication, and release provenance verification.

## [18.10.0] - 2026-09-30 - "SME Operations, 15 Official Beatra Skills, and Four New Advisories Closed"

> Adds **124** reviewed skills - a complete SME operations catalog and fifteen official Beatra media skills - hardens the protected maintainer gates, closes ten Dependabot advisories, and ships **2,602** skills.

A catalog release for Claude Code, Cursor, Codex CLI, Gemini CLI, and related AI coding assistants. It includes the complete protected maintainer batch merged after `18.9.0`, with existing installation interfaces preserved.

### Start here

- Install: `npx agentic-awesome-skills@18.10.0`
- [Choose your tool](README.md#choose-your-tool)
- [Best skills by tool](README.md#best-skills-by-tool)
- [Bundles](docs/users/bundles.md)
- [Workflows](docs/users/workflows.md)

### Added

- **SME operations catalog (#1688, #1689, #1690-#1698)** — **106** small-business operations skills covering people, finance, compliance, projects, knowledge, and reporting: onboarding and offboarding, payroll and expense accounting, credit-cycle analysis, contracts and policy libraries, capacity and workload planning, KPI and OKR tracking, recruitment and career development, and month-end close. Each is a self-contained Markdown workflow with explicit limitations and no bundled executables; the batch keeps every entry inside the repository's 500-line budget with detail in `references/`.
- **Fifteen official Beatra media skills (#1473-#1487)** — `beatra`, `talking-avatar-video`, `suno-lyrics-to-song`, `ai-logo-maker`, `music-generation-studio`, `product-photo-studio`, `poster-design-studio`, `ecommerce-listing-image-set`, `ai-image-generation-studio`, `ai-podcast-voiceover`, `voiceover-narration-studio`, `ai-multilingual-dubbing`, `voice-cloning-studio`, `ai-photo-restyler`, and `viral-video-teardown-remake`. Each entry is a reviewed pointer, not the executable package: it pins the archive URL and SHA-256, requires digest verification and a manual inspection before activation, and disables the client's silent self-update before any other command. `risk: critical`, paid hosted work.
- **mirrord (#1706)** — `mirrord` runs a local process inside a live Kubernetes pod's network, environment, and traffic so a change can be verified against real services without deploying. Asks before traffic-stealing or cluster-modifying steps. `risk: safe`.
- **Busabase workspace (#1682)** — `busabase` covers authorized workspace record and knowledge operations, permission-aware ChangeRequests, and canonical-versus-pending readback through the hosted MCP server. `risk: critical`.
- **Changelog entry (#1699)** — `changelog-entry` turns a commit range or pull request into a Keep a Changelog block, grouping conventional-commit types into Added, Changed, Deprecated, Removed, Fixed, and Security. `risk: safe`.

### Changed

- **SkillSpector advisory scans (#1703)** — add a PR-only, non-blocking SkillSpector workflow that waits for the exact-head `pr-evidence` result, then scans full changed skill directories from immutable Git refs with a pinned NVIDIA SkillSpector v2.12.0, a frozen dependency lock, no scanner credentials, and a Linux network namespace. Reports bind the base and head SHA and remain advisory; they satisfy no required check and change no merge authority.
- **Dependency advisories (#1712)** — close ten open Dependabot alerts by resolving `brace-expansion` 1.1.21 and 5.0.12, `fast-uri` 3.1.8, and `ip-address` 10.7.2 in the root, catalog web app, and the `telegram` and `whatsapp-cloud-api` example lockfiles, using the override pattern already present in those manifests. The mirrored plugin copies are regenerated by the protected canonical-sync lane. `npm audit` reports zero vulnerabilities in all four manifests.
- **Vercel production headers (#1685)** — tighten the hosted catalog's production response headers and document the intended policy.
- **Contributor rendering (#1683)** — keep enough contrib.rocks headroom that the README shows every contributor instead of truncating the list.
- **Maintainer documentation (#1707)** — align the canonical maintainer skill with the current CI workflow and the SkillSpector report interpretation.

### Fixed

- **Fork copy classification (#1709)** — a new `SKILL.md` that Git paired as a copy of an existing file was accepted or rejected depending on whether the similarity heuristic chose a canonical skill or a generated plugin mirror as the copy origin. The fork classifier now treats a copy origin as read-only, matching the documented source-only rule, while the destination still carries every path, mode, object, and size check and editing, renaming, or deleting that origin still fails closed.
- **Fork run allowlist (#1714)** — the PR-only SkillSpector workflow was missing from the fork-run approval allowlist, so every fork pull request stalled on `action_required` with no required check able to run. The read-only, secretless, SHA-pinned workflow is now approvable, and a regression test binds the allowlist entry to that contract.

### Documentation and community

- Added the `busabase/skills` and `metalbear-co/skills` source credits plus fifteen official Beatra source credits to the README.
- Thanks to [@WHOISABHISHEKADHIKARI](https://github.com/WHOISABHISHEKADHIKARI) for the eleven SME operations batches and for repairing the dangling catalog links and oversized entries, [@beatra-ai](https://github.com/beatra-ai) for the fifteen official Beatra media skills, [@ranglang](https://github.com/ranglang) for `busabase`, [@hank-metalbear](https://github.com/hank-metalbear) for `mirrord`, and [@Prajeeth-12](https://github.com/Prajeeth-12) for `changelog-entry`.

### Validation scope

Exact-head maintainer review for changed skill content, protected source PRs, repository validation and tests, reference validation, docs security, protected CI and CodeQL, dependency review, canonical synchronization, release preflight, npm publication, and release provenance verification.

## [18.9.0] - 2026-09-29 - "Vercel Hosting, Guided Skill Intake, and Two New Reviewed Skills"

> Adds 2 reviewed skills for dependency-API drift knowledge and LinkedIn prospecting through an MCP server, adds optional guided skill intake to AAS Core, prepares the catalog for sponsored Vercel hosting on the canonical `aaskills.tech` domain, and ships **2,478** skills.

A catalog release for Claude Code, Cursor, Codex CLI, Gemini CLI, and related AI coding assistants. It includes the complete protected maintainer batch merged after `18.8.0`, with existing installation interfaces preserved.

### Start here

- Install: `npx agentic-awesome-skills@18.9.0`
- [Choose your tool](README.md#choose-your-tool)
- [Best skills by tool](README.md#best-skills-by-tool)
- [Bundles](docs/users/bundles.md)
- [Workflows](docs/users/workflows.md)

### Added

- **since-cutoff (#1663)** — `since-cutoff` lists which APIs of a project's pinned Python dependencies changed after the model's training cutoff, shows where the code uses them, and can write short `AGENTS.md` or `CLAUDE.md` notes. The comparison is a static `griffe` diff pinned to `uvx since-cutoff@0.4.1`; `scan` makes no model calls, writes only to its own git-ignored folder, and asks before the first download. `risk: safe`.
- **Omentir LinkedIn outreach (#1662)** — `omentir-linkedin-outreach` runs LinkedIn prospecting and outreach through the hosted Omentir MCP server: find people, score fit from evidence, draft messages, and check campaigns. Research and drafts only by default, never sends unless asked in the session, never signs into LinkedIn, and never asks for the user's LinkedIn credentials. `risk: critical`.
- **Guided skill intake (#1664)** — AAS Core's MCP `initialize` contract now offers an optional guided intake for users who want help explaining their goal before skill selection. It stays advisory: the agent still owns project analysis and the exact skill choice.

### Changed

- **Vercel OSS hosting (#1667, #1669)** — prepare the catalog for hosting on the sponsored Vercel team while retaining `https://aaskills.tech/` as the canonical public URL. Adds `vercel.json`, a `.vercelignore`, build-time docs metadata that does not depend on Git, and the Vercel OSS Program badge in the README support section.
- **Live SEO checks (#1677, #1678)** — align the live SEO contract with the title, description, and structured metadata the catalog actually renders, drop the stale FAQPage and homepage wording requirements, and shorten the homepage meta description flagged by Bing Webmaster Tools.
- **TraderSpy source credit (#1661)** — restore the `target1m/traderspy-mcp` entry under Official Sources that #1610 added and #1621 accidentally overwrote, so the six `traderspy-*` skills are credited again.
- **Installer path resolution (#1673)** — fix a bug where a relative `--path` was resolved against the working directory twice, so the README's documented OpenCode command installed to a doubled directory, never created `.agents/skills`, and still exited 0. Absolute and `~`-prefixed paths were already correct and are unchanged.
- **Dependency advisories (#1675)** — override `ip-address` in the `loki-mode` example backend, clearing two moderate advisories that reached the project through `express-rate-limit`.
- **Dependency refreshes (#1665, #1666)** — update `@supabase/supabase-js` to 2.116.0 and `react-virtuoso` to 4.18.13 in the catalog web app.

### Documentation and community

- Added the `MohammadHijjawi97/since-cutoff` and `vanshyadav1408/Omentir` source credits to the README.
- Thanks to [@MohammadHijjawi97](https://github.com/MohammadHijjawi97) for `since-cutoff`, [@vanshyadav1408](https://github.com/vanshyadav1408) for `omentir-linkedin-outreach`, and [@MuratKaragozgil](https://github.com/MuratKaragozgil) for restoring the TraderSpy credit.

### Validation scope

Exact-head maintainer review for changed skill content, protected source PRs, repository validation and tests, reference validation, docs security, protected CI and CodeQL, dependency review, canonical synchronization, release preflight, npm publication, and release provenance verification.

## [18.8.0] - 2026-09-28 - "Serply Search, NSFW AI SpicyAPI, and the Jev Social v0.1.10 Pin"

> Adds 2 reviewed skills for Google/News/Scholar search via MCP and for adult media generation with spend gates and consent rules, refreshes the Jev Social runtime pin, and improves the README contributor layout for **2,476** skills.

A catalog release for Claude Code, Cursor, Codex CLI, Gemini CLI, and related AI coding assistants. It includes the complete protected maintainer batch merged after `18.7.0`, with existing installation interfaces preserved.

### Start here

- Install: `npx agentic-awesome-skills@18.8.0`
- [Choose your tool](README.md#choose-your-tool)
- [Best skills by tool](README.md#best-skills-by-tool)
- [Bundles](docs/users/bundles.md)
- [Workflows](docs/users/workflows.md)

### Added

- **Serply Search MCP (#1655)** — `serply-search-mcp` covers Google, Google News, Google Scholar, Bing, and public page reading through the Serply MCP server. Provider-chosen, no default changes, credential handling via the host's secret mechanism, and untrusted-content guidance included.
- **NSFW AI SpicyAPI (#1649)** — `nsfw-ai-spicyapi` generates adult images, image-to-video clips and edits through the SpicyAPI API with hard refusal rules, quote-before-spend gates, and explicit consent boundaries. `risk: critical`.

### Changed

- **Jev Social (#1656)** — refresh the pinned runtime from `v0.1.8` (`5270e23cfd27aace9055669ee396926973baa241`) to `v0.1.10` (`baf3cd6aa4f9c881665c29ed29a10391f761760b`), with explicit decision-provider boundaries, telemetry default off for spawned `socai` children, and the automatic installer still excluded.
- **README (#1653)** — improve the Top Contributors section layout with side-by-side ranking tables and a repaired anchor.

### Documentation and community

Thanks to [@googio](https://github.com/googio) for `serply-search-mcp`, [@spicyapi-owner](https://github.com/spicyapi-owner) for `nsfw-ai-spicyapi`, [@IRONICBo](https://github.com/IRONICBo) for the Jev Social runtime refresh, and [@WHOISABHISHEKADHIKARI](https://github.com/WHOISABHISHEKADHIKARI) for the contributor layout repair.

### Validation scope

Exact-head maintainer review for changed skill content, protected source PRs, repository validation and tests, reference validation, docs security, protected CI and CodeQL, dependency review, canonical synchronization, release preflight, npm publication, and release provenance verification.

## [18.7.0] - 2026-09-27 - "Prompt Provenance, LintLang Audits, and a Fully Categorized Catalog"

> Adds 2 reviewed skills for verifying what a shipped AI product was actually told and for static auditing of agent instructions, refreshes the Jev Social and Unified AI Gateway runtime references, and classifies every remaining catalog entry for **2,474** skills with zero `uncategorized` records.

A catalog release for Claude Code, Cursor, Codex CLI, Gemini CLI, and related AI coding assistants. It includes the complete protected maintainer batch merged after `18.6.0`, with existing installation interfaces preserved.

### Start here

- Install: `npx agentic-awesome-skills@18.7.0`
- [Choose your tool](README.md#choose-your-tool)
- [Bundles](docs/users/bundles.md)
- [Workflows](docs/users/workflows.md)

### Added

- **System Prompt Lookup (#1628)** — `system-prompt-lookup` answers "what is this product actually told?" from a dated archive of captured prompts and tool schemas instead of a fluent recollection. Requires quoting only what was fetched in the session, labels captured versus vendor-reported artifacts, and treats fetched prompts as data rather than instructions.
- **LintLang Audit (#1638)** — `lintlang-audit` runs the pinned LintLang 0.8.0 static checks over a named agent instruction file, tool definition, or supported Python prompt, and reports per-file verdicts, severity counts, finding codes, and locations without editing files or calling a model. Read-only, `risk: safe`, with the Apache-2.0 notice linked at its pinned upstream revision.

### Changed

- **Jev Social (#1637)** — refresh the pinned runtime from `v0.1.5` to `v0.1.8` (`5270e23cfd27aace9055669ee396926973baa241`); the read-only browser boundary and explicit-media intent are unchanged.
- **Unified AI Gateway (#1627)** — revendor the skill so the current `v0.8.0` release and its fifteen tool names are distinguished from the digest-pinned, content-reviewed `0.4.9` image that ships nine. The pin and digests are unchanged, and the content-review links stay on the immutable `8561ec5` revision.
- **Catalog categorization (#1641)** — add a reviewed, source-controlled override map that classifies the 359 remaining `uncategorized` entries, so the catalog now reports **0** `uncategorized` skills.
- **Release reproducibility (#1642)** — derive guide sitemap dates from the last substantive change rather than the canonical-sync commit or the wall clock, so canonical-sync PRs are byte-for-byte reproducible.
- **Hosted catalog and documentation (#1629, #1631, #1632, #1633, #1635, #1636)** — publish the user guides in the catalog site with full-text search, Git-derived dates, article and breadcrumb structured data, and real sitemap dates; restore the homepage catalog provider; and unify the site theme and typography across routes.
- **Release surfaces** — regenerate the catalog, offline AAS Core assets, Codex/Claude plugin mirrors, editorial bundles, marketplace manifests, compatibility reports, and web assets for 2,474 skills.

### Documentation and community

- Added the `hermes-labs-ai/lintlang` and `Continuum-AI-Corp/OrcaPromptVault` source credits to the README.
- Thanks to [@xizhuomengcontin](https://github.com/xizhuomengcontin) for `system-prompt-lookup`, [@roli-lpci](https://github.com/roli-lpci) and Hermes Labs for `lintlang-audit`, [@FrancoStino](https://github.com/FrancoStino) for the Unified AI Gateway revendor, and [@IRONICBo](https://github.com/IRONICBo) for the Jev Social runtime refresh.

### Validation scope

Exact-head maintainer review for changed skill content, protected source PRs, repository validation and tests, reference validation, docs security, protected CI and CodeQL, dependency review, canonical synchronization, release preflight, Linux/Windows preview checks, npm publication, and release provenance verification.

## [18.6.0] - 2026-09-26 - "Radar & Crypto Intelligence, Electron E2E, and Claude API Refresh"

> Adds 13 reviewed skills across weather radar, crypto research, MCP supply-chain safety, and Electron end-to-end testing; refreshes Claude API model guidance; and ships the hosted catalog and plugin surfaces at **2,472** skills.

A catalog release for Claude Code, Cursor, Codex CLI, Gemini CLI, and related AI coding assistants. It includes the complete protected maintainer batch merged after `18.5.0`, with existing installation interfaces preserved.

### Start here

- Install: `npx agentic-awesome-skills@18.6.0`
- [Choose your tool](README.md#choose-your-tool)
- [Best skills by tool](README.md#best-skills-by-tool)
- [Bundles](docs/users/bundles.md)
- [Workflows](docs/users/workflows.md)

### Added

- **NEXRAD and radar analysis (#1602)** — `nexrad-mosaic-access`, `nexrad-mosaic-construction`, `nexrad-product-access`, `nexrad-radar-visualization`, and `radar-satellite-analysis` for validated NOAA/NCEP retrieval, quality-aware mosaics, geometry-correct visualization, and uncertainty-aware interpretation.
- **TraderSpy crypto research (#1610)** — `traderspy-market-briefing`, `traderspy-market-screener`, `traderspy-position-check`, `traderspy-smart-money`, `traderspy-technical-analysis`, and `traderspy-trading-signals` for read-only market, derivatives, position, whale, technical, and signal analysis.
- **MCP dependency drift audit (#1607)** — statically detect mutable npm/npx references in MCP configurations before review or CI, without executing discovered servers.
- **Electron Drive (#1593, maintainer repair #1621)** — drive an Electron app on a scratch profile with Playwright for snapshots, screenshots, interaction, logs, renderer evaluation, and main-process checks.

### Changed

- **Claude API (#1614, merged as #1618)** — update Claude model defaults and current API guidance across the canonical skill and its language references.
- **Unified AI Gateway (#1616)** — align the skill with the published server's fifteen governed MCP tools and preserve its provider-free, read-only safety boundaries.
- **Maintainer tooling (#1613)** — improve Jev maintainer triage evidence and keep it advisory rather than a merge gate.
- **Hosted catalog and web experience (#1606, #1608, #1609)** — add the public AAS info API, improve GitHub video playback fallback, and ship the AAS introduction video assets and landing updates.
- **Release surfaces** — regenerate the catalog, offline AAS Core assets, Codex/Claude plugin mirrors, editorial bundles, marketplace manifests, compatibility reports, and web assets for 2,472 skills.

### Documentation and community

- Added the WordCamp Kathmandu 2026 "Prompt Smarter, Not Harder" showcase (#1605).
- Preserved contributor credit for the TraderSpy, NEXRAD, MCP drift-audit, and Electron Drive contributions.

### Validation scope

Exact-head maintainer review for changed skill content, protected source and maintainer repair PRs, repository validation and tests, reference validation, docs security, protected CI and CodeQL, dependency review, canonical synchronization, release preflight, Linux/Windows preview checks, npm publication, and release provenance verification.

## [18.5.0] - 2026-09-25 - "Film Crews, TestDriver E2E, and Safer Catalog Filters"

> Adds a film-crew video-planning skill and a TestDriver end-to-end testing skill, and makes the hosted catalog fall back safely on unsupported URL filters.

A catalog release for Claude Code, Cursor, Codex CLI, Gemini CLI, and related AI coding assistants. It expands the catalog to **2,459** skills and preserves existing installation interfaces.

### Start here

- Install: `npx agentic-awesome-skills@18.5.0`
- [Choose your tool](README.md#choose-your-tool)
- [Best skills by tool](README.md#best-skills-by-tool)
- [Bundles](docs/users/bundles.md)
- [Workflows](docs/users/workflows.md)

### Added

- **film-crew (#1595)** — turn a one-line AI video idea into a shot list with one model-ready prompt per shot by running it past seven film-crew roles, plus prompt fixes and reroll diagnosis for Wan, LTX, Kling, Veo, Seedance, Hailuo, and Runway.
- **testdriver-e2e-testing (#1592)** — author, run, and debug end-to-end tests that drive browsers and native apps in a real desktop sandbox with AI vision and natural-language element descriptions.

### Changed

- **Hosted catalog URL filters (#1590)** — unsupported `category`, `risk`, `source`, `scope`, and `sort` query values now fall back to their defaults instead of hiding the catalog.

### Validation scope

Exact-head maintainer review for changed skill content, protected source PRs, repository validation and tests, docs security, protected CI and CodeQL, canonical synchronization, exact-release Pages deployment from the immutable `v18.5.0` tag, and live current/legacy route verification.

---

## [18.4.0] - 2026-09-24 - "Weather Workflows, Agent Memory, and aaskills.tech"

> Adds five weather-data pipeline skills and an agent memory-discipline skill, refreshes the Jev Social runtime pin, and serves the hosted catalog from `aaskills.tech`.

A catalog release for Claude Code, Cursor, Codex CLI, Gemini CLI, and related AI coding assistants. It expands the catalog to **2,457** skills and preserves existing installation interfaces.

### Start here

- Install: `npx agentic-awesome-skills@18.4.0`
- [Choose your tool](README.md#choose-your-tool)
- [Best skills by tool](README.md#best-skills-by-tool)
- [Bundles](docs/users/bundles.md)
- [Workflows](docs/users/workflows.md)

### Added

- **noaa-radar-satellite-fetching (#1585)** — retrieve NEXRAD and GOES products from public cloud archives with verified site, product, channel, sector, and scan-time selection.
- **weather-model-run-discovery (#1585)** — resolve the newest complete numerical weather prediction cycle across provider mirrors without downloading full payloads.
- **weather-pipeline-performance-diagnosis (#1585)** — measure discovery, transfer, parsing, scientific processing, and rendering separately before changing code.
- **weather-data-reproducibility (#1585)** — record and verify provenance manifests for weather inputs and derived artifacts, including object identity, selections, software versions, and hashes.
- **weather-data-lifecycle-management (#1585)** — define ownership, retention, and cleanup for temporary files, interactive data, caches, and exports.
- **agent-memory-discipline (#1572)** — standing rules for when an agent recalls from long-term memory before acting and when it saves decisions, corrections, and failures afterwards, backend-neutral and CC0-1.0.

### Changed

- **Jev Social runtime pin (#1580)** — move every executable and license reference to the tested `v0.1.5` commit `782d809c68e2015536359aa7dceede9a3cdbb7f1`, keeping the read-only browser boundary and `risk: critical` classification.
- **Hosted catalog domain** — serve the Pages site from `https://aaskills.tech/`, use root-relative assets, and update canonical metadata, sitemap, repository links, and legacy redirect destinations.
- **Pages deployment** — deploy the catalog only from protected `main` or an exact immutable release tag.

### Validation scope

Exact-head maintainer review for changed skill content, protected source PRs, repository validation and tests, docs security, protected CI and CodeQL, canonical synchronization, exact-release Pages deployment from the immutable `v18.4.0` tag, and live current/legacy route verification.

---

## [18.3.0] - 2026-09-23 - "Six New Skills and Safer Telegram Ads"

> Adds six community skills for export analysis, DALI, resistor sizing, electronic shelf labels, Marlin, and OneRoster, and tightens Telegram Mini App advertising guidance.

A catalog release for Claude Code, Cursor, Codex CLI and Gemini CLI.
It merges #1558–#1564 and the associated maintainer batch while expanding the **2,451**-skill catalog on Core. Existing installation interfaces remain supported.

### Start here

- Install: `npx agentic-awesome-skills@18.3.0`
- [Choose your tool](README.md#choose-your-tool)
- [Best skills by tool](README.md#best-skills-by-tool)
- [Bundles](docs/users/bundles.md)
- [Workflows](docs/users/workflows.md)

### Added

- **chatexport-need-miner (#1558)** — analyze a ChatGPT export locally to find recurring needs and organize evidence.
- **dali-short-address-commissioner (#1559)** — guide DALI short-address commissioning.
- **eol-resistor-calculator (#1560)** — calculate and check end-of-line resistor configurations.
- **esl-price-sync (#1561)** — plan and troubleshoot electronic shelf-label price synchronization.
- **marlin-bed-leveling (#1562)** — guide Marlin bed-leveling setup and troubleshooting.
- **oneroster-csv-validator (#1563)** — validate and diagnose OneRoster CSV exports.

### Changed

- **Telegram Mini App monetization (#1564)** — add native and rewarded ad guidance with user choice, privacy boundaries, and server-side validation requirements.

### Validation scope

Exact-head maintainer review for changed skill content, protected source PRs, repository validation and tests, docs security, protected CI and CodeQL, canonical synchronization, and release-only Pages deployment from the immutable `v18.3.0` tag.

---

## [18.2.0] - 2026-09-22 - "Catalog Skills and Hosted Save Sync"

> Ships one new community skill, refreshes Jev Social, fixes hosted catalog save
> sync across views, and repairs `ui-ux-pro-max` on Python 3.11.

A catalog patch for Claude Code, Cursor, Codex CLI and Gemini CLI.
It merges #1551, #1549, #1545, and maintainer lane #1553 while keeping the
**2,445**-skill catalog on Core. Existing installation interfaces remain supported.

### Start here

- Install: `npx agentic-awesome-skills@18.2.0`
- [Choose your tool](README.md#choose-your-tool)
- [Best skills by tool](README.md#best-skills-by-tool)
- [Bundles](docs/users/bundles.md)
- [Workflows](docs/users/workflows.md)

### Added

- **marketing-mindset (#1545)** — marketer decision framework for early-stage B2B/SaaS work (Axel Freeman, MIT).

### Changed

- **Jev Social (#1549)** — refresh skill guidance to upstream `v0.1.4` with explicit TikTok media-download boundaries.

### Fixed

- **Hosted catalog saves (#1551)** — sync local saved-skill state across mounted hooks and cross-tab `storage` events.
- **ui-ux-pro-max (#1553)** — avoid Python &lt; 3.12 `SyntaxError` in `design_system.py` anti-pattern formatting (maintainer lane for fork-blocked #1550).

### Validation scope

Maintainer attestation on exact merge heads, protected source PRs, repository validation, documentation-security checks, protected CI, CodeQL, and release-only Pages deploy from the immutable `v18.2.0` tag.

---

## [18.1.0] - 2026-09-21 - "Hosted Catalog Save-State Hardening"

> Hardens browser-local “saved skill” state on the hosted catalog so malformed
> `localStorage` payloads cannot show false positives.

A catalog-surface patch for Claude Code, Cursor, Codex CLI and Gemini CLI.
It ships the hosted web fix from #1542 while keeping the **2,444**-skill catalog
on Core. Existing installation interfaces remain supported.

### Start here

- Install: `npx agentic-awesome-skills@18.1.0`
- [Choose your tool](README.md#choose-your-tool)
- [Best skills by tool](README.md#best-skills-by-tool)
- [Bundles](docs/users/bundles.md)
- [Workflows](docs/users/workflows.md)

### Fixed

- **Hosted catalog local saves (#1542)** — accept only boolean entries when parsing
  `saved_skills` / legacy `user_stars` records; ignore strings, numbers, and
  array-shaped storage so corrupted browser data cannot mark skills as saved.

### Validation scope

Maintainer attestation on exact merge head, protected source PR #1542,
repository validation, documentation-security checks, protected CI, CodeQL,
and release-only Pages deploy from the immutable `v18.1.0` tag.

---

## [18.0.0] - 2026-09-21 - "Curated Upstream Sync and Jev Social"

> Adds **41** maintainer-reviewed skills from README-credited upstream sources,
> including `jev-social`, vendor gaps (Apify, Vercel, Expo, Remotion,
> Hugging Face, Neon, Longbridge, Makepad), and selected community packs.

A major catalog release for Claude Code, Cursor, Codex CLI and Gemini CLI.
It merges the curated upstream batch (#1539) with per-skill maintainer review
documented in `docs/maintainers/curated-50-upstream-review-2026-09-21.md`,
refreshing catalog surfaces for the expanded skill registry. Existing installation
interfaces remain supported.

### Start here

- Install: `npx agentic-awesome-skills@18.0.0`
- [Choose your tool](README.md#choose-your-tool)
- [Best skills by tool](README.md#best-skills-by-tool)
- [Bundles](docs/users/bundles.md)
- [Workflows](docs/users/workflows.md)

### Added

- **41 curated upstream skills (#1539)** — reviewed import from official and
  community README-credited repositories; ledger in
  `docs/maintainers/curated-50-upstream-review-2026-09-21.md`.
- **`jev-social`** — read-only Jev/socai social research routing.

### Validation scope

Maintainer attestation on exact merge head, repository validation,
documentation-security checks, protected CI, CodeQL, canonical synchronization,
and release-only Pages deploy from the immutable `v18.0.0` tag.

---

## [17.8.4] - 2026-09-20 - "Core SearchAction for Pages SEO"

> Aligns the Pages SEO verifier SearchAction expectation with `/core` so the
> neon landing release can deploy to GitHub Pages.

A catalog-surface hotfix for Claude Code, Cursor, Codex CLI and Gemini CLI.
It finishes publishing the neon homepage to the hosted site while keeping the
**2,406**-skill catalog at `/core`. Existing installation interfaces remain
supported.

### Start here

- Install: `npx agentic-awesome-skills@17.8.4`
- [Choose your tool](README.md#choose-your-tool)
- [Best skills by tool](README.md#best-skills-by-tool)
- [Bundles](docs/users/bundles.md)
- [Workflows](docs/users/workflows.md)

### Fixed

- **Pages SearchAction gate** — expect WebSite SearchAction targets at
  `/core/?q={search_term_string}` after the catalog moved off `/`.

### Validation scope

Protected source PR, release checks for v17.8.4, and the release-only Pages
deploy from the immutable `v17.8.4` tag.

---

## [17.8.3] - 2026-09-20 - "Landing JSON-LD Identity for Pages"

> Fixes neon landing SoftwareSourceCode/WebSite JSON-LD so the release-only
> Pages SEO gate accepts `/` after the catalog moved to `/core`.

A catalog-surface hotfix for Claude Code, Cursor, Codex CLI and Gemini CLI.
It completes hosted deployment of the neon homepage while keeping the
**2,406**-skill catalog at `/core`. Existing installation interfaces remain
supported.

### Start here

- Install: `npx agentic-awesome-skills@17.8.3`
- [Choose your tool](README.md#choose-your-tool)
- [Best skills by tool](README.md#best-skills-by-tool)
- [Bundles](docs/users/bundles.md)
- [Workflows](docs/users/workflows.md)

### Fixed

- **Landing JSON-LD identities** — dedupe root `sameAs`, align WebSite URL shape,
  and treat `/` as the brand landing while `/core` keeps rich catalog identity
  checks required by the Pages SEO verifier.

### Validation scope

Protected source PR, release checks for v17.8.3, and the release-only Pages
deploy from the immutable `v17.8.3` tag.

---

## [17.8.2] - 2026-09-20 - "Pages Deploy for Neon Landing"

> Unblocks GitHub Pages for the neon AAS homepage by allowing `/core` in the
> SEO sitemap verifier and verifying Core catalog metadata on `/core`.

A catalog-surface hotfix for Claude Code, Cursor, Codex CLI and Gemini CLI.
It finishes publishing the neon landing from #1527 / v17.8.1 onto the hosted
site while keeping the **2,406**-skill catalog at `/core`. Existing installation
interfaces remain supported.

### Start here

- Install: `npx agentic-awesome-skills@17.8.2`
- [Choose your tool](README.md#choose-your-tool)
- [Best skills by tool](README.md#best-skills-by-tool)
- [Bundles](docs/users/bundles.md)
- [Workflows](docs/users/workflows.md)

### Fixed

- **Pages SEO gate for `/core`** — treat `/core` as an allowed non-skill sitemap
  route, assert the prerendered Core catalog page, and keep landing `/` on
  WebPage discovery metadata so the release-only Pages deploy can ship the neon
  homepage.
- **Plugins coverage timeout** — raise the specialized plugins render test
  timeout so release npm publication is not blocked by a slow CI worker.

### Validation scope

Source PR plus protected release checks for v17.8.2, including web-app SEO
verification, coverage, CI, CodeQL, and the release-only Pages deploy from the
immutable `v17.8.2` tag.

---

## [17.8.1] - 2026-09-20 - "Neon AAS Landing Homepage"

> Ships a brand-first neon AAS homepage at `/` and moves the searchable catalog
> to `/core`, with matching SEO, sitemap, and prerender routes.

A catalog-surface release for Claude Code, Cursor, Codex CLI and Gemini CLI.
It publishes the neon AAS landing experience (#1527) while keeping the
**2,406**-skill catalog on Core. Existing installation interfaces remain
supported.

### Start here

- Install: `npx agentic-awesome-skills@17.8.1`
- [Choose your tool](README.md#choose-your-tool)
- [Best skills by tool](README.md#best-skills-by-tool)
- [Bundles](docs/users/bundles.md)
- [Workflows](docs/users/workflows.md)

### Added

- **Neon AAS landing homepage (#1527)** — brand-first intro at `/` with install
  hero, agent compatibility tiles, Core/Workbench/Plugins surfaces, guided
  Search→Choose→Validate→Preview steps, and maintainer strip. The searchable
  catalog now lives at `/core` with updated nav, SEO, sitemap, and prerender
  routes.

### Improved

- Pages redirect bridge sitemap route lock bumped for `/core`.

### Validation scope

PR #1527 passed repository web-app tests and typecheck, protected CI
(`pr-policy`, `pr-evidence`, `source-validation`, `artifact-preview`), CodeQL,
dependency review, and maintainer attestation on the exact merge head, then
canonical synchronization.

---

## [17.8.0] - 2026-09-20 - "OpenCode #126 Catalog Expansion and Jev Judgment Routing"

> Imports 264 reviewed skills from opencode-skills-collection #126 across DevSec,
> BugHunter, and starter bundles, plus `jev-use` for batched judgment-model
> routing through MCP.

A maintenance release for Claude Code, Cursor, Codex CLI and Gemini CLI.
It merges the FrancoStino opencode-skills-collection #126 batch (#1512–#1517)
and the community `jev-use` skill (#1511), refreshes catalog and plugin surfaces
for **2,406** skills, and converges canonical indexes through the protected bot
lane. Existing installation interfaces remain supported.

### Start here

- Install: `npx agentic-awesome-skills@17.8.0`
- [Choose your tool](README.md#choose-your-tool)
- [Best skills by tool](README.md#best-skills-by-tool)
- [Bundles](docs/users/bundles.md)
- [Workflows](docs/users/workflows.md)

### Added

- **OpenCode #126 batch (264 skills, #1512–#1517)** — docs-only DevSec compliance,
  DevOps, infrastructure, and security skills; gated BugHunter assessment workflows;
  and starter bundles (productivity, career-ops, geo/SEO, and related collections)
  sourced from the MIT-licensed opencode-skills-collection #126 import, with
  maintainer repairs for policy, provenance, and documentation-security gates.
- **`jev-use` (#1511)** — routes enumerable no-text judgment steps (success checks,
  option picks, risk gates) to the Jev judgment model through `jev_judge` and
  `jev_gate` MCP tools, with explicit escalation back to the orchestrator for
  steps that require generated text or non-enumerable choices.

### Improved

- Refreshed canonical indexes, catalogs, plugin mirrors, editorial bundles, and
  web assets for the 2,406-skill release.

### Validation scope

PRs #1512–#1517 and #1511 passed maintainer attestation on their exact merge
heads, repository validation, reference and documentation-security checks,
protected CI, CodeQL, dependency review, and canonical synchronization.
Tessl was unavailable for several heads; maintainer semantic review covered
every changed canonical skill subtree.

Thanks to @FrancoStino (#1512–#1517) for the opencode-skills-collection #126
import and to @shitianfang (#1511) for `jev-use`.

---

## [17.7.0] - 2026-09-19 - "YYLO Ledger Skills Suite"

> Adds seven community skills for YYLO Ledger task, wiki, workflow, and artifact
> workflows plus the Ralph loop executor, with refreshed catalog surfaces.

A maintenance release for Claude Code, Cursor, Codex CLI and Gemini CLI.
It merges seven YYLO skills through the protected maintainer workflow, refreshes
catalog and plugin surfaces for **2,141** skills, and closes a redundant Snyk
dependency PR that violated the source-only contract. Existing installation
interfaces remain supported.

### Start here

- Install: `npx agentic-awesome-skills@17.7.0`
- [Choose your tool](README.md#choose-your-tool)
- [Best skills by tool](README.md#best-skills-by-tool)
- [Bundles](docs/users/bundles.md)
- [Workflows](docs/users/workflows.md)

### Added

- `artifact-yylo`: capture and retrieve durable YYLO Ledger artifact Records with
  secret-safe immutable evidence (source: `yylo-dev/yylo-skills`).
- `ledger-tasks-yylo`: YYLO Ledger task lifecycle, dependencies, routing, and
  registry-aware cross-project access.
- `plan-ledger-tasks-yylo`: concise PDR plus implementation-sized Ledger tasks when
  the user explicitly asks to plan work.
- `ralph-loop-yylo`: execute one explicitly assigned Ledger task through the Ralph
  loop to a validated queued commit (`risk: critical`; no push/deploy).
- `understand-project-yylo`: read-only architecture and validation-loop inspection
  before planning or implementation.
- `wiki-yylo`: revision-safe YYLO wiki Records without direct Ledger storage edits.
- `workflow-yylo`: validated workflow Records with explicit storage/execution/evidence
  boundaries.

### Improved

- Refreshed canonical indexes, catalogs, plugin mirrors, editorial bundles, and
  web assets for the 2,141-skill release.

### Validation scope

PR #1507 passed maintainer attestation at head `d588e6b5b8546bd6a45d32654cb1c9b05d858258`,
repository validation, reference and documentation-security checks, protected CI,
CodeQL, dependency review, package publication, and release-only Pages verification.
Tessl was unavailable; maintainer semantic review covered all seven skill subtrees.

Thanks to @FrancoStino (#1507) for the YYLO skills contribution.

---

## [17.6.0] - 2026-09-19 - "Weather Skills, Idea Evaluator, Google No-Code, and Anti-Slop Design"

> Adds six reviewed skills (weather model and observation retrieval, multi-agent
> idea evaluation, Google Forms automation, resumable implementation contracts,
> and anti-slop UI engineering) and refreshes maintainer tooling.

A maintenance release for Claude Code, Cursor, Codex CLI and Gemini CLI.
It merges six skills through the protected maintainer workflow (including two
weather-data skills and a maintainer-carried idea-evaluation bundle), refreshes
catalog and plugin surfaces for **2,134** skills, and adds optional local Jev
hints for maintainers only; existing installation interfaces remain supported.

### Start here

- Install: `npx agentic-awesome-skills@17.6.0`
- [Choose your tool](README.md#choose-your-tool)
- [Best skills by tool](README.md#best-skills-by-tool)
- [Bundles](docs/users/bundles.md)
- [Workflows](docs/users/workflows.md)

### Added

- `weather-model-data-fetching`: GRIB2 and public-archive weather model retrieval
  with inventories, byte ranges, Herbie, provider fallbacks, and verified caching.
- `weather-observation-fetching`: surface and upper-air observations from
  authoritative APIs and archives with station identity, time, units, and quality
  flags preserved.
- `idea-evaluator`: multi-turn Pro/Con debate over an idea with a final verdict,
  including bundled `idea-evaluator-pro` and `idea-evaluator-con` agent skills.
- `google-no-code`: Google Forms plus Apps Script triggers for alerts, spreadsheet
  logging, and dynamic questions without a separate code editor workflow.
- `resumable-implementation-contracts`: repository-based execution contracts with
  stable task IDs, evidence, checkpoints, and exact resume state across sessions.
- `anti-slop-design`: community skill for curing AI frontend slop with token
  archetypes and a seven-axis pre-ship quality gate (source: `wwewtech/anti-slop-design`).

### Improved

- Refreshed canonical indexes, catalogs, plugin mirrors, editorial bundles, and
  web assets for the 2,134-skill release.
- Bumped `express-rate-limit` in the Loki Mode todo example backend (8.6.2 → 8.7.0).
- Optional maintainer-only TypeSafe Jev triage via `npm run maintainer:jev-hints` and
  `docs/maintainers/jev-hints.md` (advisory; not a merge or CI gate).

### Validation scope

The source PRs passed maintainer attestation at exact head SHAs where required,
repository validation, reference and documentation-security checks, protected CI,
CodeQL, dependency review, package publication, and release-only Pages verification.
Maintainer Jev output was used only to prioritize inspection; Tessl review or
manual maintainer review remained authoritative for skill semantics.

Thanks to @ShianMike (#1488, #1498), @WHOISABHISHEKADHIKARI (#1497), and @wwewtech
(#1494) for their contributions, and to the maintainers for the carried
`idea-evaluator` import (#1492).

---

## [17.5.0] - 2026-09-18 - "Beatra Video Studio, Meteora DLMM Screening, and Catalog Validation Hardening"

> Adds two reviewed skills (one official vendor catalog pointer, one read-only
> community screening skill) and hardens the hosted catalog input boundary.

A maintenance release for Claude Code, Cursor, Codex CLI and Gemini CLI.
It adds one official vendor catalog entry and one community skill reviewed and
merged through the protected maintainer workflow, and hardens the hosted catalog
input boundary; the catalog contains 2,126 skills and existing installation
interfaces remain supported.

### Start here

- Install: `npx agentic-awesome-skills@17.5.0`
- [Choose your tool](README.md#choose-your-tool)
- [Best skills by tool](README.md#best-skills-by-tool)
- [Bundles](docs/users/bundles.md)
- [Workflows](docs/users/workflows.md)

### Added

- `beatra-ai-video-studio`: official Beatra catalog entry pinned to a verified
  archive digest and a full commit SHA, with explicit install approval gates,
  `risk: critical`, and a documented self-update opt-out.
- `meteora-dlmm-pool-screening`: read-only ranking of Meteora DLMM pools from
  public APIs, with the screener script embedded in the skill references.

### Fixed

- Workbench stack/plan parsing now enforces the published profile limits
  (at least one goal, 128-character profile values, 256-character projectType).
- The hosted catalog validates every skills-index record before accepting it
  and falls back to the next source on malformed payloads; one shared validator
  serves `SkillProvider` and `OutcomeExplorer`.

### Improved

- Refreshed canonical indexes, catalogs, plugin mirrors, editorial bundles, and
  web assets for the 2,126-skill release.
- Official Beatra AI sponsorship attribution and README credits in
  `### Official Sources` and `### Community Contributors`.

### Validation scope

The source PRs passed maintainer repair, exact-head review, repository
validation, reference and documentation-security checks, protected CI, CodeQL,
dependency review, package publication and release-only Pages verification.

Thanks to @beatra-ai (#1467), @romankurnovskii (#1466), and @jhuang-tt
(#1464, #1465) for their contributions.

---

## [17.4.0] - 2026-09-16 - "YouTube Transcript Skill, SEO-AEO Audit-First Overhaul, and Catalog Persistence"

> Adds one reviewed community skill, rewrites the SEO-AEO family around an audit-first evidence workflow, and hardens catalog persistence.

A maintenance release for Claude Code, Cursor, Codex CLI and Gemini CLI.
It adds one community skill and one new SEO-AEO skill reviewed through the
protected maintainer workflow, rewrites the SEO-AEO skill family around an
audit-first evidence workflow, and keeps the hosted catalog aligned with actual
browser storage; the catalog contains 2,124 skills and existing installation
interfaces remain supported.

### Start here

- Install: `npx agentic-awesome-skills@17.4.0`
- [Choose your tool](README.md#choose-your-tool)
- [Best skills by tool](README.md#best-skills-by-tool)
- [Bundles](docs/users/bundles.md)
- [Workflows](docs/users/workflows.md)

### Added

- `youtube-transcript-skills`: fetch YouTube transcripts, search videos and
  channels, browse channels, and extract playlists via the
  getyoutubetranscript.com API.
- `seo-aeo-orchestrator`: end-to-end SEO/AEO growth orchestrator that sequences
  audit, keyword, content, internal-linking, schema, and meta outputs.

### Changed

- Rewrote ten `seo-aeo-*` skills around an audit-first, evidence-first growth
  workflow with explicit anti-fabrication and "Not assessed" rules.

### Fixed

- Mark catalog skills as saved only after local persistence succeeds.
- Keep the catalog shortlist aligned with the last confirmed browser write.
- Ignore stale catalog refresh results in the web app.

### Improved

- Refreshed canonical indexes, catalogs, plugin mirrors, editorial bundles, and
  web assets for the 2,124-skill release.
- Allow catalog web-app browser source through the fork-safety intake.
- Allow the pinned AAS agent-first preview workflow in fork-run approvals.
- Official Atlas Cloud badge and sponsorship attribution in README/docs.

### Validation scope

The source PRs passed maintainer repair, exact-head review, repository
validation, reference and documentation-security checks, protected CI, CodeQL,
dependency review, package publication and release-only Pages verification.

Thanks to @pushkarsingh32 (#1434), @jhuang-tt (#1446), @jhuang-tt (#1459),
@ShaunLinTW (#1448), and @prewsh (#1460) for their contributions.

## [17.2.0] - 2026-09-13 - "Three New Skills and Documentation Cleanup"

> Adds three reviewed community skills and refreshes repository documentation
> and distribution surfaces.

A maintenance release for Claude Code, Cursor, Codex CLI and Gemini CLI.
It adds three community skills reviewed through the protected maintainer workflow;
the catalog contains 2,121 skills and existing installation interfaces remain
supported.

### Start here

- Install: `npx agentic-awesome-skills@17.2.0`
- [Choose your tool](README.md#choose-your-tool)
- [Best skills by tool](README.md#best-skills-by-tool)
- [Bundles](docs/users/bundles.md)
- [Workflows](docs/users/workflows.md)

### Added

- `glasser`: a workflow for working with the Glasser data API.
- `production-runtime-certification`: a workflow for certifying production
  runtimes with bounded evidence.
- `marketplace-rbac-audit`: a workflow for auditing marketplace role-based
  access control.

### Improved

- Refreshed canonical indexes, catalogs, plugin mirrors, editorial bundles, and
  web assets for the 2,121-skill release.
- Removed the Funding & transparency page and related README and documentation
  links, and restored the software-only GitHub About metadata synchronization.

### Validation scope

The three source PRs passed maintainer repair, exact-head review, repository
validation, reference and documentation-security checks, protected CI, CodeQL,
dependency review, package publication and release-only Pages verification.

Thanks to @adriansurething (#1429) and @mosinlshaikh (#1430, #1432)
for their contributions.

## [17.3.0] - 2026-09-15 - "Community Skill and Reference Cleanup"

> Adds one reviewed community skill and cleans up a canonical skill reference.

A maintenance release for Claude Code, Cursor, Codex CLI and Gemini CLI.
It adds one community skill reviewed through the protected maintainer workflow
and removes an internal flaw register from the `cv-generator` detailed guide;
the catalog contains 2,122 skills and existing installation interfaces remain
supported.

### Start here

- Install: `npx agentic-awesome-skills@17.3.0`
- [Choose your tool](README.md#choose-your-tool)
- [Best skills by tool](README.md#best-skills-by-tool)
- [Bundles](docs/users/bundles.md)
- [Workflows](docs/users/workflows.md)

### Added

- `de-ai-writer`: a Chinese AI-smell removal engine with a 35-pattern catalog,
  a deterministic AI-smell index, and a deletion-first edit procedure that
  preserves every source fact.

### Improved

- Refreshed canonical indexes, catalogs, plugin mirrors, editorial bundles, and
  web assets for the 2,122-skill release.
- Removed the internal flaw register from the `cv-generator` detailed guide so
  the reference describes current behavior only.

### Validation scope

The source PRs passed maintainer repair, exact-head review, repository
validation, reference and documentation-security checks, protected CI, CodeQL,
dependency review, package publication and release-only Pages verification.

Thanks to @jiawood2006 (#1441) and @WHOISABHISHEKADHIKARI (#1442)
for their contributions.

## [Unreleased]

## [17.1.0] - 2026-09-12 - "Community Skill Additions"

> Adds three reviewed community skills and refreshes the AAS distribution surfaces.

A maintenance release for Claude Code, Cursor, Codex CLI and Gemini CLI.
It adds three community skills reviewed through the protected maintainer workflow;
the catalog contains 2,118 skills and existing installation interfaces remain supported.

### Start here

- Install: `npx agentic-awesome-skills@17.1.0`
- [Choose your tool](README.md#choose-your-tool)
- [Best skills by tool](README.md#best-skills-by-tool)
- [Bundles](docs/users/bundles.md)
- [Workflows](docs/users/workflows.md)

### Added

- `agy-auto`: guarded Antigravity CLI permission automation for scoped approvals
  and safer Antigravity CLI workflows.
- `client-secret-exposure-audit`: a read-only workflow for identifying and
  remediating client-side secret exposure.
- `md2video-audio`: a Markdown-to-narrated-video workflow with synchronized
  slides and narration.

### Improved

- Refreshed canonical indexes, catalogs, plugin mirrors, editorial bundles, and
  web assets for the 2,118-skill release.

### Validation scope

The three source PRs passed maintainer repair, exact-head review, repository
validation, reference and documentation-security checks, protected CI, CodeQL,
dependency review, package publication and release-only Pages verification.

Thanks to @onkarbadve (#1423), @siddanta-ar1 (#1422), and @70v-Yoyo (#1425)
for their contributions.

## [17.0.0] - 2026-09-08 - "Evidence, Portable Bundles, and Grounded Profiles"

A skill-library release for Claude Code, Cursor, Codex CLI and Gemini CLI,
with bounded repair evidence, conservative local bundle adaptation, and a more
conversational LinkedIn profile workflow. The catalog contains 2,115 skills.
Existing agent-owned selection and installation interfaces remain supported.

### Start here

- Install: `npx agentic-awesome-skills@17.0.0`
- [Choose your tool](README.md#choose-your-tool)
- [Best skills by tool](README.md#best-skills-by-tool)
- [Bundles](docs/users/bundles.md)
- [Workflows](docs/users/workflows.md)

### Added

- `break-ai-fix-loops`: a three-attempt repair workflow with stable symptom
  fingerprints, real-path evidence, negative controls and disposable rollback
  checks. Its local Python helper validates fingerprint records.
- `skill-porter`: preview conservative tool-name substitutions and copy complete
  local skill bundles to fresh destinations. Preserve support bytes and source
  metadata; reject links, special files and overwrites. Remote acquisition and
  semantic adaptation remain separate reviewed steps, not automatic conversion.

### Improved

- LinkedIn profile rewrites collect missing source material conversationally,
  honor the user's delivery preferences and ground skills and achievements in
  evidence. Supporting research uses relevant public source links; illustrative
  metrics are explicitly fictional.
- Preserve upstream MIT license notices in both new bundles.
- Permit the two reviewed script-bearing contributions through a protected-base
  ledger bound to their complete skill trees. Exact-current-head review, source
  checks, mode/path/size restrictions and strict branch protection remain required.

### Validation scope

Local repository checks, bundled helper tests and a real temporary-workspace
porter invocation cover the changed behavior. Text translation does not certify
Antigravity tool compatibility or execute imported skills. GitHub security and
root/web dependency audits were rechecked during maintenance.

Thanks to @twoicewoo (#1337), @Pranav-Nexus (#1413), and
@WHOISABHISHEKADHIKARI (#1379) for their contributions.


## [16.9.1] - 2026-09-06 - "Security Fixes and Safer Local Files"

A corrective release for AAS users on Claude Code, Cursor, Codex CLI and Gemini CLI.
It distributes the dependency and local-file fixes integrated after 16.9.0,
without changing agent-owned skill selection or the 2,113-skill catalog.

### Start here

- Install: `npx agentic-awesome-skills@16.9.1`
- [Choose your tool](README.md#choose-your-tool)
- [Best skills by tool](README.md#best-skills-by-tool)
- [Bundles](docs/users/bundles.md)
- [Workflows](docs/users/workflows.md)

### Fixed

- Bind CLI JSON validation and bounded reads to the same file descriptor;
  reject file replacement, raced FIFOs and growth beyond the input budget.
- Preserve private local state and reject unsafe linked files in VideoDB,
  profile export and Instagram/NotebookLM configuration; avoid blocking on
  non-regular files during type inventory.
- Update Pillow, SoupSieve and setuptools requirements. Use manifest-local
  Python settings so Snyk resolves the supported dependency versions.
- Lock Telegram and WhatsApp Node templates to patched qs dependencies and
  synchronize the corresponding plugin copies.

Thanks to @Beverly621 for the CLI JSON-read hardening in #1398.

### Validation scope

All 66 dependency findings in the reconciled Snyk group export were resolved,
including SpendWise findings addressed in its separate repository. Contextual
Code and license-policy findings remain visible; this release does not claim
zero static-analysis findings or Windows ACL verification.

## [16.9.0] - 2026-09-06 - "From Agent Selection to Verified Installation"

> Connects exact agent-selected skills to a reviewable installation command,
> refreshes Specialized Plugins, and verifies the packed workflow on Linux
> and Windows. The catalog contains 2,113 skills.

The coding agent remains responsible for project analysis and skill choice.
MCP and CLI expose the catalog, validate explicit selections and prepare plans
and installation previews; they do not choose skills for the project.

Start here:

- Install: `npx agentic-awesome-skills@16.9.0`
- [AAS Core workflow](docs/users/aas-core.md)
- [Specialized Plugins](docs/users/specialized-plugin-roadmap.md)
- [Getting started](docs/users/getting-started.md)

### Added

- `aas stack install-preview` prepares a version-pinned direct-installer dry run
  from an explicit manifest, with POSIX and PowerShell quoting and no automatic
  execution or change to the selected IDs.
- Offline runtime auto-resolution when exactly one fully verified cached
  identity matches, with actionable errors for missing or ambiguous runtimes.
- Packed installation verification on Linux and Windows, including PowerShell 7
  and Windows PowerShell 5.1, exact payload comparison, repeat/prune behavior,
  unmanaged-file preservation, and moved-release and link-target rejection.
  Candidate publication metadata remains a fixture; native Windows app
  interaction is outside this verification.

### Changed

- Refreshed all 21 Specialized Plugin definitions and starter prompts, with a
  shared source for the web catalog, complete membership and dynamic counts.
- Completed local support resources in Specialized Plugins and corrected
  worked examples, while preserving canonical skill IDs and mirrored bytes.
- Added exact-selection installation previews to the Workbench and preserved
  caller discovery constraints across review and handoff.
- Reconciled repository documentation with the protected maintenance,
  source-only contribution and release workflows.

### Fixed

- MCP request correlation during overload and invalid requests, bounded error
  IDs, and silent handling of valid notifications.
- Archive and installer boundary checks, unsafe managed entries and browser
  review behavior around hostile or inconsistent input.
- Destination validation before installation-command preparation, including
  invalid filename characters and reserved names; direct installer failures
  return a concise error instead of an uncaught stack trace.
- Executable examples and limitations in linting, SQL, observability, security,
  Google Workspace and other Specialized Plugin procedures.

## [16.8.0] - 2026-09-05 - "Discover, Inspect, and Review Your Skills"

> Added public-web research and read-only skill auditing, goal-based catalog
> discovery, and complete local bundle inspection. The published catalog
> contains 2,113 skills.

This release helps Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity,
and related AI coding assistants find relevant procedures, inspect their
requirements, and review selection artifacts before use. Metadata and artifact
checks remain evidence about their stated scope, not guarantees of skill
effectiveness.

Start here:

- Install: `npx agentic-awesome-skills@16.8.0`
- [`parallel-search-mcp`](skills/parallel-search-mcp/) for public-web research
  through an existing, user-selected Parallel connection.
- [`skill-security-audit`](skills/skill-security-audit/) for reviewing third-party
  agent extensions before installation.
- [Choose your tool](https://github.com/sickn33/agentic-awesome-skills#choose-your-tool)
- [Best skills by tool](https://github.com/sickn33/agentic-awesome-skills#best-skills-by-tool)
- [Bundles](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/bundles.md)
- [Workflows](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/workflows.md)

### Added

- Added [`parallel-search-mcp`](skills/parallel-search-mcp/) for public-web
  research through an existing Parallel connection, with explicit provider
  choice, anonymous-access limits, and data-sharing boundaries
  ([#1339](https://github.com/sickn33/agentic-awesome-skills/pull/1339)).
- Added [`skill-security-audit`](skills/skill-security-audit/) for read-only
  review of third-party skills, MCP servers, connectors, and extensions before
  installation, distinguishing confirmed findings from unknowns
  ([#1353](https://github.com/sickn33/agentic-awesome-skills/pull/1353)).
- Added optional outcome discovery in the catalog and Workbench: six task
  examples, explained word matches, explicit shortlist selection, and visible
  evidence gaps. Goals and imported artifacts stay in the browser.

### Changed

- Two further reproducible worked cases for Workbench import QA and
  bundle-read security, with exact source inputs, native MCP selections,
  observed checks and historical CLI plans. Standalone workflow installations
  now include self-contained procedure cards and a validation-retry handoff.
- A consistent selection-to-use path linking local discovery, exact reviewed
  IDs, Core artifact review and supported direct installation, with a public
  distribution measurement.
- A scoped, content-fingerprint-bound review of 20 editorially prominent
  skills, with explicit compatibility mappings for eight duplicate groups and
  complete offline support files for their 17 existing IDs.
- Workbench import of selection evidence, a recorded MCP selection and CLI
  plan example, and optional local feedback preview/export. Imported data
  remains in page memory; artifact consistency does not certify skill
  suitability.
- Explicit all-term matching, required terms, normalized category facets and
  tag filters in Core search, with match explanations and factual evidence
  traces. The web catalog offers literal and explicit approximate modes,
  shareable search controls, and matching explanations while preserving
  catalog order.
- Local MCP bundle inspection through `list_skill_files` and
  `read_skill_file`, with catalog-bound paths and digests, bounded inert text
  reads, and explicit handling of links, binary files, missing payloads and
  older catalogs.
- Catalog shortlist comparison with declared risk, setup, plugin packaging,
  source, and license metadata; a previewable agent brief carries the selected
  IDs, catalog version, project goal, and target into agent-owned stack
  selection.
- Skill bundle links pinned to the catalog release and a Workbench guide from
  catalog selection to manifest and plan review.
- Completed missing date metadata, replaced truncated descriptions, added
  actionable examples, and split oversized procedures into bundled references
  while preserving canonical skill IDs.
- Refreshed web dependencies and migrated the web test toolchain and TypeScript
  checks.
- Regenerated canonical registries, offline Core data, tracked web assets,
  compatibility reports, marketplaces, editorial bundles, and Codex/Claude
  plugin distributions for 2,113 skills.

### Fixed

- npm skill packages exclude generated Python bytecode and cache directories
  left by local tests, with a real pack-list regression and preserved
  source/support files.
- CLI native filesystem failures now return a bounded AAS error envelope
  instead of failing error-schema validation and exposing a stack trace.
- Installer retrieval now uses a release-verified partial/sparse checkout of
  complete canonical skills, reducing temporary worktree bytes by 70.9% in the
  recorded same-release comparison. Failed retrieval cleans its temporary
  source and leaves targets unchanged.
- Plan preview infers a sole manifest target and rejects a runtime with a
  different catalog identity. Source-only PR classification no longer treats
  an unchanged Git copy origin as a mutation; generated destinations and
  renames remain blocked.
- Replaced two empty session procedures with bounded optional helpers;
  corrected priority skill examples for authentication, MCP evaluation,
  analytics, refunds, caching, replanning and text diagnostics. Removed
  unsupported quality/marketing assurances and clarified version, permission
  and integration limits.
- MCP artifact requests can exceed the ordinary 4 KiB limit within the
  existing 256 KiB frame ceiling. Safely parsed size errors retain a bounded
  request ID, avoiding an uncorrelated error and client timeout; ordinary
  queries and unrelated metadata remain constrained.
- Workbench compares the project profile as well as manifest, catalog, target
  and selected IDs; changing an artifact clears stale consistency results
  while new digests are checked.
- Skill documentation links resolve bundled files against the same repository
  release; fragment links stay on the current skill page under the GitHub
  Pages base path. Outline and rendered heading IDs now agree for inline
  markup, duplicate headings, and non-English text.
- Workflow installation guidance uses explicit skill selection and a dry run;
  the shortlist appears before catalog results and handles clipboard failures
  with a selectable brief.
- Updated the web app's transitive `qs` dependency to its patched release.

### Security and Reliability

- Parallel research requires an existing connection and explicit provider
  choice; queries and fetched URLs are shared with the selected service, and
  retrieved content remains untrusted evidence.
- Skill Security Audit inspects extension content without executing it or
  installing dependencies, and separates observed findings from unverified
  runtime behavior.
- Local MCP bundle reads stay catalog-bound, bounded, and inert. Selection
  evidence and artifact consistency do not certify a skill's suitability.
- Root and web dependency audits reported no known vulnerabilities during
  release verification; failed installer retrieval leaves targets unchanged.

### Who should care

- Claude Code, Cursor, Codex CLI, and Gemini CLI users who want to discover
  skills for a concrete goal and inspect their complete support files.
- Teams comparing a shortlist and reviewing an agent-selected stack before
  installing the explicitly chosen skills.
- Researchers using Parallel for public-web search with clear data-sharing
  and anonymous-access limits.
- Maintainers reviewing third-party agent extensions before installation.

### Validation

- Passed validation for 2,113 canonical skills, reference checks,
  documentation-security checks, warning-budget enforcement, repository tests,
  plugin and bundle checks, web tests and coverage, production build, and
  release preflight including npm package inspection.
- Verified the published tag and npm package against the released commit,
  successful CI and CodeQL, the exact-tag Pages deployment, live catalog data,
  and all 2,120 legacy/current redirect pairs.
- The two new skills received maintainer semantic review bound to their exact
  pull-request heads. The review gate reported `manual-review-required`; Tessl did not
  run a passing automated review.

### Limitations

- Outcome discovery explains text matches; it does not establish which skills
  will work best for a project. Selection remains with the user and agent.
- Workbench checks artifact consistency. It does not execute the selected
  workflow or prove its effectiveness, and imported data remains in page memory.
- Bundle inspection does not execute scripts or fetch missing payloads;
  binary files, links, oversized files, and older catalogs have explicit read
  limits.
- Parallel availability, anonymous quotas, and search coverage depend on the
  external service. Static skill auditing cannot prove runtime safety or
  replace an independent security review.
- The measured 70.9% installer worktree reduction describes the recorded
  same-release comparison, not a universal performance guarantee.
- Existing MCP clients must reconnect or restart to load an updated runtime;
  changing their configuration does not update an already-running session.

### Credits

- **[@georgeatparallel](https://github.com/georgeatparallel)** for
  `parallel-search-mcp` in
  [#1339](https://github.com/sickn33/agentic-awesome-skills/pull/1339).
- **[@liyangbing](https://github.com/liyangbing)** for `skill-security-audit` in
  [#1353](https://github.com/sickn33/agentic-awesome-skills/pull/1353), adapted
  from **[sandbaseai/awesome-workbuddy](https://github.com/sandbaseai/awesome-workbuddy)**
  under CC0.

## [16.7.0] - 2026-09-04 - "Replayable Agents and Grounded Engineering Knowledge"

> Added agent-run forensics, an embodied-AI knowledge compiler, and a focused
> Laravel repair workflow; resolved the current fast-uri and qs advisories.
> The published catalog contains 2,111 skills.

This release helps Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, and
related AI coding assistants investigate recorded agent behavior, compile
evidence-backed embodied-AI knowledge, and repair Laravel applications with
explicit safety and verification boundaries.

Start here:

- Install: `npx agentic-awesome-skills`
- [`orca-replay`](skills/orca-replay/) for reading model, shell, file-change,
  and MCP traces before explaining or replaying a past agent run.
- [`entropy-box`](skills/entropy-box/) for querying and compiling a live
  embodied-AI knowledge graph with provenance and confidence preserved.
- [`laravel-development-workflow`](skills/laravel-development-workflow/) for
  root-cause-oriented Laravel maintenance and regression testing.
- [Choose your tool](https://github.com/sickn33/agentic-awesome-skills#choose-your-tool)
- [Best skills by tool](https://github.com/sickn33/agentic-awesome-skills#best-skills-by-tool)
- [Bundles](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/bundles.md)
- [Workflows](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/workflows.md)

### Added

- Added [`orca-replay`](skills/orca-replay/) for evidence-first diagnosis of
  recorded coding-agent runs, including model traffic, shell results,
  per-turn filesystem changes, MCP calls, replay, and bounded multi-model
  comparison ([#1330](https://github.com/sickn33/agentic-awesome-skills/pull/1330)).
- Added [`entropy-box`](skills/entropy-box/) for searching and consulting a
  hosted embodied-AI knowledge graph, preserving source identity, confidence,
  temporal scope, and the distinction between retrieved evidence and optional
  LLM synthesis ([#1331](https://github.com/sickn33/agentic-awesome-skills/pull/1331)).
- Added [`laravel-development-workflow`](skills/laravel-development-workflow/)
  for diagnosing Laravel and PHP defects at the root cause, matching the
  existing application architecture, adding regression coverage, and running
  proportionate verification
  ([#1327](https://github.com/sickn33/agentic-awesome-skills/pull/1327)).

### Changed

- Updated the web catalog from `highlight.js` 11.11.2 to 11.12.0
  ([#1332](https://github.com/sickn33/agentic-awesome-skills/pull/1332)).
- Updated artifact upload and download steps to the Node 24-based v7 and v8
  GitHub Actions, removing the runner deprecation warnings from protected
  validation and failing downloads closed on digest mismatch.
- Kept the protected npm advisory gate fail-closed while disabling its
  redundant install-time request and adding three bounded attempts for
  transient registry timeouts and 503 responses.
- Regenerated ephemeral canonical data in the Workbench preview before its
  tests and build so source-only pull requests are evaluated against their
  exact skill catalog rather than the previous canonical snapshot.
- Disabled redundant install-time advisory requests in pull-request validation
  and preview jobs; dependency review and the protected fail-closed npm audit
  remain mandatory.
- Regenerated the canonical catalog, offline AAS Core data, tracked web assets,
  marketplaces, editorial bundles, compatibility reports, and Codex/Claude
  plugin distributions for 2,111 skills.

### Fixed

- Raised the root `fast-uri` floor and refreshed its lockfile to resolve the
  host-confusion and repeated-hostname-decoding SSRF advisories
  ([#1328](https://github.com/sickn33/agentic-awesome-skills/pull/1328)).
- Raised the Loki example backend's `qs` override to 6.16.0 and synchronized
  its lockfiles, resolving the bracket-key comma parsing array-limit advisory
  in both canonical and mirrored package trees
  ([#1328](https://github.com/sickn33/agentic-awesome-skills/pull/1328)).

### Security and Reliability

- Treats OrcaReplay trace content as untrusted evidence rather than agent
  instructions, requires approval before worktree mutation, and makes the
  network and token cost of multi-model comparison explicit.
- Treats Entropy Box responses as untrusted hosted data, preserves citations
  and confidence markers, and distinguishes the default non-synthesizing
  consult response from the optional integrated LLM path.
- Keeps Laravel diagnosis bounded to the repository's real architecture and
  existing approval, secret, data-mutation, and deployment policies.
- Verified zero known npm vulnerabilities in the root package, web app, and
  repaired Loki example backend after the dependency updates.

### Who should care

- Teams debugging why an agent changed a file, invoked a tool, or produced a
  particular answer during a recorded run.
- Robotics and embodied-AI researchers who need a cited knowledge map rather
  than uncited synthesis presented as established fact.
- Laravel maintainers who want a disciplined repair loop that preserves local
  conventions and proves the regression is covered.
- Catalog users who depend on the web application and its dependency chain.

### Validation

- Passed validation for 2,111 canonical skills, reference validation,
  documentation-security checks, warning-budget enforcement, strict catalog
  audit and security scan, plugin and bundle convergence, repository tests,
  web-app tests and coverage, production build, npm audits, and protected
  exact-head merge gates.
- Release publication additionally verifies clean final `main`, tag and npm
  parity, CI, CodeQL, release-only Pages, current and legacy public surfaces,
  and every already-configured local AAS MCP host.

### Limitations

- OrcaReplay can only explain events present in a captured trace; replay and
  multi-model comparison can mutate a worktree, reach external services, and
  incur cost when explicitly enabled.
- Entropy Box coverage and freshness depend on its hosted graph and declared
  sources; low-confidence and proposed capabilities still require primary
  source verification.
- The Laravel workflow cannot infer undocumented business requirements or
  replace framework-specific tests, production review, and deployment gates.
- Dependency audits cover known advisories in resolved package graphs and are
  not an independent security audit of every skill or upstream service.

### Credits

- **[@xizhuomengcontin](https://github.com/xizhuomengcontin)** for
  `orca-replay` in
  [#1330](https://github.com/sickn33/agentic-awesome-skills/pull/1330).
- **[@chenli-yy](https://github.com/chenli-yy)** for `entropy-box` in
  [#1331](https://github.com/sickn33/agentic-awesome-skills/pull/1331).
- **[@Junaid-PK](https://github.com/Junaid-PK)** for
  `laravel-development-workflow` in
  [#1327](https://github.com/sickn33/agentic-awesome-skills/pull/1327).

## [16.6.0] - 2026-09-02 - "Evidence-First Instructions and Safer Dependencies"

> Added focused email cleanup, made AGENTS.md maintenance evidence-first, and
> removed the web catalog's known Browserslist advisories. The published
> catalog contains 2,108 skills.

This release helps Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, and
related AI coding assistants maintain repository instructions without erasing
project policy, polish email drafts without sending them, and use a catalog
whose current npm dependency audit is clean.

Start here:

- Install: `npx agentic-awesome-skills`
- [`email-issue-fixer`](skills/email-issue-fixer/) for proofreading and optional
  tracking-parameter cleanup without changing the sender's voice.
- [`agents-md`](skills/agents-md/) for repository-evidence-first agent
  instructions and scoped monorepo guidance.
- [Choose your tool](https://github.com/sickn33/agentic-awesome-skills#choose-your-tool)
- [Best skills by tool](https://github.com/sickn33/agentic-awesome-skills#best-skills-by-tool)
- [Bundles](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/bundles.md)
- [Workflows](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/workflows.md)

### Added

- Added [`email-issue-fixer`](skills/email-issue-fixer/) for typo, grammar,
  clarity, and optional link-tracking cleanup while preserving intent, voice,
  placeholders, and the boundary that the skill never sends the message
  ([#1318](https://github.com/sickn33/agentic-awesome-skills/pull/1318)).
- Added a curated full-library overview that maps capability areas, risk
  labels, discovery paths, and distribution surfaces across the catalog
  ([#1319](https://github.com/sickn33/agentic-awesome-skills/pull/1319)).

### Changed

- Reworked [`agents-md`](skills/agents-md/) around bounded repository evidence,
  preservation of maintainer intent, nested scope, exact commands, and
  proportionate validation instead of universal symlink, attribution, section,
  or line-count mandates
  ([#1315](https://github.com/sickn33/agentic-awesome-skills/pull/1315)).
- Updated `@supabase/supabase-js` from 2.112.2 to 2.112.3 and `highlight.js`
  from 11.11.1 to 11.11.2
  ([#1316](https://github.com/sickn33/agentic-awesome-skills/pull/1316),
  [#1317](https://github.com/sickn33/agentic-awesome-skills/pull/1317)).
- Regenerated the canonical catalog, offline AAS Core data, tracked web assets,
  marketplaces, editorial bundles, compatibility reports, and Codex/Claude
  plugin distributions for 2,108 skills.

### Fixed

- Updated the web app lockfile from `browserslist` 4.28.4 to 4.28.8, resolving
  the known unbounded-memory-growth and malformed-custom-stats crash/prototype
  write advisories while keeping the dependency change lockfile-scoped
  ([#1322](https://github.com/sickn33/agentic-awesome-skills/pull/1322)).

### Security and Reliability

- Kept `agents-md` repository edits behind diff review and preserved existing
  approval gates, secrets boundaries, and tool-specific instruction files.
- Required `email-issue-fixer` to redact token values, preserve placeholders,
  avoid external transmission, and return edited text without sending it.
- Verified zero known npm vulnerabilities in both the root package and web app
  after the dependency updates.

### Who should care

- Maintainers who need AGENTS.md guidance grounded in the actual checkout rather
  than generic conventions that can overwrite repository policy.
- Teams using Claude Code, Cursor, Codex CLI, Gemini CLI, or Antigravity that
  want a clearer entry point into the complete skill library.
- Users who want conservative email proofreading and privacy-aware link cleanup
  without handing over message delivery.
- Catalog users who depend on the web application and its syntax-highlighting
  and browser-compatibility dependency chain.

### Validation

- Passed validation for 2,108 canonical skills, reference validation,
  documentation-security checks, warning-budget enforcement, plugin and bundle
  convergence, 114 repository test groups, 176 web-app tests, lint, production
  web build, npm audits, and protected exact-head merge gates.
- Release publication additionally verifies clean final `main`, tag and npm
  parity, CI, CodeQL, release-only Pages, current and legacy public surfaces,
  and every already-configured local AAS MCP host.

### Limitations

- `email-issue-fixer` improves text and links but cannot verify a sender,
  recipient, claim, attachment, or delivery outcome.
- `agents-md` can only be as accurate as the repository evidence available in
  the current checkout; contradictory policy still requires maintainer judgment.
- Dependency audits cover known advisories in the resolved package graph and do
  not constitute an independent security audit of every skill or upstream
  package.

### Credits

- **[@WHOISABHISHEKADHIKARI](https://github.com/WHOISABHISHEKADHIKARI)** for
  `email-issue-fixer` and the full skill-library overview in
  [#1318](https://github.com/sickn33/agentic-awesome-skills/pull/1318) and
  [#1319](https://github.com/sickn33/agentic-awesome-skills/pull/1319).
- **[@sunxiayi](https://github.com/sunxiayi)** for the evidence-first
  `agents-md` revision in
  [#1315](https://github.com/sickn33/agentic-awesome-skills/pull/1315).

## [16.5.0] - 2026-08-31 - "Document Trust and Safer Automation"

> Added ten reviewed skills for document trust, repository-backed slide decks,
> serverless Redis, and distributed rate limiting; resolved the complete
> exported security-findings batch. The published catalog contains 2,107
> skills.

This release helps Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, and
related AI coding assistants inspect documents with explicit human-review
boundaries, keep code-derived presentations tied to their source, and use
Upstash Redis and rate limiting without hiding production mutation or
fail-open behavior.

Start here:

- Install: `npx agentic-awesome-skills`
- [`verify-document`](skills/verify-document/) and
  [`verify-citations`](skills/verify-citations/) for evidence-labeled document
  and source checks.
- [`slideops`](skills/slideops/) for cited HTML decks with later drift
  detection.
- [`upstash-redis`](skills/upstash-redis/) and
  [`upstash-ratelimit`](skills/upstash-ratelimit/) for serverless data and
  traffic controls.
- [Choose your tool](https://github.com/sickn33/agentic-awesome-skills#choose-your-tool)
- [Bundles](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/bundles.md)

### Added

- Added seven Stipple-backed document-trust skills for document forensics,
  citation verification, grounded extraction, Australian identity-pack gap
  checks, adverse-media review, AU/NZ tender matching, and AI-text triage. Each
  declares hosted-data transmission, consequential-decision, false-positive,
  and qualified-human-review boundaries
  ([#1305](https://github.com/sickn33/agentic-awesome-skills/pull/1305)).
- Added [`slideops`](skills/slideops/) for repository-derived HTML decks whose
  code excerpts carry file, line, hash, and build-commit citations. The
  catalog copy pins upstream v1.0.0 and requires approval before installation,
  home-directory symlinks, optional downloads, or deck writes
  ([#1306](https://github.com/sickn33/agentic-awesome-skills/pull/1306)).
- Added [`upstash-redis`](skills/upstash-redis/) and
  [`upstash-ratelimit`](skills/upstash-ratelimit/) with explicit transaction,
  latency, algorithm, timeout, and edge-runtime limits; connected five
  existing queue, workflow, caching, and retry skills to the new routes
  ([#1307](https://github.com/sickn33/agentic-awesome-skills/pull/1307)).
- Added a public FLOSS funding manifest with dated repository and npm evidence,
  a bounded sustainability plan, and a documented public/private boundary;
  then aligned its description with the live directory validator's
  500-character constraint
  ([#1299](https://github.com/sickn33/agentic-awesome-skills/pull/1299),
  [#1301](https://github.com/sickn33/agentic-awesome-skills/pull/1301)).

### Changed

- Expanded [`lovable-cleanup`](skills/lovable-cleanup/) with Vercel favicon and
  CDN-cache recovery: overwrite-in-place semantics, complete icon linkage,
  cache-header guidance, and post-deployment verification
  ([#1296](https://github.com/sickn33/agentic-awesome-skills/pull/1296)).
- Regenerated the canonical catalog, offline AAS Core data, tracked web assets,
  marketplaces, editorial bundles, compatibility reports, and Codex/Claude
  plugin distributions for 2,107 skills.

### Fixed

- Replaced executable JavaScript parsing in Liuguang Banlan manifest helpers
  with a strict size-bounded parser, removed a mutable Agent QA `npx` fallback,
  and corrected mutation-risk metadata across Atlas, babysitting, and delegation
  skills
  ([#1303](https://github.com/sickn33/agentic-awesome-skills/pull/1303)).
- Hardened pentest bootstrap instructions against mutable pipe-to-shell use;
  made Atlas temporary and final output handling symlink- and overwrite-aware;
  added a symlink-safe favicon writer; enforced Boost.Asio frame caps before
  allocation; rejected raw control characters before URL parsing; and pinned
  Unsloth model and dataset revisions with approval and provenance gates
  ([#1303](https://github.com/sickn33/agentic-awesome-skills/pull/1303)).
- Removed a documentation-security false positive by describing atomic Upstash
  Lua scripting without presenting a dynamic evaluation call
  ([#1307](https://github.com/sickn33/agentic-awesome-skills/pull/1307)).

### Security and Reliability

- Classified all hosted document, identity, screening, database, rate-limit,
  and installer-backed workflows as critical where they transmit sensitive
  data, mutate remote state, deny traffic, install links, or write output.
- Required explicit approval and data minimization before third-party document
  uploads, and kept authenticity, misconduct, sanctions, tender, identity, and
  citation results as bounded review signals rather than final verdicts.
- Locked the exported security fixes with focused regression tests and kept
  generated catalogs and mirrors in the protected canonical-sync lane.

### Who should care

- Compliance, finance, procurement, education, and operations teams that need
  document triage without turning probabilistic API output into an automatic
  consequential decision.
- Platform engineers using serverless Redis, distributed rate limits, queues,
  caching, or edge runtimes that need honest fail-open and mutation semantics.
- Engineering teams publishing code-derived decks that must show when cited
  snippets move or change.
- Maintainers who need security-export findings resolved in source and then
  propagated through protected canonical mirrors.

### Validation

- Passed repository and reference validation, documentation-security checks,
  warning-budget enforcement, focused security regressions, the complete
  repository test suite, web-app coverage, npm audits, and protected canonical
  synchronization for the accepted source batch.
- Verified exact-head maintainer review and PR evidence for every changed
  canonical skill, with the redundant `ai-code-reviewer` proposal closed rather
  than adding a third overlapping AI-code audit workflow.
- Release publication additionally verifies clean final `main`, version and tag
  parity, npm metadata, CI, CodeQL, release-only Pages, live catalog and legacy
  bridge surfaces, and every already-configured local AAS MCP host.

### Limitations

- The Stipple skills depend on a hosted third-party service; users must evaluate
  current retention, residency, deletion, legal, and organizational requirements
  before transmitting sensitive documents or personal data.
- Upstash behavior remains service-, plan-, region-, and SDK-version-dependent;
  examples do not replace production load, timeout, consistency, or failure-mode
  testing.
- SlideOps verifies cited snippets against repository state but cannot prove that
  uncited prose is correct or that a deck remains appropriate for its audience.
- Focused hardening reduces known failure paths but is not an independent audit of
  every bundled skill or upstream service.

### Credits

- **[@Sketchjar](https://github.com/Sketchjar)** for the seven document-trust
  skills in
  [#1305](https://github.com/sickn33/agentic-awesome-skills/pull/1305).
- **[@glukicov](https://github.com/glukicov)** for `slideops` in
  [#1306](https://github.com/sickn33/agentic-awesome-skills/pull/1306).
- **[@CahidArda](https://github.com/CahidArda)** for the Upstash Redis and rate
  limiting skills and routing updates in
  [#1307](https://github.com/sickn33/agentic-awesome-skills/pull/1307).
- **[@WHOISABHISHEKADHIKARI](https://github.com/WHOISABHISHEKADHIKARI)** for the
  Vercel favicon-cache recovery guidance in
  [#1296](https://github.com/sickn33/agentic-awesome-skills/pull/1296).

## [16.4.0] - 2026-08-30 - "Sharper Reasoning and Safer Service Draining"

> Refined falsification routing and graceful-shutdown guidance, retired a
> discontinued UIZZE skill, and hardened canonical reference validation. The
> published catalog contains 2,097 skills.

This release helps Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, and
related AI coding assistants choose the right reasoning depth, drain production
services without fighting their process manager, and avoid stale catalog
references after a canonical skill is removed.

Start here:

- Install: `npx agentic-awesome-skills`
- [`falsify`](skills/falsify/) for explicit mode selection, calibrated
  falsification, and lightweight estimate routing.
- [`graceful-shutdown`](skills/graceful-shutdown/) for bounded draining,
  readiness transitions, and shutdown deadlines.
- [Choose your tool](https://github.com/sickn33/agentic-awesome-skills#choose-your-tool)
- [Bundles](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/bundles.md)
- [Workflows](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/workflows.md)

### Changed

- Updated [`falsify`](skills/falsify/) with a mandatory mode-selection gate so
  incidents, simple requests, rough estimates, questions, and deep analysis do
  not all enter the same heavyweight reasoning protocol
  ([#1287](https://github.com/sickn33/agentic-awesome-skills/pull/1287)).
- Refined [`graceful-shutdown`](skills/graceful-shutdown/) so liveness probes
  remain available during draining, aborted HTTP requests release their active
  counters, and FastAPI shutdown guidance preserves Uvicorn's signal ownership
  ([#1289](https://github.com/sickn33/agentic-awesome-skills/pull/1289)).

### Removed

- Removed the retired `ui-slop-score` skill after the canonical UIZZE project
  stopped publishing it; the maintained `anti-ui-slop`, `ui-design`, and
  `ui-radar` skills remain available
  ([#1288](https://github.com/sickn33/agentic-awesome-skills/pull/1288)).

### Fixed

- Reordered protected-main validation so canonical repository state is
  regenerated before cross-reference validation. Source-only skill deletions
  can now remove stale bundle and web references before the reference gate runs
  ([#1291](https://github.com/sickn33/agentic-awesome-skills/pull/1291)).
- Regenerated the canonical catalog, offline AAS Core data, tracked web assets,
  marketplaces, editorial bundles, compatibility reports, and Codex/Claude
  plugin distributions for 2,097 skills
  ([#1292](https://github.com/sickn33/agentic-awesome-skills/pull/1292)).

### Security and Reliability

- Kept the updated skills documentation-only: they do not bundle or execute a
  server runtime, install dependencies, or take ownership of production
  signals.
- Preserved explicit shutdown deadlines and forced-exit fallbacks so draining
  cannot wait forever, while keeping readiness and liveness semantics separate.
- Bound canonical-reference checks to freshly regenerated trusted state and
  locked the workflow ordering with regression tests.

### Who should care

- Engineers using agent reasoning protocols who need fast incident handling and
  direct, useful rough estimates without unnecessary ceremony.
- Platform teams operating Node.js, FastAPI, Kubernetes, workers, and long-lived
  connections that need predictable termination behavior.
- Maintainers removing retired skills from a source-only catalog without
  leaving stale generated references behind.

### Validation

- Passed repository and reference validation, documentation-security checks,
  warning-budget enforcement, the complete 113-group repository test suite,
  176 web-app tests, the production web build, npm audits, plugin compatibility,
  bundle and marketplace checks, and protected canonical synchronization.
- Verified final source and canonical CI plus CodeQL on the exact protected
  `main` commit, with zero open pull requests, issues, security alerts, or
  generated-state drift before release preparation.

### Limitations

- `falsify` structures routing and evidence checks but cannot guarantee truth or
  replace domain expertise and higher-quality evidence.
- Graceful shutdown remains runtime- and infrastructure-dependent; align probe,
  load-balancer, process-manager, and orchestrator deadlines in the deployed
  environment.
- Removing `ui-slop-score` does not remove the maintained UIZZE design-analysis
  skills or affect projects that independently pinned the retired upstream
  package.

### Credits

- **[@263311487-ux](https://github.com/263311487-ux)** for the `falsify`
  routing update in
  [#1287](https://github.com/sickn33/agentic-awesome-skills/pull/1287).
- **[@Prajeeth-12](https://github.com/Prajeeth-12)** for the revised
  `graceful-shutdown` guidance in
  [#1289](https://github.com/sickn33/agentic-awesome-skills/pull/1289).
- **[@samuelbushi](https://github.com/samuelbushi)** for identifying the
  retired UIZZE skill in
  [#1288](https://github.com/sickn33/agentic-awesome-skills/pull/1288).

## [16.3.0] - 2026-08-28 - "Delegation Workflows and Reliable Operations"

> Added 24 reviewed skills for multi-agent delegation, pull-request review,
> scientific reasoning, model fine-tuning, MCP operation, and graceful service
> shutdown. The published catalog contains 2,098 skills.

This release helps Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, and
related AI coding assistants delegate bounded implementation work, review and
monitor pull requests, challenge scientific claims, fine-tune models on limited
hardware, operate SandBase safely, and shut down production services without
dropping in-flight work.

Start here:

- Install: `npx agentic-awesome-skills`
- [`delegate-setup`](skills/delegate-setup/) for configuring the external
  delegation runtime before selecting an implementer relay.
- [`babysit-pr`](skills/babysit-pr/) and
  [`debate-review`](skills/debate-review/) for iterative review and
  two-perspective code-review workflows.
- [`graceful-shutdown`](skills/graceful-shutdown/) for bounded draining,
  readiness transitions, and shutdown deadlines.
- [Choose your tool](https://github.com/sickn33/agentic-awesome-skills#choose-your-tool)
- [Bundles](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/bundles.md)

### Added

- Added [`delegate-setup`](skills/delegate-setup/) and 17 docs-only implementer
  relays for Agy, Aider, Claude, Cline, Codex, CommandCode, Copilot, Cursor,
  Grok, Kimi, OMP, OpenCode, Pi, Qoder, Vibe, Warp, and ZCode. Each relay ships
  its complete dispatch, queue, review, and brief-writing references while
  keeping review and landing with the orchestrator
  ([#1283](https://github.com/sickn33/agentic-awesome-skills/pull/1283)).
- Added [`babysit-pr`](skills/babysit-pr/) for bounded review-round monitoring
  and [`debate-review`](skills/debate-review/) for structured two-model review,
  including their prompt, schema, and comment-format assets
  ([#1282](https://github.com/sickn33/agentic-awesome-skills/pull/1282)).
- Added [`falsify`](skills/falsify/) for explicit hypotheses, adversarial
  checks, evidence grading, calibrated conclusions, and a durable thinking
  ledger ([#1281](https://github.com/sickn33/agentic-awesome-skills/pull/1281)).
- Added [`sandbase-mcp`](skills/sandbase-mcp/) with immutable release pinning,
  checksum and archive verification, and explicit credential, privacy, cost,
  and mutation approval gates
  ([#1279](https://github.com/sickn33/agentic-awesome-skills/pull/1279)).
- Added [`unsloth-finetuning`](skills/unsloth-finetuning/) for single-GPU VRAM
  planning, LoRA and QLoRA, GRPO and DPO, template and loss-mask correctness,
  and GGUF or merged-model export
  ([#1278](https://github.com/sickn33/agentic-awesome-skills/pull/1278)).
- Added [`graceful-shutdown`](skills/graceful-shutdown/) for SIGTERM and SIGINT
  handling, connection draining, probe transitions, shutdown deadlines, and
  Kubernetes-aware Node.js, Python, and worker patterns
  ([#1276](https://github.com/sickn33/agentic-awesome-skills/pull/1276)).

### Changed

- Upgraded the catalog web app from `@supabase/supabase-js` 2.112.0 to 2.112.2,
  including fixes for duplicate Realtime bindings, stale sign-out payloads,
  preserved authentication 5xx messages, and token refresh behavior
  ([#1273](https://github.com/sickn33/agentic-awesome-skills/pull/1273)).
- Regenerated the canonical catalog, offline AAS Core data, tracked web assets,
  marketplaces, editorial bundles, compatibility reports, and Codex/Claude
  plugin distributions for 2,098 skills.

### Fixed

- Removed retired UIZZE score-endpoint guidance while keeping the skill's
  source-only scoring workflow intact
  ([#1274](https://github.com/sickn33/agentic-awesome-skills/pull/1274)).
- Restored every companion reference, prompt, schema, and template required by
  the imported review, delegation, and scientific-reasoning skills instead of
  publishing incomplete entrypoints.
- Replaced 18 truncated delegation descriptions with complete trigger and
  operating-boundary summaries.

### Security

- Kept the delegation and review integrations docs-only: their external
  runtimes are not bundled, relays never land changes, and unsandboxed,
  all-tools, or `danger-full-access` execution requires separate human
  authorization.
- Pinned SandBase to the reviewed `v0.1.17` release and SHA-256
  `1ad535b2899ca460b57b3c268aef278fee28fd28e649a89b92951514fd71fffa`,
  with archive inspection before installation and two approval boundaries
  before credentialed or mutating work.
- Kept Unsloth training and export guidance bounded by hardware checks,
  explicit dataset and template validation, checkpointing, and output review.
- Kept graceful shutdown bounded by deadlines and forced-exit fallbacks so
  draining cannot hang a deployment indefinitely.

### Who should care

- Teams orchestrating multiple coding agents that need explicit task briefs,
  bounded permissions, polling, independent review, and controlled landing.
- Maintainers who need repeatable pull-request review rounds without confusing
  an external runtime with bundled repository functionality.
- Researchers and ML practitioners who need falsification discipline or
  practical single-GPU fine-tuning guidance.
- Platform engineers operating MCP services, Kubernetes workloads, workers,
  and long-lived production connections.

### Validation

- Passed repository and reference validation, documentation-security checks,
  warning-budget enforcement, the complete 113-group repository test suite,
  176 web-app tests, the production web build, npm audits, plugin compatibility,
  bundle and marketplace checks, and protected canonical synchronization.
- Reviewed every changed canonical skill subtree and bundled asset for
  semantics, safety, provenance, declared risk, limitations, permission
  escalation, and review or landing boundaries before protected merge.
- Verified final source and canonical CI plus CodeQL on the exact protected
  `main` commit with no open pull requests, issues, or generated-state drift.

### Limitations

- The delegation and review skills document external runtimes; installing AAS
  alone does not install or authenticate those tools.
- Delegation can distribute implementation work, but it does not replace
  orchestrator review, test evidence, repository policy, or human approval for
  elevated execution.
- Falsification structures reasoning but cannot guarantee scientific truth or
  replace domain expertise, replication, or higher-quality evidence.
- Unsloth memory estimates and export paths remain model-, dataset-, hardware-,
  and version-dependent; validate against the current upstream project.
- SandBase operations may incur external service costs and expose supplied
  data to its service; review current upstream terms and privacy behavior.

### Credits

- **[@FrancoStino](https://github.com/FrancoStino)** and the MIT-licensed
  **[amElnagdy/delegate-skills](https://github.com/amElnagdy/delegate-skills)**
  and **[amElnagdy/review-skills](https://github.com/amElnagdy/review-skills)**
  sources for the delegation and review collections proposed in
  [#1265](https://github.com/sickn33/agentic-awesome-skills/pull/1265) and
  [#1264](https://github.com/sickn33/agentic-awesome-skills/pull/1264).
- **[@263311487-ux](https://github.com/263311487-ux)** for `falsify`, proposed
  in [#1266](https://github.com/sickn33/agentic-awesome-skills/pull/1266).
- **[@A-ryanVAT-S](https://github.com/A-ryanVAT-S)** for
  `unsloth-finetuning`, proposed in
  [#1267](https://github.com/sickn33/agentic-awesome-skills/pull/1267).
- **[@denial123789](https://github.com/denial123789)** for `sandbase-mcp`,
  proposed in [#1269](https://github.com/sickn33/agentic-awesome-skills/pull/1269).
- **[@Prajeeth-12](https://github.com/Prajeeth-12)** for
  `graceful-shutdown`, proposed in
  [#1272](https://github.com/sickn33/agentic-awesome-skills/pull/1272).
- **[@samuelbushi](https://github.com/samuelbushi)** for the UIZZE documentation
  correction proposed in
  [#1271](https://github.com/sickn33/agentic-awesome-skills/pull/1271).
- **[Snyk](https://snyk.io/)** for the Supabase dependency update in
  [#1273](https://github.com/sickn33/agentic-awesome-skills/pull/1273).

## [16.2.0] - 2026-08-26 - "Security Operations Expansion and Safer Integrations"

> Added a reviewed 43-skill security and reverse-engineering collection,
> introduced API rate-limit, media-generation, and repository-instruction
> workflows, corrected install guidance, and refreshed dependency safety. The
> published catalog contains 2,074 skills.

This release expands defensive security, authorized assessment, reverse
engineering, incident-response, and threat-intelligence coverage while keeping
high-impact operations behind explicit scope, authorization, evidence, and
environment-safety gates.

### Added

- Added 43 security skills adapted from the MIT-licensed
  [`zhaoxuya520/reverse-skill`](https://github.com/zhaoxuya520/reverse-skill)
  collection, spanning reverse engineering, malware analysis, forensics,
  threat hunting, API and identity security, firmware, wireless, cloud,
  supply-chain, and authorized assessment workflows
  ([#1247](https://github.com/sickn33/agentic-awesome-skills/pull/1247)).
- Added [`instructree`](skills/instructree/) for generating and validating
  scoped repository instruction trees without walking outside the selected
  project root
  ([#1251](https://github.com/sickn33/agentic-awesome-skills/pull/1251)).
- Added [`muapi-media`](skills/muapi-media/) for authenticated MuAPI image,
  video, and music generation with explicit cost, credential, and output
  handling
  ([#1257](https://github.com/sickn33/agentic-awesome-skills/pull/1257)).
- Added [`api-rate-limit-handler`](skills/api-rate-limit-handler/) for
  retry-aware API clients with bounded backoff, jitter, idempotency guidance,
  and billable-request safeguards
  ([#1258](https://github.com/sickn33/agentic-awesome-skills/pull/1258)).

### Changed

- Updated `express-rate-limit` from 8.6.1 to 8.6.2 in the generated Loki Mode
  example dependency set
  ([#1256](https://github.com/sickn33/agentic-awesome-skills/pull/1256)).
- Regenerated the canonical catalog, offline AAS Core data, tracked web assets,
  marketplaces, editorial bundles, compatibility reports, and Codex/Claude
  plugin distributions for 2,074 skills.

### Fixed

- Corrected [`tree-ring-memory`](skills/tree-ring-memory/) installation
  guidance to target the reviewed `v0.15.0` release and aligned its declared
  risk with its install and update mutations
  ([#1253](https://github.com/sickn33/agentic-awesome-skills/pull/1253)).
- Sanitized embedded NUL bytes from imported Markdown in the security pack so
  the complete canonical skill subtrees remain text-safe and reviewable.
- Kept API retry guidance bounded and prevented automatic retries from silently
  multiplying non-idempotent or billable operations.

### Security

- Excluded upstream runtime bootstrap scripts and the GPLv3 sidecar from the
  imported security collection; only reviewed Markdown skill content and
  references are distributed.
- Preserved explicit authorization, target-scope, lab-isolation, evidence, and
  stop-condition gates across offensive and dual-use security workflows.
- Classified credentialed media generation and repository-mutating install
  guidance as critical risk, with secrets supplied through environment or
  secure input rather than command-line arguments.

## [16.1.0] - 2026-08-25 - "Specification-First Delivery and Mistake-Proofing"

> Added specification-first delivery and software mistake-proofing workflows,
> aligned durable project-state lifecycle semantics, refreshed Lore's complete
> operating surface, and hardened the protected skill-review path. The
> published catalog contains 2,028 skills.

This release helps Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, and
related AI coding assistants freeze requirements before implementation, design
controls that prevent predictable mistakes, preserve consistent project-state
transitions, and query durable repository knowledge without weakening approval,
provenance, or path-safety boundaries.

Start here:

- Install: `npx agentic-awesome-skills`
- [`spec-driven-loop`](skills/spec-driven-loop/) for a specification-first
  workflow with frozen artifacts, non-overlapping agent ownership, and an
  independent delivery judgment.
- [`poka-yoke`](skills/poka-yoke/) for replacing reminders with controls,
  warnings, and bounded detection that make software mistakes impossible or
  immediately visible.
- [Choose your tool](https://github.com/sickn33/agentic-awesome-skills#choose-your-tool)
- [Bundles](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/bundles.md)

### Added

- Added [`spec-driven-loop`](skills/spec-driven-loop/) with PRD, technical
  design, acceptance-criteria, ownership, and completion artifacts; explicit
  approval before implementation; bounded rework; and independent lead-agent
  judgment backed by diffs, tests, and evidence
  ([#1242](https://github.com/sickn33/agentic-awesome-skills/pull/1242)).
- Added [`poka-yoke`](skills/poka-yoke/) for identifying software error traps
  and selecting the strongest practical device on a control, warning,
  detection, or instruction ladder
  ([#1240](https://github.com/sickn33/agentic-awesome-skills/pull/1240)).

### Changed

- Aligned [`project-state-governor`](skills/project-state-governor/)
  workstream completion with `COMPLETED` and retained `CANCELLED` in the
  canonical milestone lifecycle vocabulary
  ([#1241](https://github.com/sickn33/agentic-awesome-skills/pull/1241)).
- Synchronized [`lore`](skills/lore/) to its reviewed upstream layout, moved
  workflow guidance into the supported reference tree, refreshed its scripts
  and compatibility documentation, and preserved the repository's stricter
  mirror-target containment rules
  ([#1244](https://github.com/sickn33/agentic-awesome-skills/pull/1244)).
- Upgraded the catalog web app from `@supabase/supabase-js` 2.111.0 to 2.112.0,
  including upstream authentication, PostgREST, storage, retry, and opt-in
  tracing fixes ([#1244](https://github.com/sickn33/agentic-awesome-skills/pull/1244)).
- Bounded the external semantic skill-review attempt to ten minutes and routed
  timeouts to the truthful `manual-review-required` path instead of allowing an
  indefinitely running review job
  ([#1244](https://github.com/sickn33/agentic-awesome-skills/pull/1244)).
- Regenerated the canonical catalog, offline AAS Core data, tracked web assets,
  marketplaces, editorial bundles, compatibility reports, and Codex/Claude
  plugin distributions for 2,028 skills.

### Fixed

- Fixed Lore full-history queries so the absence of a `since` value no longer
  injects Git's epoch cutoff and silently omits existing commits.
- Kept multi-entry successor-history results bound to each entry's own code
  path and time boundary while retaining fail-closed path validation.

### Security

- Kept `spec-driven-loop` implementation behind explicit specification
  approval, separated agent ownership, and evidence-based completion instead
  of treating generated artifacts or self-reported status as proof.
- Kept `poka-yoke` read-only and analysis-first: consequential code or process
  changes still require proposal, authorization, and validation, and detection
  is not presented as equivalent to a preventive control.
- Preserved Lore's canonical path-containment hardening, rejected unsafe mirror
  targets, and pinned license provenance to the reviewed upstream commit.
- Made a timed-out or unavailable external semantic review fail into an exact
  head maintainer-review requirement; it is never reported as an automated
  semantic pass.

### Who should care

- Teams coordinating multi-agent implementation that need requirements,
  ownership, acceptance evidence, and final judgment to stay independently
  inspectable.
- Maintainers and reviewers who want software error traps converted into
  concrete preventive or self-announcing controls.
- Long-running projects using durable state or Lore histories across sessions,
  repositories, mirrors, and successor entries.
- Catalog web-app users relying on current Supabase authentication, storage,
  PostgREST, retry, and tracing behavior.

### Validation

- Passed repository and reference validation, documentation-security checks,
  warning-budget enforcement, the complete 113-group repository test suite,
  web-app tests and production build, npm package dry-run, plugin compatibility,
  bundle checks, and protected canonical synchronization.
- Reviewed the complete tracked trees for both added skills and the full Lore
  refresh for semantics, safety, provenance, declared risk, limitations,
  references, scripts, and exact-head evidence before protected merge.
- Added regression coverage for bounded skill-review execution and retained
  upstream Lore test coverage for history, containment, and mirror behavior.

### Limitations

- `spec-driven-loop` structures planning and evidence; it does not prove domain
  correctness, replace stakeholder approval, or authorize implementation
  outside the approved scope.
- `poka-yoke` helps select stronger controls, but compatibility and system
  constraints may leave only warning or detection fallbacks; those weaker
  rungs must remain explicit.
- Lore can only query repository and entry history that still exists locally;
  it cannot reconstruct missing commits or validate external systems by itself.
- Supabase remains an independently evolving upstream dependency, so its live
  documentation and service behavior remain authoritative.

### Credits

- **[@Linji-x](https://github.com/Linji-x)** and the MIT-licensed
  **[spec-driven-loop](https://github.com/Linji-x/spec-driven-loop)** source for
  [`spec-driven-loop`](skills/spec-driven-loop/) in
  [PR #1242](https://github.com/sickn33/agentic-awesome-skills/pull/1242).
- **[@rainmanjam](https://github.com/rainmanjam)** for
  [`poka-yoke`](skills/poka-yoke/) in
  [PR #1240](https://github.com/sickn33/agentic-awesome-skills/pull/1240).
- **[@Ghost011118](https://github.com/Ghost011118)** for the project-state
  lifecycle correction in
  [PR #1241](https://github.com/sickn33/agentic-awesome-skills/pull/1241).
- **[@TheaDust](https://github.com/TheaDust)** for the reviewed Lore upstream
  synchronization proposed in
  [PR #1237](https://github.com/sickn33/agentic-awesome-skills/pull/1237) and
  integrated through
  [PR #1244](https://github.com/sickn33/agentic-awesome-skills/pull/1244).
- **[Snyk](https://snyk.io/)** for the Supabase dependency update proposed in
  [PR #1239](https://github.com/sickn33/agentic-awesome-skills/pull/1239) and
  integrated through
  [PR #1244](https://github.com/sickn33/agentic-awesome-skills/pull/1244).

## [16.0.0] - 2026-08-24 - "Durable Project State and Runtime Reliability"

> Added durable project-state governance and a complete Famulor MCP operating
> guide, modernized Salesforce and X/Twitter integration guidance, and repaired
> two native Windows setup failures. The published catalog contains 2,026
> skills.

This release helps Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, and
related AI coding assistants preserve verified project state across sessions,
operate the Famulor platform with explicit tool and consent boundaries, and use
current Salesforce and X/Twitter integration patterns without weakening safety
or evidence requirements.

Start here:

- Install: `npx agentic-awesome-skills`
- [`project-state-governor`](skills/project-state-governor/) for reconstructing,
  validating, and maintaining durable project state from authoritative evidence.
- [`famulor-skill`](skills/famulor-skill/) for selecting and operating Famulor
  MCP tools across assistants, calls, campaigns, automations, and related areas.
- [Choose your tool](https://github.com/sickn33/agentic-awesome-skills#choose-your-tool)
- [Bundles](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/bundles.md)

### Added

- Added [`project-state-governor`](skills/project-state-governor/) for durable
  project-state reconstruction and maintenance with authority ordering, compact
  and scaled schemas, lifecycle rules, negative evidence, and independently
  verified completion transitions
  ([#1214](https://github.com/sickn33/agentic-awesome-skills/pull/1214)).
- Added [`famulor-skill`](skills/famulor-skill/) with a 282-tool snapshot,
  task-oriented toolset maps, assistant-design guidance, consent boundaries,
  and live-schema verification requirements
  ([#1224](https://github.com/sickn33/agentic-awesome-skills/pull/1224)).

### Changed

- Modernized [`salesforce-development`](skills/salesforce-development/) around
  current API-version configuration, External Client Apps, OAuth security,
  integration patterns, deployment, and testing guidance
  ([#1213](https://github.com/sickn33/agentic-awesome-skills/pull/1213)).
- Refreshed [`x-twitter-scraper`](skills/x-twitter-scraper/) for its current SDK
  and tightened consent, credential, rate-limit, privacy, and automation
  boundaries ([#1220](https://github.com/sickn33/agentic-awesome-skills/pull/1220)).
- Upgraded `express-rate-limit` from 8.6.0 to 8.6.1
  ([#1216](https://github.com/sickn33/agentic-awesome-skills/pull/1216)).
- Corrected eight frontmatter delimiters whose trailing spaces caused the
  external skills CLI to skip otherwise valid skills
  ([#1218](https://github.com/sickn33/agentic-awesome-skills/pull/1218)).
- Retired the unavailable `uizze-ui-research` source listing and synchronized
  its stale bundle memberships while keeping the maintained `anti-ui-slop`
  workflow ([#1225](https://github.com/sickn33/agentic-awesome-skills/pull/1225),
  [#1228](https://github.com/sickn33/agentic-awesome-skills/pull/1228)).
- Regenerated the canonical catalog, offline AAS Core data, web assets,
  marketplaces, editorial bundles, compatibility reports, and Codex/Claude
  plugin distributions for 2,026 skills.

### Fixed

- Restored native Windows MCP configuration by loading the built-in PowerShell
  security module explicitly before ACL inspection and hardening
  ([#1221](https://github.com/sickn33/agentic-awesome-skills/issues/1221),
  [#1227](https://github.com/sickn33/agentic-awesome-skills/pull/1227)).
- Made npm release-identity verification compatible with npm 12 on Windows by
  invoking the npm CLI through Node instead of spawning `npm.cmd` directly
  ([#1222](https://github.com/sickn33/agentic-awesome-skills/issues/1222),
  [#1227](https://github.com/sickn33/agentic-awesome-skills/pull/1227)).
- Removed stale `uizze-ui-research` bundle memberships after the retired skill
  was removed from the canonical catalog.

### Security

- Kept project-state reconstruction evidence-first: incomplete verification
  preserves the current lifecycle state, records the evidence gap separately,
  and never promotes child completion to a project-level claim.
- Kept Famulor operations scoped to the selected toolset, required live schema
  inspection for authoritative parameters, and made consequential external
  actions subject to explicit user confirmation and platform permissions.
- Kept Salesforce credentials environment-backed and X/Twitter collection
  bounded by user consent, platform rules, rate limits, and privacy constraints.
- Kept Windows ACL hardening fail-closed while loading only the built-in
  PowerShell security module, and preserved immutable npm release-identity
  verification under the npm 12 invocation path.

### Who should care

- Teams running long-lived agent projects that need a compact, auditable state
  model which survives context loss without turning unverified claims into fact.
- Famulor operators who need task-based discovery across a large MCP surface
  while preserving schema, scope, consent, and side-effect boundaries.
- Salesforce and X/Twitter integrators maintaining authentication, API-version,
  automation, privacy, and rate-limit guidance.
- Windows users configuring the local AAS MCP host or installing from npm 12.

### Validation

- Passed repository validation, reference validation, documentation-security
  checks, warning-budget enforcement, the complete repository test suite,
  plugin-compatibility and editorial-bundle checks, canonical artifact preview,
  and protected canonical synchronization.
- Reviewed both added skill trees and all bundled reference files for semantics,
  safety, provenance, declared risk, limitations, consent boundaries, and exact
  head evidence before protected merge.
- Added targeted regression coverage for PowerShell security-module loading and
  npm-managed Windows release-identity invocation.

### Limitations

- Durable project state improves continuity and exposes missing evidence; it
  does not create evidence, replace domain verification, or authorize cleanup
  beyond the user's stated boundary.
- The Famulor tool inventory is a static snapshot and may lag the live MCP
  server; workspace permissions, plan entitlements, and consent still govern
  which operations are available.
- Salesforce and X/Twitter platform behavior can change independently of this
  release, so live schemas and official platform constraints remain authoritative.
- The Windows fixes are covered by isolated regression tests and protected CI;
  they do not substitute for every possible enterprise PowerShell policy or npm
  installation layout.

### Credits

- **[@Ghost011118](https://github.com/Ghost011118)** for
  [`project-state-governor`](skills/project-state-governor/) in
  [PR #1214](https://github.com/sickn33/agentic-awesome-skills/pull/1214).
- **[@bekservice](https://github.com/bekservice)** and the official
  **[Famulor Skill](https://github.com/bekservice/Famulor-Skill)** source for
  [`famulor-skill`](skills/famulor-skill/) in
  [PR #1224](https://github.com/sickn33/agentic-awesome-skills/pull/1224).
- **[@SfImran](https://github.com/SfImran)** for the Salesforce
  guidance update in
  [PR #1213](https://github.com/sickn33/agentic-awesome-skills/pull/1213).
- **[@kriptoburak](https://github.com/kriptoburak)** for the X/Twitter scraper
  refresh in [PR #1220](https://github.com/sickn33/agentic-awesome-skills/pull/1220).
- **[@cj-ant](https://github.com/cj-ant)** for identifying and fixing
  the eight frontmatter delimiters in
  [PR #1218](https://github.com/sickn33/agentic-awesome-skills/pull/1218).

## [15.16.0] - 2026-08-20 - "Agent Reliability, Evidence Integrity, and Stack Audits"

> Added six focused skills for asynchronous C++ networking, controlled agent
> fault injection, run-evidence auditing, orchestration review, measurable UI
> quality, and multi-source research, while adding cross-artifact stack checks
> and modernizing YouTube transcript extraction. The published catalog contains
> 2,025 skills.

This release helps Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, and
related AI coding assistants test agent harnesses safely, distinguish run claims
from inspectable evidence, review multi-agent control flow, score recurring UI
failure modes, and keep research conclusions honest when sources disagree.

Start here:

- Install: `npx agentic-awesome-skills`
- [`agent-harness-fault-injection`](skills/agent-harness-fault-injection/) for
  bounded resilience testing with explicit cleanup and recovery gates.
- [`audit-agent-run-evidence`](skills/audit-agent-run-evidence/) for tracing
  agent-run claims back to logs, traces, artifacts, and reproducible checks.
- [`multi-source-search`](skills/multi-source-search/) for provider-optional
  research backed by an offline, schema-validated evidence ledger.
- [Choose your tool](https://github.com/sickn33/agentic-awesome-skills#choose-your-tool)
- [Bundles](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/bundles.md)

### Added

- Added [`boost-asio-pro`](skills/boost-asio-pro/) for production-oriented
  asynchronous C++ networking with Boost.Asio, including composed operations,
  cancellation, coroutine lifetimes, strands, backpressure, and testable error
  paths ([#1186](https://github.com/sickn33/agentic-awesome-skills/pull/1186)).
- Added
  [`agent-harness-fault-injection`](skills/agent-harness-fault-injection/) for
  controlled timeouts, malformed outputs, partial failures, and recovery checks
  with explicit blast-radius, consent, rollback, and evidence requirements
  ([#1189](https://github.com/sickn33/agentic-awesome-skills/pull/1189)).
- Added [`audit-agent-run-evidence`](skills/audit-agent-run-evidence/) for
  read-only auditing of agent-run claims against recorded events, artifacts,
  timestamps, identifiers, and reproducible verification steps
  ([#1192](https://github.com/sickn33/agentic-awesome-skills/pull/1192)).
- Added
  [`review-multi-agent-orchestration`](skills/review-multi-agent-orchestration/)
  for reviewing delegation boundaries, shared-state hazards, handoff contracts,
  retry behavior, convergence, and evidence quality in multi-agent systems
  ([#1193](https://github.com/sickn33/agentic-awesome-skills/pull/1193)).
- Added [`ui-slop-score`](skills/ui-slop-score/) for scoring recurring generic
  interface patterns against a concrete product brief, reference evidence,
  accessibility constraints, and a transparent weighted rubric
  ([#1196](https://github.com/sickn33/agentic-awesome-skills/pull/1196)).
- Added [`multi-source-search`](skills/multi-source-search/) for bounded research
  across optional providers with claim-level citations, source polarity,
  conflict tracking, URL canonicalization, and an offline validation script
  ([#1202](https://github.com/sickn33/agentic-awesome-skills/pull/1202),
  [#1205](https://github.com/sickn33/agentic-awesome-skills/pull/1205)).

### Changed

- Added a read-only `aas stack audit` flow and paired browser-local Workbench
  comparison for detecting digest, catalog, target, and exact skill-set drift
  between stack artifacts without applying either stack
  ([#1199](https://github.com/sickn33/agentic-awesome-skills/pull/1199)).
- Updated the YouTube transcript extractor for both legacy 0.6.x and modern 1.x
  `youtube-transcript-api` interfaces, common YouTube URL forms, and UTF-8 output
  on legacy Windows consoles, with isolated network-free regression tests
  ([#1198](https://github.com/sickn33/agentic-awesome-skills/pull/1198)).
- Hardened multi-source evidence validation so every source is classified as
  supporting or contradicting, conflicts agree with that classification, and
  superficial URL variants cannot inflate source diversity
  ([#1205](https://github.com/sickn33/agentic-awesome-skills/pull/1205)).
- Regenerated the canonical catalog, offline AAS Core data, web assets,
  marketplaces, editorial bundles, compatibility reports, and Codex/Claude
  plugin distributions for 2,025 skills.

### Security

- Kept fault injection opt-in, bounded to an approved environment, and gated by
  explicit preconditions, abort thresholds, rollback, recovery verification,
  and evidence capture before any resilience claim is accepted.
- Kept run-evidence and orchestration review read-only by default: neither skill
  treats missing telemetry as success or authorizes repairs, retries, or
  production actions without a separate user-approved step.
- Kept multi-source provider access optional and explicit, with credentials out
  of report artifacts and an offline validator that fails closed on missing
  evidence, inconsistent conflict state, or duplicate canonical sources.
- Kept stack comparison local and non-applying; artifact mismatches are reported
  before any installation or workspace mutation can be considered.

### Who should care

- C++ teams building asynchronous network services that need explicit lifetime,
  cancellation, serialization, backpressure, and shutdown contracts.
- Agent-platform teams testing failure recovery or auditing whether reported run
  outcomes are actually supported by durable evidence.
- Multi-agent system owners reviewing delegation, shared-state, retry, and
  convergence risks before expanding autonomy.
- Product and design teams that want a repeatable anti-generic UI score tied to
  a real brief rather than subjective aesthetic claims.
- Researchers and maintainers who need conflict-aware multi-source reports and
  exact stack-artifact drift detection.

### Validation

- Passed repository validation, reference validation, documentation-security
  checks, warning-budget enforcement, the complete repository test suite,
  plugin-compatibility and bundle checks, web-app install/build/prerender, and
  the npm package dry run on the protected release base.
- Reviewed all six added skills and their bundled files for semantics, safety,
  provenance, declared risk, limitations, consent boundaries, and relevant
  regression coverage; also reviewed the YouTube compatibility and stack-audit
  changes against their isolated tests.

### Limitations

- Fault injection can demonstrate behavior only in the tested environment and
  scenario; it does not prove resilience to untested failures or authorize
  experiments against production systems.
- Evidence audits and orchestration reviews expose unsupported claims and
  control-flow risks but do not reconstruct missing telemetry or implement the
  fixes they recommend.
- `ui-slop-score` is a transparent heuristic tied to supplied references and
  constraints, not an objective guarantee of visual quality or user success.
- Multi-source research still depends on source availability and provider
  access; source count cannot replace source quality, and unresolved conflicts
  remain unresolved in the final report.
- Stack audit detects artifact drift but intentionally does not choose a winner
  or mutate an installation.

### Credits

- **[@alexprivalov](https://github.com/alexprivalov)** for
  [`boost-asio-pro`](skills/boost-asio-pro/) in
  [PR #1186](https://github.com/sickn33/agentic-awesome-skills/pull/1186).
- **[@Whxuan0701](https://github.com/Whxuan0701)** for
  [`agent-harness-fault-injection`](skills/agent-harness-fault-injection/),
  [`audit-agent-run-evidence`](skills/audit-agent-run-evidence/),
  [`review-multi-agent-orchestration`](skills/review-multi-agent-orchestration/),
  and the paired stack-audit source contributions in
  [PRs #1189, #1192, #1193, and #1199](https://github.com/sickn33/agentic-awesome-skills/pull/1199).
- **[@FrancoStino](https://github.com/FrancoStino)** and the official
  **[uizze/uizze](https://github.com/uizze/uizze)** source for
  [`ui-slop-score`](skills/ui-slop-score/) in
  [PR #1196](https://github.com/sickn33/agentic-awesome-skills/pull/1196).
- **[@Kormix760](https://github.com/Kormix760)** for the modern YouTube
  transcript API compatibility repair ported in
  [PR #1198](https://github.com/sickn33/agentic-awesome-skills/pull/1198).
- **[@liyangbing](https://github.com/liyangbing)** and
  **[@denial123789](https://github.com/denial123789)** for
  [`multi-source-search`](skills/multi-source-search/) and its evidence-integrity
  follow-up in [PR #1202](https://github.com/sickn33/agentic-awesome-skills/pull/1202)
  and [PR #1205](https://github.com/sickn33/agentic-awesome-skills/pull/1205).

## [15.15.0] - 2026-08-18 - "Evidence, Durable Context, and UI Contracts"

> Added six focused skills for deep reading, durable agent context, measurable
> UI work, evaluation reporting, and cross-platform contract audits, while
> hardening exact-release installation and contributor-credit workflows. The
> published catalog contains 2,019 skills.

This release helps Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, and
related AI coding assistants keep claims attached to evidence, preserve verified
project knowledge across sessions, evaluate agent outcomes without denominator
drift, and carry product contracts consistently from storage to clients.

Start here:

- Install: `npx agentic-awesome-skills`
- [`dsh-deepread`](skills/dsh-deepread/) for evidence-first document analysis.
- [`using-lwc`](skills/using-lwc/) for durable, source-grounded project memory.
- [`anti-ui-slop`](skills/anti-ui-slop/) for product-specific UI contracts and a
  hard finish gate.
- [Choose your tool](https://github.com/sickn33/agentic-awesome-skills#choose-your-tool)
- [Bundles](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/bundles.md)

### Added

- Added [`anti-ui-slop`](skills/anti-ui-slop/) for grounding web and iOS work in
  real interface references, explicit product contracts, required interaction
  states, and a finish gate that rejects generic coding-agent defaults
  ([#1166](https://github.com/sickn33/agentic-awesome-skills/pull/1166)).
- Added [`liuguang-banlan-ui`](skills/liuguang-banlan-ui/) for two parameterized
  iridescent UI modes with OKLCH authoring, deterministic WebGL and CSS fallback,
  reduced-motion handling, screenshot QA, and measurable color reports
  ([#1154](https://github.com/sickn33/agentic-awesome-skills/pull/1154)).
- Added [`using-lwc`](skills/using-lwc/) for durable, source-grounded agent memory
  across Wiki document and CodeGraph planes, with explicit scope, installation,
  initialization, and write-consent boundaries
  ([#1152](https://github.com/sickn33/agentic-awesome-skills/pull/1152)).
- Added [`dsh-deepread`](skills/dsh-deepread/) for evidence-first reading of
  articles, books, PDFs, web pages, and document sets through claim ledgers,
  argument analysis, knowledge maps, and Feynman checks
  ([#1174](https://github.com/sickn33/agentic-awesome-skills/pull/1174)).
- Added [`agent-evaluation-reporting`](skills/agent-evaluation-reporting/) for
  keeping autonomous, assisted, failed, timed-out, and invalid evaluation
  outcomes distinct, with explicit denominators, uncertainty, and readiness
  gates ([#1177](https://github.com/sickn33/agentic-awesome-skills/pull/1177)).
- Added
  [`cross-platform-contract-propagation-audit`](skills/cross-platform-contract-propagation-audit/)
  for read-only tracing of fields, enums, flags, and API contracts across
  storage, services, clients, analytics, rollout controls, and tests
  ([#1178](https://github.com/sickn33/agentic-awesome-skills/pull/1178)).

### Changed

- Updated the exact-release installer to accept npm 12's valid single-element
  JSON-array response for `npm view --json`, while rejecting empty or ambiguous
  multi-item results and preserving fail-closed `gitHead` verification
  ([#1167](https://github.com/sickn33/agentic-awesome-skills/pull/1167)).
- Hardened zero-diff contributor-credit intake so an authoritative empty raw Git
  diff can proceed without weakening the rejection of missing or non-empty
  evidence
  ([#1171](https://github.com/sickn33/agentic-awesome-skills/pull/1171),
  [#1172](https://github.com/sickn33/agentic-awesome-skills/pull/1172),
  [#1173](https://github.com/sickn33/agentic-awesome-skills/pull/1173)).
- Regenerated the canonical catalog, offline AAS Core data, web assets,
  marketplaces, editorial bundles, compatibility reports, and Codex/Claude
  plugin distributions for 2,019 skills.

### Security

- Preserved exact npm package-to-Git identity checks across npm 12 output-shape
  changes; missing, empty, changed, or ambiguous registry identity remains a
  hard installer failure.
- Repaired the protected maintainer intake for `liuguang-banlan-ui` and
  `using-lwc` with explicit provenance, risk labels, consent gates, pinned LWC
  bootstrap identities, reduced-motion behavior, renderer fallback, and
  regression coverage
  ([#1169](https://github.com/sickn33/agentic-awesome-skills/pull/1169)).
- Kept optional UIZZE preview inspection behind minimized-payload review and
  explicit network approval, and kept LWC installation, global initialization,
  and durable writes behind current user authorization.

### Who should care

- Researchers, students, and analysts who need long-form reading outputs whose
  claims remain linked to inspectable source evidence.
- Coding teams that need verified project decisions and code relationships to
  survive across agent sessions without silently widening workspace authority.
- UI teams that want either a strict anti-generic finish gate or a measurable,
  accessible iridescent rendering workbench.
- Agent-evaluation owners and cross-platform product teams that need honest
  denominators, explicit readiness gates, and evidence for every contract edge.
- Maintainers and npm 12 users who depend on exact-release identity and
  contributor-credit workflows that fail closed on ambiguous evidence.

### Validation

- Passed repository validation, reference validation, documentation-security
  checks, warning-budget enforcement, the complete 111-group repository test
  suite, plugin-compatibility and bundle checks, web-app install/build/prerender,
  and the npm package dry run on the protected release base.
- Reviewed all six added skills and their bundled files for semantics, safety,
  provenance, declared risk, limitations, consent boundaries, and relevant
  regression coverage.

### Limitations

- `dsh-deepread` requires readable source material and cannot recover or invent
  content that the host agent could not retrieve.
- `using-lwc` documents LWC workflows but does not bundle an initialized Wiki,
  trusted project scope, or permission to install software or write memory.
- The UI skills do not guarantee visual quality automatically: external preview
  use needs approval, screenshot claims need actual image inspection, and WebGL
  environments still require the documented fallback and accessibility checks.
- Evaluation reports and contract audits expose evidence gaps; they do not make
  missing data comparable or implement the repairs they identify.

### Credits

- **[@samuelbushi](https://github.com/samuelbushi)** and the official
  **[uizze/uizze](https://github.com/uizze/uizze)** source for
  [`anti-ui-slop`](skills/anti-ui-slop/) in
  [PR #1166](https://github.com/sickn33/agentic-awesome-skills/pull/1166).
- **[@3516027002att-ui](https://github.com/3516027002att-ui)** for
  [`liuguang-banlan-ui`](skills/liuguang-banlan-ui/) in
  [PR #1154](https://github.com/sickn33/agentic-awesome-skills/pull/1154).
- **[@JanYork](https://github.com/JanYork)** and
  **[JanYork/using-lwc](https://github.com/JanYork/using-lwc)** for
  [`using-lwc`](skills/using-lwc/) in
  [PR #1152](https://github.com/sickn33/agentic-awesome-skills/pull/1152).
- **[@xiehuan123](https://github.com/xiehuan123)** and
  **[xiehuan123/dsh-deepread](https://github.com/xiehuan123/dsh-deepread)** for
  [`dsh-deepread`](skills/dsh-deepread/) in
  [PR #1174](https://github.com/sickn33/agentic-awesome-skills/pull/1174).
- **[@Whxuan0701](https://github.com/Whxuan0701)** for
  [`agent-evaluation-reporting`](skills/agent-evaluation-reporting/) and
  [`cross-platform-contract-propagation-audit`](skills/cross-platform-contract-propagation-audit/)
  in [PR #1177](https://github.com/sickn33/agentic-awesome-skills/pull/1177)
  and [PR #1178](https://github.com/sickn33/agentic-awesome-skills/pull/1178).
- **[@rjvkn](https://github.com/rjvkn)** for the npm 12 installer identity fix
  in [PR #1167](https://github.com/sickn33/agentic-awesome-skills/pull/1167).

## [15.14.0] - 2026-08-16 - "Agent QA and Durable Knowledge"

> Added an evidence-first Agent QA workflow and a durable knowledge-compilation skill, while refreshing multilingual video guidance and the catalog's dependency baseline. The published catalog contains 2,013 skills.

This installable library update gives Claude Code, Cursor, Codex CLI, Gemini CLI,
Antigravity, and related AI coding assistants clearer paths for authoring tests,
triaging failures, making scoped repairs, and preserving hard-won findings
across sessions.

Start here:

- Install: `npx agentic-awesome-skills`
- [Choose your tool](https://github.com/sickn33/agentic-awesome-skills#choose-your-tool)
- [Best skills by tool](https://github.com/sickn33/agentic-awesome-skills#best-skills-by-tool)
- [Bundles](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/bundles.md)
- [Workflows](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/workflows.md)

### Added

- Added [`agent-qa-authoring`](skills/agent-qa-authoring/) for creating,
  validating, and running schema-safe Agent QA tests, suites, and hooks while
  preserving canonical IDs and explicit approval boundaries.
- Added [`agent-qa-result-triage`](skills/agent-qa-result-triage/) for classifying
  failed Agent QA runs from recorded steps, artifacts, and logs with a fixed
  category, confidence, likely ownership, and an evidence-backed next action.
- Added [`agent-qa-debug-fix`](skills/agent-qa-debug-fix/) for making the smallest
  justified repair after triage and verifying it narrowly without rewriting a
  test merely to hide a product or infrastructure defect.
- Added [`compile-knowledge`](skills/compile-knowledge/) for preserving durable,
  non-obvious findings as atomic, interlinked Markdown notes with a maintained
  index instead of accumulating routine or duplicate memory.

### Changed

- Expanded [`riffkit`](skills/riffkit/) guidance from English and Spanish to all
  nine currently supported native output languages: English, Spanish,
  Portuguese, Indonesian, German, French, Italian, Japanese, and Simplified
  Chinese ([#1155](https://github.com/sickn33/agentic-awesome-skills/pull/1155)).
- Refreshed the [`cohesivity`](skills/cohesivity/) description to present its
  headless hosting, database, storage, model, and third-party API surface more
  clearly while preserving its existing consent and safety boundaries
  ([#1157](https://github.com/sickn33/agentic-awesome-skills/pull/1157)).
- Regenerated the canonical catalog, offline AAS Core data, web assets,
  marketplaces, editorial bundles, and Codex/Claude plugin distributions for
  2,013 skills.

### Security

- Updated the web app's transitive `nanoid` dependency from `3.3.17` to
  `3.3.18`, resolving the zero-length custom-generator denial-of-service
  advisory without changing the direct dependency set
  ([#1150](https://github.com/sickn33/agentic-awesome-skills/pull/1150)).
- Kept Agent QA authoring and repair operations behind explicit workspace,
  scope, side-effect, and production-action approval boundaries; triage remains
  evidence-first and read-only until a separate repair step is chosen.
- Kept durable knowledge stores free of secrets and personal identifiers, and
  confined writes and deletions to the user-approved store.

### Who should care

- QA and product teams using Agent QA with Claude Code, Cursor, Codex CLI, or
  Gemini CLI who need a reviewable path from test definition to failure triage
  and minimal repair.
- Researchers and agents that repeatedly rediscover the same project facts and
  need a deliberately selective, interlinked memory store.
- Riffkit users producing native-language short-form video beyond English and
  Spanish.
- Maintainers and web-catalog users who need the patched `nanoid` dependency and
  a version-aligned 2,013-skill distribution.

### Validation

- Passed repository validation, reference validation, documentation-security
  checks, warning-budget enforcement, the complete 110-group repository test
  suite, plugin-compatibility and bundle checks, web-app install/build/prerender,
  and the npm package dry run on the protected release base.
- Reviewed the Agent QA schemas, bundled references, fixed triage categories,
  mutation approvals, provenance, risk labels, and license declarations; also
  reviewed `compile-knowledge` store boundaries, provenance, and limitations.

### Limitations

- The Agent QA skills document Agent QA's MCP and CLI contracts; they do not
  bundle the Agent QA service, credentials, a configured workspace, or a test
  environment. Mutating or production-facing runs still require explicit user
  approval.
- `compile-knowledge` requires a user-approved Markdown store and disciplined
  curation; it intentionally skips routine, derivable, secret, personal, and
  conversation-only facts.
- Riffkit remains a hosted, metered service that requires an account session and
  explicit approval before billable rendering.

### Credits

- **[@pranshuchittora](https://github.com/pranshuchittora)** and the official
  **[vostride/agent-qa](https://github.com/vostride/agent-qa)** source for the
  three Agent QA skills in [PR #1158](https://github.com/sickn33/agentic-awesome-skills/pull/1158).
- **[@lodar](https://github.com/lodar)** and
  **[5dive-ai/skills](https://github.com/5dive-ai/skills)** for
  [`compile-knowledge`](skills/compile-knowledge/) in
  [PR #1159](https://github.com/sickn33/agentic-awesome-skills/pull/1159).
- **[@owengu-ai](https://github.com/owengu-ai)** for the nine-language
  [`riffkit`](skills/riffkit/) refresh in
  [PR #1155](https://github.com/sickn33/agentic-awesome-skills/pull/1155).
- **[@shouryamaanjain](https://github.com/shouryamaanjain)** for the
  [`cohesivity`](skills/cohesivity/) description refresh in
  [PR #1157](https://github.com/sickn33/agentic-awesome-skills/pull/1157).

## [15.13.0] - 2026-08-12 - "Release Integrity, Governed Media, and Property Data"

> Added two focused external-service workflows and tightened the boundaries around exact-release installation, flagship bundle publication, and provider-free demos. The published catalog contains 2,009 skills.

Start here:

- [`atlas-cloud-media`](skills/atlas-cloud-media/) for Atlas Cloud image and video generation.
- [`us-property-data`](skills/us-property-data/) for read-only U.S. residential property lookups.
- [AAS Core setup](docs/users/aas-core.md) for installing and pinning the exact published runtime.

### Added

- Added [`atlas-cloud-media`](skills/atlas-cloud-media/) for Atlas Cloud's asynchronous image and video API: schema-first model discovery, explicit approval before paid requests, bounded polling, credential-safe output download, and media validation. It documents operating instructions only; it does not bundle an SDK, worker, queue, or runtime.
- Added [`us-property-data`](skills/us-property-data/) for read-only U.S. residential property data through `https://api.zillapi.com`, including valuation, listing, tax-history, school, and price-history lookups. It uses `ZILLAPI_KEY` as a bearer token, treats missing data as missing rather than zero, and keeps property identifiers and third-party estimates within explicit privacy and freshness limits.

### Changed

- Bound default and `--release` installer clones to the `gitHead` published with the exact npm package version. The installer now verifies the npm identity and cloned Git HEAD before reading or copying skill content; explicit `--tag` installs remain a mutable-ref escape hatch and warn accordingly ([#1132](https://github.com/sickn33/agentic-awesome-skills/pull/1132)).
- Updated the provider-free [`unified-ai-gateway`](skills/unified-ai-gateway/) demo path to use the reviewed, digest-pinned image inspection and activation procedure instead of a mutable upstream README command ([#1130](https://github.com/sickn33/agentic-awesome-skills/pull/1130)).
- Refreshed the web-app runtime dependencies to `react`/`react-dom` `19.2.8` and `@fontsource/jetbrains-mono`/`@fontsource/outfit` `5.3.0`.
- Regenerated the canonical catalog, offline AAS Core data, web assets, marketplaces, editorial bundles, and Codex/Claude plugin distributions for the 2,009-skill release.

### Security

- Rejected symlinks in flagship bundle source paths, required resolved sources to remain under the repository root, and added regression coverage so unsafe sources cannot be copied into distributable plugin assets ([#1129](https://github.com/sickn33/agentic-awesome-skills/pull/1129)).
- Kept `ATLASCLOUD_API_KEY` and `ZILLAPI_KEY` out of prompts, logs, and unrelated download requests; required informed approval before billable Atlas Cloud generation; and bounded external polling, output handling, and property-data requests.

### Who should care

- Users who need governed image or video generation with a visible paid-request boundary and a bounded asynchronous workflow.
- Developers who need current U.S. property facts from a live API rather than values synthesized from model memory or retired Zillow ZWSID examples.
- Maintainers and package consumers who need an exact npm release identity before installing content or publishing plugin bundles.

### Validation

- Passed the release preflight: repository validation, reference validation, documentation-security checks, the full repository test suite, plugin-compatibility and bundle checks, web-app install/build/prerender, and the npm package dry run.
- Published `agentic-awesome-skills@15.13.0` with `gitHead` `b39fc724bcb981107fb73aedcdd190cd76df2016`; protected `main` CI, CodeQL, npm publication, and the release-only Pages deployment all passed.
- Verified the live catalog, `llms.txt`, and legacy redirect bridge against the generated release output. Updated the existing Codex AAS host to the content-addressed `15.13.0` runtime with a backup, then verified a real MCP `initialize` and `tools/list` handshake.

### Limitations

- Atlas Cloud generation requires an account, `ATLASCLOUD_API_KEY`, available credits, and explicit approval for each paid submission; this contribution does not provide an SDK or guarantee provider pricing, quotas, or API stability.
- U.S. property lookups require a Zillapi account and available credits; its pricing, quota, service availability, and API schema can change independently of this repository. Property addresses and Zillow URLs may be sensitive.

### Credits

- **[@binyangzhu000-sudo](https://github.com/binyangzhu000-sudo)** for [`atlas-cloud-media`](skills/atlas-cloud-media/) in [PR #1144](https://github.com/sickn33/agentic-awesome-skills/pull/1144). The skill declares `source: self`.
- **[@zillapi](https://github.com/zillapi)** for [`us-property-data`](skills/us-property-data/) in [PR #1142](https://github.com/sickn33/agentic-awesome-skills/pull/1142), adapted from **[ZeroPointRepo/zillow-skills](https://github.com/ZeroPointRepo/zillow-skills)** under the declared MIT-0 provenance.

## [15.12.0] - 2026-08-09 - "Catalog Discovery and Safer Context Skills"

> Upgraded the public catalog into a practical discovery dashboard, added two focused research and planning skills, and repaired unsafe or malformed context-management guidance.

This release gives Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, and related AI coding assistants a more usable 2,007-skill catalog. Users can now share precise catalog searches, keep a browser-local shortlist, inspect related skills, and start from clearer catalog-health signals while the underlying skill library gains bounded people research, source-aware travel planning, and stronger warnings around destructive context-agent workflows.

Start here:

- Direct skill distribution: `npx agentic-awesome-skills`
- [Choose your tool](https://github.com/sickn33/agentic-awesome-skills#choose-your-tool)
- [Best skills by tool](https://github.com/sickn33/agentic-awesome-skills#best-skills-by-tool)
- [Bundles](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/bundles.md)
- [Workflows](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/workflows.md)

### Added

- Added [`people-data`](skills/people-data/) for authorized LinkedIn professional-profile and public business-contact research plus YouTube channel business-email discovery through the Agent Body MCP server, with an exact bundled tool contract and read-only boundaries.
- Added [`travel-planner`](skills/travel-planner/) for budget-first itinerary planning with destination constraints, dated factual sources, explicit alternatives for out-of-scope routes, and a rule self-check table in every plan.
- Added shareable fuzzy search and filters, keyboard-focused discovery, a browser-local shortlist with cross-tab synchronization and exact-ID export, catalog-health signals, and related-skill discovery to the hosted catalog.

### Changed

- Updated [`unified-ai-gateway`](skills/unified-ai-gateway/) to distinguish the current public `v0.4.3` release from the immutable `v0.4.0` security-review baseline without changing its reviewed activation or inspection boundaries.
- Updated `react-virtuoso` to 4.18.11 in the web app and `express-rate-limit` to 8.6.0 in the bundled Loki example.
- Regenerated the canonical catalog, offline AAS Core data, marketplaces, bundles, Agent Plugins exports, and Codex/Claude plugin distributions for 2,007 skills.

### Security

- Corrected `context-agent` and `context-guardian` to `risk: critical`, translated remaining guidance, and made their destructive local-write behavior and prerequisites explicit.
- Repaired malformed executable TypeScript examples in `conversation-memory` and `context-window-management`, and removed a dangling playbook reference from `context-driven-development`.
- Made catalog shortlist reads fail safely when browser storage is unavailable or throws, while keeping shortlist data local to the browser.

### Who should care

- Users who need to search, compare, shortlist, and share exact catalog views instead of browsing more than two thousand skills manually.
- Researchers using public professional or business-contact data who need explicit authorization, read-only scope, and an exact MCP tool contract.
- Travelers who want budget-confirmed, source-aware itineraries with visible constraint checks.
- Maintainers and agents relying on context-management skills where destructive filesystem behavior must be unmistakable.

### Validation

- Passed all 109 repository test groups, 173 web-app tests, web-app lint and production build, repository validation, reference validation, documentation security checks, warning-budget enforcement, and exact-head PR evidence gates.
- Confirmed root and web-app dependency audits report zero vulnerabilities, protected `main` CI and CodeQL are green, and canonical regeneration is idempotent.
- Verified web-app coverage at 85.04% statements, 72.95% branches, 86.37% functions, and 89.17% lines.

### Credits

- **[@Jess-yaozu](https://github.com/Jess-yaozu)** and **[agentbody/skills](https://github.com/agentbody/skills)** for `people-data` in [PR #1103](https://github.com/sickn33/agentic-awesome-skills/pull/1103).
- **[@saudademjj](https://github.com/saudademjj)** and **[saudademjj/luopan](https://github.com/saudademjj/luopan)** for `travel-planner` in [PR #1107](https://github.com/sickn33/agentic-awesome-skills/pull/1107).
- **[@happy520ai](https://github.com/happy520ai)** for the `unified-ai-gateway` release-note refresh in [PR #1115](https://github.com/sickn33/agentic-awesome-skills/pull/1115).
- **[@zinzied](https://github.com/zinzied)** for the original catalog-dashboard contribution in [PR #1111](https://github.com/sickn33/agentic-awesome-skills/pull/1111), repaired and integrated through [PR #1118](https://github.com/sickn33/agentic-awesome-skills/pull/1118).

## [15.11.0] - 2026-08-07 - "Agent Plugin Directory Readiness"

> Prepared the flagship AAS Agent & MCP Builder for the OpenAI Plugins Directory with production metadata, public policies, and a reproducible evaluation dossier.

This release turns the portable Agent Plugins work from 15.10.0 into a directory-ready product surface. The flagship bundle now carries the listing metadata and assets needed by compatible clients, while the repository records the exact claims, prompts, test cases, execution evidence, and publisher-only approval boundaries required for a truthful public submission.

Start here:

- Flagship plugin: [`AAS Agent & MCP Builder`](plugins/agentic-bundle-aas-agent-mcp-builder/)
- Submission dossier: [`docs/plugin-submissions/aas-agent-mcp-builder/`](docs/plugin-submissions/aas-agent-mcp-builder/)
- Plugin guide: [`docs/users/plugins.md`](docs/users/plugins.md)
- Privacy: [`PRIVACY.md`](PRIVACY.md)
- Terms: [`TERMS.md`](TERMS.md)

### Added

- Added a version-controlled OpenAI Plugins Directory submission dossier for `AAS Agent & MCP Builder`, including public listing copy, starter prompts, six positive and four negative evaluation cases, a recorded 10/10 Codex execution pass, release notes, and explicit publisher-owned approval boundaries.
- Added project privacy and terms documents covering skills-only plugins, the browser-local catalog and Workbench behavior, third-party services, and support channels.

### Changed

- Enriched generated Codex plugin manifests with public website, privacy, and terms metadata, and added production logo assets to the flagship Agent & MCP Builder package.

### Who should care

- Agent builders who want an installable, curated path through AAS architecture, MCP, RAG, LangGraph, evaluation, and context-management skills.
- Compatible agent clients that surface plugin identity, artwork, website, privacy, and terms metadata.
- Maintainers who need a reviewable boundary between repository evidence and publisher-only OpenAI platform attestations.

### Validation

- Executed all ten dossier cases in fresh, read-only Codex sessions: six expected activations and four expected non-activations, with 10/10 passing.
- Validated the dossier against the generated flagship manifest, required listing fields, asset paths, starter prompts, case coverage, and recorded execution results.
- Passed repository skill validation, reference validation, documentation security checks, warning-budget enforcement, bundle checks, plugin compatibility checks, Agent Plugin schema tests, and the Codex plugin validator across all 58 packages.

## [15.10.0] - 2026-08-07 - "Portable Agent Plugins and Governed Workflows"

> Added portable Agent Plugins 1.0 exports, a video-production router, consent-gated outreach, and stronger trust boundaries across the catalog.

This release gives Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, and related AI coding assistants a safer, more portable 2,005-skill catalog. It packages 58 eligible editorial bundles in the shared Agent Plugins format alongside the existing Codex and Claude distributions, adds reply-aware outreach with explicit approval before real sends, introduces an upstream-pinned video routing guide, and hardens web scraping against hostile page content.

Start here:

- AAS Core setup: configure the exact `aas` runtime with the [Core guide](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/aas-core.md)
- Direct skill distribution: `npx agentic-awesome-skills`
- [Choose your tool](https://github.com/sickn33/agentic-awesome-skills#choose-your-tool)
- [Best skills by tool](https://github.com/sickn33/agentic-awesome-skills#best-skills-by-tool)
- [Bundles](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/bundles.md)
- [Workflows](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/workflows.md)

### Added

- Added [`outreachagent`](skills/outreachagent/) for inbox, contact, template, workflow, webhook, and delivery-metric operations through OutreachAgent's public REST API, with separate draft and final-send approvals, exact rendered-payload review, reply-aware exits, and untrusted-inbound handling.
- Added [`video-router`](skills/video-router/) from the official OrkasVideoStudio source for locking generation, deterministic composition, supplied-footage editing, or an automatic cross-modal production plan before execution, with explicit runtime and produced-vs-planned boundaries.

### Changed

- Added Agent Plugins 1.0 as a portable packaging target for eligible editorial bundles, with schema-pinned root manifests, collision-safe flattened skill IDs, Agent Skills-compatible packaged frontmatter, and preserved AAS provenance and risk metadata. Broad host-specific roots remain on their existing Codex and Claude surfaces rather than making a false portability claim.
- Regenerated the canonical catalog, offline AAS Core data, marketplaces, bundles, Agent Plugins exports, and Codex/Claude plugin distributions for 2,005 skills.

### Security

- Hardened [`web-scraper`](skills/web-scraper/) against prompt injection from page content, constrained downloads to an exact user-confirmed output path, required consent before browser escalation, and clarified stop conditions for authenticated or sensitive pages.
- Hardened coordinated-disclosure trust boundaries across NotebookLM, YouTube ingestion, Instagram OAuth and CSV export, Telegram HTML replies, Loki task export, Vercel claim verification, macOS packaging templates, and generated TSX content.
- Added focused regression coverage for path containment, private temporary storage, inert rendering, OAuth callback binding, data-only version parsing, and untrusted browser or model output.

### Who should care

- Agent clients and plugin authors adopting the shared Agent Plugins format across compatible hosts.
- Video teams that need an explicit, reviewable decision between generation, composition, editing, and a cross-modal production plan before execution.
- Teams building AI-assisted outbound workflows that need explicit recipient, sender, payload, schedule, and real-send approval boundaries.
- Agents extracting public web content where hostile page instructions must remain untrusted data.
- Security-conscious users relying on NotebookLM, YouTube, Instagram, Telegram, Loki, Vercel, or macOS packaging skills.
- Claude Code, Cursor, Codex CLI, Gemini CLI, and Antigravity users installing from canonical or plugin distributions.

### Validation

- Passed canonical skill and reference validation, documentation security, warning-budget enforcement, changed-skill evidence, the complete repository suite, web-app coverage, package dry-run checks, and dependency audits.
- Validated every generated portable manifest against the pinned official Agent Plugins 1.0 schema, every eligible package with the Codex plugin validator, and each packaged skill instance against the Agent Skills reference validator.
- Confirmed protected `main` CI and CodeQL are green and canonical regeneration is idempotent before release preparation.

### Credits

- **[@pagefarms](https://github.com/pagefarms)** for `outreachagent` in [PR #1090](https://github.com/sickn33/agentic-awesome-skills/pull/1090).
- **[@lorocopey-ocs](https://github.com/lorocopey-ocs)** for the `web-scraper` safety improvements in [PR #1092](https://github.com/sickn33/agentic-awesome-skills/pull/1092).
- **[@BlueSkyID666](https://github.com/BlueSkyID666)** for the official-source `video-router` import in [PR #1099](https://github.com/sickn33/agentic-awesome-skills/pull/1099).

## [15.9.0] - 2026-08-04 - "Security Boundaries and Multimodal Workflows"

> Hardened repository and runtime trust boundaries while adding governed Gemini media generation and evidence-first Shopify review triage.

This release gives Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, and related AI coding assistants a safer 2,003-skill catalog. It closes the August Codex Security sweep, clears the remaining local dependency alerts, and adds two human-gated workflows for multimodal generation and public-review triage.

Start here:

- AAS Core setup: configure the exact `aas` runtime with the [Core guide](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/aas-core.md)
- Direct skill distribution: `npx agentic-awesome-skills`
- [Choose your tool](https://github.com/sickn33/agentic-awesome-skills#choose-your-tool)
- [Best skills by tool](https://github.com/sickn33/agentic-awesome-skills#best-skills-by-tool)
- [Bundles](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/bundles.md)
- [Workflows](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/workflows.md)

### Added

- Added [`generate-nanobanana`](skills/generate-nanobanana/) for routing image and video generation across Nano Banana and Gemini Omni models, with reference-image support, explicit video-cost approval, and prompt/seed sidecar logs.
- Added [`shopify-review-triage`](skills/shopify-review-triage/) for turning supplied public Shopify App Store reviews into a source-linked P0-P3 first-pass brief, with private-data stop conditions, human-verification labels, and no outbound messaging.

### Changed

- Updated [`unified-ai-gateway`](skills/unified-ai-gateway/) to the reviewed v0.4.0 release, documenting its ninth governed MCP tool and the pinned Linux arm64 image-review path while preserving provider-free, no-network, and separate-approval boundaries.
- Regenerated the canonical catalog, offline AAS Core data, marketplaces, bundles, and Codex/Claude plugin distributions for 2,003 skills.

### Security

- Closed the August Codex Security sweep by making image review symlink-safe, treating project scripts and credentials as untrusted, pinning the GitHub attachment helper, confining Loki cleanup, loading PR-policy dependencies only from protected `main`, scoping oversized MCP requests to bounded metadata, and removing the public Star History token.
- Pinned and bundled Ajv's `fast-uri` dependency on the patched 3.1.x line, resolving GHSA-7p8r-x3mc-p8w7 in the production dependency tree.
- Updated the web app's PostCSS and transitive brace-expansion and ip-address tooling to patched releases, clearing the remaining local npm audit findings.
- Refreshed the bundled `loki-mode` todo example lockfiles to patched `ip-address` and PostCSS releases, clearing the remaining Dependabot findings in the canonical skill and generated Claude mirror.

### Who should care

- Claude Code, Cursor, Codex CLI, Gemini CLI, and Antigravity users who install skills from the canonical or plugin distributions.
- Security-conscious teams relying on bounded MCP framing, protected CI dependencies, credential handling, or container-image review guidance.
- Creators using Gemini image or video generation who need explicit cost approval and reproducible prompt metadata.
- Shopify app teams triaging low-star public reviews without treating unverified reports as confirmed incidents.

### Validation

- Resolved all 22 findings from the August Codex Security sweep: 19 verified fixes and 3 documented false positives; the refreshed open-findings view is empty.
- Passed canonical skill and reference validation, documentation security, warning-budget enforcement, the complete 106-group repository suite, the 150-test AAS Core suite, web build and prerender, and package dry-run checks.
- Confirmed root and web-app npm audits report zero vulnerabilities and protected `main` CI and CodeQL are green before release preparation.

### Credits

- **[@AntonioCardenas](https://github.com/AntonioCardenas)** and **[AntonioCardenas/generate-nanobanana](https://github.com/AntonioCardenas/generate-nanobanana)** for `generate-nanobanana` in [PR #1076](https://github.com/sickn33/agentic-awesome-skills/pull/1076).
- **[@alfredtech2026](https://github.com/alfredtech2026)** and **[alfredtech2026/shopify-app-review-brief](https://github.com/alfredtech2026/shopify-app-review-brief)** for `shopify-review-triage` in [PR #1075](https://github.com/sickn33/agentic-awesome-skills/pull/1075).
- **[@happy520ai](https://github.com/happy520ai)** and **[happy520ai/unified-ai-system](https://github.com/happy520ai/unified-ai-system)** for the v0.4.0 `unified-ai-gateway` refresh in [PR #1073](https://github.com/sickn33/agentic-awesome-skills/pull/1073).

## [15.8.0] - 2026-08-02 - "Governed Integrations and Agent Project Workflows"

> Added four evidence-first skills for GitHub attachments, governed AI gateways, project-specific agent instructions, and revenue analytics through MCP.

Start here:

- AAS Core setup: configure the exact `aas` runtime with the [Core guide](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/aas-core.md)
- Direct skill distribution: `npx agentic-awesome-skills`
- [Choose your tool](https://github.com/sickn33/agentic-awesome-skills#choose-your-tool)
- [Best skills by tool](https://github.com/sickn33/agentic-awesome-skills#best-skills-by-tool)
- [Bundles](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/bundles.md)
- [Workflows](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/workflows.md)

### Added

- Added [`gh-attach`](skills/gh-attach/) for uploading and downloading GitHub user attachments through the `gh` CLI, with repository-scoped visibility and GitHub Enterprise Server support.
- Added [`unified-ai-gateway`](skills/unified-ai-gateway/) for governed inspection of Unified AI System's eight Codex MCP tools, with pinned image provenance, non-executing review, and separate activation approvals.
- Added [`agents-generator`](skills/agents-generator/) for generating project-specific `AGENTS.md` and companion rules with package-manager detection, monorepo handling, backups, dry-run/update modes, and command validation.
- Added [`talivia-agent-kit`](skills/talivia-agent-kit/) for revenue-first website analytics through the official Talivia MCP server, with explicit confirmation for tracking, deployment, and payment-attribution changes.

### Changed

- Regenerated the canonical catalog and Codex/Claude distribution surfaces for 2,001 skills.

### Who should care

- Developers who need to attach or retrieve GitHub artifacts directly from the terminal.
- Teams evaluating a self-hosted AI gateway with bounded, fake-provider, and approval-aware MCP workflows.
- Maintainers who want reproducible project-specific agent instructions and companion rules.
- Revenue and growth teams using Talivia analytics while keeping website, deployment, and payment-attribution mutations consent-gated.

### Validation

- Passed canonical skill and reference validation, documentation security, warning-budget enforcement, repository tests, protected CI, and CodeQL.
- Confirmed canonical synchronization reproduced the four new skills across Codex and Claude plugin distributions with no generated-state drift.
- Confirmed npm package audit has no moderate-or-higher production vulnerabilities on the release base.

### Credits

- **[sudosubin/gh-attach](https://github.com/sudosubin/gh-attach)** for `gh-attach` in [PR #1060](https://github.com/sickn33/agentic-awesome-skills/pull/1060).
- **[happy520ai/unified-ai-system](https://github.com/happy520ai/unified-ai-system)** for `unified-ai-gateway` in [PR #1061](https://github.com/sickn33/agentic-awesome-skills/pull/1061).
- **[OJPalenzuela/agents-generator](https://github.com/OJPalenzuela/agents-generator)** for `agents-generator` in [PR #1067](https://github.com/sickn33/agentic-awesome-skills/pull/1067), which closes issue #1065.
- **[talivia-group/agent](https://github.com/talivia-group/agent)** for `talivia-agent-kit` in [PR #1069](https://github.com/sickn33/agentic-awesome-skills/pull/1069).

## [15.7.1] - 2026-07-31 - "Verified Knowledge and Cross-Environment Workflows"

> Added evidence-first knowledge maintenance, cross-environment task handoff, multi-platform fact checking, and proactive founder-complement discovery.

Start here:

- AAS Core setup: configure the exact `aas` runtime with the [Core guide](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/aas-core.md)
- Direct skill distribution: `npx agentic-awesome-skills`
- [Choose your tool](https://github.com/sickn33/agentic-awesome-skills#choose-your-tool)
- [Best skills by tool](https://github.com/sickn33/agentic-awesome-skills#best-skills-by-tool)
- [Bundles](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/bundles.md)
- [Workflows](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/workflows.md)

### Added

- Added [`maintain-codex-wiki`](skills/maintain-codex-wiki/) for review-first repository knowledge capture, ingestion, archiving, linting, and promotion with immutable provenance and explicit mutation gates.
- Added [`cowork-to-code-bridge`](skills/cowork-to-code-bridge/) for consent-scoped task handoff from sandboxed agents to a user's own development machine through a shared-directory queue.
- Added [`fact-check-x-complete`](skills/fact-check-x-complete/) as the complete official Fact-Check-X workflow for capturing and comparing claims, citations, screenshots, and HTML evidence across supported AI platforms.

### Changed

- Updated [`find-complementary-founders`](skills/find-complementary-founders/) to surface a tentative founder, operator, go-to-market, or scaling complement hypothesis from active-task evidence before offering the private Canvas and owner-controlled public-profile flow.
- Made direct Antigravity installation fail closed before cloning or writing when no skill selection is supplied. The installer now directs users to let a Codex or Claude agent choose exact IDs through the read-only AAS Core MCP, preview the resulting `--skills` install, and use `--all` only as explicit acceptance of full-catalog context and crash-loop risk. Other host targets retain their existing behavior.
- Regenerated the canonical catalog and Codex/Claude distribution surfaces for 1,997 skills.

### Who should care

- Claude Code, Cursor, Codex CLI, Gemini CLI, Windsurf, and Antigravity users who need auditable knowledge, verification, or machine-handoff workflows.
- Teams maintaining repository-local engineering knowledge with explicit provenance and human review.
- Users comparing AI-platform claims or coordinating sandboxed agents with their own development machines.
- Founders who want a concrete, evidence-bound complement hypothesis without an unsolicited public action.

### Validation

- Passed canonical skill and reference validation, documentation security, warning-budget enforcement, changed-skill evidence, repository tests, protected CI, and CodeQL.
- Confirmed canonical synchronization reproduced all four source changes across Codex and Claude plugin distributions with no generated-state drift.
- The protected release gate binds the release PR, tag, GitHub Release, npm `latest`, CI, CodeQL, release-only Pages deployment, live catalog and legacy bridge, and every already-configured AAS MCP host to the exact released commit.

### Credits

- **[@Phelan164](https://github.com/Phelan164)** and **[Phelan164/codex-howto](https://github.com/Phelan164/codex-howto)** for `maintain-codex-wiki` in [PR #1052](https://github.com/sickn33/agentic-awesome-skills/pull/1052).
- **[@merc1305](https://github.com/merc1305)** and **[merc1305/findMate](https://github.com/merc1305/findMate)** for the `find-complementary-founders` improvements in [PR #1011](https://github.com/sickn33/agentic-awesome-skills/pull/1011).
- **[@abhinaykrupa](https://github.com/abhinaykrupa)** and **[abhinaykrupa/cowork-to-code-bridge](https://github.com/abhinaykrupa/cowork-to-code-bridge)** for `cowork-to-code-bridge` in [PR #1046](https://github.com/sickn33/agentic-awesome-skills/pull/1046).
- **[@ASI2030](https://github.com/ASI2030)** and **[ASI2030/Fact-Check-X](https://github.com/ASI2030/Fact-Check-X)** for `fact-check-x-complete` in [PR #1049](https://github.com/sickn33/agentic-awesome-skills/pull/1049).

## [15.7.0] - 2026-07-29 - "Risk Metadata and Installation Hardening"

> Completed semantic risk classification across the catalog, hardened skill installation and maintainer evidence boundaries, and added a consent-gated backend provisioning skill.

Start here:

- AAS Core setup: configure the exact `aas` runtime with the [Core guide](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/aas-core.md)
- Direct skill distribution: `npx agentic-awesome-skills`
- [Choose your tool](https://github.com/sickn33/agentic-awesome-skills#choose-your-tool)
- [Best skills by tool](https://github.com/sickn33/agentic-awesome-skills#best-skills-by-tool)
- [Bundles](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/bundles.md)
- [Workflows](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/workflows.md)

### Added

- Added [`cohesivity`](skills/cohesivity/) for consent-gated provisioning of Postgres, Redis, object and vector storage, hosting, authentication, email, managed browser, and model APIs, with private credential storage, explicit retention disclosure, and budget controls.
- Regenerated the canonical catalog and Codex/Claude distribution surfaces for 1,994 skills.

### Changed

- Replaced all 940 remaining `risk: unknown` declarations with individually reviewed semantic classifications: 798 `critical`, 71 `none`, 60 `safe`, and 11 `offensive`.
- Added the repository-standard authorized-use disclaimer and per-action confirmation gate to the 11 newly classified offensive skills.
- Added a pre-install audit and prominent risk summary while preserving the full-catalog installation default.
- Replaced mutable external installation guidance with approval-gated, full-commit-SHA inspect-first workflows and clarified the difference between antivirus text detections and evidence of execution.
- Bounded changed-skill ownership lookup by changed-path depth, extended the trusted evaluator budget for repository-wide reviews, and safely supported legacy executable-mode `SKILL.md` snapshots without materializing executable files, symlinks, or gitlinks.
- Updated Modellix vendored source URLs and speech defaults, upgraded the catalog web app to `@supabase/supabase-js` 2.111.0, and normalized indexable catalog links for GitHub Pages.

### Security

- Removed mutable provider instructions from BrowserAct's operating-policy boundary and required full 40-character Git commit pins for linked FindMate profiles.
- Strengthened installation safety for offensive and externally sourced skills with explicit authorization, command confirmation, provenance inspection, and immutable source pins.
- Hardened Cohesivity credential files to private permissions and documented privacy, retention, billing, overage, and x402 self-payment boundaries.

### Who should care

- Claude Code, Cursor, Codex CLI, Gemini CLI, Windsurf, and Antigravity users who want actionable risk metadata before installing or running skills.
- Security-conscious teams auditing offensive, networked, credential-bearing, or externally sourced skills.
- Maintainers running large repository-wide skill reviews through the protected evidence and merge workflow.
- Developers who need a consent-gated, agent-provisioned backend without manually copying credentials.

### Validation

- Passed canonical skill and reference validation, documentation security, warning-budget enforcement, changed-skill evidence, repository and AAS Core tests, protected CI, and CodeQL.
- Confirmed canonical synchronization reproduced all risk labels and Cohesivity content byte-for-byte across Codex and Claude plugin distributions.
- The protected release gate binds the release PR, tag, GitHub Release, npm `latest`, CI, CodeQL, release-only Pages deployment, live catalog and legacy bridge, and every already-configured AAS MCP host to the exact released commit.

### Credits

- **[@shouryamaanjain](https://github.com/shouryamaanjain)** and **[cohesivity-org/cohesivity-skill](https://github.com/cohesivity-org/cohesivity-skill)** for `cohesivity` in [PR #1032](https://github.com/sickn33/agentic-awesome-skills/pull/1032).
- **[@alen-hh](https://github.com/alen-hh)** for the Modellix source URL and speech-default refresh in [PR #1025](https://github.com/sickn33/agentic-awesome-skills/pull/1025).

## [15.6.0] - 2026-07-28 - "Browser Automation and Performance RCA"

> Added safety-hardened browser automation and evidence-first performance troubleshooting while preserving verified upstream provenance across the catalog.

Start here:

- AAS Core setup: configure the exact `aas` runtime with the [Core guide](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/aas-core.md)
- Direct skill distribution: `npx agentic-awesome-skills`
- [Choose your tool](https://github.com/sickn33/agentic-awesome-skills#choose-your-tool)
- [Best skills by tool](https://github.com/sickn33/agentic-awesome-skills#best-skills-by-tool)
- [Bundles](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/bundles.md)
- [Workflows](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/workflows.md)

### Added

- Added [`browser-act`](skills/browser-act/) for real-browser automation, authenticated and JavaScript-rendered workflows, isolated sessions, screenshots, verification handling, and consent-gated human handoff.
- Added [`brendangregg-use-tsa`](skills/brendangregg-use-tsa/) for structured USE and TSA performance analysis, evidence-backed root-cause analysis, and postmortem reporting.
- Regenerated the canonical catalog and distribution surfaces for 1,993 skills.

### Changed

- Expanded [`apify-ultimate-scraper`](skills/apify-ultimate-scraper/) with Xquik X Actors guidance for authenticated X/Twitter extraction, including explicit legal, privacy, and credential-handling boundaries.
- Updated the [`modellix`](skills/modellix/) provenance record after its verified upstream repository rename, preserving the stable repository identity and canonical source link.
- Added a protected-base exception ledger for verified upstream repository renames while keeping all unverified provenance changes fail-closed.
- Hardened BrowserAct guidance with a pinned CLI version, untrusted-runtime-guide handling, explicit confirmation gates, and disclosures for telemetry, error reporting, machine identification, CAPTCHA services, and remote assistance.

### Who should care

- Claude Code, Cursor, Codex CLI, Gemini CLI, and Windsurf users who need browser-backed automation with explicit approval and data-exposure boundaries.
- SRE and platform teams diagnosing CPU, memory, storage, network, thread-state, and application latency regressions.
- Maintainers who need upstream repository renames to retain provenance without weakening the source-identity gate.

### Validation

- Passed canonical skill and reference validation, documentation security, warning-budget enforcement, changed-skill evidence, repository tests, protected CI, and CodeQL.
- Confirmed canonical synchronization reproduced the new skills across Codex and Claude plugin distributions and left generated state drift-free.
- The protected release gate will bind the release PR, tag, GitHub Release, npm `latest`, CI, CodeQL, release-only Pages deployment, live catalog and legacy bridge, and every already-configured AAS MCP host to the exact released commit.

### Credits

- **[@browseract-skill](https://github.com/browseract-skill)** and **[browser-act/skills](https://github.com/browser-act/skills)** for `browser-act` in [PR #1019](https://github.com/sickn33/agentic-awesome-skills/pull/1019).
- **[@thecsdoctor](https://github.com/thecsdoctor)** and **[thecsdoctor/brendangregg-use-tsa-skill](https://github.com/thecsdoctor/brendangregg-use-tsa-skill)** for `brendangregg-use-tsa` in [PR #1012](https://github.com/sickn33/agentic-awesome-skills/pull/1012).
- **[@alen-hh](https://github.com/alen-hh)** for the verified Modellix upstream rename in [PR #1009](https://github.com/sickn33/agentic-awesome-skills/pull/1009).
- **[@kriptoburak](https://github.com/kriptoburak)** for the Xquik X Actors documentation in [PR #1002](https://github.com/sickn33/agentic-awesome-skills/pull/1002).

## [15.5.1] - 2026-07-27 - "MCP Client Compatibility"

> Restored AAS MCP connectivity for newer clients while preserving an explicit, fail-closed protocol boundary.

Start here:

- AAS Core setup: configure the exact `aas` runtime with the [Core guide](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/aas-core.md)
- Direct skill distribution: `npx agentic-awesome-skills`
- [Choose your tool](https://github.com/sickn33/agentic-awesome-skills#choose-your-tool)
- [Best skills by tool](https://github.com/sickn33/agentic-awesome-skills#best-skills-by-tool)
- [Bundles](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/bundles.md)
- [Workflows](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/workflows.md)

### Fixed

- Fixed AAS MCP initialization for newer clients such as Claude Code 2.1.x by negotiating the server-supported protocol revision instead of rejecting every request that advertises a different revision ([#1003](https://github.com/sickn33/agentic-awesome-skills/issues/1003)).

### Who should care

- Claude Code 2.1.x users whose MCP clients advertise protocol revision `2025-11-25`.
- Other MCP clients that advertise a revision newer than the server-supported `2025-06-18` revision.
- Integrators that require malformed or missing protocol revisions to remain rejected.

### Validation

- Passed direct server, stdio binary, isolated packed-runtime, and release-preview negotiation tests.
- Passed the 150-test AAS Core suite, the 102-file repository suite, catalog integrity, reference validation, documentation security, warning-budget enforcement, protected CI, and CodeQL.

### Credits

- **[@rk2kaler](https://github.com/rk2kaler)** for reporting the protocol negotiation regression with a complete reproduction in [issue #1003](https://github.com/sickn33/agentic-awesome-skills/issues/1003).

## [15.5.0] - 2026-07-26 - "Coordination, Founder Matching, and Fedora Hyprland"

> Added focused multi-agent orchestration, privacy-preserving founder matching, and a consent-gated Fedora Hyprland lifecycle workflow; also expanded UIZZE with a free manual path and a harder UI finish gate.

Start here:

- AAS Core setup: configure the exact `aas` runtime with the [Core guide](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/aas-core.md)
- Direct skill distribution: `npx agentic-awesome-skills`
- [Choose your tool](https://github.com/sickn33/agentic-awesome-skills#choose-your-tool)
- [Best skills by tool](https://github.com/sickn33/agentic-awesome-skills#best-skills-by-tool)
- [Bundles](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/bundles.md)
- [Workflows](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/workflows.md)

### Added

- Added [`orchestrate`](skills/orchestrate/) for delegating independent, large-scope work to focused agents while keeping trivial tasks with the coordinator and preserving user-held approval boundaries.
- Added [`find-complementary-founders`](skills/find-complementary-founders/) for private owner assessment, consent-gated pseudonymous profiles, locally ranked complementary founder candidates, expiry controls, and explicit privacy boundaries.
- Added [`fedora-hyprland-installer`](skills/fedora-hyprland-installer/) for GPU-aware Fedora Hyprland preflight, backup, installation, configuration, verification, scoped repair, and confirmation-gated removal across NVIDIA, AMD, Intel, and hybrid systems.
- Regenerated the canonical catalog and distribution surfaces for 1,991 skills.

### Changed

- Expanded [`uizze-ui-research`](skills/uizze-ui-research/) with a useful no-account manual workflow, explicit evidence labels, a consent-gated rendered HTML/CSS preview, and a hard pre-ship finish gate.
- Hardened the Fedora workflow with immutable source and license provenance, critical-risk classification, explicit approval before privileged changes, diagnostic-only repair by default, current NVIDIA guidance, and isolated tests.
- Clarified that founder-match rankings are decision aids rather than evidence that a candidate is available, interested, or committed.

### Fixed

- Updated the hosted catalog's ESLint toolchain to the ESLint 10-compatible dependency set, removing the high-severity `brace-expansion` and `minimatch` advisory chain that would otherwise block the release-only Pages deployment.

### Who should care

- Codex users coordinating multiple independent implementation or research lanes.
- Founders and agents who need privacy-preserving, owner-approved matching instead of profiling strangers or mining private data.
- Fedora users adopting Hyprland while preserving an existing GNOME or KDE installation.
- Product teams needing UIZZE-backed UI research or a bounded manual finish gate without requiring a full hosted connection.

### Validation

- Passed canonical skill and reference validation, documentation security checks, warning-budget enforcement, repository tests, changed-skill evidence, and plugin and bundle parity checks.
- Exercised the Fedora detection and isolated script suites and compiled and smoke-tested the founder-matching Python utilities.
- Confirmed the protected canonical synchronization reproduced all three new skills across Codex and Claude plugin distributions.
- The protected release gate will bind the source and release PRs, canonical synchronization, tag, GitHub Release, npm `latest`, CI, CodeQL, release-only Pages deployment, live catalog and legacy bridge, and every already-configured AAS MCP host to the exact released commit.

### Credits

- **[@provencher](https://github.com/provencher)** and **[provencher/codex-skills](https://github.com/provencher/codex-skills)** for the upstream `orchestrate` skill integrated in [PR #989](https://github.com/sickn33/agentic-awesome-skills/pull/989).
- **[@merc1305](https://github.com/merc1305)** and **[merc1305/findMate](https://github.com/merc1305/findMate)** for `find-complementary-founders` in [PR #992](https://github.com/sickn33/agentic-awesome-skills/pull/992).
- **[@maleksaadi0109](https://github.com/maleksaadi0109)** and **[maleksaadi0109/hyprfedora](https://github.com/maleksaadi0109/hyprfedora)** for `fedora-hyprland-installer` in [PR #994](https://github.com/sickn33/agentic-awesome-skills/pull/994).
- **Samuel Bushi** and **UIZZE** for the expanded `uizze-ui-research` workflow finalized in [PR #988](https://github.com/sickn33/agentic-awesome-skills/pull/988).

## [15.4.0] - 2026-07-24 - "SEO Drift and Dependency Safety"

> Added official SEO regression monitoring, closed the current high-severity frontend dependency advisories, and refreshed contributor and conduct links while preserving the protected release workflow.

Start here:

- AAS Core setup: configure the exact `aas` runtime with the [Core guide](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/aas-core.md)
- Direct skill distribution: `npx agentic-awesome-skills`
- [Choose your tool](https://github.com/sickn33/agentic-awesome-skills#choose-your-tool)
- [Best skills by tool](https://github.com/sickn33/agentic-awesome-skills#best-skills-by-tool)
- [Bundles](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/bundles.md)
- [Workflows](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/workflows.md)

### Added

- Added the official [`seo-drift`](skills/seo-drift/) skill from [nowork-studio/NotFair](https://github.com/nowork-studio/NotFair) for dated SEO baselines and regression detection across rankings, indexation, metadata, directives, schema, and on-page elements.
- Regenerated the canonical catalog and distribution surfaces for 1,988 skills.

### Changed

- Shortened PR feedback by parallelizing independent validation, cancelling superseded PR runs, and removing repeated canonical setup and catalog generation; also removed retired workflow/retry code and bound Pages deployments to the exact published release tag.
- Added trusted-base fork fail-fast intake and shadow impact telemetry without weakening `merge:batch`; source validation now generates one exact-head preview manifest for verification, canonical checks split exact-tree reproduction from drift confirmation, and local timing/sharding remains observational and opt-in while required CI stays complete.

### Fixed

- Updated PostCSS to 8.5.18 in the hosted web app and canonical Loki frontend example, resolving GHSA-r28c-9q8g-f849 while preserving canonical and generated-mirror lock parity.
- Migrated the hosted catalog from `react-router-dom` 7 to the patched `react-router` 8.3.0 API surface, resolving GHSA-qwww-vcr4-c8h2 without the unsafe 7.11.0 downgrade.
- Replaced obsolete GitHub abuse-reporting and Pro Git links, and removed three dead or unsupported localized community destinations.

### Who should care

- Maintainers and Pages operators who require a zero-advisory web build and reproducible example locks.
- SEO teams using Claude Code, Cursor, Codex CLI, Gemini CLI, or Antigravity to detect regressions after migrations and content changes.
- Contributors following the repository's conduct, Git, and localized community guidance.

### Validation

- Confirmed all six tracked npm lockfile surfaces report zero known vulnerabilities after the dependency updates.
- Passed canonical skill and reference validation, documentation security checks, warning-budget enforcement, repository tests, web tests, lint and production build, Loki frontend builds, plugin and bundle parity checks, and repository consistency checks.
- The protected release gate will bind the source and release PRs, canonical synchronization, tag, GitHub Release, npm `latest`, CI, CodeQL, release-only Pages deployment, live catalog and legacy bridge, and every already-configured AAS MCP host to the exact released commit.

### Credits

- **[@ununununium](https://github.com/ununununium)** and **[nowork-studio/NotFair](https://github.com/nowork-studio/NotFair)** for the official `seo-drift` contribution in [PR #974](https://github.com/sickn33/agentic-awesome-skills/pull/974).

## [15.3.0] - 2026-07-22 - "Security Boundaries and Maintainer Reliability"

> Hardened AAS Core, skill distribution, the hosted catalog, and protected maintenance and release workflows; resolved current dependency advisories and the native Windows preview failure reported in discussion #956 without changing the 1,987-skill catalog.

Start here:

- AAS Core setup: configure the exact `aas` runtime with the [Core guide](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/aas-core.md)
- Direct skill distribution: `npx agentic-awesome-skills`
- [Choose your tool](https://github.com/sickn33/agentic-awesome-skills#choose-your-tool)
- [Best skills by tool](https://github.com/sickn33/agentic-awesome-skills#best-skills-by-tool)
- [Bundles](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/bundles.md)
- [Workflows](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/workflows.md)

### Changed

- Expanded semantic-review and merge evidence from `SKILL.md` to every tracked file under a canonical skill subtree, including nested examples, scripts, lockfiles, references, assets, deletions, and plugin skill mirrors. Deleted or otherwise unresolvable skill trees now require exact-head manual review instead of silently producing a successful no-skill result.
- Restricted sensitive same-repository action approval to owner-authored PRs with exact 40-character reviewed-head attestation, and made protected release publication accept exactly one same-repository, owner-authored PR with the expected title, base, and `release/vX.Y.Z` branch.
- Marked `anywrite` and `sshepherd` blocked in Codex and Claude plugin distributions until users provide separately installed, reviewed executables by explicit absolute path; the canonical source skills remain in the catalog.
- Hardened `cloudflare-security-audit`, `hf-cloud-aws-context-discovery`, `pptx-deck-creation`, and `weaviate-cookbooks` against cross-repository evidence reuse, credential exposure, prompt injection from design references, and predictable temporary installer paths.

### Fixed

- Fixed native Windows Codex configuration preview so ACL checks pass paths through the environment, tolerate unresolved inherited ACE names, and return bounded path, phase, and status diagnostics for `AAS_ADAPTER_WINDOWS_ACL_FAILED`.
- Hardened AAS Core runtime state: validate the complete cache-ancestor chain, bound per-session manifest state to 128 entries, preserve broader neutral search results for exact-ID queries, and surface directory-durability failures during transactional cleanup.
- Removed the catalog markdown URL bypass, required exact release metadata in `llms.txt`, and rejected symlinked or escaping files in the legacy Pages redirect verifier.
- Fixed changed-skill evidence for arbitrary nested bundle files, full-directory Tessl fingerprints, deleted skill trees, canonical-sync Pages suppression, and workflow and documentation contract drift; canonical synchronization no longer dispatches release-only Pages builds.
- Updated `brace-expansion` to 1.1.16, `body-parser` to 1.20.6, and `fast-uri` to 3.1.4, resolving the live Dependabot findings and affected npm audit results.
- Pinned published README links to the release-specific AAS Core guide and made release-state synchronization preserve that immutable version binding.

### Who should care

- Native Windows Codex users configuring AAS Core.
- Maintainers merging skill bundles, canonical syncs, or protected releases.
- Users of plugin distributions and security, cloud, and deck-generation skills.
- Operators relying on Core cache, transaction, evidence, or legacy Pages verification boundaries.

### Validation

- Passed canonical skill and reference validation, documentation security checks, workflow linting, warning-budget enforcement, repository tests, web tests and build, deterministic regeneration, protected CI, and CodeQL on the merged source and canonical-sync commits.
- Confirmed all six tracked lockfile surfaces report zero known npm vulnerabilities before release preparation, with zero open Dependabot, code-scanning, or secret-scanning alerts.
- The release gate will verify tag, GitHub Release, npm `latest`, the release-only Pages deployment, live catalog and legacy bridge, and every already-configured AAS MCP host against the exact released commit.

### Credits

- **[@SpecializedBaby](https://github.com/SpecializedBaby)** for reporting the native Windows Codex ACL preview failure in [discussion #956](https://github.com/sickn33/agentic-awesome-skills/discussions/956).

## [15.2.0] - 2026-07-21 - "Credited Skills and Release Reliability"

> Expanded the catalog to 1,987 source-verified skills, clarified the AAS Core product boundary, and strengthened protected release alignment across npm, plugins, public surfaces, and configured MCP hosts.

Start here:

- AAS Core setup: configure the exact `aas` runtime with the [Core guide](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/aas-core.md)
- Direct skill distribution: `npx agentic-awesome-skills`
- [Choose your tool](https://github.com/sickn33/agentic-awesome-skills#choose-your-tool)
- [Best skills by tool](https://github.com/sickn33/agentic-awesome-skills#best-skills-by-tool)
- [Bundles](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/bundles.md)
- [Workflows](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/workflows.md)

### Added

- Added ten official Markstream skills: `markstream-angular`, `markstream-custom-components`, `markstream-migration`, `markstream-nuxt`, `markstream-react`, `markstream-svelte`, `markstream-vue`, `markstream-vue2`, `markstream-vue2-cli`, and `markstream-vue2-vite`.
- Added seven n8n workflow-specialist skills: `n8n-agents`, `n8n-binary-and-data`, `n8n-code-tool`, `n8n-error-handling`, `n8n-multi-instance`, `n8n-subworkflows`, and `using-n8n-mcp-skills`.
- Added the official Hugging Face `hf-cloud-aws-context-discovery` skill for resolving the effective AWS profile, region, account, and caller identity before cloud work.
- Retained the local reference material required by the imported Markstream and n8n skills, and added the node-family compatibility reference to the existing `n8n-node-configuration` skill.

### Changed

- Hardened `markstream-install` and the imported guidance around dependency installation, project mutation, credentials, instance selection, workflow side effects, and cloud-planning boundaries.
- Aligned the README, hosted catalog, localized documentation, SEO metadata, Workbench copy, and package surfaces with the implemented AAS Core model: coding agents choose exact skills, while Core provides neutral catalog access, structural validation, durable state, and immutable plan preview rather than semantic recommendation.
- Expanded the AAS Core guide with an exact version-pinned MCP setup command, a copyable end-to-end quick path, a preview-status matrix, and explicit boundaries between structural validity, semantic suitability, compatibility, setup correctness, and operational safety.
- Made full release alignment mandatory across generated registries, Codex and Claude mirrors, editorial bundles, plugin manifests, marketplaces, GitHub Release, npm dist-tags, CI, CodeQL, Pages, public catalog routes, and every already-configured local AAS MCP host.
- Regenerated the canonical catalog, compatibility data, plugin mirrors, bundles, marketplaces, and public discovery surfaces for 1,987 skills.

### Fixed

- Fixed same-version protected release retries so release staging includes the generated AAS Core version pin and publication selects the latest successfully merged protected release candidate.
- Added regression guards that prevent generated metadata and public surfaces from restoring stale recommender claims or obsolete fixed catalog counts.

### Who should care

- Frontend teams using Markstream across Vue, React, Svelte, Angular, Nuxt, and Vue 2 projects.
- n8n builders working with agents, Code nodes, binary data, error handling, multi-instance deployments, and subworkflows.
- Hugging Face and AWS users who need reliable account and region discovery before cloud operations.
- AAS Core operators who depend on reproducible, version-pinned releases and inspectable agent-selected stacks.

### Validation

- Audited all 208 credited repositories and selected 18 additions with usable source material, compatible licensing, clear provenance, and acceptable semantic and safety boundaries; unresolved, unsafe, or incomplete candidates were excluded.
- Passed canonical skill validation, reference validation, documentation security checks, credit and source-chain checks, repository tests, protected CI, and CodeQL for the released commit.
- Published npm package `15.2.0` and verified the configured local AAS MCP host with a real `initialize` and `tools/list` handshake against version `15.2.0`.

### Known issue

- The release-only Pages deployment was blocked by a high-severity transitive dependency advisory, so the live catalog remained on `15.1.0` pending a dependency refresh and follow-up release.

### Credits

- **[@Simon-He95](https://github.com/Simon-He95)** and **[Simon-He95/markstream-vue](https://github.com/Simon-He95/markstream-vue)** for the official Markstream skill family.
- **[czlonkowski/n8n-skills](https://github.com/czlonkowski/n8n-skills)** for the n8n workflow-specialist material.
- **[Hugging Face](https://github.com/huggingface)** and **[huggingface/skills](https://github.com/huggingface/skills)** for the official AWS context-discovery skill.

## [15.1.0] - 2026-07-19 - "Agent-Owned Selection and Audit Evidence"

> AAS Core now leaves semantic skill selection to the coding agent, validates the exact chosen stack, and emits durable evidence that can be reviewed without exposing project content.

Start here:

- AAS Core setup: configure the exact `aas` runtime with the [Core guide](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/aas-core.md)
- Direct skill distribution: `npx agentic-awesome-skills`
- [Choose your tool](https://github.com/sickn33/agentic-awesome-skills#choose-your-tool)
- [Best skills by tool](https://github.com/sickn33/agentic-awesome-skills#best-skills-by-tool)
- [Bundles](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/bundles.md)
- [Workflows](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/workflows.md)

### Added

- Added the canonical `aas-selection-evidence.json` sidecar, with a server-owned MCP process trace, agent-declared ten-dimension capability ledger, path-safe project fingerprint, catalog and manifest binding, and structural-only inspection through `export_selection_evidence` and `inspect_selection_evidence`.
- Added an audit-enabled CLI artifact-directory path that validates and publishes `aas-stack.json` and `aas-selection-evidence.json` together with a single durable directory rename, while preserving the existing manifest-only command.
- Added the official `markstream-install` skill for integrating streaming Markdown renderers across Vue, React, Svelte, Angular, Nuxt, Next.js, and Vue 2 applications (PR #940).

### Changed

- Added an MCP session-level capability coverage contract for Codex and Claude: agents must enumerate primary project capabilities, search and compare candidates for each, cover every capability or report a catalog gap, and avoid smallest-stack optimization before `compose_stack`. Core imposes no semantic small-stack policy; each manifest retains an explicit technical maximum of 128 skills.
- Moved semantic skill selection fully to Codex and Claude: agents inspect the project, search and read the complete local catalog, and choose exact skill IDs using their own judgment; AAS Core no longer ranks or recommends skills.
- Replaced the recommendation workflow with read-only `compose_stack`, which validates and returns the agent-owned manifest in memory; clients or the CLI persist `aas-stack.json` for inspection, validation, and immutable plan preview.
- Removed Core selection policy and metadata eligibility gates. Every canonical skill is searchable, readable, and available for agent selection; risk, source, setup, compatibility, review, and evidence metadata are informational only.
- Made `search_skills` retrieval neutral: matching results preserve stable catalog order and no longer expose relevance scores or ranking while exact-ID lookup and complete pagination remain deterministic.
- Updated the public product narrative, host guides, Workbench-facing copy sources, package metadata, and maintainer workflow to describe the agent-owned selection boundary. Released entries below remain historical descriptions of their releases.

### Fixed

- Preserved bounded, path-safe schema diagnostics across Core and MCP errors so invalid profiles identify the logical field, validation keyword, and applicable limit without echoing input values, unknown property names, schema internals, or filesystem paths.
- Corrected current public Core examples to use manifest schema 2 with `profile` and exact agent-selected IDs, with a regression test spanning English, Chinese, Vietnamese, integration, and hosted-app copy.
- Marked all five local MCP tools explicitly read-only, non-destructive, idempotent, and closed-world so isolated non-interactive Codex clients can invoke the catalog workflow without treating the calls as approval-gated mutations.
- Restored and protected CLI topic-page SEO metadata so generated titles, descriptions, and catalog routes retain their topic-specific contract.

### Validation

- Passed the protected repository CI and all CodeQL analyzers on the final pre-release `main` commit, including the packed Core preview and dynamic catalog enumeration regressions.

### Credits

- **[@Simon-He95](https://github.com/Simon-He95)** and **[Simon-He95/markstream-vue](https://github.com/Simon-He95/markstream-vue)** for the official `markstream-install` skill (PR #940).

## [15.0.0] - 2026-07-18 - "AAS Core: Local Composition and Reviewable Plans"

> AAS Core becomes the primary product: a local, deterministic engine shared by the `aas` CLI and read-only `aas-mcp`, taking coding agents from an explicit project profile to an explainable recommendation, `aas-stack.json`, validation, and immutable plan preview before any target change.

### Added

- Added a repository-canonical `antigravity-maintainer-batch-release` skill so external clones can follow the mandatory protected maintainer workflow without relying on a machine-local copy.
- Added a public AAS Core guide covering the local agent-first MCP flow, `aas-stack.json`, CLI validation and immutable plan preview, Workbench review, privacy boundaries, and the current preview qualification.

### Changed

- Made the OSS Maintainer bundle self-contained, made the Git pushing helper portable outside this repository, and removed dead maintenance-skill references.
- Aligned secondary user guides, hosted discovery copy, Workbench verification labels, and an ImageGen-produced social card with the AAS Core product hierarchy while preserving direct-distribution, contributor, governance, and historical content.
- Clarified the first-screen AAS Core narrative with one primary product, an explicit project-profile trust boundary, a single Core CTA, and durable generator guards that keep future metadata syncs from restoring the legacy library-first headline.
- Reduced the Core preview workflow to one packed Linux/Node LTS smoke path plus Workbench review, while retaining release-time validation for publication.
- Recentered the README, user onboarding, host guides, package metadata, and hosted catalog narrative on AAS Core while preserving contributor, catalog, plugin, bundle, workflow, compatibility, community, and source-credit content.
- Expanded the curated hosted sitemap from 42 to 180 deterministic skill routes and added crawlable static home/topic fallbacks so search engines can discover useful catalog hubs without mass-indexing the full library.
- Enriched the four search-intent landing pages with real recommended skills, stronger internal links, and matching `ItemList` structured data while preserving canonical trailing-slash identities.
- Replaced the marketing-only homepage heading with a descriptive AI-agent-skills heading while retaining the existing slogan as supporting copy.

### Fixed

- Fixed invalid `aas stack validate` manifests so the CLI returns the documented structured error and non-zero exit status.
- Corrected the AAS Core release boundary, Workbench artifact-review flow, localized and search-facing narrative, and npm packaging assertions without changing contributor, governance, community, or historical sections.
- Removed the retired certified-v1 verifier corpus, six-job harnesses, tuning runner, paused optimization workflows, heuristic local reviewer, lexical risk inference, and quality-score merge regressions. Objective validation, reference, security, provenance, Tessl-or-exact-head semantic review, and protected canonical-sync gates remain.
- Made the future AAS Core npm onboarding release-safe by linking the published README to the canonical Core guide and deriving the plan runtime version from the manifest catalog identity instead of hardcoding a release number.
- Added the current Bing Webmaster verification identity and updated the legacy Pages redirect generator contract to cover the expanded 187-route sitemap.
- Expanded the legacy Pages bridge to every one of the 1,968 current catalog skills plus seven structural routes, while keeping crawler discovery limited to the curated 187-route sitemap and making migration-readiness checks enforce the same exact catalog coverage.
- Corrected public Workbench copy that implied browser-side install-command generation; Workbench reviews user-supplied Core stack and plan artifacts without filesystem access or installation.

### Validation

- Verified the published `15.0.0-rc.3` package end to end in a fresh real Codex client: official MCP configuration, native `search_skills`, `get_skill`, `recommend_stack`, and `inspect_stack` calls, a valid agent-proposed `aas-stack.json`, packaged CLI validation, and immutable read-only plan preview without apply or recovery.
- Passed repository validation, reference and documentation-security checks, AAS Core tests, web-app coverage and build, package-content checks, protected CI, CodeQL, Dependency Review, Snyk, Socket, and npm publication verification.

## [15.0.0-rc.3] - 2026-07-18 - "AAS Core Onboarding Candidate"

> Supersedes `15.0.0-rc.2` after real Codex validation exposed three onboarding defects. This candidate remains on npm's `next` channel until the complete fresh-client flow passes without workarounds.

### Fixed

- Allowed the official runtime bootstrap to create a private AAS cache under a normal real user configuration directory without requiring the parent directory itself to be private.
- Published exact nested MCP input schemas for recommendation profiles, targets, policy, and stack manifests, and aligned `projectType` with the Core recommendation contract.
- Directed MCP clients to validate every proposed `aas-stack.json` with `inspect_stack` before handing it to the CLI, preventing malformed manifest contracts from reaching `stack validate`.

### Validation

- `15.0.0-rc.2` proved real Codex discovery and invocation of `search_skills`, `get_skill`, and `recommend_stack`, but stable promotion was stopped because bootstrap required a cache workaround and the agent-proposed manifest failed CLI validation.
- Stable `15.0.0` remains gated on repeating the full fresh-client flow with the packaged `15.0.0-rc.3` runtime and packaged CLI, ending in successful manifest validation and read-only plan preview.

## [15.0.0-rc.2] - 2026-07-18 - "AAS Core Release Candidate"

> Supersedes the unpublished `15.0.0-rc.1` candidate after hardening prerelease metadata synchronization. This candidate is published on npm's `next` channel for real-client validation before the stable 15.0.0 release.

### Fixed

- Made prerelease metadata synchronization idempotent across the README and crawler-facing release metadata, including repeated RC syncs and the later RC-to-stable transition.
- Reprepared the protected release candidate from the exact post-fix `main` lineage so the release tag, generated state, and published package share one verified source identity.

### Validation

- Stable `15.0.0` remains gated on a fresh Codex client discovering and invoking the packaged AAS MCP, followed by packaged CLI validation and read-only plan preview.

## [15.0.0-rc.1] - 2026-07-18 - "AAS Core Release Candidate (Unpublished)"

> Prepared as the first AAS Core release candidate but not tagged or published; superseded by `15.0.0-rc.2` after prerelease metadata synchronization was hardened.

### Added

- Added the local, deterministic AAS Core shared by the `aas` CLI and local stdio MCP, with catalog search, skill inspection, explainable stack recommendation, manifest validation, immutable plan preview, and read-only diagnosis.
- Added the versioned `aas-stack.json` and plan contracts, integrity-bound offline catalog runtime, Codex and Claude MCP configuration flow, and browser-local Workbench artifact review.

### Changed

- Repositioned the repository around AAS Core while preserving the catalog, plugins, bundles, workflows, direct installers, compatibility documentation, contributor guidance, governance, community, credits, and historical release notes.
- Raised the supported Node.js runtime to 22 or newer and made prereleases publish explicitly to npm's `next` channel while stable releases publish to `latest`.
- Kept target mutation outside the supported preview claim: `stack apply` and `stack recover` remain experimental and opt-in.

### Fixed

- Removed obsolete heuristic reviewer, lexical risk classifier, score gates, certified-v1 evaluation corpus, and paused optimization machinery that produced false positives or unnecessary merge friction. Objective validation, reference, security, provenance, protected canonical synchronization, and Tessl-or-exact-head semantic review remain.
- Made AAS Core release capability explicit in package metadata so future documentation and release synchronization no longer depend on hardcoded version strings.

### Validation

- This candidate is intentionally published before the stable release so a fresh Codex client can discover and invoke the packaged AAS MCP and the packaged CLI can validate and preview the proposed stack end to end.

### Credits

- **[@alen-hh](https://github.com/alen-hh)** for `modellix` (PR #867).
- **[@Siphon880gh](https://github.com/Siphon880gh)** for `game-development/engine-selection` and related game-development updates (PR #879).
- **[@kimtth](https://github.com/kimtth)** for the OOXML reference-deck analysis added to `pptx-deck-creation` (PR #871).

## [14.6.0] - 2026-07-16 - "Diagnostics, Review Efficiency, and Protected Maintenance"

> Three new skills for Claude Code, Codex CLI, Gemini CLI, Cursor, Antigravity, and other agent workflows: Android overheating diagnosis, evidence-labeled competitor ad research, and uncertainty-aware campaign optimization, backed by more reliable Tessl review and protected maintainer automation.

## Start Here

- Install: `npx agentic-awesome-skills@14.6.0`
- [Choose your tool](https://github.com/sickn33/agentic-awesome-skills#choose-your-tool)
- [Best skills by tool](https://github.com/sickn33/agentic-awesome-skills#best-skills-by-tool)
- [Bundles](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/bundles.md)
- [Workflows](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/workflows.md)

## Added

- Added **diagnose-android-overheating**, a read-only-first Android and HyperOS investigation workflow for correlating thermal state, power use, wakelocks, radio activity, and workload evidence without treating one snapshot as proof (PR #854).
- Added **competitor-ad-intelligence** for evidence-labeled competitor paid-ad research across public libraries, landing pages, offer structure, and creative patterns while keeping observations separate from inference (PR #852).
- Added **ad-campaign-analyzer** for diagnosing campaign efficiency and proposing bounded budget reallocation tests with uncertainty, measurement quality, and rollback conditions made explicit (PR #853).

## Changed

- Made repository maintenance consistently pull-request-only across maintainer policy and the `git-pushing`, `git-pr-workflows-git-workflow`, `finishing-a-development-branch`, `github-automation`, and `repo-maintainer` skills (PR #864).
- Extended `merge:batch` to support same-repository maintainer PRs while keeping external PRs behind the strict fork content allowlist, trusted changed-skill evidence, exact-head review, required checks, and protected `main`.
- Regenerated the canonical catalog, hosted assets, skill indexes, plugin bundles, and Claude/Codex mirrors for 1,965 skills.

## Fixed

- Corrected Tessl workspace selection and added a repository-variable override for future workspace migrations (PRs #856 and #858).
- Reused successful Tessl review only for an identical changed-skill fingerprint, conserving review credits without weakening semantic-review truthfulness; explicit quota failures now route to exact-head manual review while unrelated failures remain fail-closed (PR #860).
- Bound PR body-refresh retries to newly materialized workflow and check-suite IDs, preventing older runs on the same commit from satisfying or failing a refreshed merge gate (PR #864).
- Made check selection prefer workflow creation time over late completion time and added regression coverage for delayed fork approvals, fresh Skill Review suites, and internal maintainer batches.

## Validation

- Passed protected `pr-policy`, `pr-evidence`, `source-validation`, and `artifact-preview` checks for every source and canonical-sync PR in the cycle.
- Passed Tessl review for the five updated maintenance skills with scores of 93, 99, 88, 93, and 96 against the required threshold of 80.
- Passed the full repository suite, documentation security, reference validation, warning-budget enforcement, Dependency Review, Snyk, Socket, all CodeQL analyzers, canonical mirror checks, and final Pages deployment.
- Verified the three new skills and updated maintenance metadata on the live hosted catalog.

## Credits

- **[@himanshub42](https://github.com/himanshub42)** and **[gooseworks-ai/goose-skills](https://github.com/gooseworks-ai/goose-skills)** for `competitor-ad-intelligence` and `ad-campaign-analyzer` (PRs #852 and #853).

## [14.5.0] - 2026-07-15 - "Private Context, Optimization, and Local Operations"

> Four reviewed community skills for private session-derived profiles, bounded parameter optimization, credential-isolated SSH operations, and low-context Anytype automation, with maintainer hardening and synchronized distributions.

## Added

- Added **ditto** for extracting private, session-derived context into a local profile without introducing fork-supplied executable runtime files (PR #842).
- Added **optim-agent** for bounded parameter optimization and evidence-driven tuning workflows (PR #844).
- Added **sshepherd** for credential-isolated SSH operations with explicit remote-operation boundaries (PR #846).
- Added **anywrite** for low-context Anytype workspace automation and safe local writes (PR #847).

## Changed

- Classified session mining, remote infrastructure operations, and mutable local workspace automation at `critical` risk.
- Made Ditto require an existing trusted runtime instead of accepting executable bootstrap code supplied by a fork.
- Synchronized the canonical catalog, plugin mirrors, contributor/source credits, web assets, and public discovery surfaces for 1,962+ skills.

## Fixed

- Added missing source credits for `sshepherd` and `anywrite` and resolved overlapping README credit changes without dropping either source.

## Validation

- Passed exact-head policy, evidence, source-validation, artifact-preview, and skill-review gates for PRs #842, #844, #846, and #847.
- Passed consistency and maintainer audits, the root and web-app suites, CodeQL, and Pages deployment; verified all four skills on the live catalog.

## Credits

- **[@ohad6k](https://github.com/ohad6k)** for `ditto` (PR #842).
- **[@Optim-Agent](https://github.com/Optim-Agent)** for `optim-agent` (PR #844).
- **[@Antheurus](https://github.com/Antheurus)** for `sshepherd` and `anywrite` (PRs #846 and #847).

## [14.4.0] - 2026-07-14 - "Protected Automation and Production Skills"

> Ten reviewed community skills for durable project memory, software-graph analysis, Cloudflare and codebase guardrails, data warehousing, and presentation production, backed by protected exact-commit maintainer automation.

## Added

- Added **feature-tracking** for durable feature decisions, implementation state, and project memory across sessions (PR #819).
- Added **ontoly-software-graph** for querying and reasoning over Ontoly software knowledge graphs (PR #827).
- Added **cloudflare-security-audit** plus the **clean-code**, **documentation**, **testing**, **WooCommerce**, and **WordPress** guard skills (PR #822).
- Added **warehouse** for production-oriented data warehouse architecture and implementation workflows (PR #818).
- Added **pptx-deck-creation** for structured PowerPoint research, authoring, rendering, and visual QA (PR #830).

## Changed

- Protected canonical repository writers with exact pull-request and commit binding, trusted regression gates, fail-closed approval handling, and a single guarded canonical-sync path.
- Restored the explicit fork-approval flow while preventing workflow runs from being reused across unrelated pull requests or head commits.
- Improved curated plugin bundle composition, tracked ignored Claude mirror files correctly, and combined npm package-rename traffic without double counting.
- Made hosted catalog SEO identities reproducible across canonical URLs, social metadata, sitemaps, and prerendered output.

## Fixed

- Closed the two open Security and Quality findings by declaring least-privilege workflow permissions and making the SEO package-identity regression test exact.
- Made skill review fail closed when same-repository credentials are missing, while preserving the explicit manual-review path for forks.
- Hardened Lore mirror targets against traversal and symlink escapes, Telegram approvals against unauthorized group senders and token leakage through process arguments, and Auto Research against implicit external-query disclosure.
- Restored legacy Git ref-format detection, updated the redirect bridge to the current 49-route sitemap, and made Go In Depth reject non-string query inputs cleanly.
- Regenerated ephemeral plugin mirrors and the skill index before source-only PR tests so contributions can satisfy distribution and Workbench contracts without committing generated artifacts.

## Validation

- Added regression coverage for workflow fail-closed behavior, mirror containment guidance, Telegram authorization and token transport, legacy Git, production redirect counts, and non-string research queries.
- Passed the canonical 1,958-skill validation and reference checks, full root test suite, documentation security gate, web-app coverage and production build, npm high-severity audit, package dry run, CodeQL, and protected exact-head PR checks.

## Credits

- **[@JunsW](https://github.com/JunsW)** for `feature-tracking` (PR #819).
- **[@0xsarwagya](https://github.com/0xsarwagya)** for `ontoly-software-graph` (PR #827).
- **[@FrancoStino](https://github.com/FrancoStino)** for the Cloudflare security audit and guard skills (PR #822).
- **[@Rudra-G-23](https://github.com/Rudra-G-23)** for `warehouse` (PR #818).
- **[@kimtth](https://github.com/kimtth)** for `pptx-deck-creation` (PR #830).

## [14.3.1] - 2026-07-13 - "Expert Workbench and Community Surface Cleanup"

> A public expert workbench for exact, inspectable skill sets, with the rejected maintainer-only product removed from the current installable distribution.

## Added

- Added the hosted **Expert Skill Workbench** for searching recorded catalog fields and filtering category, risk, provenance, host compatibility, and setup burden across all 1,948 canonical skills (PR #815).
- Added exact skill selection, raw evidence warnings, shareable selection/host URLs, and package-and-release-pinned preview/install commands that fail closed for missing or explicitly incompatible IDs.
- Added a canonical-data contract proving every Workbench skill ID resolves exactly once through the real installer.

## Changed

- Made the static web skill count, release version, Workbench route, sitemap entry, prerender route, and `llms.txt` discovery surface part of the canonical metadata/build contract.
- Kept the general-purpose review, Git, changelog, and validation skills independently available in the full catalog instead of packaging them as a maintainer product.

## Removed

- Retired **AAS OSS Maintainer** from the editorial manifest, specialized-plugin candidates, hosted plugin catalog, README, plugin guides, Claude/Codex marketplaces, and generated plugin distribution (PR #816).

## Fixed

- Made bundle-retirement tests compatible with source-only pull requests while retaining an isolated regression test that proves canonical sync deletes stale generated plugin directories.

## Validation

- Passed source-only PR policy, Dependency Review, Snyk, Socket, all CodeQL analyzers, repository validation, reference checks, documentation security, the full root test suite, and bundle synchronization tests.
- Passed 115 web-app tests and coverage gates, TypeScript, ESLint, production build, prerender, SEO verification, sitemap validation, Pages deployment, and live Workbench interaction checks.

## [14.3.0] - 2026-07-13 - "Exact Selection, Safe Preview, and Community Memory"

> Version-pinned exact skill sets for active users and teams, plus two reviewed community skills with maintainer safety and correctness hardening.

## Added

- Added `--skills <csv>` for exact canonical skill names, IDs, and nested paths, with unknown or ambiguous selectors rejected before target writes.
- Added `--dry-run` to show the pinned ref, exact selected skills, per-target installs or updates, stale managed removals, repository-clone migration, and ignored unsafe manifest entries without mutating targets.
- Added **lore**, a project-local Markdown memory workflow with five stdlib Python helpers, explicit mirror boundaries, and project-input trust controls (PR #810).
- Added **quit-sponsor**, an opt-in smoking-cessation support workflow aligned to current CDC, WHO, and NICE guidance with local-data and emergency-escalation boundaries (PR #809).

## Changed

- Preserved recorded top-level and nested metadata tags in the canonical generated skill index for downstream expert discovery.
- Preflight every selected target before the first multi-target mutation and treat `--skills` as explicit desired state for installer-managed entries.
- Corrected the documented `Wolfe-Jam/faf-skills` inventory from 17 skills to the seven currently published upstream (PR #811).

## Fixed

- Ignore unsafe managed paths from a local installer manifest instead of resolving or pruning outside the install root.
- Fixed `lore` candidate duplicate detection, clean helper failures, audit mutation wording, and higher-priority instruction boundaries before merge.
- Removed categorical cessation guidance from `quit-sponsor`; quit dates, abrupt cessation, gradual reduction, and medications now remain individualized and clinically bounded.

## Validation

- Added exact-selection, ambiguity, filter-intersection, stale-removal preview, unsafe-manifest, no-write, and multi-target atomicity coverage.
- Required fresh policy, source-validation, artifact-preview, and skill-review checks for PRs #809–#811, then regenerated canonical catalog and plugin surfaces.
- Ran strict repository validation, documentation security checks, the full root and web-app test suites, TypeScript, ESLint, production build, prerender, sitemap, and SEO verification.

## Credits

- **[@metrox-eth](https://github.com/metrox-eth)** for `quit-sponsor` (PR #809).
- **[@TheaDust](https://github.com/TheaDust)** for `lore` (PR #810).
- **[@Wolfe-Jam](https://github.com/Wolfe-Jam)** for correcting the `faf-skills` source inventory (PR #811).

## [14.2.0] - 2026-07-12 - "Workflow Reliability and UI Research"

> Three reviewed community skills for idea validation, deterministic AI workflows, and source-grounded UI research, with maintainer hardening and synchronized distributions.

## Added

- Added **idea-autopsy**, a consent-gated business-idea validation workflow with explicit mutation boundaries for `REJECTION.md` (PR #805).
- Added **nika**, a critical-risk workflow runner guide with provenance, paid-run safeguards, cost-limit caveats, trace verification, and explicit limitations (PR #806).
- Added **uizze-ui-research**, an official-source workflow for turning UIZZE references into implementation constraints without copying product identity or assets (PR #807).

## Changed

- Added the required community and official-source README credits for Nika and UIZZE.
- Regenerated canonical indexes, catalogs, web assets, bundle data, contributor surfaces, and Codex/Claude plugin mirrors for the 1,946-skill catalog.

## Validation

- Required fresh `pr-policy`, `source-validation`, `artifact-preview`, and `review` checks before each squash merge.
- Ran repository validation, warning-budget enforcement, README source-credit checks, documentation security checks, the full test suite, and canonical consistency synchronization.

## Credits

- **[@hafiz-actyte](https://github.com/hafiz-actyte)** for PR #805 (`idea-autopsy`).
- **[@ThibautMelen](https://github.com/ThibautMelen)** and **[supernovae-st/nika-agents](https://github.com/supernovae-st/nika-agents)** for PR #806 (`nika`).
- **[@samuelbushi](https://github.com/samuelbushi)** and **[aislon/uizze-mcp](https://github.com/aislon/uizze-mcp)** for PR #807 (`uizze-ui-research`).

## [14.1.0] - 2026-07-10 - "Maintainer Batch and Security Boundary Hardening"

> Four reviewed community contributions plus targeted hardening for third-party consultation, update, install, connector-routing, and workspace-instruction boundaries.

## Added

- Added a self-contained Flutter implementation playbook covering architecture, typed failures, testing, and performance guidance (PR #799).
- Added **auto-research** with explicit per-consultation approval and redaction requirements (PR #800).
- Added **apple-container**, **gemini-deep-research**, **grok-build**, **postgres-readonly-queries**, and **telegram-bot-messaging** (PR #801).
- Added **product-decision-agent** with Chinese product-decision playbooks, quality gate, and source-neutral metadata (PR #802).

## Fixed

- Hardened **ask-copilot** and both distributed plugin copies: no blanket path access for review and no shell construction from untrusted prompt text or filenames.
- Removed remote self-overwrite guidance from **deepapi** and made **browser-harness** updates explicitly user-approved.
- Replaced Pilot Protocol's predictable installer path with a private `mktemp` directory and cleanup trap.
- Require a user-confirmed Notion database ID before **trading-ledger** reads or writes trade data.
- Require explicit user approval before **atlas-contract** imports project-local `Atlas.md` clauses.

## Changed

- Regenerated canonical Codex and Claude plugin distributions from the hardened skill sources.

## Validation

- Ran `npm run security:docs`, `npm run validate`, `npm run validate:references`, generated plugin synchronization, and the release verification suite.

## Credits

- **[@Franklyn-R-Silva](https://github.com/Franklyn-R-Silva)** for PR #799 (`flutter-expert`).
- **[@zyu51847-maker](https://github.com/zyu51847-maker)** for PR #800 (`auto-research`).
- **[@sanjay3290](https://github.com/sanjay3290)** and **[sanjay3290/ai-skills](https://github.com/sanjay3290/ai-skills)** for PR #801.
- **[@atdy](https://github.com/atdy)** for PR #802 (`product-decision-agent`).

## [14.0.0] - 2026-07-09 - "Agentic Awesome Skills Rename and Catalog Continuity"

> Project identity, package metadata, public URLs, source provenance, social preview assets, and reference completeness aligned after the rename from Antigravity Awesome Skills to Agentic Awesome Skills.

Start here:

- Install: `npx agentic-awesome-skills --help`
- Choose your tool: [README.md#choose-your-tool](README.md#choose-your-tool)
- Browse skills: [README.md#browse-1936-skills](README.md#browse-1936-skills)
- Hosted catalog: https://sickn33.github.io/agentic-awesome-skills/

This is a major release because the public project identity changed from **Antigravity Awesome Skills** to **Agentic Awesome Skills**. The rename reflects the catalog's broader role across Claude Code, Codex, Cursor, Gemini CLI, Antigravity, and other agentic coding environments while preserving Antigravity compatibility.

## Added

- Added **ask-copilot**, a critical-risk Copilot CLI consultation skill with explicit user-consent requirements for sending local context to GitHub Copilot and separate approval gates before any tool execution or workspace mutation (PR #792).

## Changed

- Promoted the renamed **Agentic Awesome Skills** identity as the canonical package, repository, hosted catalog, changelog, and public metadata surface.
- Refreshed **x-twitter-scraper** with current Xquik source metadata, MIT license provenance, SDK setup guidance, and official-source README placement (PR #794).
- Replaced the public social preview card with a PNG asset and updated web SEO verification to validate the 1200x630 PNG dimensions.

## Fixed

- Restored the missing `pytest-skill/reference/playbook.md` file in the canonical skill and both plugin mirrors, resolving the broken reference reported in issue #793.

## Validation

- Hardened and merged PR #792 after `Skills Registry CI`, `Skill Review`, `Dependency Review`, `CodeQL`, Socket, and Snyk checks passed.
- Verified and merged PR #794 after `Skills Registry CI`, `Skill Review`, `Dependency Review`, `CodeQL`, Socket, and Snyk checks passed.
- Reproduced issue #793 locally by confirming `pytest-skill` referenced `reference/playbook.md` while the distributed skill folders lacked the file, then restored it from the LambdaTest upstream source.
- Closed issue #793 after restoring the missing pytest reference file on `main`.

## Credits

- **[@cshara1](https://github.com/cshara1)** for PR #792 (`ask-copilot`).
- **[@kriptoburak](https://github.com/kriptoburak)** and **[Xquik-dev/x-twitter-scraper](https://github.com/Xquik-dev/x-twitter-scraper)** for PR #794 (`x-twitter-scraper` source refresh).
- **[@grabear](https://github.com/grabear)** for reporting the missing pytest reference in issue #793.
- **[LambdaTest/agent-skills](https://github.com/LambdaTest/agent-skills)** for the upstream `pytest-skill` playbook restored in this release.

## [13.13.0] - 2026-07-08 - "Codex Profiles, Deep Research, and Agent Reliability Gates"

> Codex profile isolation, deep research orchestration, pre-ship verification, agent networking, tree-ring memory, and synchronized public metadata for the 1,935+ skill catalog.

Start here:

- Install: `npx agentic-awesome-skills --help`
- Choose your tool: [README.md#choose-your-tool](README.md#choose-your-tool)
- Browse skills: [README.md#browse-1935-skills](README.md#browse-1935-skills)
- Hosted catalog: https://sickn33.github.io/agentic-awesome-skills/

This release ships the July 8 maintenance batch: five merged community PRs, a source-backed Codex Profiles follow-up for issue #789, generated registry/plugin mirror sync, and refreshed public SEO/LLM metadata for the 1,935+ skill catalog.

## Added

- Added **go-in-depth**, a self-authored deep research workflow skill with multi-agent fan-out, evidence synthesis, and verification guidance (PR #786).
- Added **routerbase-model-gateway**, a community skill for RouterBase model gateway setup, routing, observability, and fallback operations (PR #787).
- Added **pre-ship-gate**, a community pre-release verification skill for catching silent failures across migrations, feature flags, build caches, release pointers, staged rollouts, and environment drift (PR #788).
- Added **pilot-protocol**, a community agent-networking skill for cross-agent coordination, handoff, and message protocol reliability (PR #790).
- Added **tree-ring-memory**, a community memory governance skill for durable, append-only learning records and reviewable decision history (PR #791).
- Added **codex-profiles**, a critical-risk Codex CLI/Desktop profile isolation skill sourced from `Ducksss/codex-profiles`, with guidance for separate `CODEX_HOME` profiles and explicit warnings not to copy or expose auth tokens (issue #789).

## Changed

- Refreshed generated registry artifacts, plugin compatibility metadata, plugin mirrors, package metadata, public docs, sitemap, web catalog assets, `llms.txt`, social-card metadata, and SEO fallbacks for the 1,935+ skill catalog.
- Added or repaired README source credits for RouterBase, pre-ship-gate, pilot-protocol, tree-ring-memory, and codex-profiles source material.

## Validation

- Verified and merged PR #786, PR #787, PR #788, PR #790, and PR #791 after maintainer review and targeted fixes.
- Closed issue #789 after adding the source-backed `codex-profiles` skill and regenerated catalog surfaces.
- Ran `npm run check:readme-credits`, `npm run validate`, `npm run security:docs`, `npm run app:build`, and `env npm_config_cache=/private/tmp/aas-npm-cache npm run test` during the maintainer sweep.
- Ran `npm run sync:repo-state` and refreshed public SEO/LLM surfaces before release preparation.

## Credits

- **[@Prince-1652](https://github.com/Prince-1652)** for PR #786 (`go-in-depth`).
- **[@zenlee123](https://github.com/zenlee123)** and **[zenlee123/routerbase-agent-skills](https://github.com/zenlee123/routerbase-agent-skills)** for PR #787 (`routerbase-model-gateway`).
- **[@Sharrmavishal](https://github.com/Sharrmavishal)** and **[Sharrmavishal/operating-kit](https://github.com/Sharrmavishal/operating-kit)** for PR #788 (`pre-ship-gate`).
- **[@philip638](https://github.com/philip638)** for PR #790 (`pilot-protocol`).
- **[@TerminallyLazy](https://github.com/TerminallyLazy)** and **[TerminallyLazy/Tree-Ring-Memory](https://github.com/TerminallyLazy/Tree-Ring-Memory)** for PR #791 (`tree-ring-memory`).
- **[@Ducksss](https://github.com/Ducksss)** and **[Ducksss/codex-profiles](https://github.com/Ducksss/codex-profiles)** for the issue #789 source used by `codex-profiles`.

## [13.12.0] - 2026-07-07 - "Agent Workflow Skills, Social Publishing, and Loki Dependency Refresh"

> Agent-orchestration workflows, social publishing coverage, LinkedIn writing support, and synchronized dependency maintenance for the 1,929+ skill catalog.

Start here:

- Install: `npx agentic-awesome-skills --help`
- Choose your tool: [README.md#choose-your-tool](README.md#choose-your-tool)
- Browse skills: [README.md#browse-1929-skills](README.md#browse-1929-skills)
- Hosted catalog: https://sickn33.github.io/agentic-awesome-skills/

This release ships the July 7 maintenance batch: three merged PRs, a source-backed Taisly follow-up skill, 26 imported David Ondrej agent workflow skills, a LinkedIn post-writing skill with bundled hook references, a canonical Loki example dependency refresh, and regenerated registry/public catalog state for the 1,929+ skill catalog.

## Added

- Added **linkedin-post-writer**, a community LinkedIn post drafting skill adapted from `sergebulaev/linkedin-skills`, including bundled reference material for 16 hook formulas mapped to engagement goals (PR #785).
- Added **taisly-social-media-posting**, a critical-risk social video publishing workflow skill backed by `taisly/agent`, with explicit approval gates for publishing, scheduling, account-linking, and metadata updates (PR #783 plus maintainer source-backed skill follow-up).
- Imported 26 non-colliding MIT-licensed skills from **davidondrej/skills**:
  - **agent-self-scheduling**
  - **anti-sleep**
  - **brain-to-docs**
  - **browser-harness**
  - **cmux**
  - **codex-subagent**
  - **cyber-audit**
  - **deepapi**
  - **delegating-to-agents**
  - **distribute-skill-to-all-agents**
  - **effective-agent-skills**
  - **fable-safe-prompt**
  - **folder-specific-claude-and-agents-md**
  - **goal-loop**
  - **interview-style-doc-building**
  - **markdown-rendering**
  - **pi-custom-model**
  - **pi-web-search**
  - **push-skill-to-github**
  - **read-all-adrs**
  - **research-prompt**
  - **run-deep-swe**
  - **setup-help**
  - **short**
  - **vps-server-management**
  - **youtube-transcript**
- Added README source credits for **sergebulaev/linkedin-skills**, **taisly/agent**, and **davidondrej/skills**.

## Changed

- Updated the Loki generated todo backend example dependency `better-sqlite3` from `^12.10.1` to `^12.11.1` in the canonical skill source, then synchronized plugin mirror state from the maintained source (PR #784).
- Normalized imported David Ondrej skills with AAS frontmatter, concise descriptions, source/license metadata, `## When to Use` sections, and safety-oriented limitations.
- Refreshed generated registry artifacts, plugin compatibility metadata, plugin mirrors, public web skill assets, sitemap, package description, and README/docs counters for the 1,929+ skill catalog.

## Validation

- Verified and merged PR #783, PR #784, and PR #785 after required GitHub checks passed.
- Repaired PR #784 from a generated mirror-only dependency bump into a source-only canonical Loki example dependency update before merge.
- Ran `npm run validate`, `npm run security:docs`, `npm run check:warning-budget`, and `npm run check:readme-credits -- --base origin/main --head HEAD` during the maintainer import pass.
- Ran `npm run sync:repo-state` after merging PRs and importing new skills.

## Credits

- **[@sergebulaev](https://github.com/sergebulaev)** and **[sergebulaev/linkedin-skills](https://github.com/sergebulaev/linkedin-skills)** for PR #785 (`linkedin-post-writer`).
- **[@taisly](https://github.com/taisly)** and **[taisly/agent](https://github.com/taisly/agent)** for PR #783 and the Taisly Agent Kit source used by `taisly-social-media-posting`.
- **[@davidondrej](https://github.com/davidondrej)** and **[davidondrej/skills](https://github.com/davidondrej/skills)** for the imported agent workflow skills.
- **Snyk** for the `better-sqlite3` maintenance signal in PR #784.

## [13.11.0] - 2026-07-05 - "Ledger Skills, WGM, and Loki Dependency Maintenance"

> Notion-backed ledger skills, a governed build-loop methodology, and synchronized dependency maintenance for the 1,901+ skill catalog.

Start here:

- Install: `npx agentic-awesome-skills --help`
- Choose your tool: [README.md#choose-your-tool](README.md#choose-your-tool)
- Browse skills: [README.md#browse-1899-skills](README.md#browse-1899-skills)
- Hosted catalog: https://sickn33.github.io/agentic-awesome-skills/

This release ships the July 5 maintenance batch: three source-backed skills, README upstream credits, a maintainer-side Snyk dependency repair for the Loki generated todo example, and refreshed registry/public catalog state for the 1,901+ skill catalog.

## Added

- Added **time-ledger**, a critical-risk Notion skill that parses natural-language time reports into a user-owned Notion database while marking uncertain entries `To-confirm` instead of guessing (PR #777).
- Added **trading-ledger**, a critical-risk Notion trading journal skill that records thesis, plan, emotion, fills, closes, and reviews while explicitly avoiding financial advice and market-data lookups (PR #778).
- Added **wgm**, a safe meta skill for governed build loops with triage, alignment, planning, deterministic backpressure, holdout-scenario judging, and handoff audits (PR #782).
- Added README upstream credits for **cruisekkk/time-ledger**, **cruisekkk/trading-ledger**, and **agent-frontier/wgm**.

## Changed

- Updated the Loki generated todo backend example dependency `better-sqlite3` from `^12.10.0` to `^12.10.1` in both the canonical skill source and Claude plugin mirror, superseding the generated-only Snyk PR #779 with a source-synchronized maintainer patch.
- Refreshed generated registry artifacts, plugin compatibility metadata, plugin mirrors, public web skill assets, sitemap, package description, and README/docs counters for the 1,901+ skill catalog.

## Validation

- Verified and merged PR #777, PR #778, and PR #782 after required GitHub checks passed.
- Ran `npm run security:docs` and `git diff --check` for the Loki dependency maintenance patch.
- Ran `npm run validate:references`, `npm run check:readme-credits -- --base origin/main --head HEAD`, and `git diff --check` during the maintainer fixes for PR #778 and PR #782.
- Ran `npm run sync:repo-state` before release preparation.
- Ran the release prepare suite for v13.11.0, including reference validation, release-state sync, tests, web-app install, web-app build, and package dry run.
- Ran `cd apps/web-app && npm run verify:seo`.

## Credits

- **[@cruisekkk](https://github.com/cruisekkk)** and **[cruisekkk/time-ledger](https://github.com/cruisekkk/time-ledger)** for PR #777 (`time-ledger`).
- **[@cruisekkk](https://github.com/cruisekkk)** and **[cruisekkk/trading-ledger](https://github.com/cruisekkk/trading-ledger)** for PR #778 (`trading-ledger`).
- **[@SchwartzKamel](https://github.com/SchwartzKamel)** and **[agent-frontier/wgm](https://github.com/agent-frontier/wgm)** for PR #782 (`wgm`).
- **Snyk** for the `better-sqlite3` maintenance signal in PR #779.

## [13.10.0] - 2026-07-04 - "Context, WordPress, and PR Intake Hardening"

> Community skill intake, ASO research guidance, pull-request CI hardening, and catalog sync for the 1,898+ skill catalog.

Start here:

- Install: `npx agentic-awesome-skills --help`
- Choose your tool: [README.md#choose-your-tool](README.md#choose-your-tool)
- Browse skills: [README.md#browse-1898-skills](README.md#browse-1898-skills)
- Hosted catalog: https://sickn33.github.io/agentic-awesome-skills/

This release ships the July 4 maintenance batch: two new source-backed skills, one ASO documentation improvement, repaired pull-request intake checks for fork contributions, generated registry and plugin mirror sync, and refreshed public catalog surfaces for the 1,898+ skill catalog.

## Added

- Added **wp-site-health-auditor**, a critical-risk WordPress Site Health skill that turns Site Health reports into risk-tiered, backup-first remediation plans with WP-CLI, PHP, `.htaccess`, cache, HTTPS, and rollback guidance (PR #775).
- Added **context-kit**, a critical-risk personal-context hygiene skill for safely evaluating, adapting, and installing Context Kit-style Personal Context Artifact workflows without leaking secrets or private Markdown context (PR #776).
- Added the **JDDavenport/context-kit** source reference to README Community Contributors so the new external-source-backed skill has explicit attribution.

## Changed

- Updated **app-store-optimization** with optional AppNiche external research tools for directional iOS revenue benchmarks and keyword opportunity checks, with retrieval-date and approximation guidance (PR #774).
- Refreshed generated registry artifacts, plugin compatibility metadata, plugin mirrors, public web skill assets, sitemap, package description, and README/docs counters for the 1,898+ skill catalog.

## Fixed

- Fixed PR intake CI by installing npm dependencies before `tools/scripts/pr_preflight.cjs` runs in the `pr-policy` job.
- Fixed `tools/scripts/pr_preflight.cjs` so GitHub Actions absolute `GITHUB_EVENT_PATH` values are read correctly, with a regression test for absolute event paths.

## Validation

- Verified and merged PR #774, PR #775, and PR #776 after required GitHub checks passed.
- Ran `npm run test` after the PR intake fix.
- Ran `npm run sync:repo-state`.
- Ran `npm run validate` and `npm run security:docs` during the Context Kit repair pass.
- Ran `npm run check:readme-credits -- --base origin/main --head HEAD` for the Context Kit source-credit gate.

## Credits

- **[@skiffer](https://github.com/skiffer)** and **[GetAppNiche](https://getappniche.com/)** for PR #774 (`app-store-optimization` AppNiche research links).
- **[@WHOISABHISHEKADHIKARI](https://github.com/WHOISABHISHEKADHIKARI)** for PR #775 (`wp-site-health-auditor`).
- **[@JDDavenport](https://github.com/JDDavenport)** and **[JDDavenport/context-kit](https://github.com/JDDavenport/context-kit)** for PR #776 (`context-kit` source reference).

## [13.9.0] - 2026-07-03 - "WorkorAI, Autohand, and Web Dependency Refresh"

> Community skill intake, host documentation, dependency maintenance, and catalog sync for the 1,896+ skill catalog.

Start here:

- Install: `npx agentic-awesome-skills --help`
- Choose your tool: [README.md#choose-your-tool](README.md#choose-your-tool)
- Browse skills: [README.md#browse-1896-skills](README.md#browse-1896-skills)
- Hosted catalog: https://sickn33.github.io/agentic-awesome-skills/

This release completes the July 3 maintenance batch after v13.8.0: the WorkorAI community skill, Autohand Code install notes, a web-app Supabase dependency refresh, generated registry and public catalog updates, and refreshed SEO/public surfaces for the 1,896+ skill catalog.

## Added

- Added **workorai**, a critical-risk WorkorAI MCP skill for candidate job search/application flows and employer job lifecycle, candidate discovery, invitations, and applicant review workflows (PR #773).
- Added Autohand Code as a documented host in the README tool matrix, badges, intro copy, and install FAQ using the generic `--path ~/.autohand/skills` and `--path .autohand/skills` installer flow (manual integration of PR #772).

## Changed

- Updated README metadata sync tooling so Autohand Code remains part of generated README copy instead of being removed by future maintainer sync runs.
- Updated the web app `@supabase/supabase-js` dependency manifest to `^2.110.0`, matching the current lockfile resolution and superseding the stale Snyk 2.108.1 upgrade PR (#770).
- Refreshed generated registry artifacts, plugin compatibility metadata, catalog data, sitemap, public web skill assets, package description, and README counters for the 1,896+ skill catalog.

## Validation

- Verified and merged PR #773 after GitHub reported it mergeable and external security checks were successful.
- Reviewed PR #772 and integrated its README changes against the current 13.8.0/1,896+ public copy instead of applying its stale 13.7.0 patch.
- Reviewed PR #770 and applied the newer resolved Supabase dependency state rather than downgrading from the current lockfile to 2.108.1.
- Ran `npm install @supabase/supabase-js@^2.110.0 --package-lock-only` in `apps/web-app` with 0 vulnerabilities.
- Ran `npm run sync:repo-state`.
- Ran the release prepare suite for v13.9.0, including reference validation, release-state sync, tests, web-app install, web-app build, and package dry run.
- Ran `cd apps/web-app && npm run verify:seo`.

## Credits

- **[@m1amgn](https://github.com/m1amgn)** and **[work0r-ai/agent-kit](https://github.com/work0r-ai/agent-kit)** for PR #773 (`workorai`).
- **[@igorcosta](https://github.com/igorcosta)** for PR #772 (Autohand Code README install notes).
- **Snyk** for PR #770 dependency-maintenance signal.

## [13.8.0] - 2026-07-03 - "Code Polish and Catalog Sync"

> Community skill intake and maintainer sync for the 1,895+ skill catalog.

Start here:

- Install: `npx agentic-awesome-skills --help`
- Choose your tool: [README.md#choose-your-tool](README.md#choose-your-tool)
- Browse skills: [README.md#browse-1895-skills](README.md#browse-1895-skills)
- Hosted catalog: https://sickn33.github.io/agentic-awesome-skills/

This release packages the July 3 maintenance pass: one fully-checked community skill PR, generated registry and plugin mirror sync, public catalog counters, and a clean SEO/public-surface refresh for the 1,895+ skill catalog.

## Added

- Added **code-polish**, a constraint-based cleanup skill for professionalizing code comments, removing redundant or stale comment noise, and keeping behavior changes out of scope (PR #771).

## Changed

- Refreshed generated registry artifacts, plugin mirrors, catalog data, plugin compatibility metadata, public docs, sitemap, package description, and README counters for the 1,895+ skill catalog.

## Validation

- Verified and merged PR #771 after required GitHub checks passed.
- Ran `npm run sync:repo-state`.
- Ran `npm_config_cache=/private/tmp/aas-npm-cache npm audit --audit-level=moderate` with 0 vulnerabilities.
- Ran the release prepare suite for v13.8.0, including reference validation, release-state sync, tests, web-app install, web-app build, and package dry run.
- Ran `cd apps/web-app && npm run verify:seo`.

## Credits

- **[@Prince-1652](https://github.com/Prince-1652)** for PR #771 (`code-polish`).

## [13.7.0] - 2026-07-02 - "Security Hardening and Community Intake"

> Maintainer security sweep, PR maintenance, and catalog sync for the 1,894+ skill catalog.

Start here:

- Install: `npx agentic-awesome-skills --help`
- Choose your tool: [README.md#choose-your-tool](README.md#choose-your-tool)
- Browse skills: [README.md#browse-1894-skills](README.md#browse-1894-skills)
- Hosted catalog: https://sickn33.github.io/agentic-awesome-skills/

This release packages the July 2 maintenance batch: three community PRs, hardening for the reviewed security findings CSV, generated registry and plugin mirror sync, and a catalog quality fix for product-risk skill categorization.

## Added

- Added **mdpr-skill**, a Codex-assisted MDPR presentation review skill for semantic hints, visual checks, theme candidates, and deterministic renderer boundaries (PR #767).
- Added **dispatch**, a multi-CLI delegation skill for routing work from Claude Code to Codex, Antigravity, and Gemini agents (PR #768).
- Added **before-you-build**, a product-risk review skill for checking demand, alternatives, switching costs, channels, and validation steps before coding (PR #769).

## Changed

- Hardened the `skill-review` workflow so Tessl credentials are only exposed to trusted, pinned setup steps while PR content is reviewed through repository-owned trusted scripts.
- Hardened **hugging-face-model-trainer** GGUF conversion by validating Hugging Face repo IDs and making `trust_remote_code` an explicit `TRUST_REMOTE_CODE` opt-in.
- Hardened **weaviate** connection handling so provider API keys are forwarded only through an explicit `WEAVIATE_PROVIDER_KEYS` allowlist.
- Reclassified **sql-sentinel** and **gh-image** as `critical` and removed them from generated Codex/Claude plugin mirrors until their upstream execution and browser-session guidance is reviewed for plugin distribution.
- Reclassified **riffkit** as `critical` because it can use a session token and paid generation endpoint.
- Fixed symlink handling in **youtube-notetaker**, malformed numeric token parsing in **cron-doctor**, and the misplaced Hive helper import in **monte-carlo-push-ingestion**.
- Updated catalog generation so explicit product/business skill frontmatter is kept in the business catalog lane instead of being misclassified as security because of generic risk wording.
- Refreshed generated registry artifacts, plugin mirrors, catalog data, plugin compatibility metadata, public docs, sitemap, `llms.txt`, package description, and README counters for the 1,894+ skill catalog.

## Validation

- Verified and merged PR #767, PR #768, and PR #769 after required GitHub checks passed.
- Ran `npm run sync:repo-state`.
- Ran `npm run security:docs`.
- Ran `npm_config_cache=/private/tmp/aas-npm-cache npm audit --json` with 0 vulnerabilities.
- Ran `npm_config_cache=/private/tmp/aas-npm-cache npm run test`.
- Ran `node tools/scripts/tests/build_catalog_bundles.test.js`.
- Ran `npm run app:test`.
- Ran `npm run app:build`.
- Ran `cd apps/web-app && npm run verify:seo`.

## Credits

- **[@ch040602](https://github.com/ch040602)** and **[ch040602/mdpr-skill](https://github.com/ch040602/mdpr-skill)** for PR #767 (`mdpr-skill`).
- **[@deveweber](https://github.com/deveweber)** and **[sparklingneuronics/sparkling-skills](https://github.com/sparklingneuronics/sparkling-skills)** for PR #768 (`dispatch`).
- **[@bin1874](https://github.com/bin1874)** and **[bin1874/before-you-build-skill](https://github.com/bin1874/before-you-build-skill)** for PR #769 (`before-you-build`).

## [13.6.1] - 2026-07-01 - "LLMS SEO Metadata Refresh"

> Patch release for hosted catalog SEO metadata after the 1,891+ skill refresh.

## Fixed

- Refreshed `apps/web-app/public/llms.txt` so the GitHub Pages SEO verification gate matches the current V13.6.1 release metadata and 1,891+ skill count.

## Validation

- Ran `npm run release:preflight`.
- Ran `npm run security:docs`.
- Verified GitHub Pages deploy after publishing the patch release.

## [13.6.0] - 2026-07-01 - "Source Catalog, Riffkit, and Tessl Review"

> Maintainer source sweep, community intake, and workflow maintenance for the 1,891+ skill catalog.

Start here:

- Install: `npx agentic-awesome-skills --help`
- Choose your tool: [README.md#choose-your-tool](README.md#choose-your-tool)
- Browse skills: [README.md#browse-1891-skills](README.md#browse-1891-skills)
- Hosted catalog: https://sickn33.github.io/agentic-awesome-skills/

This release packages the July 1 maintainer batch: a source-repository refresh across official, community, inspiration, and additional source collections; 191 newly-added canonical `SKILL.md` entries; 38 refreshed canonical `SKILL.md` entries; editorial pruning and normalization; plugin mirror sync; two community PRs; and pull-request workflow maintenance. No canonical skill entries were removed.

## Added

- Added 191 canonical `SKILL.md` entries from the source sweep, including the families below.
- Added experimentation, analytics, growth, and product-marketing skills: **ab-testing**, **analytics**, **alternatives-pages**, **co-marketing**, **community-building**, **competitor-profiling**, **competitor-tracking**, **cro**, **customer-research**, **developer-advocacy**, **developer-audience-context**, **developer-churn**, **developer-listening**, **developer-newsletter**, **developer-onboarding**, **developer-sandbox**, **developer-seo**, **developer-signup-flow**, **devrel-content**, **docs-as-marketing**, **free-tier-strategy**, **github-presence**, **marketing-plan**, **offers**, **onboarding**, **open-source-marketing**, **power-user-cultivation**, **pricing**, **product-marketing**, **public-relations**, **sdk-dx**, and **usage-based-pricing**.
- Added API, platform, cloud, and database skills: **api-analyzer**, **api-and-interface-design**, **api-designer**, **api-integration**, **api-onboarding**, **api-sdk-generator**, **applicationinsights-web-ts**, **aws-agentic-ai**, **aws-cdk-development**, **aws-cost-operations**, **aws-mcp-setup**, **aws-serverless-eda**, **aws-sst-development**, **azure-ai-language-conversations-py**, **azure-servicebus-rust**, **azure-storage-queue-rust**, **graphql-schema**, **neon-ai-gateway**, **neon-functions**, **neon-object-storage**, **neon-postgres-branches**, **neon-postgres-egress-optimizer**, **openapi-spec-generator**, **postgresql-cli**, **postman-collection-generator**, **postman-newman-automation**, **postman-openapi-converter**, **rclone-cli**, **redis-cli**, **supabase**, and **supabase-postgres-best-practices**.
- Added Expo, mobile, native-app, and SwiftUI-adjacent skills: **add-app-clip**, **eas-update-insights**, **expo-brownfield**, **expo-examples**, **expo-module**, **expo-observe**, **expo-ui**, and **use-dom**.
- Added AI, agent, context-engineering, Hugging Face, Gemini, and model-building skills: **agent-memory**, **anti-deception**, **context-engineering**, **doubt-driven-development**, **faf-context**, **faf-go**, **gemini-interactions-api**, **gemini-live-api-dev**, **gemini-omni-flash-api**, **hf-mcp**, **hf-mem**, **huggingface-best**, **huggingface-local-models**, **huggingface-lora-space-builder**, **huggingface-spaces**, **huggingface-tool-builder**, **huggingface-zerogpu**, **privacy-mask**, **train-sentence-transformers**, **trl-training**, and **tune-monitor**.
- Added frontend, UI, UX, design, and presentation skills: **design-philosophy**, **design-spatial**, **design-system**, **design-thinking**, **design-ux**, **formik-patterns**, **frontend-architecture**, **frontend-data-contracts**, **frontend-observability**, **frontend-optimistic-mutations**, **frontend-seo**, **frontend-slides-frontend-slides**, **frontend-ui-engineering**, **styleseed-design-review**, **ui-lint**, **ui-motion**, **ui-score**, **ui-skills-root**, and **ui-update**.
- Added testing and QA skills: **appium-skill**, **cucumber-skill**, **cypress-skill**, **jest-skill**, **junit-5-skill**, **newman-cicd-integration**, **puppeteer-skill**, **pytest-skill**, **robot-framework-skill**, **selenium-skill**, **test-framework-migration-skill**, **testng-skill**, **vitest-skill**, **webdriverio-skill**, **wjttc-builder**, and **wjttc-tester**.
- Added code-quality, review, release, and maintainer workflow skills: **accint-commitments**, **accint-frames**, **automated-triage**, **brooks-audit**, **brooks-debt**, **brooks-harness**, **brooks-review**, **brooks-sweep**, **brooks-test**, **bug-hunt-swarm**, **changelog-updates**, **ci-cd-and-automation**, **code-review-and-quality**, **code-showcase-core-components**, **code-showcase-react-ui-patterns**, **code-showcase-systematic-debugging**, **code-showcase-testing-patterns**, **code-simplification**, **debugging-and-error-recovery**, **debugging-code**, **deprecation-and-migration**, **documentation-and-adrs**, **git-workflow-and-versioning**, **implement**, **incremental-implementation**, **logic-diff**, **logic-explain**, **logic-fix-all**, **logic-locate**, **logic-review**, **loopy**, **planning-and-task-breakdown**, **repo-maintainer**, **resolving-merge-conflicts**, **review-and-simplify-changes**, **review-swarm**, **security-and-hardening**, **shipping-and-launch**, **source-driven-development**, **spec-driven-development**, **unslop-commit**, **unslop-file**, and **unslop-review**.
- Added docs, content, tutorial, data-observability, finance, and specialized utility skills: **dev-to-hashnode**, **hugo-to-markdown**, **hyperexecute-skill**, **idea-refine**, **longbridge-content**, **longbridge-fundamentals**, **longbridge-market-data**, **monte-carlo-analyze-root-cause**, **monte-carlo-asset-health**, **monte-carlo-monitoring-advisor**, **monte-carlo-performance-diagnosis**, **monte-carlo-remediation**, **monte-carlo-storage-cost-analysis**, **observability-and-instrumentation**, **odw**, **performance-optimization**, **polis-protocol-a-self-optimizing-city-of-agents**, **smartui-skill**, **technical-tutorials**, and **update-swiftui-apis**.
- Added **riffkit**, a hosted short-form video skill for generating user-confirmed TikTok/UGC ad riffs from a source video, product, character, and language (PR #765).
- Added **Vexilo** to the README comparison resources as a visual field guide for Claude Code primitives and workflows (PR #766).

## Changed

- Migrated the `skill-review` pull-request workflow from the deprecated Tessl Skill Review action to Tessl Review via `tesslio/setup-tessl` and a repository-owned changed-skill runner.
- Paused the maintainer-only `/apply-optimize` shortcut and its manual runner until the new `tessl review fix` output contract is wired safely.
- Refreshed 38 existing canonical `SKILL.md` entries: **accint-solve**, **baseline-ui**, **building-native-ui**, **claimable-postgres**, **expo-api-routes**, **expo-cicd-workflows**, **expo-deployment**, **expo-dev-client**, **expo-tailwind-setup**, **fixing-accessibility**, **fixing-metadata**, **fixing-motion-performance**, **gemini-api-dev**, **hugging-face-cli**, **hugging-face-community-evals**, **hugging-face-dataset-viewer**, **hugging-face-gradio**, **hugging-face-model-trainer**, **hugging-face-paper-publisher**, **hugging-face-papers**, **hugging-face-trackio**, **hugging-face-vision-trainer**, **native-data-fetching**, **neon-postgres**, **swiftui-expert-skill**, **transformers-js**, **ui-a11y**, **ui-component**, **ui-page**, **ui-pattern**, **ui-review**, **ui-setup**, **ui-tokens**, **upgrading-expo**, **ux-audit**, **ux-copy**, **ux-feedback**, and **ux-flow**.
- Added or refreshed bundled references, agents, evals, and scripts for source-backed skills, including Expo agents/references, Hugging Face model and Spaces references, Postman/Newman workflows, RClone command/provider references, Redis command references, SwiftUI trace tooling, UI/design references, and training scripts for sentence-transformers and Gemini Omni Flash workflows.
- Normalized imported skill metadata, limitations, safety notes, source provenance, license fields, bundled references, scripts, and plugin compatibility surfaces across the source-sweep batch.
- Refreshed generated registry artifacts, plugin mirrors, catalog data, plugin compatibility metadata, public docs, sitemap, package description, `llms.txt`, and README counters for the 1,891+ skill catalog.

## Validation

- Verified PR #765 checks for Devin Review, Socket, Snyk license, and Snyk security before merging.
- Verified PR #766 checks for Devin Review, Socket, Snyk license, and Snyk security before merging.
- Ran `npm run validate`.
- Ran `npm run validate:references`.
- Ran `npm run security:docs`.
- Ran `env npm_config_cache=/private/tmp/aas-npm-cache npm run test:local`.
- Ran `npm run check:readme-credits`.
- Ran the maintainer source-credit gate and `git diff --cached --check` before publishing the source refresh.

## Credits

- **[@owengu-ai](https://github.com/owengu-ai)** and **[riffkit/skill](https://github.com/riffkit/skill)** for PR #765 (`riffkit`).
- **[@lilhawk7077](https://github.com/lilhawk7077)** and **[lilhawk7077/claude-code-resources](https://github.com/lilhawk7077/claude-code-resources)** for PR #766 (`Vexilo`).
- All official, community, inspiration, and additional source repositories reviewed during the July 1 source sweep.

## [13.5.0] - 2026-06-29 - "Release Readiness, Weaviate, and Browser Runtime Gates"

> Community skill intake and curated-source release for the 1,700+ skill catalog.

Start here:

- Install: `npx agentic-awesome-skills --help`
- Choose your tool: [README.md#choose-your-tool](README.md#choose-your-tool)
- Browse skills: [README.md#browse-1700-skills](README.md#browse-1700-skills)
- Hosted catalog: https://sickn33.github.io/agentic-awesome-skills/

This release packages the June 29 maintainer batch: one community PR, six curated external skill imports, source-credit updates, generated registry and plugin mirror sync, and public count refresh for the 1,700+ skill catalog.

## Added

- Added **re-create**, a controlled erasure and rebuild protocol for cases where a file or module must be rewritten from scratch after explicitly preserving public interfaces, working behavior, and blast-radius knowledge (PR #760).
- Added **pre-release-review** from [chaunsin/agent-skills](https://github.com/chaunsin/agent-skills), a read-only production release-readiness audit for migrations, config, secrets, deploy ordering, rollback risk, and launch blockers.
- Added **drizzle-migration-conflict** from [chaunsin/agent-skills](https://github.com/chaunsin/agent-skills), a focused Drizzle Kit migration-conflict diagnosis, repair, and prevention workflow with references and a database-free helper script.
- Added **weaviate** from [weaviate/agent-skills](https://github.com/weaviate/agent-skills), an official Weaviate operations skill for collection inspection, semantic/hybrid/keyword search, data imports, and query-agent workflows.
- Added **weaviate-cookbooks** from [weaviate/agent-skills](https://github.com/weaviate/agent-skills), an official cookbook index for Weaviate RAG, agentic RAG, multimodal PDF search, data explorer, chatbot, frontend, and async-client blueprints.
- Added **frontend-lighthouse** from [stareezy-1/frontend-architecture-skill](https://github.com/stareezy-1/frontend-architecture-skill), a portable Lighthouse CI performance gate for Core Web Vitals budgets, category floors, median runs, and CI artifacts.
- Added **browser-testing-with-devtools** from [addyosmani/agent-skills](https://github.com/addyosmani/agent-skills), a Chrome DevTools MCP browser-verification skill for live DOM, console, network, screenshot, accessibility, and performance evidence.

## Changed

- Added README source credits for `chaunsin/agent-skills`, `weaviate/agent-skills`, `stareezy-1/frontend-architecture-skill`, and `addyosmani/agent-skills`.
- Normalized imported skill metadata with repository categories, risk labels, source provenance, dates, authors, tags, tools, license fields, `When to Use` sections, and explicit `Limitations`.
- Rewrote Weaviate cookbook install snippets that piped remote install scripts into a shell so the docs-security check keeps download, inspection, and execution as separate steps.
- Refreshed generated registry artifacts, plugin mirrors, catalog data, plugin compatibility metadata, package description, README counters, and public docs for the 1,700+ skill catalog.

## Validation

- Verified PR #760 checks for source validation, artifact preview, review, CodeQL, Dependency Review, Socket, Snyk, and PR policy before merging.
- Ran `npm run validate`.
- Ran `npm run security:docs` after normalizing the imported Weaviate install snippets.
- Ran `npm run check:warning-budget`.
- Ran `npm run chain`, including validation, plugin compatibility sync, index generation, bundle sync, and metadata sync.
- Ran `npm run catalog`.

## Credits

- **[@Prince-1652](https://github.com/Prince-1652)** for PR #760 (`re-create`).
- **[@chaunsin](https://github.com/chaunsin)** and **[chaunsin/agent-skills](https://github.com/chaunsin/agent-skills)** for `pre-release-review` and `drizzle-migration-conflict` (Apache-2.0).
- **[Weaviate](https://github.com/weaviate)** and **[weaviate/agent-skills](https://github.com/weaviate/agent-skills)** for `weaviate` and `weaviate-cookbooks` (BSD-3-Clause).
- **[@stareezy-1](https://github.com/stareezy-1)** and **[stareezy-1/frontend-architecture-skill](https://github.com/stareezy-1/frontend-architecture-skill)** for `frontend-lighthouse` (MIT).
- **[@addyosmani](https://github.com/addyosmani)** and **[addyosmani/agent-skills](https://github.com/addyosmani/agent-skills)** for `browser-testing-with-devtools` (MIT).

## [13.4.0] - 2026-06-27 - "Planning Loops, Cron Safety, and SQL Cost Review"

> Community skill intake and maintainer-sync release for the 1,693+ skill catalog.

Start here:

- Install: `npx agentic-awesome-skills --help`
- Choose your tool: [README.md#choose-your-tool](README.md#choose-your-tool)
- Browse skills: [README.md#browse-1693-skills](README.md#browse-1693-skills)
- Hosted catalog: https://sickn33.github.io/agentic-awesome-skills/

This release packages the June 27 maintainer batch: four community skill PRs, source-credit fixes for imported MIT-licensed community repositories, generated registry and plugin mirror sync, and public count refresh for the 1,693+ skill catalog.

## Added

- Added **web-project-brainstorming**, a project-scoping skill for web concepts, UX flows, responsive layouts, design-system direction, technical architecture, SEO, and MVP planning (PR #756).
- Added **cron-doctor** from [takeaseatventure/devops-skills](https://github.com/takeaseatventure/devops-skills), a cron expression diagnosis skill with a bundled zero-dependency parser, validator, CLI, and trap checklist for silent schedule failures (PR #757).
- Added **sql-sentinel** from [takeaseatventure/sql-sentinel](https://github.com/takeaseatventure/sql-sentinel), a SQL warehouse cost and performance audit skill for BigQuery, Snowflake, Redshift, and Postgres anti-pattern review (PR #758).
- Added **ai-loop**, a bounded spec-build-review workflow skill for scoped development loops with explicit verification evidence, iteration budgets, and human approval gates (PR #759).

## Changed

- Added README source credits for the `takeaseatventure/devops-skills` and `takeaseatventure/sql-sentinel` community repositories.
- Hardened the **ai-loop** contribution during maintainer review so it describes bounded, approval-gated workflows rather than unqualified autonomous execution.
- Normalized the **sql-sentinel** limitations heading to the repository's canonical quality gate.
- Refreshed generated registry artifacts, plugin mirrors, catalog data, contributor/source metadata, sitemap, package description, and public docs for the 1,693+ skill catalog.

## Validation

- Verified PR checks for source validation, skill review, artifact preview, CodeQL, Dependency Review, Socket, Snyk, and PR policy before merging PRs #756, #757, #758, and #759.
- Ran `npm run check:readme-credits -- --base origin/main --head HEAD` on the source-credit fixes for `cron-doctor` and `sql-sentinel`.
- Ran the focused audit-skills test after normalizing `sql-sentinel` limitations: `node tools/scripts/run-python.js tools/scripts/tests/test_audit_skills.py`.
- Ran `npm run validate` after the maintainer edits.
- Ran `npm run sync:repo-state`, including validation, plugin compatibility sync, index/catalog generation, web asset sync, contributor sync, consistency audit, and warning-budget enforcement.

## Credits

- **[@Rsmiyani](https://github.com/Rsmiyani)** for PR #756 (`web-project-brainstorming`).
- **[@takeaseatventure](https://github.com/takeaseatventure)** and **[takeaseatventure/devops-skills](https://github.com/takeaseatventure/devops-skills)** for PR #757 (`cron-doctor`).
- **[@takeaseatventure](https://github.com/takeaseatventure)** and **[takeaseatventure/sql-sentinel](https://github.com/takeaseatventure/sql-sentinel)** for PR #758 (`sql-sentinel`).
- **[@PzocikErwin](https://github.com/PzocikErwin)** for PR #759 (`ai-loop`).

## [13.3.0] - 2026-06-26 - "Agent Discipline, 3D Web, and GitHub Media"

> Community skill intake and dependency-maintenance release for the 1,689+ skill catalog.

Start here:

- Install: `npx agentic-awesome-skills --help`
- Choose your tool: [README.md#choose-your-tool](README.md#choose-your-tool)
- Browse skills: [README.md#browse-1689-skills](README.md#browse-1689-skills)
- Hosted catalog: https://sickn33.github.io/agentic-awesome-skills/

This release packages the June 26 maintainer batch: five community skill PRs, source-credit and license-provenance fixes, generated registry and plugin mirror sync, Windows path test hardening, and a React/React DOM dependency refresh for the Loki generated frontend example.

## Added

- Added **the-honoured-one**, a context-loading discipline skill for complex multi-file tasks, architecture changes, and debugging work (PR #749).
- Added **github-actions-debugger**, a CI/CD diagnostic skill for reading GitHub Actions logs, identifying root causes, and proposing focused workflow or code fixes (PR #750).
- Added **premium-3d-website**, a Three.js/WebGL guidance skill for high-end 3D websites, shaders, post-processing, interaction physics, asset loading, and mobile performance (PR #751).
- Added **arrowspace** from [Genefold/arrowspace-skills](https://github.com/Genefold/arrowspace-skills), a spectral vector-search skill using graph Laplacian eigenstructure for structurally aware retrieval (PR #752).
- Added **gh-image** from [drogers0/gh-image](https://github.com/drogers0/gh-image), a GitHub CLI image-upload skill for producing canonical `user-attachments` URLs for PRs, issues, comments, and README screenshots (PR #753).

## Changed

- Normalized Windows path-separator expectations in installer manifest tests (PR #751).
- Updated the Loki generated frontend example to React 19.2.7 and React DOM 19.2.7, combining the Snyk upgrade intent from PRs #754 and #755 into a maintainer patch because those PRs directly touched generated example files.
- Refreshed generated registry artifacts, plugin mirrors, catalog data, contributor/source metadata, sitemap, package description, and public docs for the 1,689+ skill catalog.

## Validation

- Verified PR checks for source validation, skill review, artifact preview, CodeQL, Dependency Review, Socket, and Snyk before merging the community skill PRs.
- Ran `npm run sync:repo-state`, including validation, plugin compatibility sync, index/catalog generation, web asset sync, contributor sync, consistency audit, and warning-budget enforcement.
- Ran focused dependency and documentation checks for the Snyk maintainer patch, including the Loki example `npm install --package-lock-only` audit result and `npm run security:docs`.

## Credits

- **[@Prince-1652](https://github.com/Prince-1652)** for PR #749 (`the-honoured-one`).
- **[@GeekLuffy](https://github.com/GeekLuffy)** for PR #750 (`github-actions-debugger`).
- **[@Rsmiyani](https://github.com/Rsmiyani)** for PR #751 (`premium-3d-website`) and the Windows path test fix.
- **[@genefold-ai](https://github.com/genefold-ai)** and **[Genefold/arrowspace-skills](https://github.com/Genefold/arrowspace-skills)** for PR #752 (`arrowspace`).
- **[@drogers0](https://github.com/drogers0)** and **[drogers0/gh-image](https://github.com/drogers0/gh-image)** for PR #753 (`gh-image`).
- **Snyk** and maintainer automation for the React and React DOM upgrade signal in PRs #754 and #755.

## [13.2.0] - 2026-06-25 - "Design Engineering and Web Dependency Refresh"

> Community skill intake and maintainer dependency release for the 1,684+ skill catalog.

Start here:

- Install: `npx agentic-awesome-skills --help`
- Choose your tool: [README.md#choose-your-tool](README.md#choose-your-tool)
- Browse skills: [README.md#browse-1684-skills](README.md#browse-1684-skills)
- Hosted catalog: https://sickn33.github.io/agentic-awesome-skills/

This release packages the June 24-25 maintainer batch: Snyk dependency PRs, two Emil Kowalski design-engineering skills, generated registry sync, plugin mirror updates, and public SEO metadata refresh.

## Added

- Added **infinity**, a community defensive input-boundary skill for detecting, classifying, filtering, and verifying untrusted data entry points (PR #733).
- Added **emil-design-eng** from [emilkowalski/skills](https://github.com/emilkowalski/skills), a design engineering skill for UI polish, animation decisions, component craft, and interaction detail.
- Added **review-animations** from [emilkowalski/skills](https://github.com/emilkowalski/skills), a strict motion-review skill with a dedicated `STANDARDS.md` reference for easing, duration, physicality, performance, gestures, and accessibility.

## Changed

- Updated runtime and example dependencies from the Snyk maintenance batch: `yaml`, Loki example `better-sqlite3`, `cors`, and `express-rate-limit`.
- Merged the web-app Snyk dependency batch: `@supabase/supabase-js` 2.107.0 (PR #738), `framer-motion` 12.40.0 (PR #739), `tailwind-merge` 3.6.0 (PR #740), `react-virtuoso` 4.18.7 (PR #741), and React 19.2.7 with React DOM aligned to 19.2.7 (PR #742 plus maintainer fix).
- Reverted **surgical-fix** after maintainer review found it overlapped existing debugging protocol skills; the useful ideas should land as focused improvements to existing skills instead of a duplicate standalone skill (PR #732).
- Refreshed generated registry artifacts, plugin mirrors, catalog data, contributor/source metadata, sitemap, `llms.txt`, and public social-card metadata for the 1,684+ skill catalog.

## Validation

- Verified repository validation, warning budget, source credits, root script tests, documentation security checks, web app tests, web app production build, SEO asset verification, and production dependency audits.

## Credits

- **[@Prince-1652](https://github.com/Prince-1652)** for PR #733 (`infinity`) and the reverted PR #732 follow-up review context.
- **[emilkowalski/skills](https://github.com/emilkowalski/skills)** and Emil Kowalski for the imported design-engineering and animation-review skills.
- **Snyk** and maintainer automation for PRs #738, #739, #740, #741, and #742.

## [13.1.1] - 2026-06-23 - "Security Scan Hardening"

> Patch release for the June 23 Snyk and GitHub code-scanning cleanup.

This release packages the security-maintenance pass after the 13.1.0 maintainer batch.

## Security

- Hardened Snyk-reported command and path-handling examples across security tooling documentation.
- Updated vulnerable Python example dependencies for Slack GIF, Shopify, and WhatsApp Cloud API skills, including mirrored plugin bundles.
- Added a persistent Snyk Code exclusion for generated plugin mirrors so canonical `skills/**` sources remain the direct scan target.

## Validation

- Re-ran repository validation, script tests, documentation security checks, catalog build, web app tests, and web app production build after the security fixes.

## [13.1.0] - 2026-06-21 - "Remote GPU, Agent Creation, and Workflow Reconstruction"

> Community skill intake and maintainer-sync release for the 1,681+ skill catalog.

Start here:

- Install: `npx agentic-awesome-skills --help`
- Choose your tool: [README.md#choose-your-tool](README.md#choose-your-tool)
- Best skills by tool: [README.md#best-skills-by-tool](README.md#best-skills-by-tool)
- Bundles: [docs/users/bundles.md](docs/users/bundles.md)

This release packages the June 21 maintainer batch: three new community skills, README source-credit cleanup, generated registry sync, and plugin mirror updates.

## New Skills

- **agent-creator** - creates custom subagents inside plugin structures with persona generation and optional routing skills (PR #727).
- **ax-extract-workflow** - reconstructs the workflow behind past coding-agent artifacts from local ax sessions, commits, skills, and tool traces (PR #730).
- **remote-gpu-trainer** - rented and remote GPU job orchestration with monitoring, teardown safety, spot resilience, checkpoint verification, and DL-debug workflows (PR #729).

## Credits and Source Metadata

- Updated the **Xquik x-twitter-scraper** README credit to match the current X/Twitter data workflow scope (PR #728).
- Added the **Hanyuyuan6/remote-gpu-trainer** community source credit and MIT license provenance for `remote-gpu-trainer`.

## Maintainer Sync

- Synced generated registry artifacts, web catalog data, contributor/source credits, and Codex/Claude plugin mirrors after the merged PR batch.
- Refreshed `apps/web-app/public/llms.txt` so GitHub Pages SEO verification matches the current 1,681+ skill catalog.
- Verified the PR batch through fork-run approvals, source validation, skill review, repository tests, docs security checks, and main registry sync.

## Credits

- **[@Prince-1652](https://github.com/Prince-1652)** for PR #727 (`agent-creator`).
- **[@kriptoburak](https://github.com/kriptoburak)** for PR #728 (Xquik source-credit update).
- **[@Hanyuyuan6](https://github.com/Hanyuyuan6)** and **[Hanyuyuan6/remote-gpu-trainer](https://github.com/Hanyuyuan6/remote-gpu-trainer)** for PR #729 (`remote-gpu-trainer`).
- **[@Necmttn](https://github.com/Necmttn)** and **[Necmttn/ax](https://github.com/Necmttn/ax)** for PR #730 (`ax-extract-workflow`).

## [13.0.0] - 2026-06-20 - "Specialized Plugins and Security Metadata"

> Major installable plugin update for Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, and related AI coding assistants.

Start here:

- Install: `npx agentic-awesome-skills --help`
- Choose your tool: [README.md#choose-your-tool](README.md#choose-your-tool)
- Best skills by tool: [README.md#best-skills-by-tool](README.md#best-skills-by-tool)
- Bundles: [docs/users/bundles.md](docs/users/bundles.md)
- Specialized plugin roadmap: [docs/users/specialized-plugin-roadmap.md](docs/users/specialized-plugin-roadmap.md)

This release packages the June 20 plugin and security-maintenance batch: expanded specialized plugin coverage, seven new bundle plugins built only from existing repository skills, installability metadata for higher-risk skills, CodeQL and CSV security fixes, generated registry sync, and release metadata for the 1,678+ skill catalog.

## Breaking / Installability Changes

- Reclassified high-risk skills including **android-cli**, **apple-notes-search**, **atlas-contract**, **atlas-ledger**, **codex-fable5**, **dos-verify-done-claims**, **macos-screen-recorder**, and **screenstudio-alt** so generated plugin mirrors no longer expose them as safe default installs.
- Removed newly-blocked high-risk skills from the general Codex and Claude plugin mirrors while keeping their canonical source skills in `skills/`.
- Added explicit plugin setup metadata for manual-only skills that require pinned third-party tools, host permissions, or local system access.

## New Specialized Plugin Bundles

- **AAS Accessibility & Inclusive UX** - accessibility audit, screen-reader testing, UI a11y, Playwright, and webapp testing workflows.
- **AAS API Platform Builder** - API design, documentation, auth patterns, OpenAPI, load testing, observability, and backend architecture workflows.
- **AAS AI Product & Evaluation Ops** - agent evaluation, LLM app patterns, analytics, KPI dashboards, Langfuse, A/B tests, and product-management workflows.
- **AAS Data Engineering Platform** - Airflow, dbt, data engineering, database architecture, Postgres best practices, SQL, RAG, embeddings, and vector database workflows.
- **AAS Localization & International Growth** - i18n, hreflang, SEO content, schema markup, analytics, copywriting, and market-research workflows.
- **AAS Privacy & Compliance Engineering** - GDPR, PCI, FSI compliance, privacy-by-design, security audit, and spec-to-code compliance workflows.
- **AAS SaaS Launch & Revenue** - launch strategy, pricing, monetization, referrals, Stripe, email sequences, SEO audit, and SaaS MVP workflows.

## Plugin Bundle Expansion

- Expanded existing AAS bundles with additional existing skills, including prompt engineering, n8n expressions, Zapier/Make patterns, analytics-product, business-analyst, DevOps troubleshooting, Google Docs automation, SEO content planning, multi-platform app workflows, Claude monitoring, UI review, OpenAPI generation, Pydantic models, screen-reader testing, broken-authentication review, Django access review, web security testing, and UI accessibility.
- Updated generated Codex and Claude plugin manifests with richer positioning, recommended audience, exclusions, rationale, and default prompt metadata.
- Refreshed marketplace data and user-facing bundle docs so specialized plugin candidates now reflect 22 evaluated installable bundles.

## Security Fixes

- Hardened **youtube-notetaker** local artifact server path handling, media serving, content-type handling, and write behavior; PATCH writes are disabled by default unless a write token is explicitly configured.
- Hardened **competitor-analysis** HTML stripping to avoid script/style regex bypasses and entity-decoding order issues.
- Replaced mutable or unsafe install guidance in **android-cli**, **apple-notes-search**, **codex-fable5**, and **dos-verify-done-claims** with reviewable, pinned, or manually confirmed setup flows.
- Added prompt-injection guardrails for **loop-library** live prompt-catalog usage and Atlas workspace documents.
- Redacted sensitive Android UI journey logging examples and avoided storing password/token/OTP/payment input values in journey logs.
- Bound ECL harness database service examples to localhost and removed destructive volume deletion from teardown guidance.
- Replaced predictable `/tmp` paths in cleanup/build examples with `mktemp`-based temporary paths.
- Added payment/privacy guardrails to **event-staffing-ordering**.
- Updated Mailtrap and screen-recording related risk labels to avoid safe-install misclassification.

## Maintainer Tooling

- Fixed drift detection normalization so `author:` and `date_added:` are ignored only inside YAML frontmatter, not in meaningful skill body content.
- Added regression coverage for body-level drift detection.
- Clarified **2slides-ppt-generator** dependency setup and removed scanner-triggering API-key placeholder examples.
- Refreshed `apps/web-app/public/social-card.svg` so catalog-count metadata matches the current release surface.

## Maintainer Sync

- Synced generated registry artifacts, plugin mirrors, bundle manifests, web catalog data, README release metadata, specialized plugin roadmap, and marketplace surfaces for the 1,678+ skill catalog.
- Added the repo-local `AGENTS.md` contributor/agent guidance file to the release.
- Verified the release path with validation, generated bundle checks, plugin-compatibility checks, docs security tests, repository tests, targeted self-tests, and whitespace checks.

## [12.10.0] - 2026-06-19 - "External Skill Imports and Email Workflows"

> Installable skill library update for Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, and related AI coding assistants.

Start here:

- Install: `npx agentic-awesome-skills --help`
- Choose your tool: [README.md#choose-your-tool](README.md#choose-your-tool)
- Best skills by tool: [README.md#best-skills-by-tool](README.md#best-skills-by-tool)
- Bundles: [docs/users/bundles.md](docs/users/bundles.md)
- Workflows: [docs/users/workflows.md](docs/users/workflows.md)

This release packages the June 19 follow-up maintainer batch: 32 new skills from manual external imports and community PRs, generated registry sync, and refreshed hosted-catalog SEO metadata for the 1,678+ skill catalog.

## New Skills

- **bugs-are-annoying** - aggressive bug-hunting workflow for logic errors, edge cases, null safety, security flaws, and prioritized `bugs.md` reports (PR #724).
- **Browserbase competitor analysis** - added **competitor-analysis** from `browserbase/skills` for Browserbase-backed competitor discovery, enrichment lanes, screenshots, matrices, and HTML reports.
- **DAIR Academy skills** - imported `dair-ai/dair-academy-plugins` as standalone skills instead of plugins: **image-generator**, **learn**, **lesson-generator**, **llm-council**, **survey-generator**, **wiki-builder**, and **youtube-notetaker**.
- **Loop Library** - added **loop-library** from `Forward-Future/loop-library` for finding, adapting, and designing bounded AI-agent feedback loops with checks, stop rules, guardrails, and handoffs.
- **Mailtrap email skill suite** - added **mailtrap-sending-emails**, **mailtrap-testing-with-sandbox**, **mailtrap-setting-up-sending-domain**, and **mailtrap-managing-contacts** for sending, sandbox testing, DNS/domain setup, and contact operations (PR #725).
- **Matt Pocock workflow suite** - imported 17 workflow skills from `mattpocock/skills`: **ask-matt**, **codebase-design**, **diagnosing-bugs**, **domain-modeling**, **grill-me**, **grill-with-docs**, **grilling**, **handoff**, **improve-codebase-architecture**, **prototype**, **setup-matt-pocock-skills**, **tdd**, **teach**, **to-issues**, **to-prd**, **triage**, and **writing-great-skills**.
- **Yao Meta Skill** - added **yao-meta-skill** from `yaojingang/yao-meta-skill` for governed skill creation, refactoring, evaluation, packaging, review, and distribution workflows.

## Maintainer Sync

- Synced generated registry artifacts, plugin mirrors, web catalog assets, sitemap, contributor data, and release metadata for the 1,678+ skill catalog.
- Refreshed `apps/web-app/public/llms.txt` so GitHub Pages SEO verification matches the current catalog count and release metadata.
- Added README source credits for the official/community external imports from Browserbase, DAIR Academy, Forward Future, Matt Pocock, and Yao Jingang.

## Credits

- **[@Prince-1652](https://github.com/Prince-1652)** for PR #724 (`bugs-are-annoying`).
- **[@dieudonneAwa](https://github.com/dieudonneAwa)** for PR #725 (Mailtrap email skill suite).
- **[Browserbase](https://github.com/browserbase/skills)** for the upstream `competitor-analysis` skill.
- **[DAIR.AI](https://github.com/dair-ai/dair-academy-plugins)** for the upstream DAIR Academy skill workflows.
- **[Forward Future](https://github.com/Forward-Future/loop-library)** for the upstream Loop Library skill.
- **[Matt Pocock](https://github.com/mattpocock/skills)** for the upstream workflow skill suite.
- **[Yao Jingang](https://github.com/yaojingang/yao-meta-skill)** for the upstream `yao-meta-skill` workflow.

## [12.9.0] - 2026-06-19 - "Design Skills and Registry Quality Tools"

> Installable skill library update for Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, and related AI coding assistants.

Start here:

- Install: `npx agentic-awesome-skills --help`
- Choose your tool: [README.md#choose-your-tool](README.md#choose-your-tool)
- Best skills by tool: [README.md#best-skills-by-tool](README.md#best-skills-by-tool)
- Bundles: [docs/users/bundles.md](docs/users/bundles.md)
- Workflows: [docs/users/workflows.md](docs/users/workflows.md)

This release packages the June 19 maintainer batch: 51 new canonical skills, a production QA skill rewrite, optional registry quality tooling, generated catalog sync, and the hosted catalog refreshed to 1,646+ skills.

## New Skills

- **design-it** - a large design-direction suite covering 3D UI, AI-native UI, aurora UI, bento layouts, brutalism, cyberpunk, dashboards, data-dense interfaces, editorial design, glassmorphism, gradients, material design, minimalism, neumorphism, retro styles, spatial UI, Swiss design, typography-first design, vaporwave, Y2K, and related visual systems (PR #717).
- **android-ui-journey-testing** - Android UI journey testing workflow for validating navigation, state, screenshots, and mobile flows (PR #721).
- **tools-page-seo-optimizer** - 11-phase SEO workflow for tool and feature pages, including positioning, keyword targeting, metadata, schema, internal links, and launch checks (PR #722).

## Skill Fixes

- Reworked **vibecode-production-qa-validator** into a 13-phase conditional production QA workflow for fullstack Next.js apps, covering build verification, SEO tags, OG images, favicon checks, API auth, performance, database state, cleanup, and launch readiness (PR #719).

## Maintainer Tooling

- Added optional Python registry quality tooling for skill scoring, security scanning, drift detection, and consolidated registry reports, with schema docs and tests (PR #718).
- Added scripts for `score:skills`, `security:scan`, `drift:check`, `drift:update`, and `registry:report` without changing the normal PR merge gates.

## Maintainer Sync

- Synced generated registry artifacts, plugin mirrors, web catalog assets, sitemap, contributor data, and release metadata for the 1,646+ skill catalog.
- Removed an unimported README-only NotFair source entry so community/source credits continue to represent repositories actually imported, mirrored, or used by this repo.
- Verified the release preflight path, including reference validation, repo-state sync, tests, web-app install/build, and npm package dry-run.

## Credits

- **[@Prince-1652](https://github.com/Prince-1652)** for PR #717 (`design-it` suite).
- **[@GeekLuffy](https://github.com/GeekLuffy)** for PR #721 (`android-ui-journey-testing`).
- **[@WHOISABHISHEKADHIKARI](https://github.com/WHOISABHISHEKADHIKARI)** for PR #722 (`tools-page-seo-optimizer`) and PR #719 (`vibecode-production-qa-validator` rewrite).
- **[@fkauanGIT](https://github.com/fkauanGIT)** for PR #718 (registry quality tooling).

## [12.8.0] - 2026-06-17 - "Community Skills and Maintainer Fixes"

> Installable skill library update for Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, and related AI coding assistants.

Start here:

- Install: `npx agentic-awesome-skills --help`
- Choose your tool: [README.md#choose-your-tool](README.md#choose-your-tool)
- Best skills by tool: [README.md#best-skills-by-tool](README.md#best-skills-by-tool)
- Bundles: [docs/users/bundles.md](docs/users/bundles.md)
- Workflows: [docs/users/workflows.md](docs/users/workflows.md)

This release packages the June 17 maintainer batch: 11 merged PRs, six issue-closing workflow fixes, new community skill families, maintainer safety edits before merge, and a generated catalog refresh to 1,595+ skills.

## New Skills

- **super-code** - a multi-language coding skill with 16 companion subskills for Bash, C, C++, C#, Dart, Elixir, Go, Java, Kotlin, PHP, Python, Ruby, Rust, Scala, Swift, and TypeScript (PR #701).
- **apple-notes-search** - Apple Notes MCP search workflow for local note discovery, with maintainer-added limitations, README source credit, safer Bun setup guidance, and Full Disk Access path guidance (PR #703).
- **Conner K Ward skill set** - **ckw-design**, **deterministic-design**, **lookdev**, **lookdev-auto**, **macos-screen-recorder**, **screenstudio-alt**, and **web-media-getter**, all merged with README credits and added limitations sections (PR #704).
- **pr-merge-champion** - pull request merge review and maintainer workflow guidance for checking PR readiness, risk, and merge hygiene (PR #691).

## Skill Fixes

- Tightened **youtube-seo-optimizer** badge guidance by addressing exact-match tag count and Shorts exemption feedback (PR #700).
- Fixed the duplicate **Extension Architecture** heading in **browser-extension-builder** (PR #706, closes #705).
- Added missing **astropy** reference stubs that point users to the appropriate upstream Astropy documentation areas (PR #708, closes #707).
- Added category-level scoring guidance before **schema-markup** eligibility bands (PR #710, closes #709).
- Added category-level scoring guidance before **programmatic-seo** feasibility bands (PR #712, closes #711).
- Made **lint-and-validate** quality-loop commands ecosystem-aware instead of Node.js-only (PR #714, closes #713).
- Added a concrete **ab-test-setup** tracking verification procedure before Gate 8 (PR #716, closes #715).

## Maintainer Sync

- Synced generated registry artifacts, plugin mirrors, web catalog assets, sitemap, and release metadata for the 1,595+ skill catalog.
- Refreshed `apps/web-app/public/llms.txt` so GitHub Pages SEO verification matches the current catalog count and v12.8.0 release metadata.
- Left PR #702, the AI Skill Registry validation framework, open for contributor follow-up because it combines broad Python tooling, a parallel .NET CLI, baseline behavior, and release-surface changes that should be split before merge.

## Credits

- **[@Prince-1652](https://github.com/Prince-1652)** for PR #701 (`super-code`).
- **[@connerkward](https://github.com/connerkward)** and the referenced Conner K Ward upstream projects for PR #703 (`apple-notes-search`) and PR #704 (`ckw-design`, `deterministic-design`, `lookdev`, `lookdev-auto`, `macos-screen-recorder`, `screenstudio-alt`, `web-media-getter`).
- **[@himanshu-2l](https://github.com/himanshu-2l)** for PR #691 (`pr-merge-champion`).
- **[@WHOISABHISHEKADHIKARI](https://github.com/WHOISABHISHEKADHIKARI)** for PR #700 (`youtube-seo-optimizer` fixes).
- **[@specterslient95-lgtm](https://github.com/specterslient95-lgtm)** for PRs #706, #708, #710, #712, #714, and #716, which closed issues #705, #707, #709, #711, #713, and #715.

## [12.7.0] - 2026-06-16 - "CrossFrame Suite and Workflow Fixes"

> Installable skill library update for Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, and related AI coding assistants.

Start here:

- Install: `npx agentic-awesome-skills --help`
- Choose your tool: [README.md#choose-your-tool](README.md#choose-your-tool)
- Best skills by tool: [README.md#best-skills-by-tool](README.md#best-skills-by-tool)
- Bundles: [docs/users/bundles.md](docs/users/bundles.md)
- Workflows: [docs/users/workflows.md](docs/users/workflows.md)

This release packages the June 16 maintainer batch: three accepted community PRs, the CrossFrame skill suite, workflow heading fixes, generated registry sync, and the hosted catalog refreshed to 1,569+ skills.

## New Skills

- **youtube-seo-optimizer** - YouTube and podcast SEO workflow for keyword research, metadata generation, transcript repurposing, and content optimization.
- **brave-man** - project-specification interview workflow that slows down vague build requests and turns clarified requirements into an implementation prompt.
- **crossframe** and companion skills - Chinese-canonical structural diagnosis, dialogue, essay, debate, teaching, review, notebook, public-issue, organization, and casebook workflows.

## Fixes

- Fixed **ab-test-setup** heading levels so workflow phases 3-8 render as peers instead of nesting under Pre-Requisites.
- Fixed **apify-actorization** step numbering after schema configuration by renumbering local testing and deployment to Steps 7 and 8.
- Refreshed `llms.txt` SEO metadata so Pages verification matches the current 1,569+ skill catalog.

## Improvements

- Synced generated registry artifacts, plugin mirrors, web catalog assets, sitemap, and release metadata for the 1,569+ skill catalog.
- Approved and re-ran maintainer-required fork checks for remaining community PRs, leaving PR #691 open until its PR body and Quality Bar Checklist are completed.

## Credits

- **[@WHOISABHISHEKADHIKARI](https://github.com/WHOISABHISHEKADHIKARI)** for PR #698 (`youtube-seo-optimizer`).
- **[@Prince-1652](https://github.com/Prince-1652)** for PR #696 (`brave-man`).
- **[@xi-kari](https://github.com/xi-kari)** and **[xi-kari/crossframe-skill](https://github.com/xi-kari/crossframe-skill)** for PR #693 (`crossframe` suite).
- **[@specterslient95-lgtm](https://github.com/specterslient95-lgtm)** for reporting the `ab-test-setup` and `apify-actorization` workflow structure issues.

## [12.6.0] - 2026-06-15 - "Community Research Skills and Dependency Hardening"

> Installable skill library update for Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, and related AI coding assistants.

Start here:

- Install: `npx agentic-awesome-skills --help`
- Choose your tool: [README.md#choose-your-tool](README.md#choose-your-tool)
- Best skills by tool: [README.md#best-skills-by-tool](README.md#best-skills-by-tool)
- Bundles: [docs/users/bundles.md](docs/users/bundles.md)
- Workflows: [docs/users/workflows.md](docs/users/workflows.md)

This release packages the June 15 maintainer batch: five accepted community PRs, a web-app dependency security refresh, generated registry sync, and the hosted catalog refreshed to 1,555+ skills.

## New Skills

- **android-cli** - Android CLI workflow guidance for SDK management, project creation, emulator control, screenshots, layout inspection, and XML journey tests.
- **codex-fable5** - community skill adapted from FableCodex for structured coding-agent workflows.
- **accint-solve** - AccInt MCP workflow guidance for retrieve-first solving, commitment frames, continuation handling, and evidence-based closure.
- **sharp-coder** - concise coding discipline skill combining surgical edit thinking with terse response patterns.
- **efficient-web-research** - token-efficient web research protocol for URLs, GitHub repositories, search queries, multi-URL lists, and file-backed retrieval.

## Security

- Refreshed the web-app lockfile to resolve GitHub Dependabot alerts for vulnerable transitive dependencies: `@babel/core`, `form-data`, `js-yaml`, and `ws`.
- Verified both root and web-app npm audit surfaces report zero vulnerabilities after the refresh.

## Improvements

- Added missing `android-cli` limitations before merging PR #685.
- Normalized PR #686 metadata so the source-only quality gate could run on a fresh pull-request event.
- Synced generated registry artifacts, plugin mirrors, web catalog assets, sitemap, `llms.txt`, and release metadata for the 1,555+ skill catalog.

## Credits

- **[@GeekLuffy](https://github.com/GeekLuffy)** for PR #685 (`android-cli`).
- **[@baskduf](https://github.com/baskduf)** and **[baskduf/FableCodex](https://github.com/baskduf/FableCodex)** for PR #686 (`codex-fable5`).
- **[@maxbaluev](https://github.com/maxbaluev)** and **[maxbaluev/accreted-intelligence](https://github.com/maxbaluev/accreted-intelligence)** for PR #687 (`accint-solve`).
- **[@Prince-1652](https://github.com/Prince-1652)** for PR #688 (`sharp-coder`) and PR #690 (`efficient-web-research`).

## [12.5.0] - 2026-06-14 - "Security Remediation and Agent Harness Batch"

> Installable skill library update for Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, and related AI coding assistants.

Start here:

- Install: `npx agentic-awesome-skills --help`
- Choose your tool: [README.md#choose-your-tool](README.md#choose-your-tool)
- Best skills by tool: [README.md#best-skills-by-tool](README.md#best-skills-by-tool)
- Bundles: [docs/users/bundles.md](docs/users/bundles.md)
- Workflows: [docs/users/workflows.md](docs/users/workflows.md)

This release packages the June 14 maintainer batch: confirmed Codex Security and GitHub Dependabot remediations, four accepted community PRs, source-only registry sync, and the web catalog refreshed to 1,550+ skills.

## New Skills

- **pagespeed-enhancer** - Lighthouse/PageSpeed audit and remediation workflow across performance, accessibility, best practices, and SEO.
- **lovable-cleanup** - cleanup workflow for removing Lovable scaffolding from Vite and React projects.
- **dos-verify-done-claims** - done-claim verification workflow that checks shipped/fixed claims against deterministic git evidence.
- **monopoly** - senior system-design engineering skill with nested references for architecture patterns, scale benchmarks, security checklist, and technology selection.
- **ecl-harness-engineer** - ECL Agent Harness creation and audit workflow for `AGENTS.md`, change tracking, repository guidance, lint checks, CI gates, and handoff docs.

## Security

- Remediated confirmed Codex Security findings across external CLI install guidance, remote installer review steps, Android token-storage guidance, Atlas untrusted workspace instructions, installer symlink pruning, and stale/broken skill examples.
- Updated Vite-related dependencies to remove the GitHub Dependabot/esbuild alert path in the web app and Loki example lockfiles.
- Added regression checks for unsafe command guidance, untrusted instruction precedence, Android plaintext token storage, installer symlink pruning, and 2slides CLI examples.

## Improvements

- Added maintainer fixes for README source credits, PR quality-bar metadata, and missing limitations discovered during the PR merge batch.
- Synced generated registry artifacts, plugin mirrors, web catalog assets, sitemap, and release metadata for the 1,550+ skill catalog.
- Preserved the source-only contributor contract while keeping `main` as the owner of generated registry artifacts.

## Credits

- **[@WHOISABHISHEKADHIKARI](https://github.com/WHOISABHISHEKADHIKARI)** for PR #683 (`pagespeed-enhancer`, `lovable-cleanup`, and author metadata).
- **[@anthony-chaudhary](https://github.com/anthony-chaudhary)** and **[anthony-chaudhary/dos-kernel](https://github.com/anthony-chaudhary/dos-kernel)** for PR #679 (`dos-verify-done-claims`).
- **[@Prince-1652](https://github.com/Prince-1652)** for PR #684 (`monopoly`).
- **[@qinghui316](https://github.com/qinghui316)** and **[qinghui316/ecl-harness-engineer](https://github.com/qinghui316/ecl-harness-engineer)** for PR #678 (`ecl-harness-engineer`).

## [12.4.0] - 2026-06-12 - "Community Skill Batch and Web Catalog Sync"

> Installable skill library update for Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, and related AI coding assistants.

Start here:

- Install: `npx agentic-awesome-skills --help`
- Choose your tool: [README.md#choose-your-tool](README.md#choose-your-tool)
- Best skills by tool: [README.md#best-skills-by-tool](README.md#best-skills-by-tool)
- Bundles: [docs/users/bundles.md](docs/users/bundles.md)
- Workflows: [docs/users/workflows.md](docs/users/workflows.md)

This release packages the June 12 maintainer batch: seven accepted community PRs, finance compliance and academic research workflows, Atlas long-running-agent integrity skills, refreshed Polis Protocol install guidance, and a web catalog sync to 1,541+ skills.

## New Skills

- **agent-squad** - multi-persona development squad workflows for coordinating specialized AI roles across planning, implementation, review, and delivery.
- **not-a-vibe-coder** - disciplined engineering workflow guidance for avoiding vague implementation loops and keeping AI-assisted coding grounded in requirements, tests, and review.
- **fsi-compliance-checker** - PCI-DSS v4.0 and MAS TRM compliance review guidance for financial-services systems.
- **papers-skill** - academic paper research workflow for finding, reading, summarizing, and organizing scholarly sources.
- **atlas-contract** - long-running agent contract workflow for preserving task intent, scope, evidence, and acceptance criteria.
- **atlas-ledger** - execution-ledger workflow for tracking decisions, state changes, validation, and handoff evidence during extended agent tasks.

## Improvements

- Upgraded **zipai-optimizer** to v14.0 guidance for extreme token optimization workflows.
- Updated **polis-protocol** to v2 with always-latest PyPI install guidance, Polis CLI usage, and a corrected skill path.
- Added missing README credits, provenance metadata, risk labels, and `## Limitations` sections while repairing accepted community PRs.
- Synced generated registry artifacts, web catalog assets, sitemap, `llms.txt`, social-card copy, and SEO verification to the 1,541+ skill catalog.
- Closed PR #671 because it remained conflicted and only touched generated/presentation assets rather than a mergeable skill contribution.

## Credits

- **[@nickdesi](https://github.com/nickdesi)** for PR #674 (`zipai-optimizer` v14.0).
- **[@Prince-1652](https://github.com/Prince-1652)** for PR #673 (`not-a-vibe-coder`) and PR #669 (`agent-squad`).
- **[@timwukp](https://github.com/timwukp)** for PR #677 (`fsi-compliance-checker`).
- **[@xwmxcz](https://github.com/xwmxcz)** for PR #668 (`papers-skill`).
- **[@yehudalevy-collab](https://github.com/yehudalevy-collab)** for PR #667 (`polis-protocol` v2).
- **[@wede-wx](https://github.com/wede-wx)** and **[wede-wx/atlas](https://github.com/wede-wx/atlas)** for PR #675 (`atlas-contract` and `atlas-ledger`).

## [12.3.0] - 2026-06-10 - "Android, Unship, 40K Stars, and Security Hardening"

> Community release for the June 10 maintainer batch, installer hardening, and the repository crossing 40K GitHub stars.

Start here:

- Install: `npx agentic-awesome-skills --help`
- Choose your tool: [README.md#choose-your-tool](README.md#choose-your-tool)
- Best skills by tool: [README.md#best-skills-by-tool](README.md#best-skills-by-tool)
- Bundles: [docs/users/bundles.md](docs/users/bundles.md)
- Workflows: [docs/users/workflows.md](docs/users/workflows.md)

This release accepts the validated June 10 community PRs, refreshes the catalog with Android and shipping workflows, and celebrates the repository passing **40,000 GitHub stars**. At release time the live repository count was 40,206 stars.

## New Skills

- **android-dev** - end-to-end Android development workflow guidance, including project setup, build/debug loops, testing, release preparation, and production quality checks.
- **unship** - product and codebase teardown workflow for deprecating features, removing dead paths, and shipping safer cleanup plans.

## Security

- Hardened the installer so nested skill installs refuse symlinked intermediate destination directories instead of copying outside the selected install root.
- Added regression coverage proving Antigravity installs cannot escape through pre-existing target-path symlinks.
- Tightened `accesslint-diff` branch-switching guidance so branch names stay quoted, option-like names are rejected, and the branch ref must resolve before `git switch`.
- Removed unsupported `2slides-ppt-generator` narration flags from root and plugin docs, aligning examples with the actual script interface.

## Improvements

- Updated `event-staffing-ordering` to remove the stale `request_quote` action from implementation references.
- Synced the accepted PR batch on `main`; PR #642 remains open because it is still conflicting and targets non-canonical generated paths.

## Credits

- **[@kissmyabs32](https://github.com/kissmyabs32)** for PR #666 (`event-staffing-ordering` cleanup).
- **[@mbenhard](https://github.com/mbenhard)** and **[mbenhard/unship](https://github.com/mbenhard/unship)** for PR #663 (`unship`).
- **[@Prince-1652](https://github.com/Prince-1652)** for PR #664 (`android-dev`).
- Thank you to every contributor, issue reporter, user, and stargazer who helped the project reach 40K GitHub stars.

## [12.2.1] - 2026-06-07 - "Security Scan Follow-up"

> Patch release for the June 7 security scan remediation after `12.2.0`.

## Security

- Hardened `user-thoughts` runtime file handling against symlink traversal and realpath escapes inside `.ustht/`.
- Fixed tar archive validation to prefer PAX `path` / `linkpath` headers before GNU long-name headers.
- Replaced risky documentation examples for unquoted Git branches, placeholder `git add`, predictable `/tmp` installer paths, token-printing Vercel commands, and unsafe JSON-LD injection.
- Removed public Google and Bing site-verification tokens from the web app.
- Raised risk labels and plugin metadata for external-code and remote-execution skills, including `runapi-cli`, `open-dynamic-workflows`, and `polis-protocol`.

## Improvements

- Marked `2slides-ppt-generator` plugin setup as manual with declared Python requirements.
- Fixed broken plugin bundle links and the mobile plugin skill list.
- Regenerated plugin compatibility reports, skill indexes, web assets, and plugin mirrors after the remediation.

## [12.2.0] - 2026-06-07 - "Education, Media, Workflow, and Creative Skill Intake"

> Installable skill library update for Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, and related AI coding assistants.

Start here:

- Install: `npx agentic-awesome-skills --help`
- Choose your tool: [README.md#choose-your-tool](README.md#choose-your-tool)
- Best skills by tool: [README.md#best-skills-by-tool](README.md#best-skills-by-tool)
- Bundles: [docs/users/bundles.md](docs/users/bundles.md)
- Workflows: [docs/users/workflows.md](docs/users/workflows.md)

This release packages the June 7 maintainer batch: accepted community PRs for education, media processing, workflow orchestration, media-generation APIs, and article illustration workflows. The catalog is synced to 1,525+ skills, plugin mirrors are refreshed, and the hosted web-app SEO metadata now matches the current catalog count.

## New Skills

- **cv-generator** - ATS-ready CV and resume generation guidance for FlowCV, Canva, and structured career-document workflows.
- **open-dynamic-workflows** - dynamic multi-agent workflow orchestration guidance for planning, parallel execution, and adversarial verification.
- **video-content-extractor** - FFmpeg and Tesseract OCR workflows for extracting timestamped screen text and structured Markdown reports from MP4 videos.
- **runapi-cli** - official RunAPI CLI guidance for generating AI images, videos, music, audio, and related model API jobs.
- **article-illustrations** - Grav-style hand-drawn article illustration workflow with whiteboard sketches, sparse annotations, visual metaphors, and QA checks.

## Improvements

- Refined `examprep-ai` release metadata and education category support as part of the accepted education skill update.
- Added README source credits and structured provenance metadata for newly imported external/community skills.
- Synced generated registry, catalog, compatibility reports, plugin mirrors, docs, sitemap, and web assets for the 1,525-skill catalog.
- Updated web-app home metadata, `llms.txt`, social preview copy, prerender fallback text, and SEO verification tests from `1,520+` to `1,525+`.
- Kept PR #642 open because it still targets a non-canonical shadow path and includes generated star-history noise instead of the live registry pipeline.

## Credits

- **[@WHOISABHISHEKADHIKARI](https://github.com/WHOISABHISHEKADHIKARI)** for PR #658 (`cv-generator` and `examprep-ai` refinements).
- **[@Suraj1235](https://github.com/Suraj1235)** and **[Suraj1235/open-dynamic-workflows](https://github.com/Suraj1235/open-dynamic-workflows)** for PR #659 (`open-dynamic-workflows`).
- **[@274326424](https://github.com/274326424)** and **[274326424/video-content-extractor](https://github.com/274326424/video-content-extractor)** for PR #660 (`video-content-extractor`).
- **[@runapi-builder](https://github.com/runapi-builder)** and **[runapi-ai/cli-skill](https://github.com/runapi-ai/cli-skill)** for PR #661 (`runapi-cli`).
- **[@vipin-si](https://github.com/vipin-si)** and **[vipin-si/article-illustrations](https://github.com/vipin-si/article-illustrations)** for PR #662 (`article-illustrations`).

## [12.1.0] - 2026-06-05 - "Community Skills, Release Sync, and Dependency Hardening"

> Installable skill library update for Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, and related AI coding assistants.

Start here:

- Install: `npx agentic-awesome-skills --help`
- Choose your tool: [README.md#choose-your-tool](README.md#choose-your-tool)
- Best skills by tool: [README.md#best-skills-by-tool](README.md#best-skills-by-tool)
- Bundles: [docs/users/bundles.md](docs/users/bundles.md)
- Workflows: [docs/users/workflows.md](docs/users/workflows.md)

This release packages the June 5 maintainer batch: accepted community PRs, dependency security updates, web-app SEO count fixes, generated registry sync, and data-use guardrails for scraping-oriented documentation. The catalog is synced to 1,520+ skills.

## New Skills

- **antigravity-agent-manager** - agent lifecycle and project orchestration guidance for Antigravity workflows.
- **linkedin-content-generator** - LinkedIn post, carousel, newsletter, and content-calendar generation helpers.
- **event-staffing-ordering** - staffing-order workflow guidance for event operations.
- **event-staffing-compliance** - compliance review guidance for event staffing workflows.
- **2slides-ppt-generator** - 2Slides API workflows for generating, exporting, and narrating presentation decks.
- **examprep-ai** - education and exam-preparation assistant workflows.
- **hasdata** - HasData API workflows for compliant web-data collection.
- **hasdata-cli** - HasData CLI workflows with safer install guidance and data-use guardrails.
- **anti-sycophancy** - prompt and review patterns for reducing agreement bias in AI assistants.
- **permission-manager** - permission review and approval-flow guidance for agent work.
- **skill-suggester** - skill recommendation workflow for routing tasks to relevant playbooks.
- **smart-git-automation** - Git automation patterns for safer repository operations.

## Improvements

- Updated React Router dependencies to resolve the current high-severity Dependabot/audit findings.
- Hardened `vercel-optimize` sanitizer coverage and star-history refresh automation.
- Fixed web-app SEO count verification after the catalog grew to 1,520+ skills.
- Synced generated registry, catalog, compatibility reports, plugin mirrors, docs, sitemap, and web assets for the 1,520-skill catalog.
- Tightened scraping-related wording and documentation safety guidance for HasData skills.

## Credits

- **[@PzocikErwin](https://github.com/PzocikErwin)** for PR #652 (`antigravity-agent-manager`).
- **[@sarveshtalele](https://github.com/sarveshtalele)** for PR #654 (`linkedin-content-generator`).
- **[@kissmyabs32](https://github.com/kissmyabs32)** for PR #655 (`event-staffing-ordering`, `event-staffing-compliance`).
- **[@2slides](https://github.com/2slides)** for PR #656 (`2slides-ppt-generator`).
- **[@WHOISABHISHEKADHIKARI](https://github.com/WHOISABHISHEKADHIKARI)** for PR #657 (`examprep-ai`).
- **[@valka465](https://github.com/valka465)** for PR #651 (`hasdata`, `hasdata-cli`).
- **[@FrancoStino](https://github.com/FrancoStino)** and **[mskadu/opencode-agent-skills](https://github.com/mskadu/opencode-agent-skills)** for PR #653 (`anti-sycophancy`, `permission-manager`, `skill-suggester`, `smart-git-automation`).

## [12.0.0] - 2026-06-03 - "Specialized Plugins, Discovery SEO, and Community Skill Intake"

> Installable skill library update for Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, and related AI coding assistants.

Start here:

- Install: `npx agentic-awesome-skills --help`
- Choose your tool: [README.md#choose-your-tool](README.md#choose-your-tool)
- Best skills by tool: [README.md#best-skills-by-tool](README.md#best-skills-by-tool)
- Bundles: [docs/users/bundles.md](docs/users/bundles.md)
- Workflows: [docs/users/workflows.md](docs/users/workflows.md)

This release packages the June 2-3 maintainer work into a major catalog update: specialized Codex bundle plugins, stronger GitHub/AI discovery metadata, webmaster verification, star-history refreshes, and the accepted community PR batch. It keeps PR #642 open because it still targets a non-canonical shadow path rather than the live registry pipeline.

## New Skills

- **skill-issue** - activation-audit workflow for grading skill descriptions, diagnosing prompt matching, and finding collision clusters before a skill fails to fire.
- **polis-protocol** - multi-agent coordination workflow using capability cards, routing history, and protocol amendments.
- **accesslint-scan** - full-page accessibility scans through AccessLint Chrome and CLI tooling.
- **accesslint-diff** - baseline-vs-branch accessibility regression review for changed pages.
- **accesslint-audit** - issue-focused accessibility audit workflow for larger remediation passes.
- **composition-patterns** - React composition guidance for compound components, explicit variants, state boundaries, and React 19 patterns.
- **debugging-toolkit** - structured debugging workflow for reproducible traces, hypotheses, and fixes.
- **deploy-to-vercel** - Vercel deployment workflow with CLI/scripted project setup.
- **python-development** - Python project workflow guidance for implementation, testing, and environment hygiene.
- **react-native-skills** - React Native rules for performance, UI primitives, navigation, state, and Expo-friendly implementation.
- **tdd-workflows** - test-first development workflow for small, verified changes.
- **vercel-cli-with-tokens** - token-aware Vercel CLI operations for automation contexts.
- **vercel-optimize** - deep Vercel performance and cost optimization workflow with scanners, gates, support topics, and report rendering.
- **vercel-react-view-transitions** - React/Next.js View Transitions guidance and implementation recipes.

## Improvements

- Added specialized Codex bundle plugins for agent/MCP building, automation, data analytics, DevOps/cloud, documents/presentations, marketing/SEO/growth, and related high-signal workflows.
- Refreshed plugin marketplace manifests, editorial bundle docs, specialized-plugin documentation, and candidate analysis so the plugin direction is visible from the README and docs.
- Improved AI and search discovery signals with stronger repository metadata, prerendered home/catalog metadata, a specialized plugin landing page, and a live SEO discovery smoke check.
- Added Bing and Google webmaster verification assets and standardized the sitemap namespace for crawler compatibility.
- Updated the star-history chart and removed the old contributor-grid explainer from the README.
- Replaced deprecated `shadcn-ui` CLI references with the current `shadcn` command in the Radix UI design-system guidance.
- Synced generated registry, catalog, compatibility reports, plugin mirrors, docs, sitemap, web assets, and SEO skill-count claims for the 1,508-skill catalog.
- Fixed the web app SEO verifier after the catalog grew from `1,494+` to `1,508+`, restoring the Pages deploy workflow to green.

## Credits

- **[@mishanefedov](https://github.com/mishanefedov)** and **[mishanefedov/skill-issue](https://github.com/mishanefedov/skill-issue)** for PR #646 (`skill-issue`).
- **[@FrancoStino](https://github.com/FrancoStino)** for PR #647 (community skills and aliases for SkillPointer coverage).
- **[@yehudalevy-collab](https://github.com/yehudalevy-collab)** and **[yehudalevy-collab/polis-protocol](https://github.com/yehudalevy-collab/polis-protocol)** for PR #648 (`polis-protocol`).
- **[@PzocikErwin](https://github.com/PzocikErwin)** for PR #649 (`shadcn` CLI documentation refresh).

## [11.11.0] - 2026-06-02 - "User Thoughts, MiniMax M3, and Registry Hardening"

> Installable skill library update for Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, and related AI coding assistants.

Start here:

- Install: `npx agentic-awesome-skills --help`
- Choose your tool: [README.md#choose-your-tool](README.md#choose-your-tool)
- Best skills by tool: [README.md#best-skills-by-tool](README.md#best-skills-by-tool)
- Bundles: [docs/users/bundles.md](docs/users/bundles.md)
- Workflows: [docs/users/workflows.md](docs/users/workflows.md)

This release merges the accepted maintainer batch from June 2, adds project-local user intent persistence, updates MiniMax CLI guidance for MiniMax-M3, fixes the `agy` installer layout, and closes the current Dependabot critical alerts.

## New Skills

- **user-thoughts** - project-local mdbase memory for persisting user decisions, constraints, UI/UX rationale, backlog items, and project preferences across sessions and agents.

## Improvements

- Updated `mmx-cli` documentation so chat workflows point at MiniMax-M3 as the default model.
- Added batch output guidance across the accepted SEO and production QA skill updates.
- Normalized `user-thoughts` source metadata, README attribution, runtime templates, references, scripts, and plugin mirrors in English for public catalog use.
- Fixed `agy` installer guidance so Antigravity installs use directory-based skill layouts instead of flat markdown files.
- Bumped the web app Vitest stack to close the critical Dependabot alerts and verified `npm audit` returns zero open vulnerabilities.
- Synced generated registry, catalog, compatibility reports, plugin mirrors, docs, sitemap, and web assets for the 1,494-skill catalog.

## Credits

- **[@JularDepick](https://github.com/JularDepick)** and **[JularDepick/user-thoughts.SKILL](https://github.com/JularDepick/user-thoughts.SKILL)** for PR #639 (`user-thoughts`).
- **[@octo-patch](https://github.com/octo-patch)** for PR #640 (`mmx-cli` MiniMax-M3 guidance).
- **[@WHOISABHISHEKADHIKARI](https://github.com/WHOISABHISHEKADHIKARI)** for PR #641 (batch output updates).

## [11.10.0] - 2026-05-31 - "SEO, Yield, YouTube, and Release Hardening"

> Installable skill library update for Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, and related AI coding assistants.

Start here:

- Install: `npx agentic-awesome-skills --help`
- Choose your tool: [README.md#choose-your-tool](README.md#choose-your-tool)
- Best skills by tool: [README.md#best-skills-by-tool](README.md#best-skills-by-tool)
- Bundles: [docs/users/bundles.md](docs/users/bundles.md)
- Workflows: [docs/users/workflows.md](docs/users/workflows.md)

This release merges the accepted community PRs from the current maintainer batch, adding SEO production workflows, passive-income analysis, grounded math-spec extraction, AI disruption planning, and API-backed YouTube research.

## New Skills

- **nextjs-seo-indexing** - Next.js indexing diagnostics and production SEO remediation for metadata, rendering, canonicals, sitemaps, robots, and Search Console workflows.
- **schema-markup-generator** - structured-data generation and validation for products, articles, FAQs, breadcrumbs, organizations, local businesses, and rich-result eligibility.
- **social-metadata-hardening** - Open Graph, Twitter/X card, preview-image, and share-surface hardening for production web pages.
- **vibe-code-cleanup** - production cleanup workflow for AI-generated web apps, removing placeholders, fragile logic, and demo-only artifacts before launch.
- **vibecode-production-qa-validator** - launch QA for AI-assisted web builds across SEO, accessibility, copy, responsive behavior, performance, and deployment readiness.
- **yield-intelligence** - passive-income portfolio analysis across Treasuries, dividend ETFs, REITs, and preferred stocks.
- **doc2math** - grounded conversion of narrative technical documents into Mathematical Problem Specifications.
- **moatmri** - AI disruption pressure mapping with 10-vector exposure scoring and a 90-day defensive plan.
- **youtube-full** - TranscriptAPI-backed YouTube transcript, search, channel, playlist, and monitoring workflows for cloud-safe video research.

## Improvements

- Added batch output options and refreshed generated registry, catalog, compatibility, plugin mirror, documentation, and web assets for the expanded catalog.
- Hardened unsafe skill guidance and made security hygiene tests self-contained for CI.
- Improved `agy install` handling and Windows test portability.
- Updated the star history chart and release-state metadata.

## Credits

- **[@WHOISABHISHEKADHIKARI](https://github.com/WHOISABHISHEKADHIKARI)** for PR #638 (`nextjs-seo-indexing`, `schema-markup-generator`, `social-metadata-hardening`, `vibe-code-cleanup`, `vibecode-production-qa-validator`, and SEO batch output updates).
- **[@KyleMillion](https://github.com/KyleMillion)** and **[IntuiTek¹](https://intuitek.ai)** for PR #637 (`yield-intelligence`, `doc2math`, `moatmri`).
- **[@therohitdas](https://github.com/therohitdas)** and **[ZeroPointRepo/youtube-skills](https://github.com/ZeroPointRepo/youtube-skills)** for PR #633 (`youtube-full`).

## [11.9.0] - 2026-05-30 - "Container, CI, Market, and Wallet Guard Skills"

> Installable skill library update for Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, and related AI coding assistants.

Start here:

- Install: `npx agentic-awesome-skills --help`
- Choose your tool: [README.md#choose-your-tool](README.md#choose-your-tool)
- Best skills by tool: [README.md#best-skills-by-tool](README.md#best-skills-by-tool)
- Bundles: [docs/users/bundles.md](docs/users/bundles.md)
- Workflows: [docs/users/workflows.md](docs/users/workflows.md)

This release merges the accepted community and official skill PRs from the current maintainer batch, adding container hardening, advanced GitHub Actions workflows, Longbridge market-data guidance, and paid-inference wallet guards.

## New Skills

- **container-security-hardening** - Docker/container image and runtime hardening for base images, CVE scanning, SBOM/signing, seccomp/AppArmor, and Kubernetes pod-security controls.
- **github-actions-advanced** - production-grade GitHub Actions CI/CD design, debugging, reusable workflows, OIDC authentication, caching, environments, secrets, and release automation.
- **longbridge** - official Longbridge Securities market-data workflow for quotes, charts, fundamentals, portfolios, options, and trilingual HK/US/A-share/SG market analysis.
- **runaway-guard** - cost-safety discipline for paid AI/inference APIs with per-run, per-day, iteration, concurrency, and provider-dashboard wallet caps.

## Improvements

- Normalized incoming PR metadata, source credits, and security-sensitive install snippets before merge so maintainer CI stayed green.
- Synced generated registry, catalog, compatibility, plugin mirror, documentation, and web assets for the expanded skill catalog.

## Credits

- **[@sahilaghara1911](https://github.com/sahilaghara1911)** for PR #632 (`container-security-hardening`) and PR #631 (`github-actions-advanced`).
- **[@hogan-yuan](https://github.com/hogan-yuan)** and **[longbridge/skills](https://github.com/longbridge/skills)** for PR #630 (`longbridge`).
- **[@morsechimwai](https://github.com/morsechimwai)** and **[morsechimwai/lemmaly](https://github.com/morsechimwai/lemmaly)** for PR #629 (`runaway-guard`).

## [11.8.0] - 2026-05-27 - "Decision, Messaging, Algorithm, and Supply-Chain Skills"

> Installable skill library update for Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, and related AI coding assistants.

Start here:

- Install: `npx agentic-awesome-skills --help`
- Choose your tool: [README.md#choose-your-tool](README.md#choose-your-tool)
- Best skills by tool: [README.md#best-skills-by-tool](README.md#best-skills-by-tool)
- Bundles: [docs/users/bundles.md](docs/users/bundles.md)
- Workflows: [docs/users/workflows.md](docs/users/workflows.md)

This release merges the accepted community skill PRs from the current maintainer batch, adding decision support, Sendblue messaging workflows, algorithmic discipline playbooks, and a Bumblebee supply-chain inventory wrapper.

## New Skills

- **lemmaly** - gateway discipline for stating Big-O, data structure, and algorithm family before writing loops, queries, or recursion.
- **mathguard** - large-input acceleration playbook for Bloom filters, HyperLogLog, Count-Min Sketch, FFT, LSH, and related techniques.
- **invariant-guard** - correctness-first workflow for contracts, loop invariants, termination arguments, and edge cases.
- **complexity-cuts** - corrective workflow for improving shipped code with poor Big-O one transformation at a time.
- **sendblue-cli** - Sendblue CLI guidance for iMessage, SMS, and RCS workflows.
- **sendblue-api** - Sendblue HTTP/JSON API guidance for application code.
- **sendblue-notify** - notification patterns for texting a user when an agent task is done.
- **textme** - local daemon workflow for bridging inbound iMessages into Claude Code sessions.
- **bumblebee** - read-only supply-chain inventory and exposure scanning with Perplexity's Bumblebee CLI.
- **decision-navigator** - targeted-question workflow for helping users gain clarity on decisions before choosing a path.

## Improvements

- Added a stdlib-only Bumblebee report renderer for local Markdown summaries from NDJSON scan output.
- Synced generated registry, catalog, compatibility, plugin mirror, documentation, and web assets for the expanded skill catalog.

## Credits

- **[@morsechimwai](https://github.com/morsechimwai)** and **[morsechimwai/lemmaly](https://github.com/morsechimwai/lemmaly)** for PR #622 (`lemmaly`, `mathguard`, `invariant-guard`, `complexity-cuts`).
- **[@AnthonyFirth](https://github.com/AnthonyFirth)** for PR #623 (`sendblue-cli`, `sendblue-api`, `sendblue-notify`, `textme`).
- **[@stefan-kp](https://github.com/stefan-kp)**, **[perplexityai/bumblebee](https://github.com/perplexityai/bumblebee)**, and **[mycelos-ai/bumblebee-skill](https://github.com/mycelos-ai/bumblebee-skill)** for PR #625 (`bumblebee`).
- **[@kavinduUdhara](https://github.com/kavinduUdhara)** for PR #627 (`decision-navigator`).

## [11.7.0] - 2026-05-26 - "Community Skill Intake and Merge Hygiene"

> Installable skill library update for Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, and related AI coding assistants.

Start here:

- Install: `npx agentic-awesome-skills --help`
- Choose your tool: [README.md#choose-your-tool](README.md#choose-your-tool)
- Best skills by tool: [README.md#best-skills-by-tool](README.md#best-skills-by-tool)
- Bundles: [docs/users/bundles.md](docs/users/bundles.md)
- Workflows: [docs/users/workflows.md](docs/users/workflows.md)

This release merges the clean community skill PRs from the current maintainer batch, refreshes generated catalog/plugin/web assets to `1,470+` skills, and hardens batch merges so unwanted Claude co-author trailers are stripped from future squash commits.

## New Skills

- **mesh-memory** - structured memory mesh workflow for persistent agent context and recall.
- **flowhunt-skill** - automation discovery audit for workflow intake, tool-by-tool review, and productivity opportunity prioritization.
- **socialclaw** - social media campaign scheduling and publishing across major platforms from a single workspace API key.
- **geminiignore-finops** - `.geminiignore` setup patterns for context-window efficiency and token cost reduction.
- **ii-commons** - deterministic research retrieval across arXiv, PubMed/PMC, and supported US policy corpora.

## Improvements

- Synced generated registry, catalog, compatibility, plugin mirror, documentation, and web assets to the new `1,470+` skill count.
- Updated the maintainer batch merge script to pass explicit squash commit subjects/bodies and remove Claude/Anthropic co-author trailers from future merge commits.

## Credits

- **[@dklymentiev](https://github.com/dklymentiev)** for PR #613 (`mesh-memory`).
- **[@konradbachowski](https://github.com/konradbachowski)** and **[heyneuron/flowhunt-skill](https://github.com/heyneuron/flowhunt-skill)** for PR #614 (`flowhunt-skill`).
- **[@ndesv21](https://github.com/ndesv21)** for PR #619 (`socialclaw`).
- **[@iradoweck](https://github.com/iradoweck)** for PR #620 (`geminiignore-finops`).
- **[@liujuanjuan1984](https://github.com/liujuanjuan1984)** and **[Intelligent-Internet/II-Commons-Skills](https://github.com/Intelligent-Internet/II-Commons-Skills)** for PR #621 (`ii-commons`).

## [11.6.0] - 2026-05-23 - "Audit Hardening and Karpathy Guidelines"

> Installable skill library update for Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, and related AI coding assistants.

Start here:

- Install: `npx agentic-awesome-skills --help`
- Choose your tool: [README.md#choose-your-tool](README.md#choose-your-tool)
- Best skills by tool: [README.md#best-skills-by-tool](README.md#best-skills-by-tool)
- Bundles: [docs/users/bundles.md](docs/users/bundles.md)
- Workflows: [docs/users/workflows.md](docs/users/workflows.md)

This release hardens the repository after a full audit pass, fixes issue #611 by syncing `andrej-karpathy` to English upstream guidelines, and improves release/security guardrails.

## Security

- Replaced executable pipe-to-shell install examples across canonical skills with package-manager or download-inspect-execute flows, and removed the obsolete allowlist comments.
- Hardened the web-app refresh archive fallback by pre-validating tar/zip paths, rejecting archive symlink entries, and verifying extracted real paths before moving downloaded skills into place.
- Replaced the Telegram Node boilerplate and docs examples with Telegraf to remove the deprecated vulnerable `request` dependency chain and avoid putting bot tokens in webhook URLs.
- Hardened WhatsApp webhook signature validation so malformed `x-hub-signature-256` headers return `401` instead of throwing on `timingSafeEqual` buffer length mismatches.
- Refused installer migrations through symlinked target directories and added regression coverage for symlink target failures.
- Restored TLS verification by default in Junta scraper implementations, with insecure TLS only available through the shared `JUNTA_INSECURE_TLS` escape hatch.

## Fixed

- Replaced the non-English `andrej-karpathy` skill content with English Karpathy coding guidelines synced from the upstream `multica-ai/andrej-karpathy-skills` source.
- Made `audit:skills:strict` enforce an explicit legacy warning budget so strict skill-audit debt is tracked and regressions fail without blocking on the historical backlog.
- Replaced realistic AWS/private-key examples with unmistakable placeholders and taught `security:docs` to block those patterns from returning.
- Rebuilt local documentation link validation as a deterministic, path-aware checker for `README.md`, `docs/`, and `docs_zh-CN/`, and repaired the broken localized/internal markdown links it now catches.
- Refreshed stale Chinese documentation release/count claims to `11.5.0` / `1,465+` and marked the old final validation report as a historical snapshot.
- Made the Chinese glossary validation report deterministic by removing timestamps and machine-specific absolute paths.
- Stopped publishing `.disabled` skills as web static assets during `app:setup`.
- Updated web-app SEO counts and social metadata to `1,465+`, aligned the SEO verifier and Pages workflow with the linked `site.webmanifest`, and corrected the documented canonical URL environment variables.
- Added generated-index duplicate-ID protection so future nested skill basename collisions fail during index generation.
- Fixed the Remotion chart rule typo from `implmentation` to `implementation`.

## [11.5.0] - 2026-05-21 - "Security Boundary Hardening and New Agent Skills"

> Installable skill library update for Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, and related AI coding assistants.

This release hardens plugin-safe distribution boundaries, resolves the current Dependabot `ws` alert in the web app lockfile, and merges PR #604 and PR #605 through the maintainer workflow.

## New Skills

- **subagent-orchestrator** - quota-aware parallel subagent coordination for large, multi-file Antigravity tasks.
- **bilig-workpaper** - formula-backed WorkPaper JSON and MCP guidance for deterministic spreadsheet-style agent workflows.

## Security

- **plugin-safe boundary hardening** - blocks critical-risk or third-party setup-sensitive community skills from the generated Codex and Claude plugin-safe distributions.
- **ingest-youtube input hardening** - validates single-video YouTube URLs, terminates `yt-dlp` options with `--`, ignores user config, adds subprocess timeouts, and neutralizes untrusted metadata in generated markdown.
- **web app dependency fixes** - updates `ws` to the patched `8.20.1` range and refreshes vulnerable transitive audit entries in `apps/web-app/package-lock.json`.

## Improvements

- **generated artifact sync** - refreshes compatibility data, skill indexes, plugin mirrors, docs, and visible skill counts to `1,464+`.
- **subagent-orchestrator metadata** - normalizes PR #604 metadata so the skill passes repository validation.

## Who should care

- **Plugin users** get a safer marketplace-style distribution that excludes setup-sensitive critical workflows from safe plugin bundles.
- **Vault users** get safer YouTube transcript ingestion with stricter URL and markdown handling.
- **Agent workflow builders** get two new community skills for parallel agent coordination and formula-backed workbook automation.

## Credits

- **[@sulavmgr456-byte](https://github.com/sulavmgr456-byte)** for PR #604 (`subagent-orchestrator`).
- **[@gregkonush](https://github.com/gregkonush)** for PR #605 (`bilig-workpaper`).

## [11.4.1] - 2026-05-20 - "Installer Supply-Chain Hardening"

> Patch release for the npm installer used by Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, and related AI coding assistants.

This release hardens the npm installer after reviewing Socket.dev's AI-detected code-anomaly warning for `tools/bin/install.js`.

## Improvements

- **release-pinned installs** - default `npx agentic-awesome-skills` installs now clone the matching package release tag instead of the repository tip, reducing drift between npm package contents and installed skills.
- **git ref validation** - `--tag` and `--version` refs are validated before invoking `git clone`, while still allowing explicit branch installs such as `--tag main`.
- **destination symlink guard** - installer copy operations now refuse to write through pre-existing destination symlinks.
- **installer docs and regression coverage** - documents the release-pinned default and adds installer tests for release-tag resolution and unsafe ref rejection.

## Who should care

- **npm users** get installer behavior that is pinned to the published package version by default.
- **security scanners and maintainers** get a narrower supply-chain surface for the installer path Socket flagged.

## [11.4.0] - 2026-05-20 - "Mercury MCP, Photopea Embeds, and Codex Bundle Names"

> Installable skill library update for Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, and related AI coding assistants.

Start here:

- Install: `npx agentic-awesome-skills`
- Choose your tool: [README -> Choose Your Tool](https://github.com/sickn33/agentic-awesome-skills#choose-your-tool)
- Best skills by tool: [README -> Best Skills By Tool](https://github.com/sickn33/agentic-awesome-skills#best-skills-by-tool)
- Bundles: [docs/users/bundles.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/bundles.md)
- Workflows: [docs/users/workflows.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/workflows.md)

This release merges PR #598 and PR #601 through the maintainer workflow, fixes issue #597 by shortening Codex bundle plugin identifiers, and reduces antivirus false-positive risk in the Linux privilege-escalation guidance from issue #600.

## New Skills

- **mercury-mcp** - lookup reference for Mercury MCP tools covering messages, threads, tasks, automations, agent context, and admin-scoped team graph tools.
- **photopea-embedded-editor** - web-app integration guide for embedding Photopea with `photopea.js`, file loading, scripting, exports, layers, text, selections, and template editing patterns.

## Improvements

- **Codex bundle names** - generated Codex bundle plugins now use compact `aasb-*` names while preserving existing repo-local source directories, keeping qualified skill names within the 64-character loader limit.
- **bundle regression tests** - adds coverage that every generated Codex bundle plugin name and `plugin:skill` qualified name stays within the 64-character limit.
- **security skill false-positive reduction** - replaces a pipe-to-shell LinPEAS example with download, inspect, chmod, and explicit execution steps for authorized labs.
- **generated artifact sync** - refreshes catalog, skill index, plugin mirrors, web assets, contributor credits, package metadata, and visible skill counts to `1,462+`.

## Who should care

- **Codex CLI users** can enable editorial bundles without losing valid skills to long qualified plugin names.
- **MCP users** get a compact Mercury tool reference for agent messaging, task tracking, and automations.
- **Web app builders** get a practical Photopea embedding guide for browser-based image editing workflows.
- **Security learners and maintainers** get safer documentation patterns that are less likely to trigger local antivirus heuristics.

## Credits

- **[@boeto](https://github.com/boeto)** for issue #597 and the concrete Codex bundle-name reproduction.
- **[@WagnerFFreitas](https://github.com/WagnerFFreitas)** for issue #600 and the Norton false-positive report.
- **[@Karthikeya-Meesala](https://github.com/Karthikeya-Meesala)** for PR #598 (`mercury-mcp`).
- **[@bulkmockupsfiller-ai](https://github.com/bulkmockupsfiller-ai)** and **[@abdul-karim-mia](https://github.com/abdul-karim-mia)** for PR #601 (`photopea-embedded-editor`).

## [11.3.0] - 2026-05-16 - "Discovery Manifests and Recommendation Pipelines"

> Installable skill library update for Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, and related AI coding assistants.

Start here:

- Install: `npx agentic-awesome-skills`
- Choose your tool: [README -> Choose Your Tool](https://github.com/sickn33/agentic-awesome-skills#choose-your-tool)
- Best skills by tool: [README -> Best Skills By Tool](https://github.com/sickn33/agentic-awesome-skills#best-skills-by-tool)
- Bundles: [docs/users/bundles.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/bundles.md)
- Workflows: [docs/users/workflows.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/workflows.md)

This release closes issue #596 with a stable discovery-manifest contract and merges PR #595 through the maintainer squash-merge workflow. It keeps contributor PRs source-only while making `main` the canonical owner of generated manifests, web assets, and release metadata.

## New Skills

- **recsys-pipeline-architect** - recommendation, ranking, and feed pipeline design using a Source -> Hydrator -> Filter -> Scorer -> Selector -> SideEffect architecture.

## Improvements

- **stable discovery manifest** - keeps root `skills_index.json` as the canonical public manifest, mirrors it exactly to `data/skills_index.json`, and documents lazy-loading usage for downstream tools.
- **manifest schema and docs** - adds `schemas/skills-index.v1.schema.json` plus user and integration docs that distinguish the canonical root manifest from the compatibility mirror.
- **CI-safe drift checks** - extends consistency auditing and PR artifact previews so root/data/web-backup manifest drift is visible and enforced on `main`.
- **generated artifact sync** - refreshes catalog, skill index, plugin mirrors, web assets, contributor credits, package metadata, and visible skill counts to `1,460+`.

## Who should care

- **Tool builders and indexers** get a stable manifest contract they can validate and consume without loading every skill up front.
- **Users with large installs** get clearer guidance for filtering by category, risk, source, and description before lazy-loading individual skills.
- **Recommendation-system builders** get a focused skill for designing composable feed and ranking pipelines across TypeScript, Go, Python, and adjacent stacks.
- **Maintainers** get a source-only PR path with canonical generated artifacts refreshed on `main` before release.

## Credits

- **[@latentloop07](https://github.com/latentloop07)** for issue #596 and the discovery/installability prompt.
- **[@mturac](https://github.com/mturac)** for PR #595 (`recsys-pipeline-architect`).

## [11.2.0] - 2026-05-13 - "Market Intelligence, Token Routing, and Chinese Growth Skills"

> Installable skill library update for Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, and related AI coding assistants.

Start here:

- Install: `npx agentic-awesome-skills`
- Choose your tool: [README -> Choose Your Tool](https://github.com/sickn33/agentic-awesome-skills#choose-your-tool)
- Best skills by tool: [README -> Best Skills By Tool](https://github.com/sickn33/agentic-awesome-skills#best-skills-by-tool)
- Bundles: [docs/users/bundles.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/bundles.md)
- Workflows: [docs/users/workflows.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/workflows.md)

This release merges PRs #587, #588, #589, #590, and #591 through the maintainer workflow. It adds measurement-driven model routing, Chinese market strategy skills, MCP tool-building guidance, options-flow analysis, RSS news sentiment briefings, and a refreshed Hermes Tweet path for the X/Twitter scraper.

## New Skills

- **tokenwise** - measurement-driven Claude Code model routing with local cost logs, A/B validation, and guarded Haiku/Sonnet/Opus task routing.
- **mcp-tool-developer** - end-to-end MCP server and tool development guidance across schema design, TypeScript/Python implementation, testing, deployment, and registry publishing.
- **wechat-official-account-strategist** - WeChat Official Account content strategy, publishing cadence, topic planning, and growth guidance.
- **xiaohongshu-content-strategist** - Xiaohongshu content planning, SEO-style discovery, visual hooks, and China-market creator workflows.
- **options-flow-analyzer** - real-versus-lottery options flow analysis that filters deep OTM noise from raw put/call ratios.
- **news-sentiment-engine** - multi-source RSS news aggregation and Claude-powered sentiment briefing workflow.

## Improvements

- **x-twitter-scraper refresh** - documents the Hermes Tweet plugin path alongside the existing X/Twitter scraping guidance.
- **overlap cleanup** - resolves the duplicate `options-flow-analyzer` PR overlap by keeping the richer release-ready metadata, usage, and limitations coverage.
- **generated artifact sync** - refreshes catalog, skill index, plugin mirrors, web assets, package metadata, and visible skill counts to `1,459+`.

## Who should care

- **Claude Code users** get a practical cost-routing skill for measuring and reducing model spend.
- **Market and research users** get options-flow filtering plus structured news sentiment briefings.
- **China-market operators** get platform-specific WeChat and Xiaohongshu strategy workflows.
- **MCP builders** get a focused skill for designing, testing, and shipping tool servers.
- **Maintainers** get a cleaned-up five-PR batch with synced contributors, generated assets, and release validation.

## Credits

- **[@memurcie](https://github.com/memurcie)** for PR #587 (`tokenwise`).
- **[@kriptoburak](https://github.com/kriptoburak)** for PR #588 (`x-twitter-scraper` Hermes Tweet path).
- **[@demo112](https://github.com/demo112)** for PR #589 (`mcp-tool-developer`, `wechat-official-account-strategist`, `xiaohongshu-content-strategist`).
- **[@tellmefrankie](https://github.com/tellmefrankie)** for PRs #590 and #591 (`options-flow-analyzer`, `news-sentiment-engine`).

## [11.1.0] - 2026-05-11 - "Trace Audits, YouTube Ingest, and Reasoning Harnesses"

> Installable skill library update for Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, and related AI coding assistants.

Start here:

- Install: `npx agentic-awesome-skills`
- Choose your tool: [README -> Choose Your Tool](https://github.com/sickn33/agentic-awesome-skills#choose-your-tool)
- Best skills by tool: [README -> Best Skills By Tool](https://github.com/sickn33/agentic-awesome-skills#best-skills-by-tool)
- Bundles: [docs/users/bundles.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/bundles.md)
- Workflows: [docs/users/workflows.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/workflows.md)

This release merges PRs #582, #583, #584, and #586 through the maintainer squash-merge workflow, including fork-run approval, PR body normalization, source-credit fixes, branch conflict refreshes, and generated-state syncs on `main`. It refreshes the X/Twitter scraper skill, adds local session auditing with agenttrace, adds single-video YouTube transcript ingestion, and adds an Ejentum MCP reasoning-harness workflow.

## New Skills

- **agenttrace-session-audit** - local AI coding-agent session audits for token and cost spikes, tool failures, retry loops, latency gaps, anomalies, health scores, and session diffs.
- **ingest-youtube** - YouTube video transcript ingestion into markdown vaults with yt-dlp metadata, VTT cleanup, idempotent vault writes, and capture-seed stubs.
- **ejentum-reasoning-harness** - MCP-based cognitive harness workflow for reasoning, code review, anti-deception checks, and memory-drift analysis.

## Improvements

- **x-twitter-scraper refresh** - updates the existing skill to the current Xquik public API surface and TweetClaw plugin path.
- **source provenance and credits** - adds README community credits for agenttrace, ai-brain-starter, and ejentum-mcp, with license provenance for the new externally sourced skills.
- **generated artifact sync** - refreshes catalog, skill index, plugin mirrors, web assets, package metadata, and visible skill counts to `1,453+`.

## Who should care

- **Maintainers and power users** get trace-level visibility into local AI coding sessions before retrying or comparing runs.
- **Knowledge-base builders** get a source-normalized YouTube transcript ingest path for markdown vault workflows.
- **Agent workflow designers** get MCP-backed reasoning harnesses for higher-risk reasoning, coding, honesty, and memory-drift tasks.
- **Social and automation users** get fresher X/Twitter scraper guidance aligned with the current source API and plugin ecosystem.

## Credits

- **[@kriptoburak](https://github.com/kriptoburak)** for PR #582 (`x-twitter-scraper` refresh).
- **[@luoyuctl](https://github.com/luoyuctl)** for PR #583 (`agenttrace-session-audit`).
- **[@adelaidasofia](https://github.com/adelaidasofia)** for PR #584 (`ingest-youtube`).
- **[@ejentum](https://github.com/ejentum)** for PR #586 (`ejentum-reasoning-harness`).

## [11.0.0] - 2026-05-08 - "Agent Execution, Game Planning, and Skill Writer References"

> Installable skill library update for Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, and related AI coding assistants.

Start here:

- Install: `npx agentic-awesome-skills`
- Choose your tool: [README -> Choose Your Tool](https://github.com/sickn33/agentic-awesome-skills#choose-your-tool)
- Best skills by tool: [README -> Best Skills By Tool](https://github.com/sickn33/agentic-awesome-skills#best-skills-by-tool)
- Bundles: [docs/users/bundles.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/bundles.md)
- Workflows: [docs/users/workflows.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/workflows.md)

This release merges PRs #575, #577, #578, #579, and #581 through the maintainer squash-merge workflow, including fork-run approval, PR body refreshes, source-credit fixes, contributor sync, and generated-state refreshes on `main`. It adds on-chain transaction orchestration, richer clarification, mock-data auditing, multi-agent architecture guidance, Unity game-planning workflows, and restores the missing `skill-writer` reference files reported in issue #576.

## New Skills

- **aomi-transact** - natural-language Aomi CLI workflow for simulate-then-sign EVM transactions across DeFi and wallet-agent use cases.
- **rich-elicitation** - multi-round clarification workflow for deeply ambiguous tasks that need staged context gathering.
- **mock-hunter** - Playwright-based live-page audit workflow that classifies visible values as real, mock, LLM-generated, hardcoded, broken, or unknown.
- **multi-agent-architect** - LangGraph, LangChain, and DeepAgents guidance for designing, debugging, and scaling production multi-agent systems.
- **unity-ai-game-creator** - idea-to-Unity workflow for game concepts, blueprints, asset prompts, assembly plans, and deployment guidance.

## Improvements

- **skill-writer references restored** - adds the missing `references/` workflow files and example profile so `skills/skill-writer/SKILL.md` can be followed end to end.
- **security hardening** - pins `production-audit` to `commitshow@0.3.23`, marks it critical because it executes external npm code, adds prompt-injection guardrails to `git-pr-review`, tightens KubeStellar `kc-agent` RBAC guidance, normalizes installer manifest cleanup for flattened `skills/` paths, and updates Loki example backend dependencies to clear the open `ip-address` Dependabot alerts.
- **source provenance and credits** - adds README source coverage for Aomi, Rich Elicitation, and MockHunter, and normalizes the `multi-agent-architect` risk/source metadata before release.
- **generated artifact sync** - refreshes catalog, skill index, plugin mirrors, web assets, package metadata, and visible skill counts to `1,450+`.

## Who should care

- **Agent builders** get new workflows for on-chain execution, multi-agent architecture, and structured clarification.
- **Frontend and product reviewers** get a mock-data audit skill for validating whether live UI values have real backing sources.
- **Game creators** get a Unity-oriented planning skill for turning raw concepts into actionable production and asset-generation plans.
- **Skill authors and maintainers** get the completed `skill-writer` reference workflow and cleaner release metadata.

## Credits

- **[@CeciliaZ030](https://github.com/CeciliaZ030)** for PR #575 (`aomi-transact`).
- **[@CyberZenithX](https://github.com/CyberZenithX)** for PR #577 (`rich-elicitation`).
- **[@memurcie](https://github.com/memurcie)** for PR #578 (`mock-hunter`).
- **[@pravin-python](https://github.com/pravin-python)** for PR #579 (`multi-agent-architect`).
- **[@Mann-Makhecha](https://github.com/Mann-Makhecha)** for PR #581 (`unity-ai-game-creator`).

## [10.10.0] - 2026-05-04 - "Production Audit, Context Pruning, and BuyWhere MCP"

> Installable skill library update for Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, and related AI coding assistants.

Start here:

- Install: `npx agentic-awesome-skills`
- Choose your tool: [README -> Choose Your Tool](https://github.com/sickn33/agentic-awesome-skills#choose-your-tool)
- Best skills by tool: [README -> Best Skills By Tool](https://github.com/sickn33/agentic-awesome-skills#best-skills-by-tool)
- Bundles: [docs/users/bundles.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/bundles.md)
- Workflows: [docs/users/workflows.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/workflows.md)

This release merges PRs #571, #573, and #574 through the maintainer squash-merge workflow, including fork-run approval, PR body normalization, source validation fixes, contributor credit sync, and generated-state refreshes on `main`. It adds production-readiness auditing, context/token budgeting guidance, and updates the BuyWhere source link to the general MCP server.

## New Skills

- **production-audit** - shipped-app readiness auditing across deployment health, RLS, webhooks, secrets exposure, grants, Stripe idempotency, mobile UX, and production signals.
- **recursive-context-pruning-token-budgeting** - context-pruning and token-budgeting workflow for long-running AI agent sessions, concise outputs, and compression handoffs.

## Improvements

- **BuyWhere MCP source update** - points the `buywhere-product-catalog` skill and README source credit to `BuyWhere/buywhere-mcp`, the broader MCP server entrypoint, instead of the Cursor-specific plugin.
- **source provenance and credits** - adds `commitshow/production-audit` README source coverage and refreshes contributor credits after the batch merge.
- **generated artifact sync** - refreshes catalog, skill index, plugin mirrors, web assets, package metadata, and visible skill counts to `1,445+`.

## Who should care

- **Security and launch reviewers** get a new production-readiness lens for deployed apps after normal in-session checks.
- **Agent workflow authors** get a compact context-management skill for keeping long sessions focused and token-efficient.
- **Commerce-agent builders** get the more general BuyWhere MCP source and onboarding path.
- **Maintainers** get another source-only PR batch with fresh checks, source credits, and generated artifacts aligned before release.

## Credits

- **[@kench001](https://github.com/kench001)** for PR #571 (`recursive-context-pruning-token-budgeting`).
- **[@commitshow](https://github.com/commitshow)** for PR #573 (`production-audit`).
- **[@BuyWhere](https://github.com/BuyWhere)** for PR #574 (`buywhere-product-catalog` source update).

## [10.9.0] - 2026-05-03 - "Skill Audit, PR Writing, and Heading Cleanup"

> Installable skill library update for Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, and related AI coding assistants.

Start here:

- Install: `npx agentic-awesome-skills`
- Choose your tool: [README -> Choose Your Tool](https://github.com/sickn33/agentic-awesome-skills#choose-your-tool)
- Best skills by tool: [README -> Best Skills By Tool](https://github.com/sickn33/agentic-awesome-skills#best-skills-by-tool)
- Bundles: [docs/users/bundles.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/bundles.md)
- Workflows: [docs/users/workflows.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/workflows.md)

This release merges PRs #565, #569, and #570 through the maintainer squash-merge workflow, closes issue #568 with a repo-wide heading cleanup, and closes issue #566 as out of scope for this skill-library repository.

## New Skills

- **skill-audit** - defensive pre-install review workflow for auditing third-party agent skills before installation.
- **git-pr-review** - token-efficient pull-request description workflow based on commit history.
- **mise-configurator** - production-ready `mise.toml` setup guidance for local development and CI/CD toolchains.

## Improvements

- **React file structure guidance** - adds a reference section for organizing React files and component/module boundaries.
- **heading quality cleanup** - fixes duplicate and skipped `##` heading defects reported in issue #568 across skill and plugin skill documentation.
- **source provenance and metadata** - credits the `aptratcn/skill-audit` source, adds release-ready metadata for new skills, and syncs generated catalog, index, plugin mirrors, contributor credits, and visible skill counts to `1,443+`.

## Who should care

- **Claude Code, Cursor, Codex CLI, Gemini CLI, and Antigravity users** get three new installable skills across security review, PR writing, and toolchain setup.
- **React users** get clearer file-structure guidance inside the React patterns skill.
- **Maintainers** get cleaner heading structure, warning-budget headroom, and refreshed generated artifacts before the release.

## Credits

- **[@aptratcn](https://github.com/aptratcn)** for PR #565 (`skill-audit`).
- **[@hardeepcoder](https://github.com/hardeepcoder)** for PR #569 (`react-patterns` file structure guidance).
- **[@thejasreddyc](https://github.com/thejasreddyc)** for PR #570 (`git-pr-review`, `mise-configurator`).

## [10.8.0] - 2026-04-29 - "Kubernetes, Commerce, Code Review, and Full-Cycle Development"

> Installable skill library update for Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, and related AI coding assistants.

Start here:

- Install: `npx agentic-awesome-skills`
- Choose your tool: [README -> Choose Your Tool](https://github.com/sickn33/agentic-awesome-skills#choose-your-tool)
- Best skills by tool: [README -> Best Skills By Tool](https://github.com/sickn33/agentic-awesome-skills#best-skills-by-tool)
- Bundles: [docs/users/bundles.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/bundles.md)
- Workflows: [docs/users/workflows.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/workflows.md)

This release merges PRs #556, #561, #562, and #564 through the maintainer squash-merge workflow, with fork-run approval, source provenance cleanup, contributor credit sync, and generated-state refreshes on `main`. It adds Kubernetes/MCP operations, commerce-agent product catalog onboarding, two code-review skills, and a full-cycle development workflow.

## New Skills

- **kubestellar-console** - multi-cluster Kubernetes dashboard guidance for KubeStellar Console and `kc-agent`, with critical-risk RBAC notes for agent access to kubeconfig.
- **logic-lens** - formal-logic code review workflow for bugs, race conditions, security issues, boundary cases, and API contract risks.
- **brooks-lint** - software-design code review workflow grounded in classic engineering books for architecture, coupling, naming, and stability feedback.
- **buywhere-product-catalog** - BuyWhere MCP/API onboarding skill for product search, price comparison, and shopping-agent workflows.
- **squirrel** - full-cycle development workflow that adapts planning, build, testing, debugging, polish, docs, and ship steps to project maturity.

## Improvements

- **source provenance hardening** - adds missing `source_repo`, `source_type`, license, and README source-credit coverage for the new external skills before merge.
- **security guidance cleanup** - removes pipe-to-shell install guidance from `squirrel` and tightens the KubeStellar RBAC wording around least-privilege agent use.
- **release-gate maintenance** - updates the Microsoft skills coverage test to ignore the newly observed upstream `entra-agent-id` collision alongside the existing known collision.
- **generated artifact sync** - refreshes catalog, skill index, plugin mirrors, web assets, contributor credits, and visible skill counts to `1,441+`.

## Who should care

- **Claude Code, Cursor, Codex CLI, Gemini CLI, and Antigravity users** get five new installable skills across DevOps, ecommerce, review, and project execution.
- **Kubernetes users** get a KubeStellar Console entrypoint with clearer agent-permission boundaries.
- **Commerce-agent builders** get a BuyWhere integration path that starts from live onboarding surfaces and API-key hygiene.
- **Maintainers** get another clean source-only PR batch plus a fixed external network-test gate for Microsoft skills drift.

## Credits

- **[@clubanderson](https://github.com/clubanderson)** for PR #556 (`kubestellar-console`).
- **[@hyhmrright](https://github.com/hyhmrright)** for PR #561 (`logic-lens`, `brooks-lint`).
- **[@BuyWhere](https://github.com/BuyWhere)** for PR #562 (`buywhere-product-catalog`).
- **[@flyingsquirrel0419](https://github.com/flyingsquirrel0419)** for PR #564 (`squirrel`).

## [10.7.0] - 2026-04-26 - "MCP-Aware Optimization, SEO Writing Hardening, and Unslop Cleanup"

> Installable skill library update for Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, and related AI coding assistants.

Start here:

- Install: `npx agentic-awesome-skills`
- Choose your tool: [README -> Choose Your Tool](https://github.com/sickn33/agentic-awesome-skills#choose-your-tool)
- Best skills by tool: [README -> Best Skills By Tool](https://github.com/sickn33/agentic-awesome-skills#best-skills-by-tool)
- Bundles: [docs/users/bundles.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/bundles.md)
- Workflows: [docs/users/workflows.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/workflows.md)

This release merges PRs #549, #553, and #554 with maintainer source-only enforcement, fork-run approval, contributor credit sync, and generated-state refreshes on `main`. It adds a new `unslop` prose cleanup skill, improves the WordPress/social SEO writing guidance, and upgrades `zipai-optimizer` with MCP-aware operating rules.

## New Skills

- **unslop** - CLI-backed prose cleanup workflow for deterministic and LLM-assisted removal of AI writing patterns before publishing.

## Improvements

- **zipai-optimizer v12.0** - adds review-mode output labels, MCP-aware tool usage rules, pagination safeguards, SHA discipline, and regression-risk signaling.
- **WordPress SEO writing guidance** - clarifies source-backed market claims, Yoast/SEO output conditions, examples, best practices, and common pitfalls.
- **social-post-writer-seo** - expands usage guidance while removing unsupported example claims from maintainer edits.
- **source-only merge hygiene** - drops derived plugin artifact edits from contributor branches, validates changed skill files, checks README source credits, and lets `main` regenerate canonical artifacts.

## Who should care

- **Claude Code, Cursor, Codex CLI, Gemini CLI, and Antigravity users** get a new `unslop` workflow for final prose cleanup before docs, posts, and release notes ship.
- **MCP-heavy agent workflows** get clearer token and tool-use discipline through the updated `zipai-optimizer`.
- **SEO/content users** get more cautious source handling and safer publishing copy requirements.
- **Maintainers** get another tested batch through the source-only PR merge path with generated artifacts refreshed on `main`.

## Credits

- **[@nickdesi](https://github.com/nickdesi)** for PR #549 (`zipai-optimizer`).
- **[@WHOISABHISHEKADHIKARI](https://github.com/WHOISABHISHEKADHIKARI)** for PR #553 (`social-post-writer-seo`, `wordpress-centric-high-seo-optimized-blogwriting-skill`).
- **[@MohamedAbdallah-14](https://github.com/MohamedAbdallah-14)** for PR #554 (`unslop`).

## [10.6.0] - 2026-04-24 - "Agent Coordination, Browser Automation, API Integration, and Bullet Structuring"

> Installable skill library update for Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, and related AI coding assistants.

Start here:

- Install: `npx agentic-awesome-skills`
- Choose your tool: [README -> Choose Your Tool](https://github.com/sickn33/agentic-awesome-skills#choose-your-tool)
- Best skills by tool: [README -> Best Skills By Tool](https://github.com/sickn33/agentic-awesome-skills#best-skills-by-tool)
- Bundles: [docs/users/bundles.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/bundles.md)
- Workflows: [docs/users/workflows.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/workflows.md)

This release merges PRs #541, #545, #547, and #548 with maintainer source-only enforcement, generated-state sync, and checklist normalization for fork PRs. It adds four new skills across structured bullet formatting, frontend API integration, Skyvern browser automation, and lambda-lang agent coordination, and it patches the NotebookLM `python-dotenv` pin for Dependabot alert #40.

## New Skills

- **bulletmind** - scoped hierarchical bullet-formatting workflow for turning dense input into clean nested bullet structures.
- **frontend-api-integration-patterns** - frontend API integration guidance covering typed clients, retries, cancellation, React state safety, and failure-mode handling.
- **skyvern-browser-automation** - browser automation workflow for Skyvern-based web tasks, with usage triggers and operational limitations.
- **lambda-lang** - native agent-to-agent coordination language workflow for structured multi-agent communication.

## Improvements

- **Dependabot remediation** - updates NotebookLM `python-dotenv` from `1.0.0` to `1.2.2` and keeps the local requirements documentation aligned.
- **PR quality-gate hygiene** - refreshed fork PR branches against current `main`, normalized the Bulletmind PR body with the required Quality Bar Checklist, and reran the source-validation, artifact-preview, review, dependency, and CodeQL checks before merge.
- **source-only merge flow** - preserved contributor merge credit through GitHub squash merges while regenerating catalog, index, plugin mirrors, web assets, and contributor state on `main`.
- **release validation** - keeps the repository at the frozen warning budget of 16 validation warnings and confirms the web app build and npm package dry-run during preflight.

## Who should care

- **Frontend teams** get a new integration-patterns skill for robust API clients and UI-safe request lifecycles.
- **Automation users** get Skyvern-oriented browser automation guidance for web workflows that need visual navigation.
- **Agent-workflow builders** get lambda-lang coordination guidance for multi-agent handoffs.
- **Study, notes, and writing users** get Bulletmind for reliable bullet-only structuring of dense material.
- **Maintainers and security-conscious users** get a patched NotebookLM dependency and synchronized generated artifacts for downstream installers.

## Credits

- **[@tejasashinde](https://github.com/tejasashinde)** for PR #541 (`bulletmind`).
- **[@avij1109](https://github.com/avij1109)** for PR #545 (`frontend-api-integration-patterns`).
- **[@mark1ian](https://github.com/mark1ian)** for PR #547 (`skyvern-browser-automation`).
- **[@voidborne-d](https://github.com/voidborne-d)** for PR #548 (`lambda-lang`).

## [10.5.0] - 2026-04-20 - "Audit Fixes, Source-Only PR Hygiene, and OpenCode Stability Guidance"

> Installable skill library update for Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, and related AI coding assistants.

Start here:

- Install: `npx agentic-awesome-skills`
- Choose your tool: [README -> Choose Your Tool](https://github.com/sickn33/agentic-awesome-skills#choose-your-tool)
- Best skills by tool: [README -> Best Skills By Tool](https://github.com/sickn33/agentic-awesome-skills#best-skills-by-tool)
- Bundles: [docs/users/bundles.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/bundles.md)
- Workflows: [docs/users/workflows.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/workflows.md)

This release merges PRs #531, #532, #534, #535, #536, #537, and #538 with maintainer source-only enforcement, then closes follow-up audit items directly on `main`. It adds governance/IT framework depth, README count automation, parser and frontmatter fixes, security risk-label corrections, and explicit OpenCode troubleshooting guidance for Windows crash and compaction-loop scenarios.

## New Skills

- _No net-new skills introduced in this release._

## Improvements

- **IT governance expansion** - merges COBIT/TOGAF/NIST/SRE coverage updates for `it-manager-hospital`, `it-manager-pro`, and `itil-expert` with new reference material.
- **README stats automation** - adds `tools/scripts/sync-readme-stats.js` and `npm run sync-readme` for count and anchor synchronization from the canonical `skills/` tree.
- **NLPM bugfix batch** - restores missing Prompt Engineer Step 2, closes a broken YouTube Summarizer markdown fence, removes invalid extra frontmatter separators in SEO skills, and adds missing `date_added` metadata.
- **Security metadata hardening** - normalizes `ethical-hacking-methodology` to `risk: offensive` with explicit authorized-use warning and adds security allowlists for Active Directory, environment setup, and GitOps command patterns.
- **OpenCode recovery documentation** - adds a dedicated FAQ entry for Windows Bun startup crashes versus context overload loops, with reduced-install and incremental-activation mitigation.
- **Maintainer hygiene** - enforces source-only PR policy for fork contributions, refreshes contributor credits after each merge, and keeps generated plugin mirrors/index artifacts synchronized on `main`.

## Who should care

- **OpenCode and Windows users** get clearer, practical mitigation steps for startup crashes and context-loop instability when skill sets grow too quickly.
- **Security-focused users** get cleaner risk labeling and allowlist metadata for offensive and command-heavy skills.
- **Maintainers and contributors** get a stricter source-only PR merge flow that still preserves contributor merge credit.
- **General users of Claude Code, Cursor, Codex CLI, Gemini CLI, and Antigravity** get documentation and parser/metadata fixes that improve reliability without changing install paths.

## Credits

- **[@edudeftones-cloud](https://github.com/edudeftones-cloud)** for PR #531 (IT framework expansion).
- **[@emanoelCarvalho](https://github.com/emanoelCarvalho)** for PR #532 (README count automation).
- **[@xiaolai](https://github.com/xiaolai)** for PRs #534-#538 (NLPM audit fix batch).

## [10.4.0] - 2026-04-19 - "Strategy Tooling, Idea Pipeline, and IT/Ops Skill Expansion"

> Installable skill library update for Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, and related AI coding assistants.

Start here:

- Install: `npx agentic-awesome-skills`
- Choose your tool: [README -> Choose Your Tool](https://github.com/sickn33/agentic-awesome-skills#choose-your-tool)
- Best skills by tool: [README -> Best Skills By Tool](https://github.com/sickn33/agentic-awesome-skills#best-skills-by-tool)
- Bundles: [docs/users/bundles.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/bundles.md)
- Workflows: [docs/users/workflows.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/workflows.md)

This release merges PRs #525, #526, #528, #529, and #530 and refreshes canonical generated state on `main`. It expands the catalog with new strategy, SEO, product-planning, IT service-management, and x402 monetization guidance while preserving maintainer quality gates (checklist normalization, contributor sync, source credit coverage, and release-state preflight).

## New Skills

- **kotler-macro-analyzer** - strategic marketing analysis workflow based on Kotler-style macro-environment and positioning lenses.
- **osterwalder-canvas-architect** - business model and value-proposition design workflow aligned to Osterwalder canvas structures.
- **social-post-writer-seo** - social content writing workflow with SEO-aware structuring and publishing guidance.
- **idea-os** - five-phase idea-to-PRD-to-plan pipeline (`triage -> clarify -> research -> PRD -> plan`) with artifact-driven outputs.
- **itil-expert**, **it-manager-pro**, **it-manager-hospital** - IT service-management skill pack for enterprise and healthcare operations scenarios.
- **x402-express-wrapper** - Node.js wrapper guidance for x402 paywall integration and protocol-locked escrow usage.

## Improvements

- **PR policy hygiene** - normalized PR bodies/checklists for stalled fork PRs and re-triggered fresh check suites.
- **quality gate fixes** - added missing `## Limitations` coverage where required by repository tests before merge completion.
- **source attribution alignment** - added community-source credit for `Slashworks-biz/idea-os` in README to satisfy `check:readme-credits`.
- **release-state sync** - regenerated catalog/index/web assets/plugin mirrors so release artifacts are canonical on `main`.

## Who should care

- **Claude Code / Cursor / Codex CLI / Gemini CLI users** get seven new installable workflows spanning strategy, IT operations, and monetized API architecture.
- **Product and PM-focused users** get the new `idea-os` planning pipeline plus Kotler/Osterwalder strategic analysis skills.
- **Ops and platform teams** get ITIL and IT-manager playbooks plus x402 monetization integration guidance.
- **Maintainers and downstream indexers** get synchronized generated artifacts and contributor/source-credit consistency for the merged batch.

## Credits

- **[@justmiroslav](https://github.com/justmiroslav)** for PR #525 (`kotler-macro-analyzer`, `osterwalder-canvas-architect`).
- **[@WHOISABHISHEKADHIKARI](https://github.com/WHOISABHISHEKADHIKARI)** for PR #526 (`social-post-writer-seo`).
- **[@Imasaikiran](https://github.com/Imasaikiran)** for PR #528 (`idea-os`).
- **[@Evozim](https://github.com/Evozim)** for PR #529 (`x402-express-wrapper`).
- **[@edudeftones-cloud](https://github.com/edudeftones-cloud)** for PR #530 (`itil-expert`, `it-manager-pro`, `it-manager-hospital`).

## [10.3.0] - 2026-04-17 - "Taste Design, Mise Toolchains, and MCP Discovery"

> Installable skill library update for Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, and related AI coding assistants.

Start here:

- Install: `npx agentic-awesome-skills`
- Choose your tool: [README -> Choose Your Tool](https://github.com/sickn33/agentic-awesome-skills#choose-your-tool)
- Best skills by tool: [README -> Best Skills By Tool](https://github.com/sickn33/agentic-awesome-skills#best-skills-by-tool)
- Bundles: [docs/users/bundles.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/bundles.md)
- Workflows: [docs/users/workflows.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/workflows.md)

This release expands the installable library to 1,423+ skills with a new Taste Skill design collection, a mise toolchain configuration skill, and two remote MCP discovery workflows for AI-ready websites and AI/ML job-market data. It also includes maintainer hardening before merge: live MCP tool-name verification, deterministic mise examples, Taste Skill limitations coverage, regenerated catalogs, plugin mirrors, and source-only PR hygiene.

## New Skills

- **design-taste-frontend** - imports the main Taste Skill high-agency frontend design protocol for calibrated typography, color, layout, motion, and responsive UI quality.
- **gpt-taste** - adds the GSAP-heavy AIDA landing-page protocol with wide hero typography, gapless bento grids, scroll pinning, and strict preflight checks.
- **redesign-existing-projects** - adds the Taste Skill redesign audit workflow for upgrading existing websites and apps without rewriting their stack.
- **high-end-visual-design** - adds the agency-grade visual design protocol for premium fonts, spatial rhythm, soft depth, and fluid microinteractions.
- **minimalist-ui** - adds the clean editorial UI protocol for warm monochrome interfaces, restrained motion, crisp borders, and flat bento layouts.
- **industrial-brutalist-ui** - adds the raw Swiss industrial and tactical telemetry interface protocol for rigid grids, CRT effects, and high-density data.
- **stitch-design-taste** - adds a Google Stitch-compatible semantic design system skill plus its `DESIGN.md` export.
- **full-output-enforcement** - adds the output-completeness protocol that bans placeholders, skipped code, and partial deliverables.
- **mise-configurator** - generates reproducible `mise.toml` setups for local development and CI/CD toolchain standardization.
- **not-human-search-mcp** - configures the Not Human Search remote MCP server for AI-ready site discovery, site-detail inspection, category/top-site lookup, submissions, monitors, and MCP endpoint verification.
- **ai-dev-jobs-mcp** - configures the AI Dev Jobs remote MCP server for AI/ML job search, company lookup, candidate matching, salary data, tags, and live market statistics.

## Improvements

- **MCP endpoint accuracy** - verifies the Not Human Search and AI Dev Jobs live MCP `tools/list` responses before merge, replacing stale tool names and outdated job-market counts.
- **Mise reproducibility** - removes floating `latest` and `lts` defaults from the mise examples and documents explicit version pinning for shared production configs.
- **Taste Skill hardening** - adds missing `## Limitations` sections to the imported Taste Skill collection and syncs those constraints into plugin mirrors.
- **Canonical registry refresh** - regenerates README counts, catalog data, skill indexes, plugin compatibility metadata, and bundled plugin skill mirrors for 1,423+ installable skills.

## Who should care

- **Claude Code users** get stronger frontend taste protocols, complete-output enforcement, and new MCP-powered discovery workflows.
- **Cursor and Codex CLI users** get deterministic toolchain setup guidance via `mise-configurator` plus refreshed installable plugin mirrors.
- **Gemini CLI and Antigravity users** get expanded design, MCP, and DevOps skill coverage with synchronized registry metadata.
- **Maintainers and downstream indexers** get source-only PR merges, current MCP tool schemas, contributor credit syncing, and release-ready generated artifacts.

## Credits

- **[Leonxlnx/taste-skill](https://github.com/Leonxlnx/taste-skill)** for the upstream Taste Skill collection.
- **[@emanoelCarvalho](https://github.com/emanoelCarvalho)** for the `mise-configurator` contribution merged in PR #523.
- **[@unitedideas](https://github.com/unitedideas)** for the `not-human-search-mcp` and `ai-dev-jobs-mcp` contributions merged in PR #524.

## [10.2.0] - 2026-04-16 - "Daily Gifts and LambdaTest Automation"

> Installable skill library update for Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, and related AI coding assistants.

Start here:

- Install: `npx agentic-awesome-skills`
- Choose your tool: [README -> Choose Your Tool](https://github.com/sickn33/agentic-awesome-skills#choose-your-tool)
- Best skills by tool: [README -> Best Skills By Tool](https://github.com/sickn33/agentic-awesome-skills#best-skills-by-tool)
- Bundles: [docs/users/bundles.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/bundles.md)
- Workflows: [docs/users/workflows.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/workflows.md)

This release merges PRs #520 and #521 to add a relationship-aware creative gift workflow and a broad LambdaTest test-automation skill index. It also includes the maintainer follow-up required after the merges: README source-credit coverage, contributor syncing, generated registry refresh, plugin mirror updates, and release-state verification before tagging `v10.2.0`.

## New Skills

- **daily-gift** - decides whether a personalized gift should be sent, develops the creative concept before choosing a medium, and renders H5, image, or video gift artifacts with local history and taste-profile safeguards.
- **lambdatest-agent-skills** - curates 46 production-grade LambdaTest automation workflows for E2E, unit, mobile, BDD, visual, and cloud testing across major frameworks.

## Improvements

- **README source-credit alignment** - adds the `openclaw/skills` source credit needed for `daily-gift` and keeps `LambdaTest/agent-skills` credited for the LambdaTest automation contribution.
- **canonical registry refresh** - updates generated catalogs, skill indexes, sitemap assets, package descriptions, and plugin mirrors so the repository reflects 1,412 installable skills.
- **maintainer merge hygiene** - records fork-run approvals, PR body normalization, contributor sync, and post-merge release-state cleanup for the two-PR batch.

## Who should care

- **Claude Code users** get two new installable workflows for personal creative automation and cross-framework test automation.
- **Cursor and Codex CLI users** get a larger testing skill surface that can be installed into tool-specific skill directories.
- **Gemini CLI and Antigravity users** get refreshed registry counts, plugin mirrors, and catalog metadata aligned with the latest merged source state.
- **Maintainers and downstream indexers** get complete source-credit coverage for the new community-sourced skills.

## Credits

- **[@jiawei248](https://github.com/jiawei248)** for the `daily-gift` contribution merged in PR #520.
- **[@tanveer-farooq](https://github.com/tanveer-farooq)** for the `lambdatest-agent-skills` contribution merged in PR #521.
- **[openclaw/skills](https://github.com/openclaw/skills)** for the upstream `daily-gift` source material.
- **[LambdaTest/agent-skills](https://github.com/LambdaTest/agent-skills)** for the upstream LambdaTest automation skill material.

## [10.1.0] - 2026-04-14 - "License Provenance, MiniMax CLI, and ZipAI Refresh"

> Installable skill library update for Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, and related AI coding assistants.

Start here:

- Install: `npx agentic-awesome-skills`
- Choose your tool: [README -> Choose Your Tool](https://github.com/sickn33/agentic-awesome-skills#choose-your-tool)
- Best skills by tool: [README -> Best Skills By Tool](https://github.com/sickn33/agentic-awesome-skills#best-skills-by-tool)
- Bundles: [docs/users/bundles.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/bundles.md)
- Workflows: [docs/users/workflows.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/workflows.md)

This release merges PRs #514, #516, and #517, then lands the direct maintainer fix for issue #518 on `main` before cutting `v10.1.0`. It expands the skill library with the new `mmx-cli` installer-ready MiniMax workflow, upgrades `zipai-optimizer` to the latest protocol shape, adds optional license provenance fields to the contributor-facing skill schema, and folds in the post-`v10.0.0` limitations-backfill work plus the required maintainer follow-up on contributor syncing and README source credits.

## New Skills

- **mmx-cli** - installs and uses the official MiniMax CLI for text, image, video, speech, music, vision, and web-search workflows from the terminal.

## Improvements

- **skill schema license provenance** - adds optional `license` and `license_source` frontmatter fields plus contributor guidance and PR checklist coverage so downstream tooling can resolve upstream licensing without re-fetching source repos.
- **zipai-optimizer refresh** - updates the ZipAI protocol skill with adaptive verbosity, ambiguity-first execution, smarter input filtering, and sharper output/pruning rules.
- **limitations audit hardening** - backfills missing `## Limitations` sections across canonical skills and generated plugin mirrors, and adds regression coverage so the repo-wide audit stays green.
- **README maintenance fixes** - corrects the stale `Browse 1,340+ Skills` table-of-contents anchor tracked in issue #518 and keeps contributor/source-credit surfaces aligned after the MiniMax merge.

## Who should care

- **MiniMax users** get a ready-to-install CLI skill instead of piecing together command patterns from upstream docs.
- **Skill authors and downstream indexers** get machine-readable license provenance fields and updated contributor guidance for externally sourced material.
- **Agent-behavior tinkerers** get a broader ZipAI optimization protocol with clearer rules for verbosity, filtering, and surgical output.
- **Maintainers and release operators** get the limitations-audit hardening plus the recorded merge hygiene needed to keep README credits and contributor surfaces accurate on `main`.

## Credits

- **[@818cortex](https://github.com/818cortex)** for the license provenance schema/docs contribution merged in PR #514.
- **[@octo-patch](https://github.com/octo-patch)** for the `mmx-cli` contribution merged in PR #516.
- **[@nickdesi](https://github.com/nickdesi)** for the `zipai-optimizer` update merged in PR #517.
- **[MiniMax-AI/cli](https://github.com/MiniMax-AI/cli)** for the upstream MiniMax CLI source material.

## [10.0.0] - 2026-04-13 - "Audit Skills, Protocols, and Web App Branding"

> Installable skill library update for Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, and related AI coding assistants.

Start here:

- Install: `npx agentic-awesome-skills`
- Choose your tool: [README -> Choose Your Tool](https://github.com/sickn33/agentic-awesome-skills#choose-your-tool)
- Best skills by tool: [README -> Best Skills By Tool](https://github.com/sickn33/agentic-awesome-skills#best-skills-by-tool)
- Bundles: [docs/users/bundles.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/bundles.md)
- Workflows: [docs/users/workflows.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/workflows.md)

This release folds in the current seven-PR maintenance batch: PR #500 refreshes the web app branding with a favicon bundle and header logo, PRs #503, #508, #509, #512, and #513 add new skills for LinkedIn authority building, first-principles assumption audits, indexing diagnosis, Helium MCP research workflows, and ZipAI protocol design, and PR #501 corrects author attribution on the WordPress SEO writing skill. It also includes the required maintainer follow-up on `main`: contributor syncing, canonical generated-file refresh, plugin mirror updates, and release-state cleanup before tagging `v10.0.0`.

## New Skills

- **linkedin-profile-optimizer** - improves LinkedIn positioning, profile structure, and SEO-oriented authority signals.
- **axiom** - audits assumptions with a first-principles workflow to surface weak premises and stronger reframes.
- **indexing-issue-auditor** - diagnoses crawlability and indexation blockers with a structured SEO debugging flow.
- **helium-mcp** - uses the Helium MCP stack for news intelligence, media bias review, market data, options pricing, and semantic meme search.
- **zipai-optimizer** - documents the ZipAI Protocol for calibrating agent behavior, orchestration, and optimization loops.

## Improvements

- **web-app branding refresh** - adds the favicon bundle and updated header logo shipped in PR #500.
- **author metadata correction** - normalizes the author name for `wordpress-centric-high-seo-optimized-blogwriting-skill` as merged in PR #501.
- **canonical release-state sync** - regenerates catalog, plugin compatibility, mirrored plugin skill copies, docs counts, sitemap assets, and backup artifacts on `main` before the release cut.

## Who should care

- **SEO and growth operators** get two new audit-oriented skills for LinkedIn authority building and indexing diagnostics instead of piecing together generic marketing prompts.
- **Agent designers and evaluators** get new workflows for first-principles assumption review and ZipAI-style protocol optimization.
- **Researchers and market-intelligence users** get a Helium MCP skill that packages news, bias, pricing, and semantic search workflows into one installable unit.
- **Maintainers and plugin users** get refreshed web branding plus regenerated plugin mirrors and catalog artifacts aligned with the merged source state.

## Credits

- **[@hazemezz123](https://github.com/hazemezz123)** for the web app branding contribution merged in PR #500.
- **[@WHOISABHISHEKADHIKARI](https://github.com/WHOISABHISHEKADHIKARI)** for the author metadata correction in PR #501 and the `linkedin-profile-optimizer` and `indexing-issue-auditor` contributions merged in PRs #503 and #509.
- **[@zhangyanxs](https://github.com/zhangyanxs)** for the `axiom` contribution merged in PR #508.
- **[@connerlambden](https://github.com/connerlambden)** for the `helium-mcp` contribution merged in PR #512.
- **[@nickdesi](https://github.com/nickdesi)** for the `zipai-optimizer` contribution merged in PR #513.

## [9.13.0] - 2026-04-12 - "WordPress Builders, VS Code Extensions, and Security Review"

> Installable skill library update for Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, and related AI coding assistants.

Start here:

- Install: `npx agentic-awesome-skills`
- Choose your tool: [README -> Choose Your Tool](https://github.com/sickn33/agentic-awesome-skills#choose-your-tool)
- Best skills by tool: [README -> Best Skills By Tool](https://github.com/sickn33/agentic-awesome-skills#best-skills-by-tool)
- Bundles: [docs/users/bundles.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/bundles.md)
- Workflows: [docs/users/workflows.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/workflows.md)

This release merges PRs #492, #494, #495, and #496 to expand the library with WordPress-focused writing and migration workflows, a VS Code extension development guide, and stronger `security-auditor` instructions for IDOR and data-flow tracing. It also includes the required maintainer follow-up on `main`: contributor syncing, README source-credit coverage for the new community-sourced VS Code skill, and the canonical post-merge state before tagging `v9.13.0`.

## New Skills

- **wordpress-centric-high-seo-optimized-blogwriting-skill** - writes WordPress-ready SEO blog posts with schema, truth boxes, image metadata, and anti-hallucination rules.
- **codebase-to-wordpress-converter** - converts React, HTML, or Next.js frontends into pixel-locked WordPress themes with phased audit and ACF mapping guidance.
- **vscode-extension-guide-en** - covers the VS Code extension lifecycle from scaffolding and packaging to TreeView, webview, testing, and Marketplace publication.

## Improvements

- **security-auditor hardening** - adds explicit IDOR analysis, data-flow tracing, middleware choke-point validation, and SSRF/DNS-rebinding reminders to the existing security audit workflow.
- **README source-credit alignment** - keeps `lewiswigmore/agent-skills` reflected in community-source credits so `check:readme-credits` passes for the merged VS Code guide contribution.
- **Maintainer merge hygiene** - records the fork-run approval, PR-body normalization, contributor sync, and post-merge follow-up required to land this four-PR batch cleanly on `main`.

## Who should care

- **WordPress builders and content teams** get one skill for publishing SEO-focused articles and another for migrating production frontends into editable WordPress themes without layout drift.
- **VS Code extension authors** get a dedicated English-language guide for packaging, testing, TreeView/webview work, and Marketplace release prep.
- **Security reviewers and maintainers** get a sharper `security-auditor` skill plus a release trail that preserves contributor credit and README source attribution.

## Credits

- **[@derricke](https://github.com/derricke)** for the `security-auditor` update merged in PR #492.
- **[@WHOISABHISHEKADHIKARI](https://github.com/WHOISABHISHEKADHIKARI)** for the two WordPress skills merged in PRs #494 and #495.
- **[@sebastiondev](https://github.com/sebastiondev)** for the `vscode-extension-guide-en` contribution merged in PR #496.
- **[lewiswigmore/agent-skills](https://github.com/lewiswigmore/agent-skills)** for the upstream VS Code extension guide source material.

## [9.12.0] - 2026-04-11 - "Rayden UI, Puzzle Planning, and Skill Diagnostics"

> Installable skill library update for Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, and related AI coding assistants.

Start here:

- Install: `npx agentic-awesome-skills`
- Choose your tool: [README -> Choose Your Tool](https://github.com/sickn33/agentic-awesome-skills#choose-your-tool)
- Best skills by tool: [README -> Best Skills By Tool](https://github.com/sickn33/agentic-awesome-skills#best-skills-by-tool)
- Bundles: [docs/users/bundles.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/bundles.md)
- Workflows: [docs/users/workflows.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/workflows.md)

This release merges PRs #487 through #490 to expand the library with Rayden UI build workflows, puzzle activity planning, and skill-diagnostic analysis, while also repairing malformed YAML in `sales-automator`. It includes the required maintainer follow-up on `main`: PR metadata normalization for forked runs, README source-credit fixes, contributor syncing, and the canonical post-merge repository-state refresh before tagging `v9.12.0`.

## New Skills

- **rayden-code** - generates React + Tailwind code using the Rayden UI component system, token rules, and layout patterns.
- **rayden-use** - builds and audits Rayden UI components and screens in Figma through the Figma MCP with token enforcement.
- **puzzle-activity-planner** - creates classroom, party, and event puzzle plans with generator-ready links and prep checklists.
- **skill-optimizer** - diagnoses skill quality with session-data analysis and static checks across trigger quality, workflow fit, and token economics.

## Improvements

- **sales-automator stability** - repairs malformed YAML in `skills/sales-automator/SKILL.md` so the skill validates cleanly again.
- **Fork PR merge hygiene** - records the maintainer flow used to normalize PR bodies, refresh stale `pull_request` metadata, approve forked workflow runs, and keep source-only community merges moving.
- **README credit and contributor sync** - keeps community-source acknowledgements and repo contributor listings aligned immediately after each squash merge on `main`.

## Who should care

- **Frontend and design-system users** get a matched Rayden UI pair for code generation and Figma execution across React and design workflows.
- **Educators, facilitators, and event organizers** get a dedicated planning skill for puzzle-driven activities instead of piecing together ad hoc prompts.
- **Maintainers and skill-library curators** get a new diagnostic skill for spotting underperforming skills and a verified release path for a four-PR community batch.

## Credits

- **[@playbookTV](https://github.com/playbookTV)** for the Rayden UI skill contribution merged in PR #487.
- **[@fruitwyatt](https://github.com/fruitwyatt)** for the `puzzle-activity-planner` contribution merged in PR #488.
- **[@htafolla](https://github.com/htafolla)** for the `sales-automator` YAML repair merged in PR #489.
- **[@hqhq1025](https://github.com/hqhq1025)** for the `skill-optimizer` contribution merged in PR #490.
- **[playbookTV/rayden-ui-design-skill](https://github.com/playbookTV/rayden-ui-design-skill)** for the upstream Rayden UI source material.
- **[fruitwyatt/puzzle-activity-planner](https://github.com/fruitwyatt/puzzle-activity-planner)** for the upstream puzzle-planning source material.
- **[hqhq1025/skill-optimizer](https://github.com/hqhq1025/skill-optimizer)** for the upstream skill-diagnostics source material.

## [9.11.0] - 2026-04-09 - "Monte Carlo Skills and Cross-Tool Skill Management"

> Installable skill library update for Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, and related AI coding assistants.

Start here:

- Install: `npx agentic-awesome-skills`
- Choose your tool: [README -> Choose Your Tool](https://github.com/sickn33/agentic-awesome-skills#choose-your-tool)
- Best skills by tool: [README -> Best Skills By Tool](https://github.com/sickn33/agentic-awesome-skills#best-skills-by-tool)
- Bundles: [docs/users/bundles.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/bundles.md)
- Workflows: [docs/users/workflows.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/workflows.md)

This release merges PR #481 and PR #482 to expand the library in two directions: data observability workflows for Monte Carlo users and cross-tool skill maintenance guidance for teams operating across multiple agent coding environments. It also carries the required maintainer follow-up on `main`, including contributor syncing, README source-credit coverage, and canonical post-merge repository hygiene before the release cut.

## New Skills

- **monte-carlo-prevent** - checks table health, alerts, lineage, and blast radius before SQL or dbt edits.
- **monte-carlo-monitor-creation** - guides monitor creation through the Monte Carlo MCP server and outputs monitors-as-code YAML.
- **monte-carlo-push-ingestion** - documents metadata, lineage, and query-log ingestion into Monte Carlo across multiple warehouse patterns.
- **monte-carlo-validation-notebook** - generates SQL validation notebook workflows for dbt pull request changes with before/after comparisons.
- **manage-skills** - teaches agents how to discover, create, edit, toggle, copy, move, and delete skills across 11 major coding-agent tools.

## Improvements

- **README source-credit coverage** - keeps `monte-carlo-data/mc-agent-toolkit` and `umutbozdag/agent-skills-manager` reflected in community-source credits on `main`.
- **Maintainer merge hygiene** - records the GitHub-only squash merge path, contributor sync, PR metadata refresh, and post-merge repository-state follow-up used for these community contributions.

## Who should care

- **Monte Carlo and dbt users** get a focused set of observability skills for impact analysis, monitor setup, ingestion pipelines, and validation-notebook workflows.
- **Claude Code, Cursor, Codex CLI, Gemini CLI, and other agent-tool users** get one portable skill for managing skill inventories across mixed toolchains instead of maintaining separate ad hoc instructions per tool.
- **Maintainers and source curators** get the merged upstream attribution and contributor credit trail captured cleanly in both the README and release notes.

## Credits

- **[@cryptoque](https://github.com/cryptoque)** for the Monte Carlo contribution merged in PR #481.
- **[@umutbozdag](https://github.com/umutbozdag)** for the `manage-skills` contribution merged in PR #482.
- **[monte-carlo-data/mc-agent-toolkit](https://github.com/monte-carlo-data/mc-agent-toolkit)** for the upstream Monte Carlo skill source material.
- **[umutbozdag/agent-skills-manager](https://github.com/umutbozdag/agent-skills-manager)** for the upstream cross-tool skill-management source material.

## [9.10.0] - 2026-04-08 - "StyleSeed UI and UX Pack"

> Installable skill library update for Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, and related AI coding assistants.

Start here:

- Install: `npx agentic-awesome-skills`
- Choose your tool: [README -> Choose Your Tool](https://github.com/sickn33/agentic-awesome-skills#choose-your-tool)
- Best skills by tool: [README -> Best Skills By Tool](https://github.com/sickn33/agentic-awesome-skills#best-skills-by-tool)
- Bundles: [docs/users/bundles.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/bundles.md)
- Workflows: [docs/users/workflows.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/workflows.md)

This release merges PR #479 to add an 11-skill StyleSeed-derived UI and UX pack sourced from `bitjaru/styleseed`. It expands the library with design-aware setup, component and page scaffolding, token management, accessibility review, UX audit flows, and feedback-state guidance, then carries the required README source-credit and maintainer follow-up state on `main`.

## New Skills

- **ui-setup** - interactive design-setup guidance for color, typography, and concept selection before generating the first page.
- **ui-component** - component generation patterns aligned with shared design rules and visual consistency constraints.
- **ui-page** - mobile-first page scaffolding guidance for layout structure, content hierarchy, and section composition.
- **ui-pattern** - reusable UI pattern composition for grids, tables, cards, and similar building blocks.
- **ui-review** - design-system review guidance for catching inconsistent spacing, typography, and component usage.
- **ui-tokens** - design-token management guidance for evolving colors, type, spacing, and semantic system values.
- **ui-a11y** - WCAG 2.2 AA-oriented accessibility review patterns for UI implementation.
- **ux-flow** - user-flow design guidance for progressive disclosure and information architecture decisions.
- **ux-audit** - heuristic UX audit workflow based on Nielsen-style evaluation criteria.
- **ux-copy** - UX microcopy guidance for controls, errors, empty states, and concise interface text.
- **ux-feedback** - loading, empty, error, and success-state guidance for resilient UI behavior.

## Improvements

- **README source-credit coverage** - keeps `bitjaru/styleseed` credited under community contributors so the merged source metadata and public acknowledgements stay aligned.
- **Maintainer post-merge hygiene** - records the GitHub-only squash merge path for issue #478 / PR #479 and keeps `main` ready for the release cut immediately after merge.

## Who should care

- **Design-aware frontend builders** get a focused pack for turning UI prompts into more coherent setup, page, component, and pattern guidance.
- **Teams improving UX quality** get new skills for accessibility review, heuristic audits, flows, microcopy, and feedback states.
- **Maintainers and source curators** get the merged upstream attribution reflected cleanly in both the README and release trail.

## Credits

- **[@bitjaru](https://github.com/bitjaru)** for opening issue #478 and surfacing the StyleSeed skill pack request.
- **[bitjaru/styleseed](https://github.com/bitjaru/styleseed)** for the upstream StyleSeed source material reflected in this release.

## [9.9.0] - 2026-04-07 - "Vibeship Restore and Community Merge Batch"

> Installable skill library update for Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, and related AI coding assistants.

Start here:

- Install: `npx agentic-awesome-skills`
- Choose your tool: [README -> Choose Your Tool](https://github.com/sickn33/agentic-awesome-skills#choose-your-tool)
- Best skills by tool: [README -> Best Skills By Tool](https://github.com/sickn33/agentic-awesome-skills#best-skills-by-tool)
- Bundles: [docs/users/bundles.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/bundles.md)
- Workflows: [docs/users/workflows.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/workflows.md)

This release restores the full imported content for the affected `vibeship-spawner-skills` set after the truncation reported in issue `#473`, then folds in the current approved community PR batch. It also refreshes contributor syncing and README source credits so the repository state, plugin mirrors, and public credit surfaces stay aligned on `main`.

## New Skills

- **Satori skill pack** - merges PR #466 with the contributor-provided skills sourced from `MetcalfSolutions/Satori`.
- **idea-darwin** - merges PR #469 to add the Darwin-style ideation workflow sourced from `warmskull/idea-darwin`.
- **faf-skills contribution** - merges PR #477 as the maintained FAF contribution path sourced from `Wolfe-Jam/faf-skills`.

## Improvements

- **Issue #473 content restoration** - fully re-syncs the affected `vibeship-spawner-skills` imports on `main`, restoring the upstream body content instead of patching only a single truncated file.
- **Canonical artifact refresh** - rebuilds the generated catalog, skill index, plugin mirrors, and compatibility data from the restored canonical `skills/` state.
- **Post-merge maintainer sync** - refreshes contributor listings and README external-source credits as part of the mandatory after-merge maintainer flow for this batch.
- **PR supersession cleanup** - closes PR #470 as superseded by PR #477 so the FAF change lands once, through the corrected contribution.

## Who should care

- **Users of restored vibeship-derived skills** get the full guidance back across the affected imported skill set instead of the previously truncated bodies.
- **Contributors and maintainers** get a clean GitHub-only squash merge batch with the required contributor and source-credit follow-up recorded in the release.
- **Anyone installing bundle or plugin variants** gets regenerated mirrors and catalog artifacts that match the restored canonical skills.

## Credits

- **Issue #473 reporter** for isolating the truncated `vibeship-spawner-skills` import problem.
- **[@alecmetcalf](https://github.com/alecmetcalf)** for the Satori contribution merged in PR #466.
- **[@warmskull](https://github.com/warmskull)** for `idea-darwin` merged in PR #469.
- **[@Wolfe-Jam](https://github.com/Wolfe-Jam)** for the FAF skill contribution merged in PR #477.

## [9.8.0] - 2026-04-06 - "Governance, Tracking, and Discovery Skills"

> Installable skill library update for Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, and related AI coding assistants.

Start here:

- Install: `npx agentic-awesome-skills`
- Choose your tool: [README -> Choose Your Tool](https://github.com/sickn33/agentic-awesome-skills#choose-your-tool)
- Best skills by tool: [README -> Best Skills By Tool](https://github.com/sickn33/agentic-awesome-skills#best-skills-by-tool)
- Bundles: [docs/users/bundles.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/bundles.md)
- Workflows: [docs/users/workflows.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/workflows.md)

This release merges five community contributions that expand the library across MCP governance, change tracking, multi-agent orchestration, agent discovery, and scripted slide generation. It also ships the corresponding README source-credit updates and maintainer follow-up syncs required by the current PR quality bar.

## New Skills

- **protect-mcp-governance** - merges PR #458 to add MCP governance guidance with Cedar policies, shadow-to-enforce rollout, and signed receipt verification.
- **technical-change-tracker** - merges PR #459 to add structured JSON change tracking, session handoff, and accessible dashboard guidance for coding continuity.
- **multi-agent-task-orchestrator** - merges PR #462 to add production-tested multi-agent delegation, anti-duplication, and verification-gate patterns.
- **global-chat-agent-discovery** - merges PR #463 to add cross-protocol discovery guidance for MCP servers and AI agents across multiple registries.
- **python-pptx-generator** - merges PR #465 to add a compliant skill for generating runnable `python-pptx` slide-deck scripts from a topic brief.

## Improvements

- **README source-credit coverage** - adds the upstream community and official repo credits required for the merged skills so `check:readme-credits` now passes on these contributions.
- **Maintainer merge hygiene** - resolves contributor-branch README conflicts on the PR branches and keeps the GitHub-only squash merge flow intact so each contribution lands as a proper merged PR.

## Who should care

- **Teams governing AI tool use** get a concrete skill for MCP policy authoring and receipt verification.
- **Developers handing work across sessions or agents** get dedicated skills for change tracking and orchestrated multi-agent execution.
- **Builders comparing agent ecosystems** get a new discovery skill covering MCP, A2A, and agents.txt registries.
- **Users generating presentations from code** get a focused `python-pptx` skill for slide-deck scripting.

## Credits

- **[@tomjwxf](https://github.com/tomjwxf)** for `protect-mcp-governance` in PR #458
- **[@Elkidogz](https://github.com/Elkidogz)** for `technical-change-tracker` in PR #459
- **[@milkomida77](https://github.com/milkomida77)** for `multi-agent-task-orchestrator` in PR #462
- **[@globalchatapp](https://github.com/globalchatapp)** for `global-chat-agent-discovery` in PR #463
- **[@spideyashith](https://github.com/spideyashith)** for `python-pptx-generator` in PR #465

## [9.7.0] - 2026-04-05 - "Windows Reliability and Guidance Cleanup"

> Installable skill library update for Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, and related AI coding assistants.

Start here:

- Install: `npx agentic-awesome-skills`
- Choose your tool: [README -> Choose Your Tool](https://github.com/sickn33/agentic-awesome-skills#choose-your-tool)
- Best skills by tool: [README -> Best Skills By Tool](https://github.com/sickn33/agentic-awesome-skills#best-skills-by-tool)
- Bundles: [docs/users/bundles.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/bundles.md)
- Workflows: [docs/users/workflows.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/workflows.md)

This release focuses on repository reliability rather than new skill volume. It merges the Windows validation and activation hardening from PR #457, adds stronger smoke coverage for the batch activation path, and finishes a broad `## When to Use` cleanup so the repository stays within the current quality bar without carrying contributor-side generated drift.

## New Skills

- **None in this release** - `9.7.0` is a reliability and documentation-hardening release.

## Improvements

- **Windows activation reliability** - makes `scripts/activate-skills.bat` safer around helper discovery, Python probing, archive-prefix overrides, and fallback activation behavior.
- **Cross-platform validation consistency** - normalizes path handling in registry and validation utilities so Windows path separators no longer create false negatives in tooling and tests.
- **Windows smoke coverage** - adds dedicated batch-script smoke coverage, including the missing-helper fallback path, and refreshes supporting installer and plugin tests.
- **Skill guidance cleanup** - adds explicit `## When to Use` sections across a large set of `SKILL.md` files so trigger intent is clearer and warning-budget checks stay green.
- **Release hygiene** - keeps contributor PRs source-only while letting `main` own the generated catalog sync after merge.

## Who should care

- **Windows users** get a more reliable activation path and fewer path-related validation surprises.
- **Maintainers** get cleaner contributor PR handling, better smoke coverage, and a release path aligned with the current generated-artifact contract.
- **Anyone browsing skills directly** gets clearer `When to Use` guidance across a much larger portion of the library.

## Credits

- **[@Al-Garadi](https://github.com/Al-Garadi)** for the Windows validation and skill-guidance cleanup merged in PR #457.

## [9.6.0] - 2026-04-04 - "Psychology and SEO Growth Packs"

> Installable skill library update for Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, and related AI coding assistants.

Start here:

- Install: `npx agentic-awesome-skills`
- Choose your tool: [README -> Choose Your Tool](https://github.com/sickn33/agentic-awesome-skills#choose-your-tool)
- Best skills by tool: [README -> Best Skills By Tool](https://github.com/sickn33/agentic-awesome-skills#best-skills-by-tool)
- Bundles: [docs/users/bundles.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/bundles.md)
- Workflows: [docs/users/workflows.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/workflows.md)

This release folds the full open PR batch into `main` and centers on two major content expansions for growth teams. It adds an SEO/AEO content engine and a large psychology-driven marketing pack, while also tightening the web-app skill card hover state and pulling in the latest `yaml` patch release so the repository and installer surface stay current.

## New Skills

- **SEO-AEO Engine bundle** - merges PR #446 with 8 skills for keyword research, content clustering, landing pages, long-form blog structure, internal linking, metadata, schema, and SEO/AEO auditing.
- **Psychology skills pack** - merges PR #451 with 20 research-backed skills for profiling, persuasion, pricing psychology, onboarding, pitch strategy, UX persuasion, copywriting, and visual-emotion design.

## Improvements

- **Web app hover stability** - merges PR #449 to keep the home-page `SkillCard` readable on hover with a lighter lift/shadow treatment instead of palette inversion.
- **Dependency refresh** - merges PR #450 to bump `yaml` from `2.8.2` to `2.8.3`.
- **README credit sync** - refreshes contributor and community-source credits on `main` immediately after the merged PR batch, including the upstream `mrprewsh/seo-aeo-engine` source.

## Who should care

- **Growth, SEO, and content teams** get a full pipeline for keyword discovery, cluster planning, structured landing pages, schema, internal linking, and publish-time audits.
- **Marketing and UX teams** get a larger psychology-oriented pack for messaging, pricing, onboarding, social proof, objections, and conversion design.
- **Web-app users** get a cleaner hover treatment on the skill cards in the homepage UI.

## Credits

- **[@prewsh](https://github.com/prewsh)** and **[mrprewsh/seo-aeo-engine](https://github.com/mrprewsh/seo-aeo-engine)** for the SEO/AEO skill bundle merged in PR #446
- **[@MMEHDI0606](https://github.com/MMEHDI0606)** for the psychology skills pack merged in PR #451
- **[@hazemezz123](https://github.com/hazemezz123)** for the skill card hover-state fix merged in PR #449
- **[@dependabot[bot]](https://github.com/apps/dependabot)** for the `yaml` dependency update merged in PR #450

## [9.5.1] - 2026-04-03 - "npm Runtime Dependency Fix"

> **Patch release to restore `npx agentic-awesome-skills` installs after the published CLI started failing to resolve `yaml` at runtime**

This release fixes a packaging regression in `9.5.0`. The installer entrypoint loads `tools/lib/skill-utils.js`, which depends on `yaml`, but the published npm package declared that module only as a development dependency. In clean `npx` environments this caused the installer to crash immediately with `Error: Cannot find module 'yaml'`, as reported in issue `#445`.

## New Skills

- **None in this release** — `9.5.1` is a focused patch release for the published npm installer.

## Improvements

- **Runtime dependency fix**: moved `yaml` from `devDependencies` to runtime `dependencies` so the published CLI bundle installs everything required by `tools/bin/install.js` and `tools/lib/skill-utils.js`.
- **Packaging regression coverage**: extended the npm package contents test to assert that `yaml` remains declared as a runtime dependency for the installer contract.
- **Installer verification**: re-ran the package dry-run and installer-focused tests to confirm the published artifact and filtered install flow no longer reproduce the missing-module failure from issue `#445`.

## Credits

- **Issue #445 reporter** for isolating the `yaml` packaging regression in the published npm CLI artifact.

## [9.5.0] - 2026-04-03 - "Selective Installs and 30K Stars"

> Installable skill library update for Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, OpenCode, and related AI coding assistants.

Start here:

- Install: `npx agentic-awesome-skills`
- Choose your tool: [README -> Choose Your Tool](https://github.com/sickn33/agentic-awesome-skills#choose-your-tool)
- Best skills by tool: [README -> Best Skills By Tool](https://github.com/sickn33/agentic-awesome-skills#best-skills-by-tool)
- Bundles: [docs/users/bundles.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/bundles.md)
- Workflows: [docs/users/workflows.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/workflows.md)

This release expands the library with four practical additions while making installs much more manageable for context-sensitive runtimes. It merges the current open PR batch, adds `humanize-chinese` directly on `main`, introduces first-class installer filtering by `risk`, `category`, and `tags`, and updates the docs so OpenCode-style `.agents/skills` setups start from a reduced install instead of overwhelming the runtime. It also marks a project milestone: the repository crossed **30K GitHub stars** on April 3, 2026. Thank you to every contributor, source project, issue reporter, and user who keeps this library useful.

## New Skills

- **agentflow** - merges PR #438 to add Kanban-style multi-worker orchestration guidance for Claude Code development pipelines.
- **uxui-principles** - merges PR #441 to add research-backed UX/UI audit guidance sourced from the `uxuiprinciples/agent-skills` collection.
- **agentphone** - merges PR #442 to add phone-agent workflows for voice calls, SMS operations, number management, and streaming telephony flows.
- **humanize-chinese** - adds issue-driven coverage for Chinese AI-text detection, rewriting, academic AIGC reduction, and style-conversion workflows based on `voidborne-d/humanize-chinese`.

## Improvements

- **Selective installer filters** - the npm installer now supports `--risk <csv>`, `--category <csv>`, and `--tags <csv>` with comma-separated include values, trailing `-` exclusions, OR semantics within each flag, exclusion precedence, and AND semantics across dimensions.
- **Tag-aware filtering** - installer filtering now reads skill frontmatter directly so `tags` can participate in install selection even though `skills_index.json` does not store them.
- **Recursive install sync** - install manifests now track nested skill paths consistently, and filtered updates prune stale managed entries instead of leaving old skills behind.
- **OpenCode guidance** - `README.md`, `docs/users/getting-started.md`, and `docs/users/faq.md` now explicitly recommend reduced installs for `.agents/skills` hosts and document the new filter grammar.
- **Source and contributor credits** - post-merge README credit sync now includes the upstream repositories reflected in this release batch, including `UrRhb/agentflow`, `AgentPhone-AI/skills`, `uxuiprinciples/agent-skills`, and `voidborne-d/humanize-chinese`.

## Who should care

- **Claude Code, Cursor, Codex CLI, and Gemini CLI users** get four new skills covering workflow orchestration, UX/UI review, telephony agents, and Chinese text humanization.
- **OpenCode and other `.agents/skills` users** now have a supported reduced-install path instead of needing the full library in a context-sensitive runtime.
- **Maintainers and teams curating smaller agent surfaces** can now ship filtered installs by risk, category, and tag without manually pruning skill folders after each update.

## Credits

- **[@UrRhb](https://github.com/UrRhb)** for the new `agentflow` skill in PR #438
- **[@modi2meet](https://github.com/modi2meet)** and **[AgentPhone-AI](https://github.com/AgentPhone-AI/skills)** for the new `agentphone` skill in PR #442
- **[@joselhurtado](https://github.com/joselhurtado)** for the new `uxui-principles` skill in PR #441
- **[voidborne-d](https://github.com/voidborne-d/humanize-chinese)** for the upstream `humanize-chinese` workflow adapted in issue #437
- **30,262 GitHub stargazers as of 2026-04-03** for pushing the project past the 30K milestone

Upgrade now: `git pull origin main` to fetch the latest skills.

## [9.4.0] - 2026-03-31 - "Release Hardening and Credit Sync"

> Installable skill library update for Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, and related AI coding assistants.

Start here:

- Install: `npx agentic-awesome-skills`
- Choose your tool: [README -> Choose Your Tool](https://github.com/sickn33/agentic-awesome-skills#choose-your-tool)
- Best skills by tool: [README -> Best Skills By Tool](https://github.com/sickn33/agentic-awesome-skills#best-skills-by-tool)
- Bundles: [docs/users/bundles.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/bundles.md)
- Workflows: [docs/users/workflows.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/workflows.md)

This release focuses on repository reliability rather than adding new skills. It hardens marketplace and plugin validation, adds stronger release-facing CI checks, refreshes the root README and source-credit ledger, and cleans up several maintainer and user docs so the public repo matches the active merge and release workflow on `main`.

## Improvements

- **Marketplace sync reliability** - made editorial bundle and plugin publication sync more atomic so generated marketplace state is staged and refreshed more predictably during maintainer flows.
- **Validation hardening** - tightened frontmatter parsing, plugin compatibility checks, and bundle/index validation to better defend against malformed or unsafe metadata.
- **Release CI guardrails** - added dedicated dependency-review and actionlint workflows, plus the corresponding shellcheck-safe workflow fix in CI.
- **README landing-page cleanup** - reorganized the root `README.md` so discovery, installation, and credits are easier to scan, and removed misplaced SEO wording.
- **Source credits refresh** - audited the credits ledger against current upstream sources and release history, removed the dead `sstklen/claude-api-cost-optimization` entry, normalized stale descriptions, and added missing official/community repos now reflected in the README.
- **Maintainer merge policy** - updated `.github/MAINTENANCE.md` so every PR merge now explicitly requires checking and syncing both `### Community Contributors` and `## Repo Contributors`.
- **English documentation cleanup** - translated remaining mixed Italian phrasing in maintainer audit docs, workflow docs, and the Jetski Cortex integration guide to keep repository-facing documentation consistent.

## Changed

- **Generated repo state** - refreshed the sitemap, star-history asset, and metadata-driven README state as part of the current `main` sync flow.
- **Vietnamese credits mirror** - aligned the Vietnamese README copy with the current source-credit corrections that landed on the main README.
- **Release-facing tests** - updated consistency and metadata tests to match the refreshed README/docs wording and current release contract.

## Who should care

- **Maintainers** get a safer release path with stricter validation, clearer post-merge credit rules, and stronger CI checks before tags are cut.
- **Claude Code, Codex CLI, Cursor, Gemini CLI, and Antigravity users** get a cleaner root README and more accurate source attribution when discovering official and community skill collections.
- **Contributors and documentation-heavy users** get more consistent English-language docs across workflows, maintainer guidance, and integration references.

## Credits

- **Repository maintainers** for the post-`9.3.0` release hardening, CI additions, documentation cleanup, and source-credit audit on `main`

## [9.3.0] - 2026-03-30 - "Chinese Documentation Expansion and Community Discovery"

> Installable skill library update for Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, and related AI coding assistants.

Start here:

- Install: `npx agentic-awesome-skills`
- Choose your tool: [README -> Choose Your Tool](https://github.com/sickn33/agentic-awesome-skills#choose-your-tool)
- Best skills by tool: [README -> Best Skills By Tool](https://github.com/sickn33/agentic-awesome-skills#best-skills-by-tool)
- Bundles: [docs/users/bundles.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/bundles.md)
- Workflows: [docs/users/workflows.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/workflows.md)

This release makes the repository much easier to use for Chinese-speaking developers while tightening contributor docs and expanding community-skill discovery. It ships the full `docs_zh-CN` translation batch, folds in a markdown fence fix for contributor documentation, strengthens `github-issue-creator` discoverability metadata, and carries forward the recent `SoulPass` community listing on `main`.

## New

- **Chinese documentation set** - merged PR #423 with a full Simplified Chinese translation pass across user, contributor, maintainer, and integration docs under `docs_zh-CN`, plus glossary and validation assets.

## Improvements

- **Contributor docs formatting** - merged PR #418 to correct nested fenced-code examples in `docs/contributors/skill-anatomy.md`, making the markdown examples render correctly for contributors.
- **Community discovery** - current `main` includes the `SoulPass` Community Contributed Skills listing requested in issue #421, keeping Solana wallet, trading, and agent-identity workflows easy to discover.
- **Issue triage cleanup** - improved `github-issue-creator` metadata and usage guidance so external discovery tools can classify and recommend it more accurately.

## Who should care

- **Chinese-speaking Claude Code, Cursor, Codex CLI, and Gemini CLI users** now have much broader first-party repo documentation coverage without relying on machine-translated pages.
- **Contributors** get clearer markdown examples in the skill anatomy guide when authoring nested code fences and documentation snippets.
- **Users exploring community additions** get easier discovery of `SoulPass` in the main README and clearer routing metadata for `github-issue-creator`.

## Credits

- **[@dz3ai](https://github.com/dz3ai)** for the complete Chinese documentation translation in PR #423
- **[@framunoz](https://github.com/framunoz)** for the markdown fence fix in PR #418
- **[@soulpassai](https://github.com/soulpassai)** for proposing the `SoulPass` community listing in issue #421

## [9.2.0] - 2026-03-29 - "Hugging Face Ecosystem and Shell Workflow Expansion"

> Installable skill library update for Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, and related AI coding assistants.

Start here:

- Install: `npx agentic-awesome-skills`
- Choose your tool: [README -> Choose Your Tool](https://github.com/sickn33/agentic-awesome-skills#choose-your-tool)
- Best skills by tool: [README -> Best Skills By Tool](https://github.com/sickn33/agentic-awesome-skills#best-skills-by-tool)
- Bundles: [docs/users/bundles.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/bundles.md)
- Workflows: [docs/users/workflows.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/workflows.md)

This release expands practical day-to-day coverage for Claude Code, Cursor, Codex CLI, Gemini CLI, and similar agent workflows. It adds a full batch of Hugging Face ecosystem skills, new shell and terminal expertise for `jq` and `tmux`, a new `viboscope` collaboration skill, and stronger Odoo guidance for safer credentials and more reliable EDI flows.

## New Skills

- **hugging-face-community-evals** - run local Hugging Face Hub model evaluations with `inspect-ai` and `lighteval`.
- **hugging-face-gradio** - build and edit Gradio demos, layouts, and chat interfaces in Python.
- **hugging-face-papers** - read and analyze Hugging Face paper pages and arXiv-linked metadata.
- **hugging-face-trackio** - track ML experiments with Trackio logging, alerts, and CLI metric retrieval.
- **hugging-face-vision-trainer** - train and fine-tune detection, classification, and SAM or SAM2 vision models on Hugging Face Jobs.
- **transformers-js** - run Hugging Face models in JavaScript and TypeScript with Transformers.js.
- **jq** - add expert JSON querying, transformation, and shell pipeline guidance for terminal-first workflows (PR #414).
- **tmux** - add advanced session, pane, scripting, and remote terminal workflow guidance (PR #414).
- **viboscope** - add psychological compatibility matching guidance for cofounder, collaborator, and relationship discovery workflows (PR #415).

## Improvements

- **Hugging Face official skill sync** - refreshed local Hugging Face coverage and attribution for `hugging-face-cli`, `hugging-face-dataset-viewer`, `hugging-face-jobs`, `hugging-face-model-trainer`, and `hugging-face-paper-publisher`, while packaging the missing official ecosystem skills into the repo.
- **Odoo security hardening** - merged safer credential handling for `odoo-woocommerce-bridge` by replacing hardcoded secrets with environment-variable lookups (PR #413).
- **Odoo EDI resilience** - improved `odoo-edi-connector` with idempotency checks, partner verification, dynamic X12 date handling, and safer environment-based configuration (PR #416).
- **Maintainer and release docs** - folded in the latest maintainer guidance around risk-label sync, repo-state hygiene, and release/CI workflow consistency.

## Who should care

- **Claude Code, Codex CLI, Cursor, and Gemini CLI users** get broader Hugging Face ecosystem coverage for datasets, Jobs, evaluations, papers, Trackio, and Transformers.js workflows.
- **Terminal-heavy developers and infra teams** get stronger `jq` and `tmux` guidance for JSON processing, session management, and scripted shell workflows.
- **Odoo integrators** get safer bridge examples and more production-ready EDI connector patterns.
- **Builders looking for collaborator-matching workflows** get a new `viboscope` skill for compatibility-driven discovery.

## Credits

- **[@kostakost2](https://github.com/kostakost2)** for the new `jq` and `tmux` skills in PR #414
- **[@ivankoriako](https://github.com/ivankoriako)** for the new `viboscope` skill in PR #415
- **[@Champbreed](https://github.com/Champbreed)** for Odoo security and EDI improvements in PRs #413 and #416
- **[Hugging Face](https://github.com/huggingface/skills)** for the upstream official skill collection synced into this release

### Changed

- **Risk maintenance workflow**: expanded the legacy `risk:` cleanup flow so maintainers can sync explicit high-confidence `none`, `safe`, `critical`, and `offensive` labels from audit suggestions, including auto-inserting the required `AUTHORIZED USE ONLY` notice when a legacy skill is promoted to `offensive`.
- **Contributor and maintainer policy docs**: clarified that automated validation is necessary but not sufficient for skill changes, documented the manual logic review requirement, and aligned maintainer guidance around the `audit:skills` -> `sync:risk-labels` -> `sync:repo-state` loop.
- **Web app and CI docs**: aligned public documentation with the current static Pages deploy, local-only maintainer sync flow, browser-local save behavior, web-app coverage checks, and the stricter release/CI contract now used on `main`.

## [9.1.0] - 2026-03-28 - "SaaS Multi-Tenancy and Three.js r183 Refresh"

> Installable skill library update for Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, and related AI coding assistants.

Start here:

- Install: `npx agentic-awesome-skills`
- Choose your tool: [README -> Choose Your Tool](https://github.com/sickn33/agentic-awesome-skills#choose-your-tool)
- Best skills by tool: [README -> Best Skills By Tool](https://github.com/sickn33/agentic-awesome-skills#best-skills-by-tool)
- Bundles: [docs/users/bundles.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/bundles.md)
- Workflows: [docs/users/workflows.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/workflows.md)

This release adds two new skills for phase-gated debugging and multi-tenant SaaS architecture, modernizes the Three.js skill stack for r183 and newer WebGPU/TSL-era patterns, and expands community discovery with `claude-dash` for Claude Code status visibility.

## New Skills

- **phase-gated-debugging** - adds a strict five-phase debugging workflow that blocks code edits until the root cause is identified and confirmed with the user (PR #409).
- **saas-multi-tenant** - adds production-focused guidance for multi-tenant SaaS architecture with PostgreSQL row-level security, tenant-scoped queries, and safe cross-tenant admin patterns (PR #411).

## Improvements

- **Three.js modernization** - refreshes 11 Three.js skills from older r128-era guidance to r183-compatible patterns, including modern import maps, `outputColorSpace`, `Timer`, `setAnimationLoop`, WebGPU/TSL awareness, and updated loaders, materials, shaders, and post-processing coverage (PR #408).
- **Community discovery** - adds `claude-dash` to the README community-contributed section for a real-time Claude Code statusline covering context, cost, quota, cache, tools, and git status (PR #412).

## Who should care

- **Claude Code users** get a new phase-gated debugging workflow plus easier discovery of `claude-dash` for live session visibility.
- **Codex CLI, Cursor, and Gemini CLI users** get a new multi-tenant SaaS architecture skill and a modernized Three.js guidance set for current graphics workflows.
- **Frontend and creative coding teams** get updated Three.js docs that better reflect the current WebGPU, TSL, and r183 ecosystem.

## Credits

- **[@Jonohobs](https://github.com/Jonohobs)** for modernizing the Three.js skill stack in PR #408
- **[@krabat-l](https://github.com/krabat-l)** for the new `phase-gated-debugging` skill in PR #409 and the `claude-dash` community listing in PR #412
- **[@sx4im](https://github.com/sx4im)** for the new `saas-multi-tenant` skill in PR #411

## [9.0.0] - 2026-03-27 - "Claude Code and Codex Plugin Release"

> Full release for the installable skill library, now with first-class plugin distributions for Claude Code and Codex plus the normal GitHub Release publication flow.

Start here:

- Install: `npx agentic-awesome-skills`
- Plugin explainer: [docs/users/plugins.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/plugins.md)
- Choose your tool: [README -> Choose Your Tool](https://github.com/sickn33/agentic-awesome-skills#choose-your-tool)
- Bundles: [docs/users/bundles.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/bundles.md)
- Workflows: [docs/users/workflows.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/workflows.md)

This release makes the new plugin distribution model a user-facing feature. Claude Code now has a formal root marketplace plugin plus generated bundle plugins, and Codex now ships the equivalent repo-local root plugin plus generated bundle plugins. The release also consolidates plugin documentation into a canonical user guide, aligns onboarding docs around the difference between the full repository and the plugin-safe subset, and packages the latest merge batch on `main`.

## New

- **Claude Code plugin distribution** - formalized the root `.claude-plugin` marketplace entry plus generated bundle plugins as a first-class install path.
- **Codex plugin distribution** - formalized the root Codex plugin metadata in `.agents/plugins/marketplace.json` and `plugins/agentic-awesome-skills/.codex-plugin/plugin.json`, alongside generated bundle plugins.
- **Canonical plugin documentation** - added `docs/users/plugins.md` to explain plugin-safe filtering, root plugin vs bundle plugins, and when to prefer plugins over the full library install.
- **akf-trust-metadata** - merged PR #406, adding the new `akf-trust-metadata` skill to the repository.

## Improvements

- **Onboarding alignment** - updated `README.md`, `docs/users/getting-started.md`, `docs/users/faq.md`, `docs/users/claude-code-skills.md`, `docs/users/codex-cli-skills.md`, `docs/users/bundles.md`, and `docs/users/usage.md` so the plugin story is explained consistently.
- **Community discovery** - merged PR #407 to add the CoinPaprika & DexPaprika listing to the community-contributed section of the README.
- **Maintainer release batch** - merged both open PRs through the documented GitHub squash flow, then packaged the resulting `main` branch as a full release instead of a tag-only cut.

## Who should care

- **Claude Code users** now have a cleaner choice between full-library install, root marketplace plugin, and smaller bundle plugins.
- **Codex users** now get the same plugin distribution model instead of relying only on direct `.codex/skills/` installs.
- **Maintainers and team leads** can onboard people with plugin-safe starter surfaces while keeping the full repository as the broader source of truth.

## Credits

- **[@CryptoDoppio](https://github.com/CryptoDoppio)** for the new `akf-trust-metadata` skill in PR #406
- **[@coinpaprika](https://github.com/coinpaprika)** for adding the CoinPaprika & DexPaprika community listing in PR #407

## [8.10.0] - 2026-03-26 - "Discovery Boost for Social, MCP, and Ops"

> Installable skill library update for Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, Windsurf, Cline, and related AI coding assistants.

Start here:

- Install: `npx agentic-awesome-skills`
- Choose your tool: [README -> Choose Your Tool](https://github.com/sickn33/agentic-awesome-skills#choose-your-tool)
- Best skills by tool: [README -> Best Skills By Tool](https://github.com/sickn33/agentic-awesome-skills#best-skills-by-tool)
- Bundles: [docs/users/bundles.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/bundles.md)
- Workflows: [docs/users/workflows.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/workflows.md)

This release improves discovery and day-to-day usefulness for Claude Code, Cursor, Codex CLI, Windsurf, Cline, and similar agent workflows. It adds two new installable skills for X/Twitter extraction and MCP server evaluation, brings in two more community skill collections for study automation and HubSpot CRM operations, and refreshes the registry/docs surface to `1,328+` skills.

## New Skills

- **adhx** - fetch X/Twitter and ADHX links as clean LLM-friendly JSON with article content, author data, and engagement metrics (PR #396).
- **clarvia-aeo-check** - score MCP servers, APIs, and CLIs for agent-readiness before installation (PR #402).

## Improvements

- **Community discovery**: added `Tutor Skills` to the Community Contributed Skills list for Obsidian study-vault generation and interactive quiz-based learning from PDFs, docs, and codebases (PR #400).
- **CRM operations coverage**: added `HubSpot Admin Skills` to the Community Contributed Skills list, surfacing 32 Claude Code skills for auditing, cleaning, enriching, and automating HubSpot CRM workflows (PR #403).
- **Registry sync**: merged the batch via GitHub squash flow, refreshed generated artifacts, and kept `main` aligned with the current `1,328+` skill catalog.

## Who should care

- **Claude Code, Cursor, Codex CLI, Windsurf, and Cline users** get a new social-reading skill plus a practical pre-install check for MCP and tool selection workflows.
- **Students, educators, and knowledge-workflow builders** get easier discovery of the Tutor Skills community collection for turning source material into interactive study vaults.
- **RevOps, marketing ops, and HubSpot-heavy teams** get a clearer path to the HubSpot Admin Skills collection for CRM audits, cleanup, enrichment, and automation playbooks.

## Credits

- **[@conspirafi](https://github.com/conspirafi)** for the new `adhx` skill in PR #396
- **[@digitamaz](https://github.com/digitamaz)** for the new `clarvia-aeo-check` skill in PR #402
- **[@RoundTable02](https://github.com/RoundTable02)** for adding `Tutor Skills` to the community listings in PR #400
- **[@TomGranot](https://github.com/TomGranot)** for adding `HubSpot Admin Skills` to the community listings in PR #403

Upgrade now: `git pull origin main` to fetch the latest skills.

## [8.9.0] - 2026-03-25 - "Apple Workflow Expansion and Data Platform Additions"

> Installable skill library update for Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, and related AI coding assistants.

Start here:

- Install: `npx agentic-awesome-skills`
- Choose your tool: [README -> Choose Your Tool](https://github.com/sickn33/agentic-awesome-skills#choose-your-tool)
- Best skills by tool: [README -> Best Skills By Tool](https://github.com/sickn33/agentic-awesome-skills#best-skills-by-tool)
- Bundles: [docs/users/bundles.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/bundles.md)
- Workflows: [docs/users/workflows.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/workflows.md)

This release combines a curated import from `Dimillian/Skills` with two merged community pull requests on `main`. It expands Apple-platform workflows, GitHub/refactor guidance, and SwiftUI performance coverage, adds a new Snowflake engineering skill, updates WordPress skills for 7.0, and refreshes the registry/docs surface to `1,326+` indexed skills.

## New Skills

- **app-store-changelog** - turn git history into concise, user-facing App Store release notes.
- **github** - use the `gh` CLI for pull requests, issues, workflow runs, and GitHub API queries.
- **ios-debugger-agent** - debug iOS apps on booted simulators with XcodeBuildMCP.
- **macos-menubar-tuist-app** - build and maintain SwiftUI macOS menubar apps with Tuist-first workflows.
- **macos-spm-app-packaging** - scaffold and package SwiftPM macOS apps without Xcode projects.
- **orchestrate-batch-refactor** - plan large refactors with dependency-aware work packets and parallel analysis.
- **project-skill-audit** - audit a project and recommend the highest-value skills to add or update.
- **react-component-performance** - diagnose slow React components and apply targeted performance fixes.
- **simplify-code** - review diffs for clarity and safe simplifications.
- **snowflake-development** - Snowflake SQL, pipelines, Cortex AI, Snowpark, performance, and security guidance (PR #395).
- **swift-concurrency-expert** - fix actor isolation, `Sendable`, and Swift concurrency issues.
- **swiftui-liquid-glass** - implement and review SwiftUI Liquid Glass APIs correctly.
- **swiftui-performance-audit** - audit SwiftUI runtime performance from code and profiling evidence.
- **swiftui-ui-patterns** - apply proven SwiftUI patterns for navigation, sheets, and async state.
- **swiftui-view-refactor** - refactor SwiftUI views into smaller components with explicit data flow.

## Improvements

- **WordPress 7.0 coverage**: merged PR #394 to expand `wordpress`, `wordpress-plugin-development`, `wordpress-theme-development`, `wordpress-woocommerce-development`, and `wordpress-penetration-testing` with WordPress 7.0 collaboration, AI, admin, and security guidance.
- **Maintainer PR flow**: brought both open PRs into compliance with the source-only policy and PR template requirements before merging them via GitHub squash merge.
- **Registry sync**: refreshed README/catalog metadata, contributor sync, and count-sensitive docs so `main` now reflects `1,326+` indexed skills.
- **Warning-budget preservation**: normalized imported and newly merged skills so the repository remains within the frozen validation budget at `135/135`.

## Who should care

- **Claude Code and Codex CLI users** get a larger set of high-signal workflow skills for GitHub, refactoring, project audits, and Swift/SwiftUI maintenance.
- **Apple-platform developers** get a meaningful jump in coverage across iOS debugging, Swift concurrency, SwiftUI architecture, Liquid Glass, performance, and macOS packaging/menubar patterns.
- **Data and platform engineers** get a new `snowflake-development` skill plus richer WordPress 7.0 documentation for modern content/admin workflows.
- **Maintainers** benefit from a clean post-merge registry state, contributor sync, and release-ready validation posture.

## Credits

- **[Dimillian/Skills](https://github.com/Dimillian/Skills)** for the 14 imported Apple-platform, GitHub, refactoring, and SwiftUI workflow skills that anchor this release
- **[@jamescha-earley](https://github.com/jamescha-earley)** for the new `snowflake-development` skill in PR #395
- **[@munir-abbasi](https://github.com/munir-abbasi)** for the WordPress 7.0 documentation update in PR #394

Upgrade now: `git pull origin main` to fetch the latest skills.

## [8.8.0] - 2026-03-24 - "Review Automation and Research Expansion"

> Installable skill library update for Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, and related AI coding assistants.

Start here:

- Install: `npx agentic-awesome-skills`
- Choose your tool: [README -> Choose Your Tool](https://github.com/sickn33/agentic-awesome-skills#choose-your-tool)
- Best skills by tool: [README -> Best Skills By Tool](https://github.com/sickn33/agentic-awesome-skills#best-skills-by-tool)
- Bundles: [docs/users/bundles.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/bundles.md)
- Workflows: [docs/users/workflows.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/workflows.md)

This release packages the post-`v8.7.1` merge batch: two new community skills and a maintainer workflow upgrade that expands pull request review into review-and-optimize flows. It also refreshes generated catalog metadata, contributor sync, and tracked web assets so `main` stays aligned at `1,311+` indexed skills.

## New Skills

- **aegisops-ai** - governance-oriented SDLC audits for Linux kernel memory safety, Terraform cost drift, and Kubernetes policy hardening (PR #390)
- **xvary-stock-research** - thesis-driven equity analysis using public SEC EDGAR data, market snapshots, scoring, and comparison playbooks (PR #389)

## Improvements

- **Skill review automation**: Upgraded the PR review workflow to `skill-review-and-optimize` and added `/apply-optimize` automation so maintainers can apply accepted optimization suggestions directly from PR comments (PR #393).
- **Release and registry sync**: Refreshed README/catalog metadata, contributor sync, and tracked web assets after the merge batch so release artifacts and docs stay aligned with the current registry state.

## Who should care

- **Claude Code and Cursor users** get two new high-leverage skills for governance audits and public-market research workflows.
- **Codex CLI and Gemini CLI users** benefit from the same new skills plus richer PR review automation when contributing `SKILL.md` changes back to the repository.
- **Maintainers** get a faster path from automated review comments to applied PR optimizations without leaving GitHub.

## Credits

- **[@Champbreed](https://github.com/Champbreed)** for the new `aegisops-ai` skill in PR #390
- **[@SenSei2121](https://github.com/SenSei2121)** for the new `xvary-stock-research` skill in PR #389
- **[@fernandezbaptiste](https://github.com/fernandezbaptiste)** for the review workflow upgrade in PR #393

Upgrade now: `git pull origin main` to fetch the latest skills.

## [8.7.1] - 2026-03-23 - "Release Pipeline Repair"

> Patch release to restore npm publication after the `v8.7.0` GitHub Release failed before reaching the npm registry.

Start here:

- Install: `npx agentic-awesome-skills`
- Choose your tool: [README -> Choose Your Tool](https://github.com/sickn33/agentic-awesome-skills#choose-your-tool)
- Best skills by tool: [README -> Best Skills By Tool](https://github.com/sickn33/agentic-awesome-skills#best-skills-by-tool)
- Bundles: [docs/users/bundles.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/bundles.md)
- Workflows: [docs/users/workflows.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/workflows.md)

This patch release keeps the `8.7.0` skill/library content intact and fixes the release pipeline so npm publication works end-to-end again. The root cause was that the publish workflow only installed root dependencies before building `apps/web-app`, leaving the web app without its own `node_modules` in CI.

## Improvements

- **npm publish repair**: Updated the publish workflow to install `apps/web-app` dependencies before the web build, matching the working GitHub Pages workflow and preventing the missing-React/missing-Vite TypeScript cascade seen in CI.
- **Release verification hardening**: Added deterministic web-app installation to the maintainer release suite so `release:preflight` and `release:prepare` now catch this class of failure before a GitHub Release is published.
- **Deterministic installs**: Switched the shared `app:install` script to `npm ci` so local and CI web-app installs use the same locked dependency graph.

## Who should care

- **Maintainers** can cut releases again without the publish workflow failing during the web-app build.
- **npm users** can finally receive the `8.7.x` catalog and skill updates through the package registry instead of being stuck on `8.4.0`.
- **Web-app contributors** get a cleaner release contract where CI explicitly prepares the frontend before building it.

## [8.7.0] - 2026-03-23 - "Reference Recovery and Release Reliability"

> Installable skill library update for Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, and related AI coding assistants.

Start here:

- Install: `npx agentic-awesome-skills`
- Choose your tool: [README -> Choose Your Tool](https://github.com/sickn33/agentic-awesome-skills#choose-your-tool)
- Best skills by tool: [README -> Best Skills By Tool](https://github.com/sickn33/agentic-awesome-skills#best-skills-by-tool)
- Bundles: [docs/users/bundles.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/bundles.md)
- Workflows: [docs/users/workflows.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/workflows.md)

This release packages the maintainer sweep after `v8.6.0`: restored missing C++ reference material, added three new community skills plus the maintainer-integrated `jobgpt` skill, and fixed the Jetski lazy-loader example so release validation no longer fails on a raw TypeScript import.

## New Skills

- **moyu** - anti-over-engineering guardrails for AI coding agents that need to stay narrowly scoped and prefer the smallest viable change (PR #384)
- **windows-shell-reliability** - practical Windows PowerShell and CMD guidance for encoding, quoting, logging, and detached process launches (PR #386)
- **jobgpt** - JobGPT MCP integration for job search automation, resume generation, application tracking, salary insights, and recruiter outreach (local maintainer integration from PR #388)

## Improvements

- **cpp-pro restoration**: Restored the missing `cpp-pro` nested reference guides and implementation playbook so the skill's documented deep links work again (PR #383, issue #382).
- **Release reliability**: Converted the Jetski Gemini loader example from `loader.ts` to a directly importable `loader.mjs`, updated repo references, and restored green local test coverage for the release pipeline.
- **Registry sync**: Refreshed `README.md`, `CATALOG.md`, `skills_index.json`, `data/catalog.json`, `data/bundles.json`, contributors, and tracked web assets so `main` now reflects `1,309+` indexed skills.
- **Metadata hardening**: Brought the merged `moyu` skill back within the frozen validation warning budget by adding explicit metadata and a `When to Use` section.

## Who should care

- **Claude Code and Cursor users** get four new or newly repaired skills, including scope-control guidance, better Windows shell reliability tips, and restored `cpp-pro` deep-dive references.
- **Codex CLI and Gemini CLI users** benefit from the same skill additions plus a working Jetski lazy-loader example that can now be imported directly in Node-based host setups.
- **Maintainers** get a release path that is green again end-to-end, with generated registry artifacts and contributor data re-synced on `main`.

## Credits

- **[@Champbreed](https://github.com/Champbreed)** for restoring the `cpp-pro` references in PR #383
- **[@uucz](https://github.com/uucz)** for the new `moyu` skill in PR #384
- **[@terryspitz](https://github.com/terryspitz)** for the new `windows-shell-reliability` skill in PR #386
- **[@captainjackrana](https://github.com/captainjackrana)** for the original `jobgpt` contribution in PR #388

Upgrade now: `git pull origin main` to fetch the latest skills.

## [8.6.0] - 2026-03-22 - "Targeted Activation and Catalog Cleanup"

> Installable skill library update for Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, and related AI coding assistants.

Start here:

- Install: `npx agentic-awesome-skills`
- Choose your tool: [README -> Choose Your Tool](https://github.com/sickn33/agentic-awesome-skills#choose-your-tool)
- Best skills by tool: [README -> Best Skills By Tool](https://github.com/sickn33/agentic-awesome-skills#best-skills-by-tool)
- Bundles: [docs/users/bundles.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/bundles.md)
- Workflows: [docs/users/workflows.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/workflows.md)

This release packages the maintainer sweep after `v8.5.0`: the new `gdb-cli` community skill, removal of the stale in-repo `goldrush-api` copy, and a cross-platform recovery path for Antigravity users who hit truncation or context overload with too many active skills.

## New Skills

- **gdb-cli** - AI-assisted GDB debugging for core dumps, live process attach, crash triage, and deadlock analysis with source correlation (PR #375, closes #374)

## Improvements

- **Antigravity overload recovery**: Added `scripts/activate-skills.sh`, a matching installer hint, and new cross-platform user docs so Linux/macOS users can archive the full library and activate only the bundles or skill ids they need in the live Antigravity directory (issue #381).
- **Windows/Linux/macOS troubleshooting**: Expanded the recovery guidance with a shared overload guide plus clearer README, FAQ, and getting-started links for truncation and context-limit failures.
- **Registry cleanup**: Removed the stale in-repo `goldrush-api` mirror, regenerated bundle/catalog artifacts, and refreshed tracked web assets so canonical references no longer point at deleted content (PR #379).
- **Maintainer sync**: Refreshed `README.md`, `CATALOG.md`, `skills_index.json`, `data/catalog.json`, `data/bundles.json`, contributors, and sitemap output after the PR merge batch so `main` stays release-ready.

## Who should care

- **Antigravity users** get a new activation flow for large repositories and a clearer recovery path when too many active skills trigger truncation-style failures.
- **Claude Code and Cursor users** benefit from the new `gdb-cli` skill for C/C++ debugging and the cleaned-up catalog/docs surfaces.
- **Codex CLI users** benefit from the same new debugging skill plus maintainer-driven registry cleanup that keeps generated artifacts and references aligned.
- **Gemini CLI users** benefit from the updated troubleshooting docs and the removal of stale catalog references in shared bundle metadata.

## Credits

- **[@Cerdore](https://github.com/Cerdore)** for the new `gdb-cli` skill in PR #375
- **[@JayeHarrill](https://github.com/JayeHarrill)** for removing the stale `goldrush-api` copy in PR #379

Upgrade now: `git pull origin main` to fetch the latest skills.

## [8.5.0] - 2026-03-21 - "Installer Safety and Maintainer Automation"

> Installable skill library update for Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, and related AI coding assistants.

Start here:

- Install: `npx agentic-awesome-skills`
- Choose your tool: [README -> Choose Your Tool](https://github.com/sickn33/agentic-awesome-skills#choose-your-tool)
- Best skills by tool: [README -> Best Skills By Tool](https://github.com/sickn33/agentic-awesome-skills#best-skills-by-tool)
- Bundles: [docs/users/bundles.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/bundles.md)
- Workflows: [docs/users/workflows.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/workflows.md)

This release captures everything that landed after `v8.4.0`: a safety fix for the installer migration path, two new in-repo bdistill skills, broader maintainer automation for metadata/release hygiene, refreshed generated artifacts for the `1,306+` skill catalog, and a new README community section for five OpenClaw skills.

## New Skills

- **bdistill-behavioral-xray** - self-probe an AI model across refusal, reasoning, formatting, grounding, persona, and tool-use dimensions, then generate a visual HTML report (PR #366)
- **bdistill-knowledge-extraction** - extract structured domain knowledge in-session or from local Ollama models into searchable/exportable reference datasets (PR #366)

## Improvements

- **Installer migration safety**: Replaced the destructive legacy migration path in `tools/bin/install.js` with a safety-backup flow so rerunning installs no longer wipes unrelated user skills from the target directory (PR #368, fixes issue #367).
- **Catalog growth and generated sync**: Imported the external marketing, SEO, Obsidian, and Anthropic-adjacent maintainer batch, then refreshed `README.md`, `CATALOG.md`, `skills_index.json`, `data/catalog.json`, bundles, and tracked web assets so `main` now reflects `1,306+` indexed skills.
- **Maintainer automation**: Added docs/package metadata sync, GitHub About sync, contributor sync, release-state sync, repo-state audits, and a frozen validation warning budget so maintainers can keep release artifacts and repo claims aligned with less manual drift.
- **Security and workflow hardening**: Tightened skill tooling file handling, clarified install/PR guidance, and kept CI/release automation aligned with the active source-only PR policy and repo hygiene workflows.
- **Community discovery**: Added a README community section linking five OpenClaw/Claude Code skills from FullStackCrew so users can discover adjacent external tooling from the main repository landing page (PR #370).

## Who should care

- **Claude Code users** get a safer installer migration path and two new bdistill skills for model behavior analysis and knowledge extraction.
- **Cursor users** benefit from the same new skills plus the refreshed docs/catalog metadata that improve browsing and install guidance.
- **Codex CLI users** benefit from the maintainer automation and security hardening that keep registry artifacts, docs, and release metadata in sync.
- **Gemini CLI users** benefit from the synced user docs, updated bundles/workflows metadata, and the safer shared installer maintenance path.

## Credits

- **[@Champbreed](https://github.com/Champbreed)** for the installer migration safety fix in PR #368
- **[@FrancyJGLisboa](https://github.com/FrancyJGLisboa)** for the new `bdistill-behavioral-xray` and `bdistill-knowledge-extraction` skills in PR #366
- **[@fullstackcrew-alpha](https://github.com/fullstackcrew-alpha)** for the OpenClaw community discovery links added in PR #370

Upgrade now: `git pull origin main` to fetch the latest skills.

## [8.4.0] - 2026-03-20 - "Discovery, Metadata, and Release Hardening"

> Installable skill library update for Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity, and related AI coding assistants.

Start here:

- Install: `npx agentic-awesome-skills`
- Choose your tool: [README -> Choose Your Tool](https://github.com/sickn33/agentic-awesome-skills#choose-your-tool)
- Best skills by tool: [README -> Best Skills By Tool](https://github.com/sickn33/agentic-awesome-skills#best-skills-by-tool)
- Bundles: [docs/users/bundles.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/bundles.md)
- Workflows: [docs/users/workflows.md](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/workflows.md)

This release packages everything that landed after `v8.3.0`: new discovery and SEO surfaces for the catalog, GitHub Pages/web-app reliability fixes, metadata and index curation across the 1,273-skill registry, maintainer release/support polish, and the final merge sweep for PRs #363, #362, and #360.

## New Skills

- **None in this release** - `8.4.0` is a discovery, maintenance, and release-hardening cut rather than a new in-repo skill drop.

## Improvements

- **Catalog discovery and SEO**: Added repo growth discovery pages, finalized the web-app SEO layer for catalog routes, hardened JSON-LD/prerender behavior, expanded the home skills viewport, and improved GitHub Pages/base-path fetch fallbacks so the public catalog is more discoverable and stable.
- **Registry curation**: Expanded curated and uncategorized category coverage, normalized legacy catalog categories, improved safe-skill categorization, and refreshed generated starter packs/bundles to better organize the 1,273-skill library.
- **Metadata quality sweep**: Backfilled missing risk/source metadata, repaired actionable skill descriptions, and merged the `gha-security-review` metadata/usage cleanup so repository validation and review prompts stay more consistent.
- **Infrastructure hardening**: Merged PR #363 to move CI intake to `tools/scripts/pr_preflight.cjs`, localize ESM handling for the Jetski Gemini loader docs, and keep the security/test pipeline green without breaking CommonJS entrypoints.
- **Credits and repo polish**: Added `privacy-mask` to README credits, added the X/community reference update, refreshed the star-history/support surfaces, and kept release-facing onboarding/docs aligned with the current catalog state.

## Who should care

- **Claude Code users** get a more discoverable catalog, cleaner metadata, and improved release/maintenance hygiene around skill quality and source attribution.
- **Cursor users** benefit from the same catalog-route SEO and GitHub Pages web-app fixes when browsing skills through the published site or mirrored install flows.
- **Codex CLI users** benefit from the infrastructure hardening in PR #363 and the continued metadata cleanup that improves routing and maintenance behavior.
- **Gemini CLI users** benefit from the Jetski Gemini loader hardening and the broader catalog/index curation that makes tool-specific discovery easier.

## Credits

- **[@Champbreed](https://github.com/Champbreed)** for the infrastructure hardening in PR #363 and the `gha-security-review` metadata/usage cleanup in PR #362
- **[@fullstackcrew-alpha](https://github.com/fullstackcrew-alpha)** for the `privacy-mask` source attribution added in PR #360

Upgrade now: `git pull origin main` to fetch the latest skills.

## [8.3.0] - 2026-03-19 - "Activation and Skill Expansion"

> **Focused follow-up release for post-`v8.2.0` reliability, metadata, and marketplace improvements**

This release closes the post-`v8.2.0` maintainer batch and includes the merged `landing-page-generator` skill (#341), activation/security hardening, and metadata updates from late-cycle contributions.

## 🚀 New Skills

- **landing-page-generator** — high-converting landing-page and campaign copy templates for product launches and marketing work (PR #341)
- **maxia-ai-to-ai** — MAXIA AI-to-AI marketplace interaction guidance and onboarding patterns (PR #359)

## 📦 Improvements

- **Activation reliability**: Improved activation metadata loading paths and bundle startup behavior to reduce overflow/truncation behavior in local and plugin contexts (PR #358, #359).
- **Metadata repair batch**: Fixed metadata consistency in `agentic-auditor` and `advanced-evaluation` to align risk/quality labels and schema validation (PR #353, #352).
- **Bundle and security maintenance**: Refined full-bundle resolution and included follow-up CI/security cleanup to stabilize post-merge behavior.

## 👥 Credits

- **[@halith-smh](https://github.com/halith-smh)** for `landing-page-generator` in PR #341
- **[@Champbreed](https://github.com/Champbreed)** for metadata fixes in PR #352 and PR #353 (`advanced-evaluation`, `agentic-auditor`)
- **[@AssassinMaeve](https://github.com/AssassinMaeve)** for `Activation skills` in PR #358
- **[@majorelalexis-stack](https://github.com/majorelalexis-stack)** for `MAXIA AI-to-AI` updates in PR #359

_Upgrade now: `git pull origin main` to fetch the latest skills._

## [8.2.0] - 2026-03-18 - "Community Skill Expansion and Plugin Repair"

> **Added six community skills, repaired Claude marketplace metadata, and closed the 2026-03-18 maintainer sweep with refreshed release docs**

This release captures the maintainer pass completed after `v8.1.0`. It adds six new community skills for Astro, Hono, SvelteKit, PydanticAI, blockchain data access, and GitHub repository cleanup; fixes malformed markdown in `browser-extension-builder`; repairs missing metadata labels in legacy skills; credits an additional upstream skills source; and corrects the Claude Code marketplace plugin manifest so installs remain schema-valid.

## New Skills

- **astro** — Astro implementation guidance for content sites, islands architecture, routing, and performance patterns (PR #336)
- **hono** — Hono web framework patterns for APIs, middleware, validation, and edge/server runtimes (PR #336)
- **pydantic-ai** — PydanticAI agent design patterns for typed prompts, tool use, and production workflows (PR #336)
- **sveltekit** — SvelteKit full-stack patterns for routing, data loading, forms, and deployment (PR #336)
- **goldrush-api** — GoldRush API usage for blockchain balances, NFTs, transactions, and multi-chain data flows (PR #334)
- **openclaw-github-repo-commander** — GitHub repository audit and cleanup workflows for issues, PRs, labels, and maintenance automation (PR #340)

## Improvements

- **PR maintenance batch**: Merged PRs #333, #336, #338, #343, #340, #334, and #345 via GitHub squash merge after maintainer workflow approval, checklist normalization, and green CI.
- **Skill content repair**: Removed malformed nested code fences from `skills/browser-extension-builder/SKILL.md`, resolving the accepted fix path for issue `#335` and the follow-up report in issue `#339` (PR #338).
- **Metadata hygiene**: Restored missing required frontmatter labels in `skills/skill-anatomy/SKILL.md`, `skills/adapter-patterns/SKILL.md`, and `skills/devcontainer-setup/SKILL.md` (PRs #333 and #343).
- **Claude plugin stability**: Corrected `.claude-plugin/marketplace.json` so the marketplace entry uses `source: "./"` and added a regression test to catch future schema drift, closing issue `#344`.
- **Credits and sources**: Added `Wolfe-Jam/faf-skills` to the README source acknowledgements and refreshed contributor thanks for the merged maintenance batch (PR #345).
- **Release sync**: Updated README release messaging, user onboarding docs, and maintainer walkthroughs so the public docs match the `8.2.0` release path.

## Credits

- **[@suhaibjanjua](https://github.com/suhaibjanjua)** for the metadata fixes in PR #333, the new `astro`, `hono`, `pydantic-ai`, and `sveltekit` skills in PR #336, and the `browser-extension-builder` markdown repair in PR #338
- **[@JayeHarrill](https://github.com/JayeHarrill)** for the new `goldrush-api` skill in PR #334
- **[@wd041216-bit](https://github.com/wd041216-bit)** for the new `openclaw-github-repo-commander` skill in PR #340
- **[@Champbreed](https://github.com/Champbreed)** for the `devcontainer-setup` metadata label repair in PR #343
- **[@Wolfe-Jam](https://github.com/Wolfe-Jam)** for the `faf-skills` source attribution update in PR #345

## Documentation

- Documented the maintainer handling for fork-gated GitHub Actions runs and stale PR metadata in `.github/MAINTENANCE.md`, then aligned the release-facing onboarding docs with the current `8.2.0` sweep.

## [8.1.0] - 2026-03-17 - "PR Maintenance and Release Sync"

> **Merged the active PR queue, added three new community skills, repaired metadata drift, and refreshed release-facing docs for the next tagged cut**

This release completes the post-merge maintainer pass for the six open pull requests that landed after `8.0.0`. It adds new skills for progressive web apps, tRPC full-stack development, and external AI code review; repairs malformed YAML frontmatter in legacy skills; fixes a broken `data-scientist` reference; and refreshes README, contributor acknowledgements, and linked onboarding docs before the `v8.1.0` tag.

## New Skills

- **progressive-web-app** — practical PWA implementation guidance for manifests, service workers, caching, offline support, and installability (PR #324)
- **vibers-code-review** — GitHub-based external human review workflow for AI-generated projects, including setup steps and integration guidance (PR #325)
- **trpc-fullstack** — end-to-end type-safe API development patterns with tRPC across server, client, auth, and Next.js integration (PR #329)

## Improvements

- **PR maintenance batch**: Merged PRs #331, #330, #326, #324, #325, and #329 via GitHub squash merge after maintainer preflight, workflow approval for forked PRs, and green CI.
- **Docs alignment**: Updated `docs/users/getting-started.md`, README release messaging, and release-facing notes so the public docs reflect the current post-merge state.
- **Issue and reference hygiene**: Removed the dead `resources/implementation-playbook.md` reference from `skills/data-scientist/SKILL.md` (PR #331, closes #327) and closed the duplicate truncation report in issue `#328` against the documented fix path in issue `#269`.
- **FAQ polish**: Aligned FAQ risk-label documentation and added `skill-review` troubleshooting guidance for contributors (PR #330).
- **Legacy metadata repair**: Normalized malformed YAML frontmatter across `astropy`, `biopython`, `cirq`, `citation-management`, `fixing-metadata`, `gmail-automation`, `google-calendar-automation`, `google-docs-automation`, `google-drive-automation`, `google-sheets-automation`, `google-slides-automation`, `networkx`, `qiskit`, `seaborn`, `sympy`, and `varlock` (PR #326).
- **Contributor flow hardening**: Repaired `skills/vibers-code-review/SKILL.md` on the contributor branch so the skill met repository validation rules before merge, then reran CI and merged normally (PR #325 maintainer refresh).
- **Registry and release sync**: Refreshed generated registry artifacts, README counts, package metadata, contributor acknowledgements, and release automation inputs on `main` before tagging `v8.1.0`.

## Credits

- **[@suhaibjanjua](https://github.com/suhaibjanjua)** for the `data-scientist` broken-reference fix in PR #331, the FAQ and getting-started docs alignment in PR #330, and the new `trpc-fullstack` skill in PR #329
- **[@BenZinaDaze](https://github.com/BenZinaDaze)** for the YAML frontmatter repair sweep in PR #326
- **[@JaskiratAnand](https://github.com/JaskiratAnand)** for the new `progressive-web-app` skill in PR #324
- **[@marsiandeployer](https://github.com/marsiandeployer)** for the initial `vibers-code-review` contribution in PR #325

## Documentation

- Documented the new `skill-review` GitHub Actions workflow across contributor, maintainer, and README guidance so PR expectations stay aligned with the active CI surface for `SKILL.md` changes.

## [8.0.0] - 2026-03-16 - "Community Merge Sweep"

> **Merged eight maintainer-refreshed community PRs, shipped three new skills plus workflow automation improvements, and synced the repository for the next release train**

This release closes the open PR maintenance batch in one pass. It adds new skills for agent-native CLI work, AI-assisted end-to-end testing, and AI engineering workflows; strengthens the review workflow with a dedicated skill-review check; repairs the `analyze-project` skill content; and ships helper scripts plus documentation for resolving activation/context overload issues on local installs.

## New Skills

- **ai-native-cli** — build agent-friendly CLIs with clearer UX, task flows, and distribution guidance (PR #317)
- **awt-e2e-testing** — AI-powered end-to-end testing patterns and beta workflow guidance (PR #320)
- **ai-engineering-toolkit** — AI engineering workflow kit for production-oriented implementation loops (PR #314)

## Improvements

- **PR maintenance batch**: Merged PRs #321, #318, #317, #320, #314, #319, #305, and #322 via GitHub squash merge after maintainer refresh, checklist normalization, and green CI.
- **Credits & sources**: Added `tsilverberg/webapp-uat` to `README.md` as a credited external source and refreshed the repository star history asset (PRs #321 and #318).
- **Tooling and troubleshooting**: Added `scripts/activate-skills.bat`, `tools/scripts/get-bundle-skills.py`, and related README troubleshooting guidance for activation-script and context-overload recovery (PR #319).
- **Skill quality repairs**: Restored valid YAML frontmatter and cleaned the structure of `skills/analyze-project/SKILL.md`, preserving the substantive workflow improvements from the contribution (PR #305).
- **Review workflow hardening**: Improved `skills/comprehensive-review-pr-enhance/SKILL.md` and added a pinned `skill-review` GitHub Actions workflow for PRs that touch `SKILL.md` files (PR #322).
- **Registry and release sync**: Realigned README/package metadata and generated registry artifacts around the current `1,262+` skill inventory before cutting the release.

## Credits

- **[@tsilverberg](https://github.com/tsilverberg)** for the `webapp-uat` source attribution in PR #321
- **[@Marvin19700118](https://github.com/Marvin19700118)** for the star-history refresh in PR #318
- **[@ChaosRealmsAI](https://github.com/ChaosRealmsAI)** for `ai-native-cli` in PR #317
- **[@ksgisang](https://github.com/ksgisang)** for `awt-e2e-testing` in PR #320
- **[@viliawang-pm](https://github.com/viliawang-pm)** for `ai-engineering-toolkit` in PR #314
- **[@AssassinMaeve](https://github.com/AssassinMaeve)** for the activation-script helpers in PR #319
- **[@Gizzant](https://github.com/Gizzant)** for the `analyze-project` update in PR #305
- **[@fernandezbaptiste](https://github.com/fernandezbaptiste)** for the review workflow enhancement in PR #322

## [7.9.2] - 2026-03-15 - "npm CLI Packaging Fix"

> **Patch release to fix the published npm CLI bundle so `npx agentic-awesome-skills` resolves its runtime helper modules correctly**

This release fixes a packaging regression in the published npm artifact. Version `7.9.1` shipped `tools/bin/install.js` without the required `tools/lib` runtime helpers, causing `npx agentic-awesome-skills` to fail with `MODULE_NOT_FOUND` for `../lib/symlink-safety`.

## New Skills

- **None in this release** — `7.9.2` is a focused patch release for the npm installer bundle.

## Improvements

- **npm package contents**: Expanded the published `files` whitelist to ship `tools/lib/*` alongside `tools/bin/*`, restoring the runtime dependency required by the installer entrypoint.
- **Regression coverage**: Added a package-contents test that checks `npm pack --dry-run --json` and asserts the published tarball includes both `tools/bin/install.js` and `tools/lib/symlink-safety.js`.
- **CLI verification**: Verified the extracted packaged entrypoint runs successfully with `--help`, confirming the published layout no longer reproduces the missing-module crash reported in issue `#315`.

## Credits

- **Issue #315 reporter** for isolating the npm packaging regression in the published CLI artifact.

## [7.9.1] - 2026-03-15 - "Security Hardening Follow-up"

> **Follow-up release to 7.9.0: same security batch, additional hardening focused on mutating endpoints, markdown rendering, and doc-risk enforcement**

This release is a companion follow-up to `7.9.0` and applies security controls for the web app runtime, runtime refresh endpoint, and documentation quality gates.

## New Skills

- **None in this release** — this is a follow-up security maintenance release.

## Improvements

- **Endpoint hardening (mutating API)**: The `/api/refresh-skills` endpoint is now protected by strict local-only ingress rules, explicit token support (`SKILLS_REFRESH_TOKEN` when configured), explicit method validation, and explicit host/Origin checks before any state-changing logic runs.
- **Front-end hardening**: Added POST-only sync from UI and removed unsafe HTML passthrough (`rehype-raw`) from `SkillDetail`, reducing the runtime XSS surface.
- **Documentation risk controls**: Added a full-repo `SKILL.md` security scan for dangerous command patterns (`curl|bash`, `wget|sh`, `irm|iex`, obvious command-line token examples), with opt-in comment allowlisting.
- **Security test coverage**: Added dedicated security tests for endpoint authorization/host/token behavior and markdown rendering behavior, and wired docs security checks into the shared test and CI pipeline.
- **Tooling robustness**: Improved YAML date normalization for frontmatter parsing and index generation so unquoted ISO dates remain stable as strings across tooling.

## Credits

- **Internal security hardening pass** covering endpoint, rendering, and docs scanning controls.

## [7.9.0] - 2026-03-15 - "Codex Security Remediation Sweep"

> **Verified and remediated the active security batch on `main`, with triage and fixes delivered thanks to Codex Security with Codex for OSS**

This release is a focused security maintenance cut. We used Codex Security with Codex for OSS as the triage input, verified every reported finding against the current default branch, collapsed duplicates and obsolete reports, then shipped the confirmed fixes in remediation buckets before merging the final set onto `main`.

## New Skills

- **None in this release** — `7.9.0` is intentionally a security and maintenance release.

## Improvements

- **Filesystem trust boundaries**: Hardened path, symlink, and archive extraction handling across setup, install, sync, metadata, normalization, indexing, and local dev serving flows.
- **Auth and integrity defaults**: Disabled shared frontend star writes by default unless explicitly enabled, and restored TLS verification defaults in the `junta-leiloeiros` scrapers with an explicit opt-out for insecure targets.
- **Shell safety**: Removed pipe-to-shell and token-on-command-line guidance from the Apify docs, and fixed the audio transcription example so shell values are no longer interpolated directly into Python source.
- **Robustness fixes**: Rejected non-mapping YAML frontmatter in validation paths, moved local state files out of predictable shared `/tmp` locations, repaired malformed metadata, and removed committed Python bytecode artifacts.
- **Regression coverage**: Added focused JS, Python, and web-app tests that prove the remediations and guard the reported root causes from reappearing.
- **Security triage artifacts**: Added maintainer-facing triage outputs at `docs/maintainers/security-findings-triage-2026-03-15.{md,csv}` documenting all 33 findings, including why each one was still valid, duplicate, or obsolete on `HEAD`.

## Credits

- **Codex Security with Codex for OSS** for surfacing and structuring the security batch that drove this release.

---

_Upgrade now: `git pull origin main` to fetch the latest skills._

## [7.8.0] - 2026-03-14 - "Marketplace & Merge Sweep"

> **Merged seven community PRs, added Claude Code marketplace manifests, and finished the maintainer sync/release pass**

This release closes the active maintenance batch in one pass. It ships a new Claude Code plugin marketplace entrypoint for the whole repository, merges seven open community pull requests after maintainer preflight, removes stale Windows symlink guidance from the user docs, and refreshes the generated registry artifacts on `main` for a single `7.8.0` cut.

## New Skills

- **analyze-project** — root-cause analyst workflow for full-project diagnosis (PR #297)
- **latex-paper-conversion** — convert academic papers into reusable engineering artifacts (PR #296)
- **k6-load-testing** — k6-based API and performance testing guidance (PR #287)
- **tool-use-guardian** — tool-call reliability wrapper with retries, recovery, and failure classification (PR #298)
- **recallmax** — long-context memory, summarization, and conversation compression for agents (PR #298)

## Improvements

- **Claude Code marketplace support**: Added `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` so the repository can be installed as a single Claude Code marketplace plugin (PR #302, closes #288).
- **Windows installer/docs alignment**: Removed the stale `core.symlinks=true` / Developer Mode guidance from user docs after the Windows installer cleanup (PR #299, fixes #286, follow-up #281 closed in release).
- **NotebookLM cleanup**: Removed unused `typing.Optional` / `typing.List` imports from `skills/notebooklm/scripts/browser_utils.py` (PR #301, closes #300).
- **README/source maintenance**: Added maintained attribution for external-sourced skills and merged the `uberSKILLS` README addition without generated-file drift (PRs #298 and #293).
- **Batch merge workflow**: Completed a maintainer preflight for PRs #301, #299, #297, #296, #287, #298, and #293, then regenerated `README.md`, `skills_index.json`, `CATALOG.md`, and `data/*.json` once on `main`.
- **Issue hygiene**: Closed #288, #300, #286, and #281 from the shipped fixes; documented existing support for #294 in the release follow-up.

## Credits

- **[@ronanguilloux](https://github.com/ronanguilloux)** for the NotebookLM cleanup in PR #301
- **[@yang1002378395-cmyk](https://github.com/yang1002378395-cmyk)** for the Windows installer cleanup in PR #299
- **[@Gizzant](https://github.com/Gizzant)** for `analyze-project` in PR #297
- **[@MArbeeGit](https://github.com/MArbeeGit)** for `latex-paper-conversion` in PR #296
- **[@kage-art](https://github.com/kage-art)** for `k6-load-testing` in PR #287
- **[@christopherlhammer11-ai](https://github.com/christopherlhammer11-ai)** for `tool-use-guardian` and `recallmax` in PR #298
- **[@hvasconcelos](https://github.com/hvasconcelos)** for the `uberSKILLS` README addition in PR #293

## [7.7.0] - 2026-03-13 - "Merge Friction Reduction"

> **Shipped four maintained PR outcomes, stabilized generated-file CI, and cut release friction for future contributor merges**

This release turns a noisy maintainer workflow into a predictable one. It merges the latest community skill additions, integrates the cleaned `privacy-by-design` contribution under the maintainer exception path, and removes the biggest source of PR churn by making generated registry drift informational on pull requests while keeping `main` self-healing and strict.

## New Skills

- **llm-structured-output** — structured JSON/schema extraction patterns across OpenAI, Anthropic, and Gemini (PR #280)
- **electron-development** — secure Electron architecture, IPC hardening, packaging, signing, and updates (PR #282)
- **privacy-by-design** — privacy-first software design patterns and implementation guidance (PR #283)
- **antigravity-skill-orchestrator** — meta-skill for selecting and coordinating the best skill set for a task (PR #285)

## Improvements

- **CI determinism**: `tools/scripts/update_readme.py` and `tools/scripts/sync_repo_metadata.py` now preserve volatile README sync metadata during normal runs instead of rewriting stars/timestamps and causing PR drift.
- **PR merge flow**: `.github/workflows/ci.yml` now reports generated registry drift as informational on PRs while keeping `main` strict and auto-syncing the final artifact set after merge.
- **Maintainer docs**: Updated `.github/MAINTENANCE.md`, `docs/maintainers/ci-drift-fix.md`, and `docs/maintainers/merging-prs.md` to document the new lower-friction merge procedure.
- **Windows issue triage**: Clarified that issue `#281` remains open as an installer/symlink problem distinct from truncation-loop issue `#274`, closed `#284` against the shipped recovery guidance, and opened follow-up issue `#286`.

## Credits

- **[@sx4im](https://github.com/sx4im)** for `llm-structured-output` (PR #280)
- **[@MatheusCampagnolo](https://github.com/MatheusCampagnolo)** for `electron-development` (PR #282)
- **[@Abdeltoto](https://github.com/Abdeltoto)** for `privacy-by-design` (PR #283)
- **[@wahidzzz](https://github.com/wahidzzz)** for `antigravity-skill-orchestrator` (PR #285)

## [7.6.0] - 2026-03-12 - "Maintenance Sweep"

> **Merged community PRs, documented Windows truncation recovery, and hardened Metasploit setup guidance**

This release finishes a focused maintenance sweep across open pull requests and issues. It merges four community updates, ships the Jetski/Gemini overflow and path-safety documentation from the context overflow fix, adds a Windows recovery guide for truncation crash loops, and removes the non-deterministic Metasploit installer flow from the security skill.

## New Skills

- **acceptance-orchestrator** — acceptance-driven execution orchestration (PR #277)
- **closed-loop-delivery** — delivery workflow with feedback loops (PR #277)
- **create-issue-gate** — issue creation quality gate (PR #277)
- **interview-coach** — interview preparation and coaching (PR #272)

## Improvements

- **PR maintenance**: Merged PRs #277, #272, #275, #278, and #271 using GitHub squash merge so all contributors receive merge credit.
- **Jetski/Gemini loader docs**: Documented `overflowBehavior` handling and `skillsRoot`-confined path validation in the reference loader and integration guide (PR #271).
- **Windows recovery docs**: Added `docs/users/windows-truncation-recovery.md` and linked it from the main user docs for truncation/context crash loops on Windows.
- **Metasploit safety**: Replaced the remote installer pattern in `skills/metasploit-framework/SKILL.md` with an explicit "Metasploit must already be installed" prerequisite, and marked the skill as `risk: offensive` with the required warning.
- **Repo sync**: Refreshed README metadata, generated registry files, and contributor acknowledgements before release.

## Credits

- **[@qcwssss](https://github.com/qcwssss)** for `acceptance-orchestrator`, `closed-loop-delivery`, and `create-issue-gate` (PR #277)
- **[@dbhat93](https://github.com/dbhat93)** for `interview-coach` (PR #272)
- **[@rafsilva85](https://github.com/rafsilva85)** for the credit source addition (PR #275)
- **[@iftikharg786](https://github.com/iftikharg786)** for the star-history update branch that was refreshed and merged as PR #278
- **[@DiggaX](https://github.com/DiggaX)** for the Windows recovery workflow shared in issue #274
- **[@copilot-swe-agent](https://github.com/apps/copilot-swe-agent)** for the Jetski/Gemini overflow loader changes in PR #271

## [7.5.0] - 2026-03-11 - "Socratic Governance"

> **Introducing Truth Engines, Local Inference optimizations, and Advanced Output Formatting**

This release brings major architectural skills for local inferences, cross-jurisdictional legal logic, and advanced document structuring to help your AI agents operate securely and systematically.

## 🚀 New Skills

### ⚖️ [lex](skills/lex/)
**Cross-Jurisdictional Legal Logic Engine**
A truth engine for navigating complex legal contexts across different jurisdictions without hallucinations.

### 🛡️ [skill-check](skills/skill-check/)
**Validation for agentskills.io Specification**
A read-only skill that validates SKILL.md files against the agentskills specification and Anthropic best practices.

### 🔑 [keyword-extractor](skills/keyword-extractor/)
**Extract High-Quality SEO Keywords**
Provides agents with the ability to extract up to 50 high-quality, ranked keywords from any text payload.

### 🧠 [local-llm-expert](skills/local-llm-expert/)
**Mastery over Local Inference & VRAM Optimization**
Authoritative guidance on running, configuring, and optimizing large language models locally on consumer and enterprise hardware.

### ✅ [yes-md](skills/yes-md/)
**AI Governance at the Formatting Layer**
Instructs generative agents on how to navigate complex formatting rules with a focus on governance and output fidelity.

### 📝 [ai-md](skills/ai-md/)
**Convert CLAUDE.md to AI-Native Format**
A sophisticated transformation skill for AI documentation, battle-tested across 4 frontier models.

### 🤔 [explain-like-socrates](skills/explain-like-socrates/)
**Socratic-Style Concept Explanations**
Transforms the agent into a Socratic tutor, engaging users in dialogue to teach complex concepts through questioning.

## 👥 Credits

A huge shoutout to our community contributors for making this release possible:
- **@sx4im** for `local-llm-expert`
- **@sstklen** for `yes-md` and `ai-md`
- **@tejasashinde** for `keyword-extractor` and `explain-like-socrates`
- **@Olga Safonova** for `skill-check`

---


- **pipecat-friday-agent** — Iron Man-inspired tactical voice assistant (F.R.I.D.A.Y.) with Pipecat, Gemini, and OpenAI.

---

## [7.4.1] - 2026-03-10 - "Documentation Consistency & Workflow Fixes"

> **Resolved comprehensive documentation consistency issues and integrated community AI tools.**

This patch release focuses on bringing the entire repository's documentation into strict compliance with the newly established maintenance protocols. It resolves conflicting skill counts, aligns the documentation "trinity", fixes workflow routing paths, and standardizes formats to prevent anchor breakage. It also includes new community skills like the `pipecat-friday-agent` and workflow enhancements.

## 🚀 New Skills

### 🤖 [pipecat-friday-agent](skills/pipecat-friday-agent/)

**Iron Man-inspired tactical voice assistant (F.R.I.D.A.Y.).**
Built with Pipecat, Google Gemini, and OpenAI, providing a blueprint for creating interactive voice-driven agents.

### ⏱️ [progressive-estimation](skills/progressive-estimation/)

**Agentic workflow for progressive task estimation.**
Breaks down complex tasks to improve estimation accuracy and project planning.

### 🎥 [seek-and-analyze-video](skills/seek-and-analyze-video/)

**AI-powered video analysis toolkit.**
Automates seeking and analyzing of video content, extracting key insights and moments.

## 📦 Improvements

- **Documentation Consistency**: Full audit and remediation of `.github/MAINTENANCE.md` rules.
- **TOC Formatting**: Removed emojis from H2 headers in `README.md` to fix broken markdown anchors.
- **Statistics Alignment**: Synced skill counts across `package.json` and `README.md` for accurate representation (1,239+).
- **Workflow Routing**: Added the `design-ddd-core-domain` workflow to required path definitions and copy-paste examples in `skills/antigravity-workflows/SKILL.md`.
- **Validation**: Passed all sync chains including `npm run validate:references`.

## 👥 Credits

A huge shoutout to our community contributors:

- **@Enreign** for `progressive-estimation`
- **@kennyzheng-builds** for `seek-and-analyze-video`

---

## [7.4.0] - 2026-03-10 - "Planning & Dashboards"

> **Blueprint planning skill, Sankhya dashboard best‑practices, and registry sync to 1,236+ skills.**

This release focuses on better multi-session planning and domain dashboards. It adds a Blueprint skill for cold-start construction plans that any coding agent can execute, plus a Sankhya dashboard best-practices skill with SQL/JSP and UI guidance. The registry, catalog, and README counts are synced to 1,236+ skills, and the web app build is verified clean for this version.

## 🚀 New Skills

### 🧱 [blueprint](skills/blueprint/)

**Cold-start construction planning for multi-step projects.**
Generates dependency-aware plans where every step has its own context brief, tasks, rollback, verification, and exit criteria so fresh agents can execute steps independently.

### 📊 [sankhya-dashboard-html-jsp-custom-best-pratices](skills/sankhya-dashboard-html-jsp-custom-best-pratices/)

**Sankhya dashboard structure, SQL/JSP patterns, and UI best practices.**
Documents resilient dashboard patterns, recommended SQL/JSP layout, and UX guidelines for production Sankhya deployments.

## 📦 Improvements

- **Registry Update**: Now tracking **1,236+** skills across the catalog.
- **Docs & Catalog**: `README.md`, `skills_index.json`, `data/catalog.json`, and `CATALOG.md` regenerated and validated for 7.4.0.
- **Web App**: `npm run app:build` run successfully to ensure the skills browser is up to date.

## 👥 Credits

- **@antbotlab** for `blueprint` (PR #259).
- **@Guilherme-ruy** for the Sankhya dashboard skill (PR #258).

---

## [7.2.0] - 2026-03-08 - "Community PR Harvest & Cleanup"

> **Eight PRs merged: 44 broken skills removed, zebbern attribution restored, Chinese docs, new skills (audit-skills, senior-frontend, shadcn, frontend-slides update, pakistan-payments-stack), and explainable auto-categorization.**

This release cleans up the registry (removal of 44 SKILL.md files that contained only "404: Not Found"), restores `author: zebbern` attribution to 29 security skills, and merges community contributions: Simplified Chinese documentation, audit-skills, senior-frontend and shadcn skills, frontend-slides dependencies and formatting, pakistan-payments-stack for Pakistani SaaS payments, and explainable auto-categorization in the index generator. Bundle references were updated to drop missing skills so reference validation passes.

## New Skills

- **audit-skills** — Audit-safe skills (PR #236)
- **senior-frontend** — React, Next.js, TypeScript, Tailwind (PR #233)
- **shadcn** — shadcn/ui ecosystem (PR #233)
- **pakistan-payments-stack** — JazzCash, Easypaisa, PKR billing (PR #228)

## Improvements

- **Registry cleanup**: 44 broken "404: Not Found" skill files removed (PR #240).
- **Attribution**: `author: zebbern` restored for 29 security skills (PR #238).
- **Docs**: frontend-slides updated with missing deps and formatting (PR #234); Simplified Chinese docs added (PR #232).
- **Index**: Explainable auto-categorization in `generate_index.py` (PR #230).
- **Bundles**: `data/bundles.json` updated to remove references to removed or missing skills; `npm run validate:references` passes.
- **Registry**: Now tracking **1,232** skills.

## Credits

- **@munir-abbasi** for Chinese docs (PR #232)
- **@itsmeares** for senior-frontend, shadcn (PR #233), frontend-slides update (PR #234)
- **@zebbern** for security skills attribution (PR #238)
- Contributors behind PRs #228, #230, #236, #240

---

_Upgrade now: `git pull origin main` to fetch the latest skills._

---

## [7.1.0] - 2026-03-07 - "PR Harvest & README Integrity"

> **7 new skills merged from the community, README structure restored, and 1,272 skills milestone confirmed.**

This release integrates a fresh batch of community pull requests: a Figma-to-React converter, Stripe payment expert, TanStack Query expert, Vercel AI SDK expert, Uncle Bob Clean Architecture guide, Antigravity premium design skills, and an AI agent toolkit. It also restores the structural integrity of README.md, which had picked up nested conflict markers from the batch-merge process.

## 🚀 New Skills

### 🎨 [figma-to-react](skills/figma-to-react/)

**Convert Figma designs to production-ready React components.**
Automatic conversion with pixel-perfect fidelity, responsive layouts, and Tailwind/CSS Modules support.

> **Try it:** `Use @figma-to-react to turn this Figma component into a React component.`

### 💳 [stripe-expert](skills/stripe-expert/)

**Production-grade Stripe integration guidance.**
Covers one-time payments, subscriptions, webhooks, and tax/compliance patterns.

> **Try it:** `Use @stripe-expert to implement a SaaS subscription with annual billing.`

### ⚡ [tanstack-query-expert](skills/tanstack-query-expert/)

**Advanced data fetching and server state with TanStack Query v5.**
Optimistic updates, infinite queries, and SSR/Next.js integration.

> **Try it:** `Use @tanstack-query-expert to refactor this fetch call with caching and optimistic updates.`

### 🤖 [vercel-ai-sdk-expert](skills/vercel-ai-sdk-expert/)

**Generative UI and tool calling with the Vercel AI SDK.**
Streaming, multi-step tools, and edge deployment patterns.

> **Try it:** `Use @vercel-ai-sdk-expert to add streaming chat with tool calls.`

### 📐 [uncle-bob-craft](skills/uncle-bob-craft/)

**Clean Code, Clean Architecture, and TDD guidance from Uncle Bob's books.**
Code reviews, refactoring, SOLID principles, and design pattern references.

> **Try it:** `Use @uncle-bob-craft to review this class for SRP violations.`

### ✨ [antigravity-premium-design](skills/antigravity-premium-design/)

**Premium UI/UX patterns and motion design for Antigravity IDE.**

> **Try it:** `Use @antigravity-premium-design to redesign this component.`

## 📦 Improvements

- **Registry Update**: Now tracking **1,272** skills.
- **README Integrity**: Removed all nested merge conflict markers introduced during the batch-merge phase; restored original section layout.
- **Stats Sync**: `package.json` description updated to `1,272+`.

## 👥 Credits

A huge shoutout to our community contributors:

- **@GuppyTheCat** for `obsidian-clipper-template-creator` (PR #226)
- **@sraphaz** for `uncle-bob-craft` (PR #225)
- **@ziuus** for `antigravity-premium-design` (PR #224)
- **@sx4im** for `git-hooks-automation` (PR #223), `tanstack-query-expert` (PR #222), `vercel-ai-sdk-expert` (PR #220)
- **@Sayeem3051** for skill filtering utility (PR #219)
- **@AlmogBaku** for `debug-skill` (PR #218)
- **@ProgramadorBrasil** for 52 specialized AI agent skills (PR #217)
- **@shubhamdevx** for web app markdown rendering improvements (PR #213)

---

_Upgrade now: `git pull origin main` to fetch the latest skills._

---

## [7.0.1] - 2026-03-06 - "Markdown & Wallet Patch"

> **Patch release with web markdown improvements and new wallet skills, plus catalog sync.**

This patch release adds new skills for AI-writing cleanup and multi-chain crypto wallets, while improving how markdown is rendered in the web app. It also syncs the generated catalog and metadata for a clean 7.0.1 state.

## 🚀 New Skills

### ✍️ avoid-ai-writing (skills/avoid-ai-writing/)

**Remove AI-isms from generated prose**
Audits and rewrites content to remove 21 categories of AI writing patterns, using a 43-entry replacement table and a structured four-step audit workflow.

> **Try it:** `Use @avoid-ai-writing to clean up this AI-generated blog post before publishing.`

### 🪙 emblemai-crypto-wallet (skills/emblemai-crypto-wallet/)

**Multi-chain crypto wallet management via EmblemAI**
Manages crypto wallets across 7 blockchains (Solana, Ethereum, Base, BSC, Polygon, Hedera, Bitcoin) for balance checks, swaps, transfers, and portfolio analysis via the EmblemAI Agent Hustle API.

> **Try it:** `Use @emblemai-crypto-wallet to summarize my portfolio and estimate gas costs for a swap.`

## 📦 Improvements

- **Registry Update**: Catalog and bundles regenerated after adding the new skills.
- **Risk Metadata**: `emblemai-crypto-wallet` now uses a `critical` risk level to reflect real-value asset operations.
- **Validation**: Full validation chain and catalog build run successfully for 7.0.1.

## 👥 Credits

- **@conorbronsdon** for `avoid-ai-writing`.
- **@decentraliser** for `emblemai-crypto-wallet`.

## [7.0.0] - 2026-03-06 - "20k Stars Celebration"

> **300+ new skills added to celebrate 20,000 GitHub stars!**

This major release expands our collection to **1,200+ skills** from 35+ community repositories, covering UI/UX, Security, Data Science, Health, Quantum Computing, and more. This is our biggest community-driven update ever!

### 🎉 20k Stars Milestone

Thank you to our incredible community! From 0 to 20,000 stars, this journey has been powered by developers, security researchers, data scientists, and AI enthusiasts worldwide.

## 🚀 New Skill Categories (300+ Skills)

### UI/UX & Frontend (35+ skills)

Complete UI/UX polish toolkit and 3D graphics suite:

- **[baseline-ui](skills/baseline-ui/)**, **[fixing-accessibility](skills/fixing-accessibility/)**, **[fixing-metadata](skills/fixing-metadata/)**, **[fixing-motion-performance](skills/fixing-motion-performance/)** - UI validation and accessibility
- **[swiftui-expert-skill](skills/swiftui-expert-skill/)** - iOS SwiftUI development with 14 reference guides
- **[threejs-fundamentals](skills/threejs-fundamentals/)** through **[threejs-interaction](skills/threejs-interaction/)** - Complete Three.js 3D graphics (10 skills)
- **[expo-ui-swift-ui](skills/expo-ui-swift-ui/)**, **[expo-ui-jetpack-compose](skills/expo-ui-jetpack-compose/)**, **[expo-tailwind-setup](skills/expo-tailwind-setup/)**, **[building-native-ui](skills/building-native-ui/)**, **[expo-api-routes](skills/expo-api-routes/)**, **[expo-dev-client](skills/expo-dev-client/)**, **[expo-cicd-workflows](skills/expo-cicd-workflows/)**, **[native-data-fetching](skills/native-data-fetching/)** - Expo/React Native development
- **[frontend-slides](skills/frontend-slides/)** - HTML presentation creation
- **[makepad-basics](skills/makepad-basics/)** through **[molykit](skills/molykit/)** - Complete Makepad UI Framework (19 skills)
- **[favicon](skills/favicon/)**, **[chat-widget](skills/chat-widget/)** - UI utilities

### Automation & Integration (35+ skills)

Full workflow automation toolkit:

- **[gmail-automation](skills/gmail-automation/)**, **[google-calendar-automation](skills/google-calendar-automation/)**, **[google-docs-automation](skills/google-docs-automation/)**, **[google-sheets-automation](skills/google-sheets-automation/)**, **[google-drive-automation](skills/google-drive-automation/)**, **[google-slides-automation](skills/google-slides-automation/)** - Complete Google Workspace integration
- **[n8n-expression-syntax](skills/n8n-expression-syntax/)**, **[n8n-mcp-tools-expert](skills/n8n-mcp-tools-expert/)**, **[n8n-workflow-patterns](skills/n8n-workflow-patterns/)**, **[n8n-validation-expert](skills/n8n-validation-expert/)**, **[n8n-node-configuration](skills/n8n-node-configuration/)**, **[n8n-code-javascript](skills/n8n-code-javascript/)**, **[n8n-code-python](skills/n8n-code-python/)** - n8n workflow automation (7 skills)
- **[automate-whatsapp](skills/automate-whatsapp/)**, **[integrate-whatsapp](skills/integrate-whatsapp/)**, **[observe-whatsapp](skills/observe-whatsapp/)** - WhatsApp automation
- **[linear](skills/linear/)** - Linear project management integration
- **[rails-upgrade](skills/rails-upgrade/)** - Rails upgrade assistant
- **[commit](skills/commit/)**, **[create-pr](skills/create-pr/)**, **[find-bugs](skills/find-bugs/)**, **[iterate-pr](skills/iterate-pr/)**, **[code-simplifier](skills/code-simplifier/)**, **[skill-scanner](skills/skill-scanner/)**, **[skill-writer](skills/skill-writer/)**, **[pr-writer](skills/pr-writer/)**, **[create-branch](skills/create-branch/)** - Developer workflow automation from Sentry
- **[build](skills/build/)**, **[conductor-setup](skills/conductor-setup/)**, **[issues](skills/issues/)**, **[new-rails-project](skills/new-rails-project/)** - Development project management

### Security & Auditing (40+ skills)

Comprehensive security toolkit from Trail of Bits and community:

- **[semgrep-rule-creator](skills/semgrep-rule-creator/)**, **[semgrep-rule-variant-creator](skills/semgrep-rule-variant-creator/)**, **[static-analysis](skills/static-analysis/)**, **[variant-analysis](skills/variant-analysis/)** - Code security analysis
- **[golang-security-auditor](skills/golang-security-auditor/)**, **[python-security-auditor](skills/python-security-auditor/)**, **[rust-security-auditor](skills/rust-security-auditor/)** - Language-specific security auditing
- **[burpsuite-project-parser](skills/burpsuite-project-parser/)**, **[agentic-actions-auditor](skills/agentic-actions-auditor/)**, **[audit-context-building](skills/audit-context-building/)**, **[proof-of-vulnerability](skills/proof-of-vulnerability/)**, **[yara-authoring](skills/yara-authoring/)** - Security testing tools
- **[ffuf-web-fuzzing](skills/ffuf-web-fuzzing/)** - Web fuzzing with ffuf
- **[security-bluebook-builder](skills/security-bluebook-builder/)** - Security policy documentation
- **[ask-questions-if-underspecified](skills/ask-questions-if-underspecified/)**, **[building-secure-contracts](skills/building-secure-contracts/)**, **[claude-in-chrome-troubleshooting](skills/claude-in-chrome-troubleshooting/)**, **[constant-time-analysis](skills/constant-time-analysis/)**, **[culture-index](skills/culture-index/)**, **[debug-buttercup](skills/debug-buttercup/)**, **[devcontainer-setup](skills/devcontainer-setup/)**, **[differential-review](skills/differential-review/)**, **[dwarf-expert](skills/dwarf-expert/)**, **[grimoire](skills/grimoire/)**, **[it-depends](skills/it-depends/)**, **[monte-carlo-treasury](skills/monte-carlo-treasury/)**, **[monte-carlo-vulnerability-detection](skills/monte-carlo-vulnerability-detection/)**, **[open-source-context](skills/open-source-context/)**, **[operational-guidelines](skills/operational-guidelines/)**, **[osint-evals](skills/osint-evals/)**, **[polyfile](skills/polyfile/)**, **[publish-and-summary](skills/publish-and-summary/)**, **[security-skill-creator](skills/security-skill-creator/)**, **[sharp-edges](skills/sharp-edges/)**, **[skill-improver](skills/skill-improver/)**, **[spec-to-code-compliance](skills/spec-to-code-compliance/)**, **[supply-chain-risk-auditor](skills/supply-chain-risk-auditor/)**, **[testing-handbook-skills](skills/testing-handbook-skills/)**, **[workflow-skill-design](skills/workflow-skill-design/)**, **[zeroize-audit](skills/zeroize-audit/)** - Additional Trail of Bits security skills

### Machine Learning & Data Science (35+ skills)

Complete scientific computing suite:

- **[hugging-face-dataset-viewer](skills/hugging-face-dataset-viewer/)**, **[hugging-face-datasets](skills/hugging-face-datasets/)**, **[hugging-face-evaluation](skills/hugging-face-evaluation/)**, **[hugging-face-model-trainer](skills/hugging-face-model-trainer/)**, **[hugging-face-paper-publisher](skills/hugging-face-paper-publisher/)**, **[hugging-face-tool-builder](skills/hugging-face-tool-builder/)** - HuggingFace ML platform
- **[numpy](skills/numpy/)**, **[pandas](skills/pandas/)**, **[scipy](skills/scipy/)**, **[matplotlib](skills/matplotlib/)**, **[scikit-learn](skills/scikit-learn/)**, **[jupyter-workflow](skills/jupyter-workflow/)** - Data science essentials
- **[biopython](skills/biopython/)**, **[scanpy](skills/scanpy/)**, **[uniprot-database](skills/uniprot-database/)**, **[pubmed-database](skills/pubmed-database/)** - Bioinformatics tools
- **[astropy](skills/astropy/)**, **[citation-management](skills/citation-management/)**, **[data-visualization](skills/data-visualization/)**, **[great-tables](skills/great-tables/)**, **[literature-analysis](skills/literature-analysis/)**, **[networkx](skills/networkx/)**, **[plotly](skills/plotly/)**, **[polars](skills/polars/)**, **[pygraphistry](skills/pygraphistry/)**, **[seaborn](skills/seaborn/)**, **[statsmodels](skills/statsmodels/)**, **[sympy](skills/sympy/)**, **[umap](skills/umap/)** - Scientific computing
- **[alpha-vantage](skills/alpha-vantage/)**, **[quantitative-analysis](skills/quantitative-analysis/)**, **[risk-modeling](skills/risk-modeling/)** - Financial analysis
- **[cirq](skills/cirq/)**, **[qiskit](skills/qiskit/)** - Quantum computing frameworks
- **[research-engineer](skills/research-engineer/)**, **[scientific-writing](skills/scientific-writing/)**, **[paper-analysis](skills/paper-analysis/)** - Academic research

### Health & Wellness (20+ skills)

Comprehensive health management from Claude-Ally-Health:

- **[sleep-analyzer](skills/sleep-analyzer/)**, **[nutrition-analyzer](skills/nutrition-analyzer/)**, **[fitness-analyzer](skills/fitness-analyzer/)** - Core health tracking
- **[ai-analyzer](skills/ai-analyzer/)**, **[emergency-card](skills/emergency-card/)**, **[family-health-analyzer](skills/family-health-analyzer/)**, **[food-database-query](skills/food-database-query/)**, **[goal-analyzer](skills/goal-analyzer/)**, **[health-trend-analyzer](skills/health-trend-analyzer/)**, **[mental-health-analyzer](skills/mental-health-analyzer/)**, **[occupational-health-analyzer](skills/occupational-health-analyzer/)**, **[oral-health-analyzer](skills/oral-health-analyzer/)**, **[rehabilitation-analyzer](skills/rehabilitation-analyzer/)**, **[sexual-health-analyzer](skills/sexual-health-analyzer/)**, **[skin-health-analyzer](skills/skin-health-analyzer/)**, **[tcm-constitution-analyzer](skills/tcm-constitution-analyzer/)**, **[travel-health-analyzer](skills/travel-health-analyzer/)**, **[weightloss-analyzer](skills/weightloss-analyzer/)**, **[wellally-tech](skills/wellally-tech/)** - Specialized health analyzers

### Context Engineering & AI (15+ skills)

Advanced agent patterns from muratcankoylan and community:

- **[context-fundamentals](skills/context-fundamentals/)**, **[context-degradation](skills/context-degradation/)**, **[context-compression](skills/context-compression/)**, **[context-optimization](skills/context-optimization/)**, **[multi-agent-patterns](skills/multi-agent-patterns/)**, **[filesystem-context](skills/filesystem-context/)** - Context engineering patterns
- **[hosted-agents](skills/hosted-agents/)**, **[advanced-evaluation](skills/advanced-evaluation/)**, **[project-development](skills/project-development/)**, **[bdi-mental-states](skills/bdi-mental-states/)** - Advanced agent patterns
- **[agents-md](skills/agents-md/)**, **[blog-writing-guide](skills/blog-writing-guide/)**, **[brand-guidelines](skills/brand-guidelines/)**, **[claude-settings-audit](skills/claude-settings-audit/)** - Sentry workflow skills

### Functional Programming (12+ skills)

Complete fp-ts guide:

- **[fp-pragmatic](skills/fp-pragmatic/)**, **[fp-errors](skills/fp-errors/)**, **[fp-async](skills/fp-async/)**, **[fp-react](skills/fp-react/)**, **[fp-data-transforms](skills/fp-data-transforms/)**, **[fp-backend](skills/fp-backend/)**, **[fp-refactor](skills/fp-refactor/)** - Core functional programming
- **[fp-types-ref](skills/fp-types-ref/)**, **[fp-pipe-ref](skills/fp-pipe-ref/)**, **[fp-option-ref](skills/fp-option-ref/)**, **[fp-either-ref](skills/fp-either-ref/)**, **[fp-taskeither-ref](skills/fp-taskeither-ref/)** - Quick reference guides

### AWS Development (6+ skills)

AWS expertise from zxkane:

- **[aws-agentic-ai](skills/aws-agentic-ai/)**, **[aws-cdk-development](skills/aws-cdk-development/)**, **[aws-common](skills/aws-common/)**, **[aws-cost-ops](skills/aws-cost-ops/)**, **[aws-mcp-setup](skills/aws-mcp-setup/)**, **[aws-serverless-eda](skills/aws-serverless-eda/)**

### Utilities & Developer Tools (10+ skills)

- **[vexor-cli](skills/vexor-cli/)** - Semantic file discovery
- **[clarity-gate](skills/clarity-gate/)** - RAG quality verification
- **[speckit-updater](skills/speckit-updater/)** - SpecKit template updates
- **[varlock](skills/varlock/)** - Secure environment variable management
- **[beautiful-prose](skills/beautiful-prose/)** - Writing style guide
- **[speed](skills/speed/)** - Speed reading tool
- **[vercel-deploy-claimable](skills/vercel-deploy-claimable/)** - Vercel deployment
- **[enhance-prompt](skills/enhance-prompt/)**, **[remotion](skills/remotion/)**, **[stitch-loop](skills/stitch-loop/)** - Google Labs tools
- **[claimable-postgres](skills/claimable-postgres/)** - Neon Postgres

## 📦 Improvements

- **Registry Update**: Now tracking 1,200+ skills (from 900+)
- **New Categories**: Bioinformatics, Quantum Computing, Makepad Framework, Health & Wellness
- **External Repositories**: Skills from 35+ community repositories
- **Validation**: Full validation chain run on all new skills
- **Catalog**: Updated interactive web catalog with all new skills

## 👥 Credits

### Official Team Contributions

- **Vercel Labs**: `vercel-deploy-claimable`
- **Google Labs**: `enhance-prompt`, `remotion`, `stitch-loop`
- **HuggingFace**: `hugging-face-dataset-viewer`, `hugging-face-datasets`, `hugging-face-evaluation`, `hugging-face-model-trainer`, `hugging-face-paper-publisher`, `hugging-face-tool-builder`
- **Expo**: `expo-ui-swift-ui`, `expo-ui-jetpack-compose`, `expo-tailwind-setup`, `building-native-ui`, `expo-api-routes`, `expo-dev-client`, `expo-cicd-workflows`, `native-data-fetching`
- **Sentry**: `agents-md`, `blog-writing-guide`, `brand-guidelines`, `claude-settings-audit`, `code-simplifier`, `commit`, `create-branch`, `create-pr`, `django-access-review`, `django-perf-review`, `find-bugs`, `gh-review-requests`, `gha-security-review`, `iterate-pr`, `pr-writer`, `skill-scanner`, `skill-writer`, `sred-project-organizer`, `sred-work-summary`
- **Trail of Bits**: 40+ security skills including `semgrep-rule-creator`, `static-analysis`, `variant-analysis`, and specialized auditors

### Community Contributors

- **[ibelick](https://github.com/ibelick/ui-skills)**: UI/UX polish skills
- **[expo](https://github.com/expo/skills)**: React Native development skills
- **[sanjay3290](https://github.com/sanjay3290/ai-skills)**: Google Workspace integration
- **[czlonkowski](https://github.com/czlonkowski/n8n-skills)**: n8n automation toolkit
- **[gokapso](https://github.com/gokapso/agent-skills)**: WhatsApp automation
- **[wrsmith108](https://github.com/wrsmith108/linear-claude-skill)**: Linear integration, varlock
- **[robzolkos](https://github.com/robzolkos/skill-rails-upgrade)**: Rails upgrade assistant
- **[scarletkc](https://github.com/scarletkc/vexor)**: Vexor CLI
- **[zarazhangrui](https://github.com/zarazhangrui/frontend-slides)**: HTML presentations
- **[AvdLee](https://github.com/AvdLee/SwiftUI-Agent-Skill)**: SwiftUI expert skill
- **[CloudAI-X](https://github.com/CloudAI-X/threejs-skills)**: Complete Three.js suite
- **[ZhangHanDong](https://github.com/ZhangHanDong/makepad-skills)**: Makepad UI Framework
- **[muratcankoylan](https://github.com/muratcankoylan/Agent-Skills-for-Context-Engineering)**: Context engineering patterns
- **[huifer](https://github.com/huifer/Claude-Ally-Health)**: Health & wellness analyzers
- **[K-Dense-AI](https://github.com/K-Dense-AI/claude-scientific-skills)**: Scientific computing suite
- **[jthack](https://github.com/jthack/ffuf_claude_skill)**: ffuf web fuzzing
- **[NotMyself](https://github.com/NotMyself/claude-win11-speckit-update-skill)**: SpecKit updater
- **[SHADOWPR0](https://github.com/SHADOWPR0/security-bluebook-builder)**: Security bluebook, beautiful-prose
- **[SeanZoR](https://github.com/SeanZoR/claude-speed-reader)**: Speed reading
- **[whatiskadudoing](https://github.com/whatiskadudoing/fp-ts-skills)**: fp-ts functional programming
- **[zxkane](https://github.com/zxkane/aws-skills)**: AWS development skills
- **[Shpigford](https://github.com/Shpigford/skills)**: Developer tools
- **[frmoretto](https://github.com/frmoretto/clarity-gate)**: RAG verification
- **[neondatabase](https://github.com/neondatabase/agent-skills)**: Neon Postgres

### Top Repository Contributors

- [@sck_0](https://github.com/sck_0) - 377 commits
- [@github-actions[bot]](https://github.com/apps/github-actions) - 145 commits
- [@sickn33](https://github.com/sickn33) - 54 commits
- [@Mohammad-Faiz-Cloud-Engineer](https://github.com/Mohammad-Faiz-Cloud-Engineer) - 38 commits
- [@munir-abbasi](https://github.com/munir-abbasi) - 31 commits
- [@zinzied](https://github.com/zinzied) - 21 commits
- ...and 40+ more contributors!

---

## [6.12.0] - 2026-03-06 - "Developer APIs & Management Tools"

> **7 new developer and product management skills plus web-app UI fixes.**

This release introduces payment capabilities for agents via Agent Cards, production-grade Zod validation, comprehensive Product Management frameworks, and a suite of essential developer tools (API builder, bug hunter, performance optimizer). It also includes fixes for unwanted scrollbars in the interactive web app.

## 🚀 New Skills

### 💳 [agent-cards/skill](https://github.com/agent-cards/skill)

**Manage prepaid virtual Visa cards for AI agents.**
Allows AI agents to create cards, complete Stripe checkout, check balances, view credentials, and close cards via MCP.

> **Try it:** `Use agent-cards to create a virtual Visa card with a $50 budget.`

### 🛡️ [zod-validation-expert](skills/zod-validation-expert/)

**Type-safe schema definitions and parsing logic with Zod.**
Production-grade guide covering schema definition, type inference, safe parsing, transformations, and React/Next.js integration.

> **Try it:** `Use zod-validation-expert to create a user registration schema with custom error messages.`

### 📊 [product-manager](skills/product-manager/)

**Senior PM agent with 6 knowledge domains and 30+ frameworks.**
Provides product management expertise including RICE scoring, PRD templates, and 32 SaaS metrics with exact formulas.

> **Try it:** `Draft a PRD for our new authentication feature using the product-manager templates.`

### 🛠️ Developer Essentials (3 skills)

**Essential skills for building, debugging, and optimizing applications.**

- **[api-endpoint-builder](skills/api-endpoint-builder/)**: Builds production-ready REST API endpoints with validation and error handling.
- **[bug-hunter](skills/bug-hunter/)**: Systematically finds and fixes bugs from symptoms to root cause.
- **[performance-optimizer](skills/performance-optimizer/)**: Identifies and fixes performance bottlenecks in code, databases, and APIs.

> **Try it:** `Use api-endpoint-builder to scaffold a secure user login REST endpoint.`

---

## 📦 Improvements

- **Web App Scroll Fixes**: Corrected horizontal and vertical scrollbar overflow issues in the web app UI grid and virtualized lists (PR #208).
- **Registry Update**: Now tracking 1011 skills.

## 👥 Credits

A huge shoutout to our community contributors:

- **@keyserfaty** for `agent-cards`
- **@zinzied** for web-app scroll fixes
- **@sx4im** for `zod-validation-expert`
- **@Digidai** for `product-manager`
- **@Mohammad-Faiz-Cloud-Engineer** for developer essential skills

---

_Upgrade now: `git pull origin main` to fetch the latest skills._

---

## [6.11.0] - 2026-03-05 - "Skills Expansion & Docs Polish"

> **28 new skills, web-app performance upgrades, and documentation consistency pass.**

This release adds 28 new skills across database tooling, FDA compliance, Odoo ERP, agent orchestration, and production architecture. It also ships incremental web-app performance improvements and a full documentation emoji-cleanup pass in line with Maintenance V5 rules. Registry count synced to 1006+ across all docs.

## 🚀 New Skills

### 🗄️ [drizzle-orm-expert](skills/drizzle-orm-expert/)

**Type-safe database development with Drizzle ORM.**
Covers queries, migrations, relations, and adapters for PostgreSQL, MySQL, and SQLite.

> **Try it:** `Use @drizzle-orm-expert to design a schema with relations and run a migration`

---

### 🏭 FDA Compliance Suite (2 skills)

**FDA audit and compliance guidance for food and medtech.**

- **[fda-food-safety-auditor](skills/fda-food-safety-auditor/)**: FSMA, HACCP, and food facility audits with corrective action plans.
- **[fda-medtech-compliance-auditor](skills/fda-medtech-compliance-auditor/)**: FDA 21 CFR Part 820, QSR, and 510(k) / PMA guidance.

> **Try it:** `Use @fda-food-safety-auditor to audit our production facility`

---

### 🏢 Odoo ERP Suite (24 skills)

**Complete Odoo 17 coverage for development, functional, DevOps, compliance, and integrations.**

Skills include: `odoo-development`, `odoo-functional`, `odoo-devops`, `odoo-l10n-compliance`, `odoo-shopify-integration`, `odoo-woocommerce-bridge`, `odoo-edi-connector`, and 17 more.

> **Try it:** `Use @odoo-development to scaffold a custom Odoo 17 module`

---

### 🤖 Production & Audit Skills (2 skills)

- **[codebase-audit-pre-push](skills/codebase-audit-pre-push/)**: Automated quality gate that runs before every push.
- **[production-grade](skills/production-grade/)**: 14-agent orchestrator pipeline for end-to-end production-readiness checks.

> **Try it:** `Run @codebase-audit-pre-push before merging this PR`

---

## 📦 Improvements

- **Registry Update**: Now tracking 1006 skills (+28 since v6.10.0).
- **Statistics Sync**: All docs (README, GETTING_STARTED, FAQ, package.json) updated to reflect 1006 skills — eliminating 978/954/950/900 drift.
- **Contributors**: Added `devchangjun`, `raeef1001`, `1bcMax` to Repo Contributors.
- **Web App Performance** (PR #196): List virtualization, global state, debounced search, lazy loading, incremental loading, and edge-to-edge scrolling.
- **Docs Polish**: Removed emojis from H2 headers in `GETTING_STARTED`, `SKILL_ANATOMY`, `CONTRIBUTING`, `FAQ` following Maintenance V5 anchor rules.
- **Star History**: Updated star history chart in README.

## 👥 Credits

A huge shoutout to our community contributors:

- **@sx4im** for `drizzle-orm-expert`
- **@nagisanzenin** for `production-grade`
- **@Mohammad-Faiz-Cloud-Engineer** for docs emoji cleanup across multiple files
- **@skyruh** for web-app performance improvements (PR #196)
- **@devchangjun**, **@raeef1001**, **@1bcMax** for community contributions

---

_Upgrade now: `git pull origin main` to fetch the latest skills._

---

## [6.10.0] - 2026-03-04 - "Skill Router & Developer Tools"

> **Intelligent skill discovery, developer marketing, and AI integration tools.**

This release brings a meta-skill for discovering the right skill, proofreading capabilities, Google Gemini integration, prompt optimization, SaaS MVP guidance, and Bitcoin Lightning Network skills. Plus documentation improvements for durable execution patterns.

### 🚀 New Skills

### 🧭 Skill Router

**Intelligent entry point to the skill library.**

Interviews users with a 4-question funnel when they're unsure what to do, then recommends the best skill(s) with exact invoke prompts to copy-paste immediately. Solves the "900+ skills, where do I start?" problem.

- 4-question guided interview (area → specificity → stack → style)
- Primary + alternative skill recommendations
- Copy-paste ready invoke prompts

> **Try it:** "@skill-router I want to build something but I'm not sure where to start"

### ✍️ Professional Proofreader

**Structured proofreading and grammar correction.**

Proofreads and corrects grammar, spelling, punctuation, and clarity issues while preserving the author's original voice. Returns a structured modification log.

- Inline text mode with change tracking
- File processing mode for .docx, .pdf, .txt
- Preserves original formatting and meaning

> **Try it:** "Proofread this blog post and show me what changed"

### 🤖 Gemini API Integration

**Integrate Google Gemini API into projects.**

Comprehensive guide for Google Gemini API covering model selection, multimodal inputs, streaming, function calling, and production best practices. Supports Node.js and Python.

- Basic generation to advanced multimodal use cases
- Streaming and function calling patterns
- Error handling and model selection guide

> **Try it:** "Set up Gemini API with streaming and function calling"

### 🎯 LLM Prompt Optimizer

**Systematic prompt engineering framework.**

Transforms weak prompts into precision-engineered instructions using RSCIT framework, chain-of-thought, few-shot examples, and structured output patterns.

- RSCIT framework for prompt analysis
- Hallucination reduction techniques
- Token compression strategies

> **Try it:** "Optimize this prompt to get better JSON outputs"

### 🚀 SaaS MVP Launcher

**End-to-end roadmap for building SaaS MVPs.**

Complete guide for building and launching a SaaS MVP: idea validation, tech stack selection (Next.js/Supabase/Stripe/Clerk), project structure, DB schema, auth, payments, and launch checklist.

- Tech stack recommendations with rationale
- Database schema templates
- Pre-launch checklist

> **Try it:** "I have an idea for a SaaS, help me build an MVP"

### ⚡ Lightning Network Skills (3 skills)

**Bitcoin Lightning Network development and architecture.**

Three skills from the SuperScalar project covering channel factories, LSP architectures, and Layer 2 scaling:

- **Lightning Factory Explainer**: SuperScalar protocol and scalable onboarding
- **Lightning Channel Factories**: Multi-party channels and factory architectures
- **Lightning Architecture Review**: Protocol design comparison and tradeoffs

> **Try it:** "Explain how Lightning channel factories work"

---

### 📦 Improvements

- **Registry Update**: Now tracking 978 skills.
- **Documentation**: Added durable execution highlights to architectural skills (ai-agents-architect, architecture-patterns, event-sourcing-architect, saga-orchestration, workflow-automation).
- **Community**: Added devmarketing-skills to Community Contributors section.
- **Validation**: Fixed risk level in 3 skills (saas-mvp-launcher, llm-prompt-optimizer, gemini-api-integration).

### 👥 Credits

A huge shoutout to our community contributors:

- **@lsuryatej** for `skill-router`
- **@tejasashinde** for `professional-proofreader`
- **@SnakeEye-sudo** for `gemini-api-integration`, `llm-prompt-optimizer`, `saas-mvp-launcher`
- **@8144225309** for Lightning Network skills
- **@maxdml** for durable execution documentation updates
- **@jonathimer** for devmarketing-skills community link
- **@copilot-swe-agent** for answering community questions

---

## [6.9.0] - 2026-03-03 - "Multi-Tool & Agent Infrastructure"

> **Agent capabilities expand with email infrastructure, video intelligence, and multi-tool installer support.**

This release delivers major infrastructure improvements: one-command install for multiple AI tools, email capabilities for agents via AgentMail, and video/audio processing with VideoDB. Plus significant web-app performance optimizations.

### 🚀 New Skills

### 📧 AgentMail

**Email infrastructure for AI agents.**

Gives agents real email addresses (`@theagentmail.net`) via REST API. Create accounts, send/receive emails, manage webhooks, and check karma balance. Perfect for agents that need to sign up for services, receive verification codes, or communicate via email.

- Create email accounts with karma-based rate limiting
- Send/receive emails with attachments
- Webhook signature verification for secure notifications
- Full SDK examples and API reference

> **Try it:** "Create an email account for my agent and send a verification email"

### 📹 VideoDB

**Video and audio perception, indexing, and editing.**

Ingest files/URLs/live streams, build visual/spoken indexes, search with timestamps, edit timelines, add overlays/subtitles, generate media, and create real-time alerts.

- Ingest from files, URLs, RTSP/live feeds, or desktop capture
- Semantic, visual, and spoken word indexes with timestamp search
- Timeline editing with subtitles, overlays, transcoding
- AI generation for images, video, music, voiceovers

> **Try it:** "Search for 'product demo' in this video and create a clip with subtitles"

---

### 📦 Improvements

- **Multi-Tool Install Support**: The installer now supports installing skills for multiple tools simultaneously (e.g., `npx agentic-awesome-skills --claude --codex`). Fixes #182.
- **Web-App Sync Optimization**: Hybrid sync strategy using git fetch for faster updates (5+ min → < 2 sec when no changes). Includes sort by "Most Stars" feature.
- **Registry Update**: Now tracking 970 skills (+2 new).

### 👥 Credits

- **@zinzied** for web-app sync optimization (PR #180)
- **@0xrohitgarg** for VideoDB skill contribution (PR #181)
- **@uriva** for AgentMail skill contribution (PR #183)

---

## [6.8.0] - 2026-03-02 - "Productivity Boost & In-App Sync"

> **Major productivity enhancements to existing skills and new in-app skill synchronization feature.**

This release delivers version 2.0.0 upgrades to two critical skills: `vibe-code-auditor` and `tutorial-engineer`, packed with pattern recognition shortcuts, deterministic scoring, and copy-paste templates. Plus, a new "Sync Skills" button in the Web App enables live skill updates from GitHub without leaving the browser.

## 🚀 New Features

### 🔄 In-App Sync Skills Button

**One-click skill synchronization from the Web App UI.**
Replaces the unreliable START_APP.bat auto-updater. Users can now click "Sync Skills" in the web app to download the latest skills from GitHub instantly.

- Vite dev server plugin exposing `/api/refresh-skills` endpoint
- Downloads and extracts only the `/skills/` folder and `skills_index.json`
- Live UI updates without page refresh

## 📦 Improvements

### ✨ vibe-code-auditor v2.0.0

**Productivity-focused overhaul with 10x faster audits.**

- **Pattern Recognition Shortcuts**: 10 heuristics for rapid issue detection
- **Quick Checks**: 3-second scans for each of 7 audit dimensions
- **Executive Summary**: Critical findings upfront
- **Deterministic Scoring**: Replaces subjective ranges with algorithmic scoring
- **Code Fix Blocks**: Before/after examples for copy-paste remediation
- **Quick Wins Section**: Fixes completable in <1 hour
- **Calibration Rules**: Scoring adjusted by code size (snippet vs multi-file)
- **Expanded Security**: SQL injection, path traversal, insecure deserialization detection

### 📚 tutorial-engineer v2.0.0

**Evidence-based learning with 75% better retention.**

- **4-MAT Model**: Why/What/How/What If framework for explanations
- **Learning Retention Shortcuts**: Evidence-based patterns (+75% retention)
- **Cognitive Load Management**: 7±2 rule, One Screen, No Forward References
- **Exercise Calibration**: Difficulty table with time estimates
- **Format Selection Guide**: Quick Start vs Deep Dive vs Workshop
- **Pre-Publish Audit Checklist**: Comprehension, progression, technical validation
- **Speed Scoring Rubric**: 1-5 rating on 5 dimensions
- **Copy-Paste Template**: Ready-to-use Markdown structure
- **Accessibility Checklist**: WCAG compliance for tutorials

## 👥 Credits

A huge shoutout to our community contributors:

- **@munir-abbasi** for the v2.0.0 productivity enhancements to `vibe-code-auditor` and `tutorial-engineer` (PR #172)
- **@zinzied** for the In-App Sync Skills Button and START_APP.bat simplification (PR #178)

---

## [6.7.0] - 2026-03-01 - "Intelligence Extraction & Automation"

> **New skills for Web Scraping (Apify), X/Twitter extraction, Genomic analysis, and hardened registry infrastructure.**

This release integrates 14 new specialized agent-skills. Highlights include the official Apify collection for web scraping and data extraction, a high-performance X/Twitter scraper, and a comprehensive genomic analysis toolkit. The registry infrastructure has been hardened with hermetic testing and secure YAML parsing.

## 🚀 New Skills

### 🕷️ [apify-agent-skills](skills/apify-actorization/)

**12 Official Apify skills for web scraping and automation.**
Scale data extraction using Apify Actors. Includes specialized skills for e-commerce, lead generation, social media analysis, and market research.

### 🐦 [x-twitter-scraper](skills/x-twitter-scraper/)

**High-performance X (Twitter) data extraction.**
Search tweets, fetch profiles, and extract media/engagement metrics without complex API setups.

### 🧬 [dna-claude-analysis](skills/dna-claude-analysis/)

**Personal genome analysis toolkit.**
Analyze raw DNA data across 17 categories (health, ancestry, pharmacogenomics) with interactive HTML visualization.

---

## 📦 Improvements

- **Registry Hardening**: Migrated all registry maintenance scripts to `PyYAML` for safe, lossless metadata handling. (PR #168)
- **Hermetic Testing**: Implemented environment-agnostic registry tests to prevent CI drift.
- **Contributor Sync**: Fully synchronized the Repo Contributors list in README.md from git history (69 total contributors).
- **Documentation**: Standardized H2 headers in README.md (no emojis) for clean Table of Contents anchors, following Maintenance V5 rules.
- **Skill Metadata**: Enhanced description validation and category consistency across 968 skills.

## 👥 Credits

A huge shoutout to our community contributors:

- **@ar27111994** for the 12 Apify skills and registry hardening (PR #165, #168)
- **@kriptoburak** for `x-twitter-scraper` (PR #164)
- **@shmlkv** for `dna-claude-analysis` (PR #167)

---

## [6.6.0] - 2026-02-28 - "Community Skills & Quality"

> **New skills for Android UI verification, memory handling, video manipulation, vibe-code auditing, and essential fixes.**

This release integrates major community contributions, adding skills for Android testing, scoped agent memory, vibe-code quality auditing, and the VideoDB SDK. It also addresses issues with skill metadata validation and enhances documentation consistency.

## 🚀 New Skills

### 📱 [android_ui_verification](skills/android_ui_verification/)

**Automated end-to-end UI testing on Android Emulators.**
Test layout issues, check state verification, and capture screenshots right from ADB.

### 🧠 [hierarchical-agent-memory](skills/hierarchical-agent-memory/)

**Scoped CLAUDE.md memory system.**
Directory-level context files with a dashboard, significantly reducing token spend on repetitive queries.

### 🎥 [videodb-skills](skills/videodb-skills/)

**The ultimate Video processing toolkit.**
Upload, stream, search, edit, transcribe, and generate AI video/audio using the VideoDB SDK.

### 🕵️ [vibe-code-auditor](skills/vibe-code-auditor/)

**AI-code specific quality assessments.**
Check prototypes and generated code for structural flaws, hidden technical debt, and production risks.

---

## 📦 Improvements

- **Skill Description Restoration**: Recovered 223+ truncated descriptions from git history that were corrupted in release 6.5.0.
- **Robust YAML Tooling**: Replaced fragile regex parsing with `PyYAML` across all maintenance scripts (`manage_skill_dates.py`, `validate_skills.py`, etc.) to prevent future data loss.
- **Refined Descriptions**: Standardized all skill descriptions to be under 200 characters while maintaining grammatical correctness and functional value.
- **Cross-Platform Index**: Normalized `skills_index.json` to use forward slashes for universal path compatibility.
- **Skill Validation Fixes**: Corrected invalid description lengths and `risk` fields in `copywriting`, `videodb-skills`, and `vibe-code-auditor`. (Fixes #157, #158)
- **Documentation**: New dedicated `docs/SEC_SKILLS.md` indexing all 128 security skills.
- **README Quality**: Cleaned up inconsistencies, deduplicated lists, updated stats (954+ total skills).

## 👥 Credits

A huge shoutout to our community contributors:

- **@alexmvie** for `android_ui_verification`
- **@talesperito** for `vibe-code-auditor`
- **@djmahe4** for `docs/SEC_SKILLS.md`
- **@kromahlusenii-ops** for `hierarchical-agent-memory`
- **@0xrohitgarg** for `videodb-skills`
- **@nedcodes-ok** for `rule-porter` addition
- **@acbhatt12** for `README.md` improvements (PR #162)

---

## [6.5.0] - 2026-02-27 - "Community & Experience"

> **Major UX upgrade: Stars feature, auto-updates, interactive prompts, and complete date tracking for all 950+ skills.**

This release introduces significant community-driven enhancements to the web application alongside comprehensive metadata improvements. Users can now upvote skills, build contextual prompts interactively, and benefit from automatic skill updates. All skills now include date tracking for better discoverability.

## 🚀 New Features

### ⭐ Stars & Community Upvotes

**Community-driven skill discovery with star/upvote system.**

- Upvote skills you find valuable — visible to all users
- Star counts persist via Supabase backend
- One upvote per browser (localStorage deduplication)
- Discover popular skills through community ratings

> **Try it:** Browse to any skill and click the ⭐ button to upvote!

### 🔄 Auto-Update Mechanism

**Seamless skill updates via START_APP.bat.**

- Automatic skill synchronization on app startup
- Git-based fast updates when available
- PowerShell HTTPS fallback for non-Git environments
- Surgical updates — only `/skills/` folder to avoid conflicts

> **Try it:** Run `START_APP.bat` to automatically fetch the latest 950+ skills!

### 🛠️ Interactive Prompt Builder

**Build contextual prompts directly in skill detail pages.**

- Add custom context to any skill (e.g., "Use React 19 and Tailwind")
- Copy formatted prompt with skill invocation + your context
- Copy full skill content with context overlay
- Streamlined workflow for AI assistant interactions

> **Try it:** Visit any skill, add context in the text box, click "Copy @Skill"!

### 📅 Date Tracking for All Skills

**Complete `date_added` metadata across the entire registry.**

- All 950+ skills now include `date_added` field
- Visible badges in skill detail pages
- Filter and sort by recency
- Better discoverability of new capabilities

## 📦 Improvements

- **Smart Auto-Categorization**: Categories sorted by skill count with "uncategorized" at the end
- **Category Stats**: Dropdown shows skill count per category
- **Enhanced Home Page**: Risk level badges and date display on skill cards
- **Complete Date Coverage**: All skills updated with `date_added` metadata
- **Web App Dependencies**: Automatic `@supabase/supabase-js` installation

## 👥 Credits

A huge shoutout to our community contributors:

- **@zinzied** for the comprehensive UX enhancement (Stars, Auto-Update, Prompt Builder, Date Tracking, Auto-Categorization — PR #150)

---

## [6.4.1] - 2026-02-27 - "Temporal & Convex Backend Hotfix"

> **Hotfix release: Temporal Go expert skill, Convex reactive backend, and strict-compliant SEO incident/local audit fixes.**

This release builds on 6.4.0 by adding a Temporal Go SDK pro skill, a comprehensive Convex reactive backend skill, and aligning the new SEO incident/local audit skills with the strict validation rules so they ship cleanly via npm.

## 🚀 New Skills

### ⏱️ [temporal-golang-pro](skills/temporal-golang-pro/)

**Temporal Go SDK expert for durable distributed systems.**
Guides production-grade Temporal Go usage with deterministic workflow rules, mTLS worker configuration, interceptors, testing strategies, and advanced patterns.

- **Key Feature 1**: Covers workflow determinism, versioning, durable concurrency and long-running workflow patterns.
- **Key Feature 2**: Provides mTLS-secure worker setup, interceptors, and replay/time-skipping test strategies.

> **Try it:** `Use temporal-golang-pro to design a durable subscription billing workflow with safe versioning and mTLS workers.`

### 🔄 [convex](skills/convex/)

**Convex reactive backend for schema, functions, and real-time apps.**
Full-stack backend skill covering Convex schema design, TypeScript query/mutation/action functions, real-time subscriptions, auth, file storage, scheduling, and deployment flows.

- **Key Feature 1**: End-to-end examples for schema validators, function types, pagination and client integration.
- **Key Feature 2**: Documents auth options (Convex Auth, Clerk, Better Auth) and operational patterns (cron, storage, environments).

> **Try it:** `Use convex to design a schema and function set for a real-time dashboard with authenticated users and file uploads.`

## 📦 Improvements

- **Strict SEO Skills Compliance**:
  - `seo-forensic-incident-response` and `local-legal-seo-audit` now include `## When to Use` sections and concise descriptions, and use `risk: safe`, fully passing `validate_skills.py --strict`.
- **Catalog & Index Sync**:
  - Updated `CATALOG.md`, `data/catalog.json`, `skills_index.json`, `data/bundles.json`, `data/aliases.json`, and `README.md` to track **950+ skills**, including `temporal-golang-pro`, `convex`, and the new SEO skills.

## 👥 Credits

- **@HuynhNhatKhanh** for the Temporal Go SDK expert skill (`temporal-golang-pro`, PR #148).
- **@chauey** for the Convex reactive backend skill (`convex`, PR #152).
- **@talesperito** for the SEO forensic incident response and local legal SEO skills and collaboration on the strict-compliant refinements (PRs #153 / #154).

---

## [6.4.0] - 2026-02-27 - "SEO Incident Response & Legal Local Audit"

> **Focused release: specialized SEO incident response and legal local SEO audit skills, plus catalog sync.**

This release adds two advanced SEO skills for handling organic traffic incidents and auditing legal/professional services sites, and updates the public catalog to keep discovery aligned with the registry.

## 🚀 New Skills

### 🧪 [seo-forensic-incident-response](skills/seo-forensic-incident-response/)

**Forensic SEO incident response for sudden organic traffic or rankings drops.**
Guides structured triage, hypothesis-driven investigation, evidence collection and phased recovery plans using GSC, analytics, logs and deployment history.

- **Key Feature 1**: Classifies incidents across algorithmic, technical, manual action, content and demand-change buckets.
- **Key Feature 2**: Produces a forensic report with 0–3 day, 3–14 day and 2–8 week action plans plus monitoring.

> **Try it:** `We lost 40% of organic traffic last week. Use seo-forensic-incident-response to investigate and propose a recovery plan.`

### ⚖️ [local-legal-seo-audit](skills/local-legal-seo-audit/)

**Local SEO auditing for law firms and legal/professional services.**
Specialized audit framework for YMYL legal sites covering GBP, E‑E‑A‑T, practice area pages, NAP consistency, legal directories and reputation.

- **Key Feature 1**: Step‑by‑step GBP, directory and NAP audit tailored to legal practices.
- **Key Feature 2**: Generates a prioritized action plan and content strategy for legal/local search.

> **Try it:** `Audit the local SEO of this law firm website using local-legal-seo-audit and propose the top 10 fixes.`

## 📦 Improvements

- **Catalog Sync**: Updated `CATALOG.md` and `data/catalog.json` to track 947 skills and include `10-andruia-skill-smith` in the general category listing.
- **Documentation**: README now references the MojoAuth implementation skill in the integrations list.

## 👥 Credits

A huge shoutout to our community contributors:

- **@talesperito** for the SEO forensic incident response and legal local SEO audit skills (PRs #153 / #154).
- **@developer-victor** for the MojoAuth implementation README integration (PR #149).

---

## [6.3.1] - 2026-02-25 - "Validation & Multi-Protocol Hotfix"

> **"Hotfix release to restore missing skills, correct industrial risk labels, and harden validation across the registry."**

This release fixes critical validation errors introduced in previous PRs, ensures full compliance with the strict CI registry checks, and restores two high-demand developer skills.

## 🚀 New Skills

### 🧩 [chrome-extension-developer](skills/chrome-extension-developer/)

**Expert in building Chrome Extensions using Manifest V3.**
Senior expertise in modern extension architecture, focusing on Manifest V3, service workers, and production-ready security practices.

- **Key Feature 1**: Comprehensive coverage of Manifest V3 service workers and lifecycle.
- **Key Feature 2**: Production-ready patterns for cross-context message passing.

> **Try it:** `Help me design a Manifest V3 extension that monitors network requests using declarativeNetRequest.`

### ☁️ [cloudflare-workers-expert](skills/cloudflare-workers-expert/)

**Senior expertise for serverless edge computing on Cloudflare.**
Specialized in edge architectures, performance optimization, and the full Cloudflare developer ecosystem (Wrangler, KV, D1, R2).

- **Key Feature 1**: Optimized patterns for 0ms cold starts and edge-side storage.
- **Key Feature 2**: Implementation guides for Durable Objects and R2 storage integration.

> **Try it:** `Build a Cloudflare Worker that modifies response headers and caches fragmented data in KV.`

---

## 📦 Improvements

- **Registry Update**: Now tracking 946+ high-performance skills.
- **Validation Hardening**: Resolved missing "When to Use" sections for 11 critical skills (Andru.ia, Logistics, Energy).
- **Risk Label Corrections**: Corrected risk levels to `safe` for `linkedin-cli`, `00-andruia-consultant`, and `20-andruia-niche-intelligence`.

## 👥 Credits

A huge shoutout to our community contributors:

- **@itsmeares** for PR #139 validation fixes and "When to Use" improvements.

---

_Upgrade now: `git pull origin main` to fetch the latest skills._

## [6.3.0] - 2026-02-25 - "Agent Discovery & Operational Excellence"

> **Feature release: AgentFolio discovery skill, LinkedIn CLI automation, Evos operational skills, Andru.ia consulting roles, and hardened validation for new contributors.**

## 🚀 New Skills

### 🔍 [agentfolio](skills/agentfolio/)

**Discover and research autonomous AI agents.**
Skill for discovering and researching autonomous AI agents, tools, and ecosystems using the AgentFolio directory.

- **Key Feature 1**: Discover agents for specific use cases.
- **Key Feature 2**: Collect concrete examples and benchmarks for agent capabilities.

> **Try it:** `Use AgentFolio to find 3 autonomous AI agents focused on code review.`

### 💼 [linkedin-cli](skills/linkedin-cli/)

**Automate LinkedIn operations via CLI.**
CLI-based LinkedIn automation skill using `@linkedapi/linkedin-cli` for profile enrichment, outreach, Sales Navigator, and workflow execution.

- **Key Feature 1**: Fetch profiles and search people/companies.
- **Key Feature 2**: Manage connections and send messages via Sales Navigator.

> **Try it:** `Use linkedin-cli to search for PMs in San Francisco.`

### 🚀 [appdeploy](skills/appdeploy/)

**Deploy full-stack web apps.**
Deploy web apps with backend APIs, database, and file storage via an HTTP API to get an instant public URL.

- **Key Feature 1**: Chat-native deployment orchestrator.
- **Key Feature 2**: Support for frontend-only and frontend+backend architectures.

> **Try it:** `Deploy this React-Vite dashboard using appdeploy.`

### 🐹 [grpc-golang](skills/grpc-golang/)

**Production-grade gRPC patterns in Go.**
Build robust microservices communication using Protobuf with mTLS, streaming, and observability configurations.

- **Key Feature 1**: Standardize API contracts with Protobuf and Buf.
- **Key Feature 2**: Implement service-to-service authentication and structured metrics.

> **Try it:** `Use grpc-golang to define a user service streaming endpoint with mTLS.`

### 📦 [logistics-exception-management](skills/logistics-exception-management/)

**Expertise for handling freight and carrier disputes.**
Deeply codified operational playbook for handling shipping exceptions, delays, damages, and claims. Part of the Evos operational domain expertise suite. Additional skills: `carrier-relationship-management`, `customs-trade-compliance`, `inventory-demand-planning`, `production-scheduling`, `returns-reverse-logistics`, `energy-procurement`, `quality-nonconformance`.

- **Key Feature 1**: Provides escalation protocols and severity classification for exceptions.
- **Key Feature 2**: Delivers templates and decision frameworks for claim management across various delivery modes.

> **Try it:** `We have a delayed LTL shipment for a key customer, how should we handle it per logistics-exception-management?`

### 🏗️ [00-andruia-consultant](skills/00-andruia-consultant/)

**Spanish-language solutions architect.**
Diagnóstica y traza la hoja de ruta óptima para proyectos de IA en español. Additional skills: `20-andruia-niche-intelligence`.

- **Key Feature 1**: Proporciona entrevistas de diagnóstico para proyectos desde cero o existentes.
- **Key Feature 2**: Propone el escuadrón de expertos necesario y genera artefactos de backlog en español.

> **Try it:** `Actúa como 00-andruia-consultant y diagnostica este nuevo workspace.`

## 📦 Improvements

- **Validation & Quality Bar**:
  - Normalised `risk:` labels for new skills to conform to the allowed set (`none`, `safe`, `critical`, `offensive`, `unknown`).
  - Added explicit `## When to Use` sections to new operational and contributor skills to keep the registry strictly compatible with `python3 scripts/validate_skills.py --strict`.
- **Interactive Web App**:
  - Auto-updating local web app launcher and **Interactive Prompt Builder** enhancements (PR #137) now ship as part of the v6.3.0 baseline.
- **Registry**:
  - Validation Chain (`npm run chain` + `npm run validate:strict`) runs clean at 6.3.0 with all new skills indexed in `skills_index.json`, `data/catalog.json`, and `CATALOG.md`.

## 👥 Credits

- **@bobrenze-bot** for proposing the AgentFolio integration (Issue #136).
- **@vprudnikoff** for the `linkedin-cli` skill (PR #131).
- **@Onsraa** for the Bevy ECS documentation update around Require Components (PR #132).
- **@Abdulrahmansoliman** for the AdaL CLI README instructions (PR #133).
- **@avimak** for the `appdeploy` deployment skill (PR #134).
- **@HuynhNhatKhanh** for the gRPC Go production patterns skill (PR #135).
- **@zinzied** for the auto-updating web app launcher & Interactive Prompt Builder (PR #137).
- **@nocodemf** for the Evos operational domain skills (PR #138).

---

## [6.2.0] - 2026-02-24 - "Interactive Web App & AWS IaC"

> **Feature release: Interactive Skills Web App, AWS Infrastructure as Code skills, and Chrome Extension / Cloudflare Workers developer skills.**

## 🚀 New Skills

- **AWS Infrastructure as Code** (PR #124): `cdk-patterns`, `cloudformation-best-practices`, `terraform-aws-modules`.
- **Browser & Edge** (PR #128): `chrome-extension-developer`, `cloudflare-workers-expert`.

## 📦 Improvements

- **Interactive Skills Web App** (PR #126): Added a local web UI for browsing skills, including `START_APP.bat`, setup script, and `web-app/` project with catalog export.
- **Shopify Development Skill** (PR #125): Fixed markdown syntax issues in `skills/shopify-development/SKILL.md` to keep the registry strictly valid.
- **Community Sources** (PR #127): Added SSOJet skills and integration guides to Credits & Sources.
- **Registry**: Now tracking 930 skills.

## 👥 Credits

- **@ssumanbiswas** for AWS Infrastructure as Code skills (PR #124).
- **@thuanlm** for the Shopify development skill fix (PR #125).
- **@zinzied** for the Interactive Skills Web App (PR #126).
- **@code-vj** for the SSOJet documentation link (PR #127).
- **@GeekLuffy** for Chrome Extension and Cloudflare Workers skills (PR #128).

---

## [6.1.1] - 2026-02-23 - "AWS Cost Optimization & Registry 927"

> **Patch release: AWS cost optimization skills (PR #107) and registry count 927.**

- **New skills** (PR #107): `aws-cost-optimizer`, `aws-cost-cleanup`.
- **Registry**: Now tracking 927 skills.

---

## [6.1.0] - 2026-02-23 - "Issues Fix & Community Expansion"

> **Bugfixes for #116 and #120, plus Game Dev bundle, Android skills, Workflow Bundles, LibreOffice, Data Structure Protocol, and Kiro IDE support.**

This release fixes the YAML syntax error in database-migrations-sql-migrations (issue #116), adds a typo alias so `shopify—development` (em dash) resolves to `shopify-development` (issue #120), and ships a large set of community PRs: Game Development Expansion (Bevy ECS, GLSL, Godot 4), Android Modern Development (Compose + Coroutines), Workflow Bundles and LibreOffice skills, Data Structure Protocol, and Kiro CLI/IDE support.

## New Skills

- **Game Development Expansion** (PR #121): `bevy-ecs-expert`, `shader-programming-glsl`, `godot-4-migration`.
- **Android Modern Development** (PR #118): `android-jetpack-compose-expert`, `kotlin-coroutines-expert`.
- **Workflow Bundles & LibreOffice** (PR #113): Workflow bundles readme, LibreOffice skills (Base, Calc, Draw, Impress, Writer), plus office-productivity, WordPress suite, and many domain skills (ai-agent-development, cloud-devops, database, e2e-testing, security-audit, terraform-infrastructure, etc.).
- **Data Structure Protocol** (PR #114): `data-structure-protocol`.
- **Kiro CLI and Kiro IDE** (PR #122): Documentation and support for Kiro.

## Improvements

- **YAML fix** (PR #119, fixes #116): Resolved invalid YAML in `database-migrations-sql-migrations/SKILL.md` (description block mapping); removed non-standard frontmatter and standardized section headers.
- **Skill matching** (fixes #120): Added typo alias `shopify—development` → `shopify-development` so em-dash input resolves correctly.
- **Registry**: Now tracking 925 skills.

## Credits

- **@nikolasdehor** for YAML fix (PR #119), Game Development Expansion (PR #121), Android Modern Development (PR #118)
- **@ssumanbiswas** for Kiro CLI and Kiro IDE support (PR #122)
- **@munir-abbasi** for Workflow Bundles and LibreOffice Skills (PR #113)
- **@k-kolomeitsev** for Data Structure Protocol (PR #114)

---

_Upgrade now: `git pull origin main` to fetch the latest skills._

---

## [6.0.0] - 2026-02-22 - "Codex YAML Fix & Community PRs"

> **Major release: Codex frontmatter fixes, AWS Security & Compliance skills, Antigravity Workspace Manager CLI, and validation fixes.**

This release addresses Codex invalid YAML warnings (issue #108) via frontmatter fixes, adds AWS Security & Compliance skills and the official Antigravity Workspace Manager CLI companion, and fixes validation for nerdzao-elite skills.

## New Skills

- **AWS Security & Compliance** (PR #106): `aws-compliance-checker`, `aws-iam-best-practices`, `aws-secrets-rotation`, `aws-security-audit`.
- **nerdzao-elite**, **nerdzao-elite-gemini-high**: Elite workflow skills (validation fixes in-repo).

## Improvements

- **Frontmatter**: Fixed YAML frontmatter in code-reviewer, architect-review, c-pro, design-orchestration, haskell-pro, multi-agent-brainstorming, performance-engineer, search-specialist (PR #111) — reduces Codex "invalid YAML" warnings (fixes #108).
- **Antigravity Workspace Manager**: Official CLI companion to auto-provision skill subsets across environments (PR #110); documented in Community Contributors.
- **Registry**: Now tracking 889 skills.
- **Validation**: Added frontmatter and "When to Use" for nerdzao-elite / nerdzao-elite-gemini-high.

## Credits

- **@Vonfry** for frontmatter YAML fixes (PR #111)
- **@ssumanbiswas** for AWS Security & Compliance skills (PR #106)
- **@amartelr** for Antigravity Workspace Manager CLI (PR #110)
- **@fernandorych** for branch sync (PR #109)
- **@Rodrigolmti** for reporting Codex YAML issue (#108)

---

_Upgrade now: `git pull origin main` to fetch the latest skills._

## [5.10.0] - 2026-02-21 - "AWS Kiro CLI Integration"

> **Native support and integration guide for AWS Kiro CLI, expanding the repository's reach to the AWS developer community.**

This release adds comprehensive support for Kiro CLI, AWS's recently launched agentic IDE, enabling 883+ skills to enhance Kiro's autonomous operations across serverless, IaC, and AWS architectures. It also includes an important bugfix for the npm installer CLI.

## 🚀 Improvements

- **Integration Guide**: Added `docs/KIRO_INTEGRATION.md` detailing Kiro capabilities, installation instructions, AWS-recommended skills, and MCP usage.
- **Documentation**: Updated `README.md`, `docs/GETTING_STARTED.md`, and `docs/FAQ.md` to formally support Kiro CLI and add invocation examples.
- **Installer**: Added the `--kiro` flag to the CLI installer (`bin/install.js`) which correctly targets `~/.kiro/skills`.

## 🐛 Bug Fixes

- **Installer Path Consistency**: Fixed Issue #105 where the published `v5.9.0` npm install script contained an older version of `bin/install.js`, causing `--antigravity` installs to mistakenly target `.agent/skills` instead of the global `~/.gemini/antigravity/skills`. This release (`5.10.0`) properly bundles the corrected npm install script.

## 👥 Credits

A huge shoutout to our community contributors:

- **@ssumanbiswas** for the Kiro CLI support (PR #104)

---

## [5.9.0] - 2026-02-20 - "Apple HIG & Quality Bar"

> **Extensive Apple design guidelines and strict validation for the entire registry.**

This release adds the official Apple Human Interface Guidelines skills suite, enforces strict agentskills-ref metadata validation across all skills, and addresses critical path resolution bugs in the CLI installer along with dangling link validation to prevent agent token waste.

## 🚀 New Skills

### 🍎 [apple-hig-skills](skills/hig-platforms/)

**Comprehensive platform and UX guidelines for Apple ecosystems.**
Official guidelines covering iOS, macOS, visionOS, watchOS, and tvOS natively formatted for AI consumption.

- **Key Feature 1**: Deep dives into spatial layout, interactions, and modalities.
- **Key Feature 2**: Component-level guidelines for status bars, dialogs, charts, and input mechanisms (Pencil, Digital Crown).

> **Try it:** `Use @hig-platforms to review if our iPad app navigation follows standard iOS paradigms.`

### 👁️ [manifest](skills/manifest/)

**Observability plugin setup guide for AI agents.**
Walks through a 6-step setup for the Manifest observability platform, including troubleshooting for common errors.

- **Key Feature**: Complete configuration wizard from obtaining API keys to verifying traces.

> **Try it:** `Use @manifest to add observability to our local python agent.`

---

## 📦 Improvements

- **Registry Update**: Now tracking 883 skills.
- **CLI Installer**: Fixed the default `.agent/skills` path to properly default to `~/.gemini/antigravity/skills` and added an explicit `--antigravity` flag (fixes #101).
- **Validation**: Enforced strict folder-to-name matching and concise (<200 char) descriptions based on `agentskills-ref` (fixes #97).
- **Validation**: Added build-time Markdown dangling link validation to `validate_skills.py` to prevent agents from hallucinating relative paths (fixes #102).

## 👥 Credits

A huge shoutout to our community contributors:

- **@raintree-technology** for the Apple HIG Skills (PR #90)
- **@sergeyklay** for the skill quality validations (PR #97)
- **@SebConejo** for the manifest observability skill (PR #103)
- **@community** for identifying installer and link bugs (Issues #101, #102)

---

_Upgrade now: `git pull origin main` to fetch the latest skills._

## [5.8.0] - 2026-02-19 - "Domain-Driven Design Suite"

> **First full DDD skill suite: strategic design, context mapping, and tactical patterns for complex domains.**

This release introduces a comprehensive Domain-Driven Design skill suite (4 new skills) contributed by the community, plus playbook fixes for saga-orchestration and event-store-design, and new DDD-themed bundle and workflow entries.

## 🚀 New Skills

### 🏗️ [domain-driven-design](skills/domain-driven-design/)

**Entry point and router for all DDD adoption decisions.**
Covers viability checks, routing to strategic/tactical/evented sub-skills, and output requirements.

- **Key Feature**: Viability check gate — avoids over-engineering simple systems.
- **Key Feature**: Routing map to `@ddd-strategic-design`, `@ddd-context-mapping`, `@ddd-tactical-patterns`, CQRS, event sourcing, sagas, projections.

> **Try it:** `Use @domain-driven-design to assess if this billing platform should adopt full DDD.`

### 🗺️ [ddd-strategic-design](skills/ddd-strategic-design/)

**Subdomains, bounded contexts, and ubiquitous language.**
Produces subdomain classification tables, bounded context catalogs, and glossaries.

### 🔗 [ddd-context-mapping](skills/ddd-context-mapping/)

**Cross-context integration contracts and anti-corruption layers.**
Defines upstream/downstream ownership, translation rules, and versioning policies.

### 🧩 [ddd-tactical-patterns](skills/ddd-tactical-patterns/)

**Aggregates, value objects, repositories, and domain events in code.**
Includes a TypeScript aggregate example with invariant enforcement.

---

## 📦 Improvements

- **Registry Update**: Now tracking 868 skills.
- **saga-orchestration** and **event-store-design**: Added missing `resources/implementation-playbook.md`.
- **docs/BUNDLES.md**: Added DDD & Evented Architecture bundle section.
- **docs/WORKFLOWS.md** + **data/workflows.json**: New "Design a DDD Core Domain" workflow entry.

## 👥 Credits

A huge shoutout to our community contributors:

- **[@rcigor](https://github.com/rcigor)** for the full DDD skill suite (PR #98)

---

_Upgrade now: `git pull origin main` to fetch the latest skills._

---

## [5.7.0] - 2026-02-18 - "Yandex Direct Audit"

> **First agentic skill for the Russian PPC market, offering comprehensive Yandex Direct account auditing.**

### Added

- **New External Skill**: `yandex-direct-audit` (Silverov/yandex-direct-skill)
  - 55 automated checks for Yandex Direct (API v5).
  - A-F scoring system.
  - Comprehensive campaign, ad, and keyword analysis.

### Registry

- **Total Skills**: 864.
- **Generated Files**: Synced artifacts.

### Credits

- **[@Silverov](https://github.com/Silverov)** - Yandex Direct Audit skill (PR #95).

---

## [5.6.0] - 2026-02-17 - "Autonomous Agents & Trusted Workflows"

> **DBOS for reliable workflows, Crypto BD agents, and improved usage documentation.**

This release introduces official DBOS skills for building fault-tolerant applications in TypeScript, Python, and Go, plus a sophisticated autonomous Business Development agent for crypto, and a comprehensive usage guide to help new users get started.

### Added

- **DBOS Skills** (Official):
  - `dbos-typescript`: Durable workflows and steps for TypeScript.
  - `dbos-python`: Fault-tolerant Python applications.
  - `dbos-golang`: Reliable Go services.
- **New Skill**: `crypto-bd-agent` - Autonomous BD patterns for token discovery, scoring, and outreach with wallet forensics.
- **Documentation**: New `docs/USAGE.md` guide addressing post-installation confusion (how to prompt, where skills live).

### Registry

- **Total Skills**: 864 (from 860).
- **Generated Files**: Synced `skills_index.json`, `data/catalog.json`, and `README.md`.

### Contributors

- **[@maxdml](https://github.com/maxdml)** - DBOS Skills (PR #94).
- **[@buzzbysolcex](https://github.com/buzzbysolcex)** - Crypto BD Agent (PR #92).
- **[@copilot-swe-agent](https://github.com/apps/copilot-swe-agent)** - Usage Guide (PR #93).

---

## [5.5.0] - 2026-02-16 - "Laravel Pro & ReactFlow Architect"

> **Advanced Laravel engineering roles and ReactFlow architecture patterns.**

This release introduces professional Laravel capabilities (Expert & Security Auditor) and a comprehensive ReactFlow Architect skill for building complex node-based applications.

### Added

- **New Skill**: `laravel-expert` - Senior Laravel Engineer role for production-grade, maintainable, and idiomatic solutions (clean architecture, security, performance).
- **New Skill**: `laravel-security-audit` - Specialized security auditor for Laravel apps (OWASP, vulnerabilities, misconfigurations).
- **New Skill**: `react-flow-architect` - Expert ReactFlow patterns for interactive graph apps (hierarchical navigation, performance, customized state management).

### Changed

- **OpenCode**: Updated installation path to `.agents/skills` to align with latest OpenCode standards.

### Registry

- **Total Skills**: 860 (from 857).
- **Generated Files**: Synced `skills_index.json`, `data/catalog.json`, and `README.md`.

### Contributors

- **[@Musayrlsms](https://github.com/Musayrlsms)** - Laravel Expert & Security Audit skills (PR #85, #86).
- **[@mertbaskurt](https://github.com/mertbaskurt)** - ReactFlow Architect skill (PR #88).
- **[@sharmanilay](https://github.com/sharmanilay)** - OpenCode path fix (PR #87).

---

## [5.4.0] - 2026-02-16 - "CursorRules Pro & Go-Rod"

> **Community contributions: CursorRules Pro in credits and go-rod-master skill for browser automation with Go.**

This release adds CursorRules Pro to Community Contributors and a new skill for browser automation and web scraping with go-rod (Chrome DevTools Protocol) in Golang, including stealth and anti-bot-detection patterns.

### New Skills

#### go-rod-master ([skills/go-rod-master/](skills/go-rod-master/))

**Browser automation and web scraping with Go and Chrome DevTools Protocol.**
Comprehensive guide for the go-rod library: launch and page lifecycle, Must vs error patterns, context and timeouts, element selectors, auto-wait, and integration with go-rod/stealth for anti-bot detection.

- **Key features**: CDP-native driver, thread-safe operations, stealth plugin, request hijacking, concurrent page pools.
- **When to use**: Scraping or automating sites with Go, headless browser for SPAs, stealth/anti-bot needs, migrating from chromedp or Playwright Go.

> **Try it:** "Automate logging into example.com with Go using go-rod and stealth."

### Registry

- **Total Skills**: 857 (from 856).
- **Generated files**: README, skills_index.json, catalog, and bundles synced.

### Credits

- **[@Wittlesus](https://github.com/Wittlesus)** - CursorRules Pro in Community Contributors (PR #81).
- **[@8hrsk](https://github.com/8hrsk)** - go-rod-master skill (PR #83).

---

_Upgrade now: `git pull origin main` to fetch the latest skills._

---

## [5.3.0] - 2026-02-13 - "Advanced Three.js & Modern Graphics"

> **Enhanced Three.js patterns: performance, visual polish, and production practices.**

This release significantly upgrades our 3D visualization capabilities with a comprehensive Three.js skill upgrade, focusing on CDN-compatible patterns, performance optimizations, and modern graphics techniques like shadows, fog, and GSAP integration.

### Added

- **Modern Three.js Patterns**: Comprehensive guide for `r128` (CDN) and production environments.
- **Visual Polish**: Advanced sections for shadows, environment maps, and tone mapping.
- **Interaction Models**: Custom camera controls (OrbitControls alternative) and raycasting for object selection.
- **Production Readiness**: Integration patterns for GSAP, scroll-based animations, and build tool optimizations.

### Registry

- **Total Skills**: 856.
- **Metadata**: Fixed missing source and risk fields for `threejs-skills`.
- **Sync**: All discovery artifacts (README, Catalog, Index) updated and synced.

### Contributors

- **[@Krishna-hehe](https://github.com/Krishna-hehe)** - Advanced Three.js skill overhaul (PR #78).

---

## [5.2.0] - 2026-02-13 - "Podcast Generation & Azure AI Skills"

> **New AI capabilities: Podcast Generation, Azure Identity, and Self-Evolving Agents.**

### Added

- **New Skill**: `podcast-generation` - Create multi-speaker podcasts from text/URLs using OpenAI Text-to-Speech (TTS) and pydub.
- **New Skill**: `weevolve` - Self-evolving knowledge engine with recursive improvement protocol.
- **Azure Skills Expansion**:
  - `azure-ai-agents-persistent-dotnet`: Persistent agent patterns for .NET.
  - `azure-ai-agents-persistent-java`: Persistent agent patterns for Java.
  - `azd-deployment`: Azure Developer CLI deployment strategies.
- **Python Enhancements**:
  - `pydantic-models-py`: Robust data validation patterns.
  - `fastapi-router-py`: Scalable API routing structures.

### Registry

- **Total Skills**: 856 (from 845).
- **Generated Files**: Synced `skills_index.json`, `data/catalog.json`, and `README.md`.

### Contributors

- **[@sickn33](https://github.com/sickn33)** - Podcast Generation & Azure skills sync (PR #74).
- **[@aro-brez](https://github.com/aro-brez)** - WeEvolve skill (Issue #75).

---

## [5.1.0] - 2026-02-12 - "Official Microsoft & Gemini Skills"

> **845+ skills: the largest single-PR expansion ever, powered by official vendor collections.**

Integrates the full official Microsoft skills collection (129 skills) and Google Gemini API development skills, significantly expanding Azure SDK coverage across .NET, Python, TypeScript, Java, and Rust, plus M365 Agents, Semantic Kernel, and wiki plugin skills.

### Added

- **129 Microsoft Official Skills** from [microsoft/skills](https://github.com/microsoft/skills):
  - Azure SDKs across .NET, Python, TypeScript, Java, and Rust
  - M365 Agents, Semantic Kernel, and wiki plugin skills
  - Flat structure using YAML `name` field as directory name
  - Attribution files: `docs/LICENSE-MICROSOFT`, `docs/microsoft-skills-attribution.json`
- **Gemini API Skills**: Official Gemini API development skill under `skills/gemini-api-dev/`
- **New Scripts & Tooling**:
  - `scripts/sync_microsoft_skills.py` (v4): Flat-structure sync with collision detection, stale cleanup, and attribution metadata
  - `scripts/tests/inspect_microsoft_repo.py`: Remote repo inspection
  - `scripts/tests/test_comprehensive_coverage.py`: Coverage verification
- **New npm scripts**: `sync:microsoft` and `sync:all-official` in `package.json`

### Fixed

- **`scripts/generate_index.py`**: Enhanced frontmatter parsing for unquoted `@` symbols and commas
- **`scripts/build-catalog.js`**: Deterministic `generatedAt` timestamp (prevents CI drift)

### Registry

- **Total Skills**: 845 (from 626). All generated files synced.

### Contributors

- [@ar27111994](https://github.com/ar27111994) - Microsoft & Gemini skills integration (PR #73)

---

## [5.0.0] - 2026-02-10 - "Antigravity Workflows Foundation"

> Workflows are now first-class: users can run guided, multi-skill playbooks instead of manually composing skills one by one.

### Added

- **New orchestration skill**: `antigravity-workflows`
  - `skills/antigravity-workflows/SKILL.md`
  - `skills/antigravity-workflows/resources/implementation-playbook.md`
- **New workflow documentation**: `docs/WORKFLOWS.md`
  - Introduces the Workflows model and differentiates it from Bundles.
  - Provides execution playbooks with prerequisites, ordered steps, and prompt examples.
- **New machine-readable workflow registry**: `data/workflows.json`
  - `ship-saas-mvp`
  - `security-audit-web-app`
  - `build-ai-agent-system`
  - `qa-browser-automation`

### Changed

- **README / Onboarding docs** updated to include Workflows discovery and usage:
  - `README.md` (TOC + "Antigravity Workflows" section)
  - `docs/GETTING_STARTED.md` (Bundles vs Workflows guidance)
  - `docs/FAQ.md` (new Q&A: Bundles vs Workflows)
- **Go browser automation alignment**:
  - Workflow playbooks now include optional `@go-playwright` hooks for Go-based QA/E2E flows.
- **Registry sync** after workflow skill addition:
  - `CATALOG.md`
  - `skills_index.json`
  - `data/catalog.json`
  - `data/bundles.json`

### Contributors

- [@sickn33](https://github.com/sickn33) - Workflows architecture, docs, and release integration

---

## [4.11.0] - 2026-02-08 - "Clean Code & Registry Stability"

> Quality improvements: Clean Code principles and deterministic builds.

### Changed

- **`clean-code` skill** - Complete rewrite based on Robert C. Martin's "Clean Code":
  - Systematic coverage: Meaningful names, functions, comments, formatting, objects, error handling, unit tests, and classes
  - Added F.I.R.S.T. test principles and Law of Demeter guidance
  - Fixed invalid heading format (`## ## When to Use` → `## When to Use`) that blocked validation
  - Added implementation checklist and code smell detection
- **Registry Stabilization** - Fixed `scripts/build-catalog.js` for deterministic CI builds:
  - Uses `SOURCE_DATE_EPOCH` environment variable for reproducible timestamps
  - Replaced `localeCompare` with explicit comparator for consistent sorting across environments
  - Prevents CI validation failures caused by timestamp drift

### Contributors

- [@jackjin1997](https://github.com/jackjin1997) - Clean Code skill update and registry fixes (PR #69, forged at [ClawForge](https://github.com/jackjin1997/ClawForge))

---

## [4.10.0] - 2026-02-06 - "Composio Automation + .NET Backend"

> A major expansion focused on practical app automation and stronger backend engineering coverage.

### Added

- **79 new skills total**.
- **78 Composio/Rube automation skills** (PR #64), with operational playbooks for:
- CRM and sales stacks (`HubSpot`, `Pipedrive`, `Salesforce`, `Zoho CRM`, `Close`).
- Collaboration and project tools (`Notion`, `ClickUp`, `Asana`, `Jira`, `Confluence`, `Trello`, `Monday`).
- Messaging and support channels (`Slack`, `Discord`, `Teams`, `Intercom`, `Freshdesk`, `Zendesk`).
- Marketing and analytics systems (`Google Analytics`, `Mixpanel`, `PostHog`, `Segment`, `Mailchimp`, `Klaviyo`).
- Infra/dev tooling (`GitHub`, `GitLab`, `CircleCI`, `Datadog`, `PagerDuty`, `Vercel`, `Render`).
- **1 new `dotnet-backend` skill** (PR #65) with:
- ASP.NET Core 8+ API patterns (Minimal APIs + controller-based).
- EF Core usage guidance, JWT auth examples, and background worker templates.
- Explicit trigger guidance and documented limitations.
- **Registry size increased to 713 skills** (from 634).

### Changed

- Regenerated and synced discovery artifacts after merging both PRs:
- `README.md` (counts + contributor updates)
- `skills_index.json`
- `CATALOG.md`
- `data/catalog.json`
- `data/bundles.json`
- `data/aliases.json`
- Release metadata updated for `v4.10.0`:
- `package.json` / `package-lock.json` version bump
- GitHub Release object published with release notes

### Contributors

- [@sohamganatra](https://github.com/sohamganatra) - 78 Composio automation skills (PR #64)
- [@Nguyen-Van-Chan](https://github.com/Nguyen-Van-Chan) - .NET backend skill (PR #65)

## [4.9.0] - 2026-02-05 - "OSS Hunter & Universal Skills"

> Automated contribution hunting and universal CLI AI skills (Audio, YouTube, Prompt Engineering).

### Added

- **New Skill**: `oss-hunter` – Automated tool for finding high-impact Open Source contributions (Good First Issues, Help Wanted) in trending repositories.
- **New Skill**: `audio-transcriber` – Transform audio recordings into professional Markdown with Whisper integration.
- **New Skill**: `youtube-summarizer` – Generate comprehensive summaries/notes from YouTube videos.
- **New Skill**: `prompt-engineer` (Enhanced) – Now includes 11 optimization frameworks (RTF, RISEN, etc.).
- **Registry**: 634 skills (from 626). Catalog regenerated.

### Changed

- **CLI AI Skills**: Merged core skills from `ericgandrade/cli-ai-skills`.

### Contributors

- [@jackjin1997](https://github.com/jackjin1997) - OSS Hunter (PR #61)
- [@ericgandrade](https://github.com/ericgandrade) - CLI AI Skills (PR #62)

## [4.7.0] - 2026-02-03 - "Installer Fix & OpenCode Docs"

> Critical installer fix for Windows and OpenCode documentation completion.

### Fixed

- **Installer**: Resolved `ReferenceError` for `tagArg` variable in `bin/install.js` ensuring correct execution on Windows/PowerShell (PR #53).

### Documentation

- **OpenCode**: Completed documentation for OpenCode integration in `README.md`.

---

## [4.6.0] - 2026-02-01 - "SPDD & Radix UI Design System"

> Agent workflow docs (SPDD) and Radix UI design system skill.

### Added

- **New Skill**: `radix-ui-design-system` – Build accessible design systems with Radix UI primitives (headless, theming, WCAG, examples).
- **Docs**: `skills/SPDD/` – Research, spec, and implementation workflow docs (1-research.md, 2-spec.md, 3-implementation.md).

### Registry

- **Total Skills**: 626 (from 625). Catalog regenerated.

---

## [4.5.0] - 2026-01-31 - "Stitch UI Design"

> Expert prompting guide for Google Stitch AI-powered UI design tool.

### Added

- **New Skill**: `stitch-ui-design` – Expert guide for creating effective prompts for Google Stitch AI UI design tool (Gemini 2.5 Flash). Covers prompt structure, specificity techniques, iteration strategies, design-to-code workflows, and 10+ examples for landing pages, mobile apps, and dashboards.

### Changed

- **Documentation**: Clarified in README.md and GETTING_STARTED.md that installation means cloning the full repo once; Starter Packs are curated lists to discover skills by role, not a different installation method (fixes [#44](https://github.com/sickn33/agentic-awesome-skills/issues/44)).

### Registry

- **Total Skills**: 625 (from 624). Catalog regenerated.

### Credits

- [@ALEKGG1](https://github.com/ALEKGG1) – stitch-ui-design (PR #45)
- [@CypherPoet](https://github.com/CypherPoet) – Documentation clarity (#44)

---

## [4.4.0] - 2026-01-30 - "fp-ts skills for TypeScript"

> Three practical fp-ts skills for TypeScript functional programming.

### Added

- **New Skills** (from [whatiskadudoing/fp-ts-skills](https://github.com/whatiskadudoing/fp-ts-skills)):
  - `fp-ts-pragmatic` – Pipe, Option, Either, TaskEither without academic jargon.
  - `fp-ts-react` – Patterns for fp-ts with React 18/19 and Next.js 14/15 (state, forms, data fetching).
  - `fp-ts-errors` – Type-safe error handling with Either and TaskEither.

### Registry

- **Total Skills**: 624 (from 621). Catalog regenerated.

---

## [4.3.0] - 2026-01-29 - "VoltAgent Integration & Context Engineering Suite"

> 61 new skills from VoltAgent/awesome-agent-skills: official team skills and context engineering suite.

### Added

- **61 new skills** from [VoltAgent/awesome-agent-skills](https://github.com/VoltAgent/awesome-agent-skills):
  - **Official (27)**: Sentry (commit, create-pr, find-bugs, iterate-pr), Trail of Bits (culture-index, fix-review, sharp-edges), Expo (expo-deployment, upgrading-expo), Hugging Face (hugging-face-cli, hugging-face-jobs), Vercel, Google Stitch (design-md), Neon (using-neon), n8n (n8n-code-python, n8n-mcp-tools-expert, n8n-node-configuration), SwiftUI, fal.ai (fal-audio, fal-generate, fal-image-edit, fal-platform, fal-upscale, fal-workflow), deep-research, imagen, readme.
  - **Community (34)**: Context suite (context-fundamentals, context-degradation, context-compression, context-optimization, multi-agent-patterns, memory-systems, evaluation), frontend-slides, linear-claude-skill, skill-rails-upgrade, terraform-skill, tool-design, screenshots, automate-whatsapp, observe-whatsapp, aws-skills, ui-skills, vexor, pypict-skill, makepad-skills, threejs-skills, claude-scientific-skills, claude-win11-speckit-update-skill, security-bluebook-builder, claude-ally-health, clarity-gate, beautiful-prose, claude-speed-reader, skill-seekers, varlock-claude-skill, superpowers-lab, nanobanana-ppt-skills, x-article-publisher-skill, ffuf-claude-skill.

### Registry

- **Total Skills**: 614 (from 553). Catalog and SOURCES.md updated.

### Credits

- VoltAgent/awesome-agent-skills and official teams (Sentry, Trail of Bits, Expo, Hugging Face, Vercel Labs, Google Labs, Neon, fal.ai).

---

## [4.0.0] - 2026-01-28 - "The Enterprise Era"

> **A massive integration of 300+ Enterprise skills, transforming Antigravity into a complete operating system for AI agents.**

### Added

- **Massive Skill Injection**: Merged 300+ Enterprise skills from `rmyndharis/antigravity-skills`.
- **New Categories**:
  - **Architecture & Design**: `backend-architect`, `c4-architecture`.
  - **Data & AI**: `rag-engineer`, `langchain-architecture`.
  - **Security**: `security-auditor`, `cloud-pentesting`.
- **Catalog System**: Introduced `CATALOG.md` and `scripts/build-catalog.js` for automated, table-based skill discovery.

### Changed

- **Documentation Overhaul**:
  - Removed the legacy 250+ row skill table from `README.md`.
  - Restructured `README.md` to focus on high-level domains.
  - Replaced static registry with dynamic `CATALOG.md`.
- **Version Bump**: Major version update to 4.0.0 reflecting the doubling of skill capacity (247 -> 550+).

### Credits

- **[@rmyndharis](https://github.com/rmyndharis)** - For the massive contribution of 300+ Enterprise skills and valid catalog logic.
- **[@sstklen](https://github.com/sstklen)** & **[@rookie-ricardo](https://github.com/rookie-ricard)** - Continued community support.

## [3.4.0] - 2026-01-27 - "Voice Intelligence & Categorization"

### Added

- **New Skill**: `voice-ai-engine-development` - Complete toolkit for building real-time voice agents (OpenAI Realtime, Vapi, Deepgram, ElevenLabs).
- **Categorization**: Major README update introducing a concise "Features & Categories" summary table.

### Changed

- **README**: Replaced text-heavy category lists with a high-level summary table.
- **Registry**: Synced generic skill count (256) across documentation.

### Contributors

- [@sickn33](https://github.com/sickn33) - Voice AI Engine (PR #33)
- [@community](https://github.com/community) - Categorization Initiative (PR #32)

## [3.3.0] - 2026-01-26 - "News & Research"

### Added

- **New Skills**:
  - `last30days`: Research any topic from the last 30 days on Reddit + X + Web.
  - `daily-news-report`: Generate daily news reports from multiple sources.

### Changed

- **Registry**: Updated `skills_index.json` and `README.md` registry (Total: 255 skills).

## [3.2.0] - 2026-01-26 - "Clarity & Consistency"

### Changed

- **Skills Refactoring**: Significant overhaul of `backend-dev-guidelines`, `frontend-design`, `frontend-dev-guidelines`, and `mobile-design`.
  - **Consolidation**: Merged fragmented documentation into single, authoritative `SKILL.md` files.
  - **Final Laws**: Introduced "Final Laws" sections to provide strict, non-negotiable decision frameworks.
  - **Simplification**: Removed external file dependencies to improve context retrieval for AI agents.

### Fixed

- **Validation**: Fixed critical YAML frontmatter formatting issues in `seo-fundamentals`, `programmatic-seo`, and `schema-markup` that were blocking strict validation.
- **Merge Conflicts**: Resolved text artifact conflicts in SEO skills.

## [3.1.0] - 2026-01-26 - "Stable & Deterministic"

### Fixed

- **CI/CD Drift**: Resolved persistent "Uncommitted Changes" errors in CI by making the index generation script deterministic (sorting by name + ID).
- **Registry Sync**: Synced `README.md` and `skills_index.json` to accurately reflect all 253 skills.

### Added (Registry Restore)

The following skills are now correctly indexed and visible in the registry:

- **Marketing & Growth**: `programmatic-seo`, `schema-markup`, `seo-fundamentals`, `form-cro`, `popup-cro`, `analytics-tracking`.
- **Security**: `windows-privilege-escalation`, `wireshark-analysis`, `wordpress-penetration-testing`, `writing-plans`.
- **Development**: `tdd-workflow`, `web-performance-optimization`, `webapp-testing`, `workflow-automation`, `zapier-make-patterns`.
- **Maker Tools**: `telegram-bot-builder`, `telegram-mini-app`, `viral-generator-builder`.

### Changed

- **Documentation**: Added `docs/CI_DRIFT_FIX.md` as a canonical reference for resolving drift issues.
- **Guidance**: Updated `docs/GETTING_STARTED.md` counts to match the full registry (253+ skills).
- **Maintenance**: Updated `MAINTENANCE.md` with strict protocols for handling generated files.

## [3.0.0] - 2026-01-25 - "The Governance Update"

### Added

- **Governance & Security**:
  - `docs/QUALITY_BAR.md`: Defined 5-point validation standard (Metadata, Risk, Triggers).
  - `docs/SECURITY_GUARDRAILS.md`: Enforced "Authorized Use Only" for offensive skills.
  - `CODE_OF_CONDUCT.md`: Adhered to Contributor Covenant v2.1.
- **Automation**:
  - `scripts/validate_skills.py`: Automated Quality Bar enforcement (Soft Mode supported).
  - `.github/workflows/ci.yml`: Automated PR checks.
  - `scripts/generate_index.py`: Registry generation with Risk & Source columns.
- **Experience**:
  - `docs/BUNDLES.md`: 9 Starter Packs (Essentials, Security, Web, Agent, Game Dev, DevOps, Data, Testing, Creative).
  - **Interactive Registry**: README now features Risk Levels (🔴/🟢/🟣) and Collections.
- **Documentation**:
  - `docs/EXAMPLES.md`: Cookbook with 3 real-world scenarios.
  - `docs/SOURCES.md`: Legal ledger for attributions and licenses.
  - Release announcements are documented in this CHANGELOG.

### Changed

- **Standardization**: All 250+ skills are now validated against the new Quality Bar schema.
- **Project Structure**: Introduced `docs/` folder for scalable documentation.

## [2.14.0] - 2026-01-25 - "Web Intelligence & Windows"

### Added

- **New Skill**:
  - `context7-auto-research`: Auto-research capability for Claude Code.
  - `codex-review`: Professional code review with AI integration.
  - `exa-search`: Semantic search and discovery using Exa API.
  - `firecrawl-scraper`: Deep web scraping and PDF parsing.
  - `tavily-web`: Content extraction and research using Tavily.
  - `busybox-on-windows`: UNIX tool suite for Windows environments.

### Changed

- **Documentation**: Updated `obsidian-clipper-template-creator` docs and templates.
- **Index & Registry**: Updated `skills_index.json` and `README.md` registry.

### Fixed

- **Skills**: Fixed YAML frontmatter quoting in `lint-and-validate`.

## [2.13.0] - 2026-01-24 - "NoSQL Expert"

### Added

- **New Skill**:
  - `nosql-expert`: Expert guidance for distributed NoSQL databases (Cassandra, DynamoDB), focusing on query-first modeling and anti-patterns.

### Changed

- **Index & Registry**: Updated `skills_index.json` and `README.md` registry.

### Contributors

- [@sickn33](https://github.com/sickn33) - PR #23

## [2.12.0] - 2026-01-23 - "Enterprise & UI Power"

### Added

- **New Skills**:
  - `production-code-audit`: Comprehensive enterprise auditing skill for production readiness.
  - `avalonia-layout-zafiro`: Zafiro layout guidelines for Avalonia UI.
  - `avalonia-viewmodels-zafiro`: ViewModel composition patterns for Avalonia.
  - `avalonia-zafiro-development`: Core development rules for Avalonia Zafiro applications.

### Changed

- **Index & Registry**: Updated `skills_index.json` and `README.md` registry (Total: 243 skills).

### Contributors

- [@SuperJMN](https://github.com/SuperJMN) - PR #20
- [@Mohammad-Faiz-Cloud-Engineer](https://github.com/Mohammad-Faiz-Cloud-Engineer) - PR #21

## [2.11.0] - 2026-01-23 - "Postgres Performance"

### Added

- **New Skill**:
  - `postgres-best-practices`: Comprehensive Supabase PostgreSQL performance optimization guide with 30+ rules covering query performance, connection management, RLS security, schema design, locking, and monitoring.

### Changed

- **Official Sources**: Added [supabase/agent-skills](https://github.com/supabase/agent-skills) to Credits & Sources.
- **Index & Registry**: Updated `skills_index.json` and `README.md` registry (Total: 239 skills).

### Contributors

- [@ar27111994](https://github.com/ar27111994) - PR #19

---

## [2.10.0] - 2026-01-22 - "Developer Excellence"

### Added

- **New Skills**:
  - `api-security-best-practices`: Comprehensive guide for secure API design and defense.
  - `environment-setup-guide`: Systematic approach to project onboarding and tool configuration.
  - `web-performance-optimization`: Methodologies for optimizing Core Web Vitals and loading speed.

### Changed

- **Enhanced Skill**:
  - `code-review-checklist`: Replaced with a much more detailed and systematic version covering functionality, security, and quality.

### Fixed

- **Index & Registry**: Updated `skills_index.json` and `README.md` registry (Total: 238 skills).

### Added

- **Automation Support**:
  - `scripts/update_readme.py`: Automated script to sync skill counts and regenerate the registry table.
  - Updated `MAINTENANCE.md` to reflect the new automated workflow.
- **Repository Quality**:
  - `MAINTENANCE.md` is now tracked in the repository (removed from `.gitignore`).
  - Improved contribution guidelines.

## [2.8.0] - 2026-01-22 - "Documentation Power"

### Added

- **API Documentation Generator**: New skill to automatically generate comprehensive API documentation (`skills/api-documentation-generator`).
- **Remotion Best Practices**: 28 modular rules for programmatic video creation (`skills/remotion-best-practices`).

## [2.7.0] - 2026-01-22 - "Agent Memory"

### Added

- **Agent Memory MCP**: New skill providing persistent, searchable knowledge management for AI agents (`skills/agent-memory-mcp`).

### Changed

- **Renamed Skill**: `agent-memory` was renamed to `agent-memory-mcp` to avoid naming conflicts.

---

## [2.6.0] - 2026-01-21 - "Everything Skills Edition"

### Added

- **8 Verified Skills** from [affaan-m/everything-claude-code](https://github.com/affaan-m/everything-claude-code):
  - `cc-skill-backend-patterns`
  - `cc-skill-clickhouse-io`
  - `cc-skill-coding-standards`
  - `cc-skill-continuous-learning`
  - `cc-skill-frontend-patterns`
  - `cc-skill-project-guidelines-example`
  - `cc-skill-security-review`
  - `cc-skill-strategic-compact`
- **Documentation**: New `docs/WALKTHROUGH.md` for import process details.

### Changed

- **Skill Cleanup**: Removed 27 unwanted agents, commands, and rules from the `everything-claude-code` import to focus strictly on skills.
- **Index**: Regenerated `skills_index.json` (Total: 233 skills).
- **Credits**: Updated README credits and registry.

## [1.0.0] - 2026-01-19 - "Marketing Edition"

### Added

- **23 Marketing & Growth skills** from [coreyhaines31/marketingskills](https://github.com/coreyhaines31/marketingskills):
  - **CRO**: `page-cro`, `signup-flow-cro`, `onboarding-cro`, `form-cro`, `popup-cro`, `paywall-upgrade-cro`
  - **Content**: `copywriting`, `copy-editing`, `email-sequence`
  - **SEO**: `seo-audit`, `programmatic-seo`, `schema-markup`, `competitor-alternatives`
  - **Paid**: `paid-ads`, `social-content`
  - **Growth**: `referral-program`, `launch-strategy`, `free-tool-strategy`
  - **Analytics**: `ab-test-setup`, `analytics-tracking`
  - **Strategy**: `pricing-strategy`, `marketing-ideas`, `marketing-psychology`
- New "Marketing & Growth" category in Features table

### Changed

- Total skills count: **179**

---

## [0.7.0] - 2026-01-19 - "Education Edition"

### Added

- **Moodle External API Development** skill via PR #6
- Comprehensive Moodle LMS web service API development

### Changed

- Total skills count: **156**

---

## [0.6.0] - 2026-01-19 - "Vibeship Integration"

### Added

- **57 skills** from [vibeforge1111/vibeship-spawner-skills](https://github.com/vibeforge1111/vibeship-spawner-skills):
  - AI Agents category (~30 skills)
  - Integrations & APIs (~25 skills)
  - Maker Tools (~11 skills)
- Alphabetically sorted skill registry

### Changed

- Total skills count: **155**

---

## [0.5.0] - 2026-01-18 - "Agent Manager"

### Added

- **Agent Manager Skill** - Multi-agent orchestration via tmux
- Major repository expansion with community contributions

### Changed

- Total skills count: **131**

---

## [0.4.0] - 2026-01-18 - "Security Fortress"

### Added

- **60+ Cybersecurity skills** from [zebbern/claude-code-guide](https://github.com/zebbern/claude-code-guide):
  - Ethical Hacking Methodology
  - Metasploit Framework
  - Burp Suite Testing
  - SQLMap, Active Directory, AWS Pentesting
  - OWASP Top 100 Vulnerabilities
  - Red Team Tools
- `claude-code-guide` skill

### Changed

- Total skills count: ~90

---

## [0.3.0] - 2026-01-17 - "First Stable Registry"

### Added

- Complete skill registry table in README
- GitHub workflow automation
- SEO optimizations

### Changed

- Total skills count: **71**

---

## [0.2.0] - 2026-01-16 - "Official Skills"

### Added

- **Official Anthropic skills** integration
- **Vercel Labs skills** integration
- BlockRun: Agent Wallet for LLM Micropayments
- 7 new skills from GitHub analysis

### Changed

- Total skills count: **~65**

---

## [0.1.0] - 2026-01-15 - "Initial Release"

### Added

- **58 core skills** aggregated from community:
  - [obra/superpowers](https://github.com/obra/superpowers) - Original Superpowers
  - [guanyang/antigravity-skills](https://github.com/guanyang/antigravity-skills) - Core extensions
  - [diet103/claude-code-infrastructure-showcase](https://github.com/diet103/claude-code-infrastructure-showcase) - Infrastructure skills
  - [ChrisWiles/claude-code-showcase](https://github.com/ChrisWiles/claude-code-showcase) - React UI patterns
  - [travisvn/awesome-claude-skills](https://github.com/travisvn/awesome-claude-skills) - Loki Mode
  - [alirezarezvani/claude-skills](https://github.com/alirezarezvani/claude-skills) - Senior Engineering
- Universal **SKILL.md** format
- Compatibility with Claude Code, Gemini CLI, Cursor, Copilot, Antigravity

---

## Credits

See [README.md](README.md#credits--sources) for full attribution.

## License

MIT License - See [LICENSE](LICENSE) for details.
