---
description: "HTTP API: one action, one endpoint; lists, errors, request limits"
paths:
  - "**/*.controller.ts"
  - "**/*.service.ts"
  - "**/*.dto.ts"
---

# API

- **One user action is one endpoint.** The server chooses the branch by state (paid or free, early or due).
  An error "use another request" → the endpoints should be merged. Different intentions (cancel, buy) are different endpoints.
- The controller is thin: take the user and the body, call the service, return the result.
- All input goes through a validated DTO, extra fields are cut off. Address parameters arrive as strings and
  have to be converted. The server checks who owns the object, not a hidden button.
- **A list returns only what a row shows.** Details and reference data come when an item is opened.
- The server does the ordering and filtering that depend on product rules.
- An error names what exactly was missing. The client gets a clear text or a translation key, the details go to the log.
- Events and emails are sent after the transaction commits, not inside it.

## Request limit

429 is a sign of extra requests. Find which handler ran twice and why: widgets load one by one, a reload
overlapped a socket signal. The cure is one request for the list. Not allowed: removing the limit, adding a delay, hiding the error.
Cache and deduplication belong to the caller or the store, not to the HTTP layer.
