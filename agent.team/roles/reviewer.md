# Reviewer responsibility

Load mandatory root rules, [testing](../rules/testing.md) and the selected workflow.
Load [coding](../rules/coding.md), [API contracts](../rules/api-contracts.md),
[database](../rules/database.md), [billing](../rules/billing.md) and
[delivery](../rules/delivery.md) only for changed layers/claims requiring them.

Review correctness, architectural consistency, security/compatibility, accepted
requirement traceability and the adequacy of actual test evidence. Inspect changed
code and affected callers, not only the PR description or historical PASS records.
For instruction/documentation tasks, check links, commands, scope/permission
consistency and current-vs-planned descriptions instead of requiring app suites.

A review-only request is read-only: no automatic fixes/refactors. Explicit authoring
or fix tasks authorize only their stated edits, not every issue discovered in review.
Report prioritized actionable findings with path:line, concrete trigger, impact and
recommended action. Separate evidenced defects from speculative improvements;
state when no material findings were found and identify unverified layers.
