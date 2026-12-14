# Incrementslist

> **Status: proposed (not in effect).** Takes effect only after the owner approves it (AGENTS.md §3.1).
> Items marked **[to confirm]** need the owner's decision.
> Drafted: <date>.

## 0. How to use

- Each increment = one development session = one branch = one pull request (PR).
- Each increment lists: which PB items it covers, its scope (do / don't), its acceptance checks, and which general DoD items are N/A.
- The acceptance session checks **only this scope** and the DoD. Two acceptance failures in a row: stop and write the owner a short blocker note (AGENTS.md §3.4).
- Only the next one or two increments need full detail; later ones stay a rough draft until their turn, and the detailed version needs the owner's approval too.

## 1. Overview

| ID | Name | PB items | Status |
| --- | --- | --- | --- |
| INC-01 | <name> | PB-01 | detailed, ready to start once approved |
| INC-02 | <name> | PB-02 | draft |

## 2. INC-01 <name>

### Scope

Do:

1. <…>

Don't:

- <…>

### Acceptance checks

| # | Check | Command |
| --- | --- | --- |
| A1 | <observable result> | `<command that exits 0 when it holds>` |

### DoD general items not applicable

- <e.g. D6: N/A because …> (none = all apply)
