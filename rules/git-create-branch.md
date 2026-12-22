---
description: "Create local git branches without tracking origin/main; push with -u to same-name remote. Use when creating a new git branch."
apply: on-demand
---

# Git: create feature branches

When creating a new local branch (only if the user explicitly asked):

1. Base off the default remote branch (`origin/main` or `origin/master`) with **no upstream tracking**.
2. Never leave the new branch tracking `main`/`master`.
3. First push of that branch: `git push -u origin HEAD` (same name on remote). Never `git push origin HEAD:main`.

```bash
# ✅ GOOD
git fetch origin main
git switch -c <branch-name> --no-track origin/main
# later, when pushing the feature branch:
git push -u origin HEAD

# ❌ BAD — sets upstream to origin/main; plain `git push` then fails or targets main
git checkout -b <branch-name> origin/main
git switch -c <branch-name> origin/main
```

If a branch already tracks `main`/`master` by mistake: `git branch --unset-upstream` then `git push -u origin HEAD`.
