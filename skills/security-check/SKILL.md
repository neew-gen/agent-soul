---
name: security-check
description: >-
  Check what a code review does not see: keys and passwords in git, vulnerable or fake npm packages, GitHub Actions rights
  and secrets; on request, a full security check of a whole project. Use before a commit or PR, after adding or updating a
  package, after editing a workflow, before making a repository public, and for проверь проект на безопасность, нет ли ключей
  в git, проверь зависимости, проверь пакеты, проверь GitHub Actions, аудит безопасности, security audit, /security-check.
  Not for holes in the code of a branch — that is branch-review.
---

# Security check

Only finds. Fixing, updating packages and cleaning history happen on the user's request.

Script: `node ~/.agents/skills/security-check/scripts/security-check.mjs <command>`, from the project folder. Installs nothing.
Exit code: 0 clean, 1 found, 2 **not checked**. Two is not "clean", say so.

| When | Command |
|------|---------|
| before a commit | `secrets` |
| before pushing a new branch and a PR | `secrets --base origin/<default>` |
| `package-lock.json` changed | `deps --base origin/<default>` |
| `.github/workflows` changed | `actions` |
| full check, or the repository becomes public | `secrets --history`, `deps`, `actions` |

Ports, addresses and the stack name from `.env` → `env <file>`: only ports, addresses and harmless names are shown, the rest is `<hidden>`.

Only the row the task touches is needed. A full check only on request.

## What to do with findings

**Keys.** Never show the value, neither in chat nor in a command: name the file, the line and the kind.
- Not committed yet → move it to an ignored `.env`, the code reads it from the environment.
- Already in history → the key counts as exposed. It has to be issued again and the old one revoked; the user does that.
  Cleaning history after that is usually not needed.
- A false alarm (a test value, a public Firebase or Sentry key) → say it in one line and go on.

**Packages.** A warning is not a hole yet.
- A new package, before installing: the name is spelled exactly, it exists in npm, people use it, it has a repository. Always check a name
  that came from the model's memory. The project or Node can do the same → the package is not needed.
- A serious vulnerability → find out whether the dangerous place is called and whether foreign input reaches it. It does → propose the update.
  Only build or development → less important. Did not work it out → "not checked".
- Many findings → first the critical ones outside development and those that take requests from the network. Do not print the whole list in chat.
- A version is less than a week old and nothing is urgent → wait or take the previous one. Do not postpone a vulnerability fix.
- Do not run `npm audit fix --force`: it changes major versions.

**GitHub Actions.** Only the rights needed (`contents: read`), third-party actions by the full commit hash, secrets through `env`.
Where secrets live and who may start a deploy is visible only in the repository settings: ask, or look through `gh` if the rights allow.

## Full check of a project

Marks: `~/.agents/rules/check-coverage.md`, kind `security`. A mark exists → step 2 only for what changed, step 1 always.

1. All three checks of the script.
2. Code: draw up the entries: requests, WebSocket events, notifications from other services, queues, file upload, the admin area.
   Go through them by the [branch-review checklist](../branch-review/security-checklist.md), starting with money, sign-in and rights.
   Over ~60 files → propose parts and start with the most dangerous, name the rest under "not checked".
3. Recheck serious findings as in `branch-review`, "Rechecking P0 and P1".
4. Ask in one list about what the code does not show: open ports and database access, server updates, backups and when
   restoring was last tried, alerts about break-ins and errors (who learns, and how fast, that the site is down, the disk is full or answers got slow),
   account deletion and how long personal data is kept. Do not go to the server without a direct request.
5. Report: what is dangerous now, what to fix later, what was not checked. The attack in words, no ready exploit code.

Found a hole → look for the same one in the rest of the project before finishing.
