# Review passes

Report only what you are at least ~80% sure of. Bugs outside the diff only as `pre-existing`: they do not affect the verdict.
Do not report intended business logic and do not change it in a fix. In the "vulnerabilities" mode the focus is `trust-boundary`,
money and rights; other passes only where they touch security.

## Severity

| Level | Meaning |
|-------|---------|
| P0 | A security hole a stranger can use, data loss/corruption, core crash/unavailable |
| P1 | Correctness bug, a limited leak, serious perf regression, critical test gap |
| P2 | Real design/maintainability issue or incomplete change |
| Nit | Style — **only** if it violates an explicit project rule |
| pre-existing | Bug outside the changed hunks, found while reviewing; reported separately |

## Passes

### requirement-fidelity

The code does what the spec, ticket or description says, not something next to it. Wrong units, inclusive/exclusive, order of steps, missed acceptance scenarios.

### omissions

An incomplete change: forgotten callers, migrations and registration, translation keys and languages, shared types and constants, copies of the same
logic elsewhere in the project, open spec tasks the diff does not cover.

### edge-cases

empty / null / undefined / zero / missing field; bounds (first, last, limit, limit+1); concurrent; partial results.

### failure-paths

Swallowed errors; catch-and-continue without a signal; half-applied state (some side effects done, some not); fail-open on rights.
External service hangs or is down: is there a timeout, a safe retry, a clear error? A queue job fails halfway: is it repeated without a double effect, is the failure visible?

### regression-surface

Broken API contracts; behaviour for old clients; a breaking change nobody mentions; callers outside the diff that rely on the old meaning.

### test-reality

Are there tests for the new behaviour? Would the test fail with the bug? Are failure paths covered, or only the happy path? Were asserts weakened to get green?

### hallucination-check

For a diff written by AI: do the APIs, options, packages and flags exist in the project's versions?

### architectural-fit

Duplicates of existing utilities and UI, or the opposite, needless abstraction; broken module boundaries; a structure too big for the feature.

Behaviour that runs through many places (offline or online, rights, limits, logging) has one entry point. The same
`if (condition) A else B` at 3+ call sites without a shared point and without a completeness test is a P2 with a concrete missed
place (search the other calls of the same method). Found a place where the branch is missing → P1.

### correctness-in-diff

Logic bugs, wrong conditions, a race without a transaction, off-by-one, mismatch of DTO, API and shared types. Only the changed hunks and direct callers.

### performance

Only what is visible in the diff and grows with data or traffic: a query or request inside a loop, a list without a limit, a new filter on a
growing table without an index, heavy work inside a request, `Promise.all` without a limit, a heavy library or unused data on the first
screen, a listener or timer that is never removed. Name what grows and what happens then. "Could be faster" without that is not a finding.
Usually P2; P1 if it breaks at the real amount of data. Measuring is the job of the `performance-check` skill.

### trust-boundary

Go through the [security checklist](security-checklist.md): only the points the diff touches. A concrete attack path is required, do not report theory without one.
Confirmed a P0 or P1 → look for the same place in the whole project; what lies outside the diff is `pre-existing`.

### no-weakened-gates

Disabled or weakened lint, tests, hooks, coverage; `--no-verify` in scripts; silently skipped security checks.
**Not a finding:** a complexity rule disabled over a large flat `switch` by type: "simplifying" makes it worse.
A finding: the disable hides nested logic or stands without a reason on a new small method.

## Suggesting a fix

No number out of thin air (`MaxLength(200)`, a timeout, a batch size). Take it from an existing constant or contract, or explain
next to the constant **why** the limit exists and **where** the number comes from. No reason → do not suggest a concrete number.

A fix that changes **when** a shared component works (lifecycle hook, watch, nextTick, measuring the DOM, mount order) repairs one case and
breaks another. Before applying it: find the consumers, open in a browser one inside a popover or modal and one ordinary, compare
the measured result **after opening it a second time**. An e2e for this consumer is red without the fix and green with it.
