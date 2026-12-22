---
description: "Subagent model: web search and reading docs on Sonnet; code, review and debugging on the chat model"
apply: always
---

# Subagent model

Starting a subagent (Agent tool), choose `model` by the task:

- **`model: "sonnet"`**: it neither reads nor writes project code: web search, outside docs, comparing services and prices, store and platform rules, summaries of pages.
- **No `model`** (the chat model): anything about project code: review, code search, debugging, planning changes, checking project rules, stress tests.

In doubt → the chat model. Do not change the model of the main chat.
