# Requirements and caches

Use a private copy and approved preinstalled tools. Verify exact versions and origins. Keep unrelated credentials out of subprocess environments. Never use a repository's dotenv file as the source of a credential, payer, executable or gateway.

| Route | Requirements |
| --- | --- |
| Local effects | Node with built-in fetch and access to the bundled CC0 library |
| Speech timing, media preparation | Trusted FFmpeg and FFprobe, approved CLI and verified local models |
| Python adapters | Isolated Python 3.11+ environment, absolute `HYPERFRAMES_PYTHON` path, dependencies installed there |
| MusicGen | Cached approved weights, NumPy, SoundFile, PyTorch and Transformers. Check noncommercial restrictions in `bgm.md` |
| Lyria | Hosted Google account, approved API key, compatible google-genai |
| Gemini | Approved API key or explicitly selected service account as described in `tts.md` |
| ElevenLabs | Approved API key and compatible Python SDK |
| HeyGen | Approved host gateway or isolated account, see below |

For HeyGen REST, use a single selected account. A host-specified external gateway must have its own authorized key. Confirm the exact HTTPS origin. A numeric loopback HTTP endpoint with explicit test opt-in is only for fixtures with fake values. With the standard API, a host access token takes precedence over a saved OAuth login, followed by `HEYGEN_API_KEY`, `HYPERFRAMES_API_KEY` and the saved API key. An expired or mismatched login blocks fallback. Isolate `HYPERFRAMES_CONFIG_DIR` and check the selected identity without displaying secrets. The external CLI may use different rules.

Confirm model licensing, required disk space, downloads and cache scope separately. Keep media, logs, status files, private settings and cache names out of public artifacts. Disable telemetry and network access for offline work. A cache miss or lost session requires review before further action.
