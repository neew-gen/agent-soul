---
description: "Production and servers: look only, deliver through CI"
---

# Production

- On the server only look: logs, statuses, read queries. Do not print secrets in chat.
- Code reaches production through the repository and CI. Do not edit containers and files by hand.
- No "repair in production" button instead of fixing the cause.
- Delete a working key or path only after the replacement is checked live.
- A command that changes data, restarts or deletes runs only on a direct request, with the exact text of the command.
