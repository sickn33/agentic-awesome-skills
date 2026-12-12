# Troubleshooting - Skill Activation Issues

Complete debugging guide for skill activation problems.

## Table of Contents

- [Skill Not Triggering](#skill-not-triggering)
  - [UserPromptSubmit Not Suggesting](#userpromptsubmit-not-suggesting)
  - [PreToolUse Not Blocking](#pretooluse-not-blocking)
- [False Positives](#false-positives)
- [Hook Not Executing](#hook-not-executing)
- [Performance Issues](#performance-issues)

---

## Skill Not Triggering

### UserPromptSubmit Not Suggesting

**Symptoms:** Ask a question, but no skill suggestion appears in output.

**Common Causes:**

####  1. Keywords Don't Match

**Check:**
- Look at `promptTriggers.keywords` in skill-rules.json
- Are the keywords actually in your prompt?
- Remember: case-insensitive substring matching

**Example:**
```json
{
  "keywords": [
    "layout",
    "grid"
  ]
}
```
- "how does the layout work?" → ✅ Matches "layout"
- "how does the grid system work?" → ✅ Matches "grid"
- "how do layouts work?" → ✅ Matches "layout"
- "how does it work?" → ❌ No match

**Fix:** Add more keyword variations to skill-rules.json

#### 2. Intent Patterns Too Specific

**Check:**
- Look at `promptTriggers.intentPatterns`
- Test regex at a local tester with synthetic examples
- May need broader patterns

**Example:**
```json
{
  "intentPatterns": [
    "(create|add).*?(database.*?table)"
  ]
}
```
- "create a database table" → ✅ Matches
- "add new table" → ❌ Doesn't match (missing "database")

**Fix:** Broaden the pattern:
```json
{
  "intentPatterns": [
    "(create|add).*?(table|database)"
  ]
}
```

#### 3. Typo in Skill Name

**Check:**
- Skill name in SKILL.md frontmatter
- Skill name in skill-rules.json
- Must match exactly

**Example:**
```yaml
# SKILL.md
name: project-catalog-developer
```
```json
{
  "project-catalogue-developer": {
    "type": "domain",
    "enforcement": "suggest",
    "priority": "medium"
  }
}
```

**Fix:** Make names match exactly

#### 4. JSON Syntax Error

**Check:**
```bash
cat .claude/skills/skill-rules.json | jq .
```

If invalid JSON, jq will show the error.

**Common errors:**
- Trailing commas
- Missing quotes
- Single quotes instead of double
- Unescaped characters in strings

**Fix:** Correct JSON syntax, validate with jq

#### Debug locally

Use the [synthetic prompt](SKILL.md#step-3-test-triggers) and inspect which rule matched in a reviewed local fixture.

### PreToolUse Not Blocking

**Symptoms:** Edit a file that should trigger a guardrail, but no block occurs.

**Common Causes:**

#### 1. File Path Doesn't Match Patterns

**Check:**
- File path being edited
- `fileTriggers.pathPatterns` in skill-rules.json
- Glob pattern syntax

**Example:**
```json
{
  "pathPatterns": [
    "frontend/src/**/*.tsx"
  ]
}
```
- Editing: `frontend/src/components/Dashboard.tsx` → ✅ Matches
- Editing: `frontend/tests/Dashboard.test.tsx` → ❌ Outside frontend/src
- Editing: `backend/src/app.ts` → ❌ Doesn't match

**Fix:** Adjust glob patterns or add the missing path

#### 2. Excluded by pathExclusions

**Check:**
- Are you editing a test file?
- Look at `fileTriggers.pathExclusions`

**Example:**
```json
{
  "pathExclusions": [
    "**/*.test.ts",
    "**/*.spec.ts"
  ]
}
```
- Editing: `services/user.test.ts` → ❌ Excluded
- Editing: `services/user.ts` → ✅ Not excluded

**Fix:** If test exclusion too broad, narrow it or remove

#### 3. Content Pattern Not Found

**Check:**
- Does the file actually contain the pattern?
- Look at `fileTriggers.contentPatterns`
- Is the regex correct?

**Example:**
```json
{
  "contentPatterns": [
    "import.*[Pp]risma"
  ]
}
```
- File has: `import { PrismaService } from './prisma'` → ✅ Matches
- File has: `import { Database } from './db'` → ❌ Doesn't match

**Debug:**
```bash
# Check if pattern exists in file
grep -i "prisma" path/to/file.ts
```

**Fix:** Adjust content patterns or add missing imports

#### 4. State and configuration

Compare a fresh synthetic session with a repeated one. Inspect local configuration for unintended exclusions. Preserve existing state and permissions. Verify required controls independently. Use the [edit fixture](SKILL.md#step-3-test-triggers) and record the expected decision and actual result.

## False Positives

**Symptoms:** Skill triggers when it shouldn't.

**Common Causes & Solutions:**

### 1. Keywords Too Generic

**Problem:**
```json
{
  "keywords": [
    "user",
    "system",
    "create"
  ]
}
```
- Triggers on: "user manual", "file system", "create directory"

**Solution:** Make keywords more specific
```json
{
  "keywords": [
    "user authentication",
    "user tracking",
    "create feature"
  ]
}
```

### 2. Intent Patterns Too Broad

**Problem:**
```json
{
  "intentPatterns": [
    "(create)"
  ]
}
```
- Triggers on: "create file", "create folder", "create account"

**Solution:** Add context to patterns
```json
{
  "intentPatterns": [
    "(create|add).*?(database|table|feature)"
  ]
}
```

**Advanced:** Use negative lookaheads to exclude
```regex
(create)(?!.*test).*?(feature)  // Don't match if "test" appears
```

### 3. File Paths Too Generic

**Problem:**
```json
{
  "pathPatterns": [
    "form/**"
  ]
}
```
- Triggers on: test files, config files, everything

**Solution:** Use narrower patterns
```json
{
  "pathPatterns": [
    "form/src/services/**/*.ts",
    "form/src/controllers/**/*.ts"
  ]
}
```

### 4. Content Patterns Catching Unrelated Code

**Problem:**
```json
{
  "contentPatterns": [
    "Prisma"
  ]
}
```
- Triggers on: `// Don't use Prisma here`
- Triggers on: `const note = "Prisma is cool"`

**Solution:** Make patterns more specific
```json
{
  "contentPatterns": [
    "import.*[Pp]risma",
    "PrismaService\\.",
    "prisma\\.(findMany|create)"
  ]
}
```

### 5. Adjust Enforcement Level

For a purely advisory domain rule, use this field after confirming the intended policy. Keep mandatory checks blocking and narrow inaccurate patterns instead.

```json
{
  "enforcement": "suggest"
}
```

## Hook Not Executing

**Symptoms:** Hook doesn't run at all - no suggestion, no block.

**Common Causes:**

### 1. Hook Not Registered

**Check `.claude/settings.json`:**
```bash
cat .claude/settings.json | jq '.hooks.UserPromptSubmit'
cat .claude/settings.json | jq '.hooks.PreToolUse'
```

Expected: Hook entries present

**Fix:** Add missing hook registration:
```json
{
  "hooks": {
    "UserPromptSubmit": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "\"$CLAUDE_PROJECT_DIR/.claude/hooks/skill-activation-prompt.sh\""
          }
        ]
      }
    ]
  }
}
```

### 2. Bash Wrapper Not Executable

**Check:**
```bash
ls -l .claude/hooks/*.sh
```

Compare the exact wrapper with the expected permissions in trusted project history. Stop for owner review if the path or mode differs.

### 3. Incorrect Shebang

**Check:**
```bash
head -1 .claude/hooks/skill-activation-prompt.sh
```

Expected: `#!/bin/bash`

**Fix:** Add correct shebang to first line

### 4. Missing runtime or compile errors

Verify the project lockfile, pinned local runtime and compiler configuration. Use the reviewed project type check in isolation. If dependencies are missing, report that prerequisite and avoid implicit downloads.

## Performance Issues

**Symptoms:** Hooks are slow, noticeable delay before prompt/edit.

**Common Causes:**

### 1. Too Many Patterns

**Check:**
- Count patterns in skill-rules.json
- Each pattern = regex compilation + matching

**Solution:** Reduce patterns
- Combine similar patterns
- Remove redundant patterns
- Use more specific patterns (faster matching)

### 2. Complex Regex

**Problem:**
```regex
(create|add|modify|update|implement|build).*?(feature|endpoint|route|service|controller|component|UI|page)
```
- Long alternations = slow

**Solution:** Simplify
```regex
(create|add).*?(feature|endpoint)  // Fewer alternatives
```

### 3. Too Many Files Checked

**Problem:**
```json
{
  "pathPatterns": [
    "**/*.ts"
  ]
}
```

**Solution:** Be more specific
```json
{
  "pathPatterns": [
    "form/src/services/**/*.ts",
    "form/src/controllers/**/*.ts"
  ]
}
```

### 4. Large Files

Content pattern matching reads entire file - slow for large files.

**Solution:**
- Only use content patterns when necessary
- Consider file size limits (future enhancement)

### Measure Performance

Measure a reviewed fixture locally with matching and unrelated synthetic inputs. Compare repeated timings with the project budget and check that all decisions remain correct.
