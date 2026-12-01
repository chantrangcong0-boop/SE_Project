# Phase 01 verification record

Date: 2026-11-17. Baseline/current HEAD: `24f282e115e47fffc2ae6f0a046ecdcd86547378`.
Task branch: `chore/phase-01-agent-foundation`. Changes remain uncommitted.
Scope: root AGENTS and agent.team documentation only; no CI/application/SQL changes.
Preexisting `.gitignore` modification ignores tmp; the old audit there is preserved.

## Checks and evidence

| Check | Result | Evidence / limit |
| --- | --- | --- |
| Required structure | PASS | Inline Python checker: 19 expected Markdown files present (root, index, 7 rules, 4 roles, 5 workflows, this record) |
| Relative documentation links | PASS | 96 local Markdown links resolved inside repository; no missing targets |
| Encoding/whitespace/portable paths | PASS | UTF-8/LF, final newlines, no trailing whitespace, no corrupt labels or personal absolute paths in new files; root 107 lines |
| Command/config consistency | PASS | Inline Python checked npm test/lint/build scripts, locked Node engine, Java25/Spring Boot4.0.9 from pom and wrapper/smoke paths; runtime executions not implied |
| Security content | PASS (limited scan + manual review) | New files contain no matched provider/private-key/hash patterns or credential literals extracted from existing demo handover; no automatic dangerous actions |
| Policy consistency | PASS (manual) | Three mandatory rules; domain rules conditional; roles grant no authority; review-only stays read-only; branch-before-edit is compatible with explicit-user override |
| Four routing scenarios below | PASS (mental simulation) | UI/API/DB/review routes select appropriate rules/checks; no example tasks implemented |
| Existing content integrity | PASS | SHA-256 comparison of 108 preexisting tracked/audit files: zero changed; includes already-modified .gitignore and ignored tmp audit |
| Git whitespace/state | PASS | git diff --check exit0; only AGENTS.md and agent.team are task-owned; preexisting .gitignore stays modified |
| App tests/lint/build/HTTP/MySQL/browser | SKIPPED | Documentation-only task: no app/schema changes; no dependency install or service/provisioning needed |
| New-session automatic instruction loading | NOT VERIFIED | No fresh Codex/other-client session launched; links/discovery assumptions are explicit rather than universal |
| GitHub Actions permissions/quota/protection | NOT VERIFIED this phase | No CI/config/settings changes; earlier audit is historical, not a new settings check |

Executed checks used inline Python via `python -B -` from repository root (no
persistent checker script), source reads/Git inspection and `git diff --check`.
The checker validates expected files, local Markdown targets, UTF-8/whitespace,
portable paths, secret patterns/demo-credential exclusion, workflow sections and
manifest versions/scripts. A separate inline Python SHA-256 inventory was compared
with the pre-edit baseline. Manual review covers semantics; pattern scans alone
are not a guarantee that every possible secret or policy conflict is absent.
No application test PASS from the earlier audit is claimed as executed in Phase01.

## Routing simulations (mental consistency checks, not example implementations)

M = mandatory [Git](rules/git-workflow.md), [security](rules/security.md),
[documentation/scope](rules/documentation-scope.md). Every scenario starts with
[root](../AGENTS.md) and [routing](README.md), then only the applicable files.

| Scenario | Instructions loaded after M | Verification required | Authorization boundary |
| --- | --- | --- | --- |
| React UI feature | [frontend](roles/frontend.md), [coding](rules/coding.md), [testing](rules/testing.md), [implement-feature](workflows/implement-feature.md); API rules only if client/contract affected | Relevant Node tests, lint/build; actual browser interaction for UI claims; API mode when integrating | Requested accepted UI scope only; backend/schema/role changes or new infrastructure outside task need authorization; no automatic publish |
| Spring API bug | [backend](roles/backend.md), coding/testing/[API](rules/api-contracts.md), [fix-bug](workflows/fix-bug.md); DB rule if persistence affected | Safe reproduction, focused regression, MockMvc/H2/verify; MySQL only for corresponding DB claims | No silent role/accepted behavior change; shared data/probes require target-specific permission |
| Future Sprint2 migration | [database role](roles/database.md), [DB rules](rules/database.md), coding/testing, implement-feature; API rule if DTOs change | Accepted requirement and versioned upgrade design; disposable MySQL constraints/data-preservation/JPA checks; H2 supplemental | No fee/business assumption; migration files do not authorize applying to shared DB; explicit permission for shared reset/migration/grants |
| Cross-layer PR review | [reviewer](roles/reviewer.md), coding/testing/API; DB rules only if persistence changed; [review-code](workflows/review-code.md) | Trace changed frontend/backend callers/DTO/status/security and executed evidence; safe checks and limits | Read-only review; fixes/refactors/PR submissions require separate request |

All four routes end in [verify-changes](workflows/verify-changes.md) handoff.
Prepare a PR description using [prepare-pr](workflows/prepare-pr.md) only when that
is the requested next action; it does not publish or merge anything.

## Compatibility and maintenance limits

Root discovery targets Codex; explicit linked-file loading is a written protocol,
not automatic recursive ingestion. Actual automatic loading in a fresh Codex/other
client session is NOT VERIFIED here. No adapters were added because repository
configuration does not establish another required tool. Role files are ordinary
responsibility documents, not registered runtime agents or permission grants.

Command patterns were checked against package.json, pom.xml, wrapper properties,
test profile and smoke source/docs. This documentation task does not establish new
application test/build/runtime results. Historical audit results remain historical.

When instructions change later, rerun the structural/link/security/integrity checks
and scenario review. This record applies to this uncommitted Phase01 worktree only.
