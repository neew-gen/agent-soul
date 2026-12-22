# Security checklist for a diff

For the `trust-boundary` pass. First pick the points the diff touches and look only at them. The rest is one line,
"does not concern". A finding says who attacks, what they send, which protection they pass, what they get. Confirm a protection with code
you opened yourself, not with a function name.

1. **Other people's data.** The `id` from the request is checked against the owner from the session on read, change and delete. An admin action also needs the role.
2. **Payment.** The notification is checked for authenticity. Amount, currency and order match our record. A second identical one gives nothing.
3. **Repeat and race.** Two identical requests at once do not charge or give twice.
4. **WebSocket.** Rights are checked for every event and subscription, not only on connect. Other people's data is not broadcast.
5. **Files and links.** The server checks the type, size and name of a file. It does not follow a user's link into the internal network.
6. **Limits and abuse.** Sign-in, codes, emails and expensive requests are limited. A bonus cannot be collected with many accounts.
7. **Sign-in and sessions.** Tokens and codes come from a cryptographic generator, live briefly and work once; passwords are hashed. The signature of an external
   sign-in is checked. Changing the password closes old sessions. No requests on the user's behalf from another site (CSRF), no redirect to a foreign link after sign-in.
8. **Input and output.** SQL and commands only with parameters. Someone's text does not reach the page as HTML. Extra request fields are cut off (`role`, `balance`).
9. **Trust in the client and failures.** The server computes price, quantity and discount; negative, fractional and huge values do not pass. Data saved
   on the device is recomputed on the server. On an error the action is denied, not allowed.
10. **Leaks and settings.** No passwords, tokens or personal data in logs, answers and errors. A personal answer is not kept in a shared cache. CORS and cookies
    are strict, service pages and debugging are behind a sign-in.

Libraries, keys in git and GitHub Actions are checked by the `security-check` skill, not by this list.
