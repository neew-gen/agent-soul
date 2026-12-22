---
description: "The agent does not read .env files: secret values must not get into chat and logs"
apply: always
---

# .env files

- Do not read `.env*` directly: not with Read, `cat`, `grep` or a script of your own. Do not get around the ban in the settings. `.env.example` is fine.
- Ports, addresses, the stack name or the list of variables → `node ~/.agents/skills/security-check/scripts/security-check.mjs env <file>`.
  It shows only ports, addresses and harmless names, the rest is `<hidden>`.
- Programs that read `.env` themselves (server, Docker, tests) are not affected. Do not print their output with secrets in chat.
- A secret has to be written in → name the file and the variable to the user, they write the value.
