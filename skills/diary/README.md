# 📔 Unified Diary System (Agentic Context-Preserving Logger) v4.1

![Version](https://img.shields.io/badge/version-v4.1-blue)
![AI Agent](https://img.shields.io/badge/AI-Agent_Driven-orange)
![Sync](https://img.shields.io/badge/Sync-Notion%20%7C%20Obsidian-lightgrey)

Use [the diary guide](SKILL.md) to append a project log. A local entry needs no global diary, cloud account, Python package installation or indexing. Read the scope and privacy contract before selecting additional stages.

## Local entry

For example, ask the agent to “Append today's version conflict fix to the current project's diary. Keep it local.” The agent should preserve existing notes, append to `diary/YYYY/MM/YYYY-MM-DD-<Project_Name>.md` and report the path.

## Optional stages

- **Context generation** creates `AGENT_CONTEXT.generated.md` once. It refuses to overwrite an existing file.
- **Global aggregation** reads both diaries in a private session. Use an explicit absolute `GLOBAL_DIARY_ROOT` outside the skill directory. Keep each project's progress in its own section in `YYYY/MM/YYYY-MM-DD.md` under that root.
- **Synchronization** requires permission for each destination. The master script's `--sync-only` always attempts Notion. It can also create an Obsidian copy and run indexing. For Obsidian alone, use the local copy procedure in the guide. Check each outcome before retrying.
- **Knowledge updates** require approval of the extracted lessons. Treat indexing as a separate action.

## Configuration

Use `.env.example` only as a reference. The scripts do not load it automatically. Set private values outside the repository. Review `requirements.txt` for the Notion helper. Do not put credentials in the diary or terminal transcript.
