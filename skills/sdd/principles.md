# Development principles

1. **Simplicity can be explained.** A solution that does not fit into one paragraph gets simplified.
2. **Spec before code.** New behaviour starts with a spec. Small fixes go without one.
3. **Idiomatic stack.** Do what the framework docs advise and do not write your own where something ready exists.
4. **The ladder of new code.** skip → reuse → extend → min-new: a new file or abstraction is the last option.
5. **Minimal scope.** P1 first. Do not touch what is unrelated.
6. **The cause, not the symptom.** Fix the source of the error, do not hide it behind a check. How to search: the `root-cause` skill.
7. **A test checks behaviour.** What the user or the calling code sees, not the fact that a function was called.
8. **Accessibility and speed.** Keyboard, AA contrast, `prefers-reduced-motion`. A new dependency needs a reason.
9. **Languages are equal.** If there are several, texts appear in all of them at once.
10. **Publishing is the owner's decision.** Commit, push, deploy and personal data only on an explicit request.
