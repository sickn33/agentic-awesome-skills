> AAS modification (2026-11-01): the Operational boundaries in SKILL.md govern this recipe. Do not conceal costs, auto-subscribe/top-up, bypass a refusal, or upload/generate likeness media without the existing task authorization and consent. Upstream billing guidance below is informational, not authorization.

# HeyGen from the HyperFrames CLI

The external CLI and bundled REST adapters have different credential rules.
Check the installed version, scope, endpoint, exact payer, private inputs,
documented adult speaker consent, disclosure and budget first. Confirm the
right to alter every image and recording. Never remove attribution or
watermarks. Treat plan, subscription and API allowances as unknown until
verified. Keep an isolated home with a single approved account.

## Signing in

Inspect `hyperframes auth status` privately. An existing login can take
precedence over an environment key and external credential selection may
change after refresh. Never offer multiple payers to the CLI. Keep
credentials out of arguments and logs. A separate HeyGen CLI login does
not establish HyperFrames authorization. Stop on any refusal.

## Making media: `media-use generate`

Use the existing authorized payer and budget. Inspect `--plan` for a current estimate, explain costs honestly and use `--max-credits` to enforce the remaining limit. Retry only transient errors with a known billing outcome and valid task authorization; policy refusals must not be bypassed or reworded around. Stop on uncertain charges instead of risking duplicate jobs.

Even a plan may look up voice options on the network. These examples are
independent estimates for already authorized inputs and destinations.
Use a licensed synthetic presenter or explicitly consented adult participant.

```bash
# a still, edited from a reference picture: a clean plate with the words removed
hyperframes media-use generate --type image --reference assets/frame.png --prompt "the same authorized scene in morning light" --out assets/plate.png --plan
# a shot of 5–15 s, starting from a first frame; longer shots are shots chained from each one's last frame
hyperframes media-use generate --type video --first-frame assets/s03-first.png --prompt "slow push in" --seconds 8 --out assets/s03.mp4 --plan
# a person re-shot from a still over one shot of the original (never across a cut), saying that shot's voice with lips
# in sync and moving as the guide (the original shot itself) does; --mask x,y,w,h[,a-b] (repeatable, the guide's
# pixels and seconds) blanks text in the guide, which HeyGen would copy. A guide with a cut inside is refused; pass
# --allow-cuts only when you have looked at those frames and they are one shot
hyperframes media-use generate --type video --reference assets/person.png --audio assets/s02-voice.m4a --motion assets/s02-original.mp4 --mask 110,615,390,165,0.4-2.0 --prompt "talks to camera, seated" --seconds 8 --aspect 9:16 --out assets/s02-person.mp4 --plan
# Authorized lipsync: match a generated speaking shot to its finished voice
hyperframes media-use generate --type lipsync --video assets/s02-person.mp4 --audio assets/s02-voice.mp3 --out assets/s02-lips.mp4 --plan
# Authorized background removal to transparent WebM
hyperframes media-use generate --type cutout --video assets/host.mp4 --out assets/host-cutout.webm --plan
# the same for a person who does not speak: no --audio, the guide clip carries the motion
hyperframes media-use generate --type video --reference assets/person.png --motion assets/s05-original.mp4 --prompt "holds up a jar, smiles" --seconds 6 --aspect 9:16 --out assets/s05-person.mp4 --plan
# a person in a photo speaking a script in a HeyGen voice
hyperframes media-use generate --type avatar --photo assets/person.png --script "…" --voice English --out assets/person.mp4 --plan
# a finished voice stays exactly as it is: --audio replaces --script and --voice, --avatar <look id> replaces --photo, --prompt moves a photo
hyperframes media-use generate --type avatar --photo assets/person.png --audio assets/vo.mp3 --prompt "seated, talks with both hands" --aspect 16:9 --out assets/host.mp4 --plan
# a voice reading text; --voice takes a language (HeyGen's first voice in it, named in the output) or a voice id
hyperframes media-use generate --type voice --script "…" --voice Chinese --out assets/vo.mp3 --plan
# music, 30, 60, 120 or 180 s (instrumental unless --vocals), trimmed to length in the composition
hyperframes media-use generate --type music --prompt "warm lo-fi, soft keys" --seconds 30 --bpm 90 --out assets/music.mp3 --plan
```

For approved production, use a fresh destination and check the returned
job and output before reuse. Secure `.hyperframes/heygen-jobs.jsonl` and
media history, which may contain job details, prompts or filenames. A job
key can aid reconciliation but does not guarantee a free retry. Check provider
state and billing after any interruption. Never repeat an uncertain charge.

## Transcription

`hyperframes transcribe` with `--engine heygen` sends media to a service.
Only use it after separate authorization. Speaker attribution with `--speakers`
needs verification. Keep the results private. See the [local transcription
route](../audio/references/transcribe.md) for language and accuracy checks.
