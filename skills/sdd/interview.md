# Interview

For a large feature or a vague request: there are several decisions and some depend on others.
One or two unclear points → the ordinary questions of step 2, no interview.

1. **Find facts yourself**: code, docs, the system description. Ask the user only about decisions.
   The user's words differ from the code → show the difference and ask which is right.
2. **A round** is the questions that can be answered now, five at most. Leave a question that depends on another answer
   for the next round. Use a format where "yes" accepts your suggestion:

   > **1. Cancelling an order.** Do we refund at once?
   > I suggest: yes, if the order is not packed yet.

3. **Test with examples**: "two people clicked at the same moment", "the payment went through but the answer got lost". A vague word → suggest
   a precise one: "is an account a customer or a sign-in?"
4. **After every round** write the answers into the spec: a requirement, an edge case or "out of scope". Numbers, order and
   bans go word for word, without softening. Decisions get lost in chat.
5. **The end**: no open decisions. Reread the spec against the answers, show the result in a few lines and wait for confirmation.
   No plan and no code before it. The user said "enough" → write the rest under "Assumptions" with your suggestion.

## Glossary and decisions

Only in a large project with its own terms: the adapter gives the path or the files already exist. Neither → do not start them, suggest it once.

- **Glossary**: a term, one or two sentences, which words to avoid. No code details. Update it as soon as you agree.
- **Decision record**: 1–3 sentences: what was decided, why, what was rejected. Only if all of this is true: hard to
  undo, surprising without an explanation, there was a real alternative. The decision changed → a new record instead of the old one.
