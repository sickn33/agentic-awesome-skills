# trtc-ai-service — troubleshooting

Upstream implementation notes for a separately configured Tencent RTC environment. The catalog does not include runtime helpers. Review any proposed commands and obtain authorization before making changes.

## 11. Common Issues

If you encounter any of the following issues, here are the corresponding solutions:

| Issue | Cause | Solution |
|---|---|---|
| Key verification failed | Configured key expired or incorrect | Go back to §5 and ask the user to fix only the failed entry in `.env`, then re-verify |
| Port is occupied | Port 3000 is in use by another program | Switch to a different port (e.g., `--port 8080`), or stop the program using port 3000 |
| Network unreachable | Corporate network or firewall restriction | Check if you need a proxy, or contact your network administrator to open the relevant domains |
| Python version too old | Python < 3.9 | Download the latest version from https://www.python.org/downloads/ |
| Error on startup | Dependency version conflict | The system will auto-fix it. If errors persist, send me the error message |
| Browser shows old UI (Path A) | Browser cached the old page | `Cmd+Shift+R` (Mac) or `Ctrl+Shift+R` (Windows) to force refresh |
| `/admin/tickets` returns 404 (Path A) | That route doesn't exist | The correct entry is `http://localhost:3000/static/admin/` |

---

### 11.1 Error Recovery Technical Details

#### Can't find assets / "No such file" / scripts won't run
- **Root cause**: Bare relative paths used; cwd is not `SKILL_ROOT` (most common issue in older versions).
- **Solution**: Re-determine the absolute `SKILL_ROOT` per §0. All commands must `cd "$SKILL_ROOT"` or use absolute paths. Rerun.
- **Never** ask the user to move the Skill directory to the workspace top level.

#### .env exists but keys are invalid
1. AI proactively asks "Reconfigure? Keep old values or overwrite all?"
2. Choose "reconfigure" → During §5 flow, ask the user to fix only the failed entries in `.env` (keep others)
3. Choose "overwrite all" → Backup .env as .env.bak, start from §5 Step 0

#### Port is occupied
- Tool: `execute_command("lsof -ti :3000 -sTCP:LISTEN")`
- Ask the user "Kill process PID xxx? Or use a different port?"
- Change port: `cd "$SKILL_ROOT" && bash start.sh --port 8080`
- Kill process: `kill <PID>` (requires explicit user consent)

#### add-capability reports circular dependency
- Parse "circular dependency among: [...]" from stderr
- Tell the user which capabilities conflict; guide them to modify **manifest.yaml.dependencies** and retry
- Do not modify any manifest yourself

#### LLM verification failed but user is using a non-OpenAI service
- Ask which service the user is using (DeepSeek / Qwen / Moonshot / Anthropic, etc.)
- Guide them to update `LLM_API_URL` and `LLM_MODEL`:
  - DeepSeek: `https://api.deepseek.com/chat/completions`, model: `deepseek-chat`
  - Others: Have the user provide the official base_url + chat completions path
- Rerun: `cd "$SKILL_ROOT" && python3 scripts/verify-credentials.py --type llm`

#### verify-credentials.py returns E004 (network unreachable)
- Ask if behind a corporate network / need a proxy
- Quick fix: Have the user append `HTTPS_PROXY=...` to .env
- TRTC deep verification failure can be downgraded: `--no-deep` for local UserSig self-consistency check only

#### `NameError: name 'session_id' is not defined` after startup
- **Root cause**: Stale injection position from older version
- **Solution**: Run `cd "$SKILL_ROOT" && python3 scripts/post-install-patch.py`
- Do not manually edit agent.py — let the patch script handle it

#### contract-adapt.py parse failure
- Outputs `{"level":"L3", ...}` → Guide the user to read the corresponding capability package's INTERFACE_ADAPT.md
- Do not ask the user to repaste curl more than 2 times. On the 3rd attempt, go directly to L3 manual flow

---
