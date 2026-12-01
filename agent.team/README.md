# Shared agent operating instructions

Start with [root AGENTS](../AGENTS.md). This directory holds detail, not a second
independent policy tree. File links are explicit reading instructions, not a claim
that any tool recursively loads linked Markdown.

## Progressive loading

Always load [git-workflow](rules/git-workflow.md), [security](rules/security.md),
and [documentation-scope](rules/documentation-scope.md). Then select from this table:

| Task scope | Role(s) | Conditional rules |
| --- | --- | --- |
| React UI/client/session | [frontend](roles/frontend.md) | coding, testing; api-contracts for transport/DTO/session behavior; billing for fee/period/receivable screens |
| Spring API/auth/service | [backend](roles/backend.md) | coding, testing, api-contracts; database for persistence; billing for the billing package |
| SQL/schema/seed/migration/grants | [database](roles/database.md) | database, coding, testing; api-contracts for exposed data; billing for billing tables |
| CI/CD, Dockerfile, scripts, deployment | Role of each affected layer, if any | delivery, testing; database for provisioning SQL or grants |
| Review across layers | [reviewer](roles/reviewer.md) | testing plus the rules for layers actually changed |
| Instructions/docs only | [reviewer](roles/reviewer.md), document checks only | testing; domain rules only if those claims change |

Conditional rules: [coding](rules/coding.md), [testing](rules/testing.md),
[api-contracts](rules/api-contracts.md), [database](rules/database.md),
[billing](rules/billing.md), [delivery](rules/delivery.md).

Choose the workflow by requested action, independently of the technical role:

- [Implement feature](workflows/implement-feature.md): accepted behavior to add.
- [Fix bug](workflows/fix-bug.md): evidenced defect to repair.
- [Review code](workflows/review-code.md): read-only findings, not an implicit fix.
- [Verify changes](workflows/verify-changes.md): targeted checks, including docs.
- [Prepare PR](workflows/prepare-pr.md): reviewable handoff, not permission to publish.

Roles describe responsibilities. They neither assign named people nor create
runtime subagents. User scope/permissions remain in force. If instructions conflict,
report the conflict and resolve it against applicable higher-priority task guidance;
do not silently widen the task. Common rules own policy; roles own focus; workflows
own procedure. Link to the owner instead of copying whole sections.

## Maintenance and compatibility

Update these files in the same task that changes routes, roles, schema, commands, CI or
accepted decisions. State current behavior, not history, and avoid values that go stale
such as test counts. When editing instructions, follow verify-changes and check links,
contradictions, secrets, paths and the routing scenarios in the latest verification
record. Records: [rules refresh, 2026-12-01](verification-phase-02.md) and
[foundation, 2026-11-17](verification.md). They are historical evidence, not an
evergreen PASS guarantee.

Root `AGENTS.md` is the single entry point. A Claude Code session on 2026-12-01
received it automatically as project instructions; linked files had to be read
explicitly. Loading in Codex or other clients is NOT VERIFIED. Add a tool-specific
pointer only if a tool in use needs it, and avoid copying this policy tree.
