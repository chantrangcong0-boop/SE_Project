# Rules refresh verification record

Date: 2026-12-01. Application commit: `c87b648503888809de9d88849d583ab881ececd7`
(`main`, `origin/main` and `chore/phase-01-agent-foundation`). Scope: fast-forward
pull, project checks and rewrite of root AGENTS and agent.team documentation. No
application, SQL, script or CI file was edited. Rule changes are uncommitted.
Preexisting: modified `.gitignore` (ignores `tmp/`) and the untracked Phase 01 rules.
The [Phase 01 record](verification.md) is left unchanged. A local copy of the previous
rules is in the ignored folder `tmp/agent-rules-backup-2026-12-01/`.

## Checks and evidence

| Check | Result | Evidence / limit |
| --- | --- | --- |
| Pull | PASS | `git fetch --all --prune`, `git merge --ff-only origin/main` (`24f282e` -> `c87b648`, 18 commits), `git fetch . origin/main:main`; SHA-256 of 24 local rule/tmp/ignore files identical before and after the pull |
| Frontend install | PASS | `frontend/`, Node 22.15.0, npm 10.9.2: `npm ci` exit 0 |
| Frontend lint | PASS | `npm run lint -- --deny-warnings` exit 0 |
| Frontend tests | PASS | `npm test`: 38 of 38 |
| Frontend build | PASS | `VITE_APARTMENT_DATA_SOURCE=api npm run build` exit 0 |
| Backend verify | PASS | `backend/`, Temurin 25.0.4.1 through a process-only `JAVA_HOME` (machine default is JDK 24): `mvnw.cmd -B verify`, 83 of 83, H2 only; one logged `IllegalStateException` comes from the AuthFlowTest failure probe |
| CI for this commit | Documented | GitHub Actions run 46438510542 on `c87b648`: `Verify` (including image smoke and Chromium) and `Publish image` succeeded; read with `gh`, not rerun |
| Local MySQL, HTTP smoke, image, browser | NOT VERIFIED | Docker daemon was not running and no local MySQL service was listening |
| Instruction structure and links | PASS | Temporary Python checker: expected files, relative links and anchors, UTF-8/LF/whitespace, no personal absolute paths or matched secret patterns, referenced file names and selected identifiers present in source (pattern scan, not a proof) |
| Facts and policy consistency | PASS (manual) | Routes, roles, session limits, billing invariants, script order, grants and CI steps compared with source at the commit above |
| Fresh-session instruction loading | Partly observed | The refresh session (Claude Code) received the previous root AGENTS automatically; the rewritten files were not tested in a new session or other client |

## Routing simulations (mental consistency checks, not example implementations)

M = mandatory [Git](rules/git-workflow.md), [security](rules/security.md),
[documentation/scope](rules/documentation-scope.md). Each starts with
[root](../AGENTS.md) and [routing](README.md).

| Scenario | Instructions loaded after M | Verification required | Authorization boundary |
| --- | --- | --- | --- |
| Billing screen feature | [frontend](roles/frontend.md), [coding](rules/coding.md), [testing](rules/testing.md), [billing](rules/billing.md), [implement-feature](workflows/implement-feature.md); API rules if the contract changes | Node tests, lint, API build, browser scenario for UI claims | Accepted scope only; no pending policy decided; no publish |
| Issuance API bug | [backend](roles/backend.md), coding, testing, [API](rules/api-contracts.md), billing, [fix-bug](workflows/fix-bug.md); [database](rules/database.md) if persistence changes | Regression test, `mvnw -B verify`; disposable MySQL for locking claims | Keep roles, snapshots and lock order; no shared-data probes |
| New migration | [database role](roles/database.md), database rules, coding, testing, implement-feature; billing if billing tables | Numbered script, consumers and grants updated, disposable MySQL upgrade check | Writing the file does not authorize applying it |
| CI or runner change | Affected role if any, [delivery](rules/delivery.md), testing, matching workflow | Disposable image smoke; observed run before claiming the workflow works | No permission, secret, registry or deploy change by inference |
| Cross-layer PR review | [reviewer](roles/reviewer.md), testing plus changed-layer rules, [review-code](workflows/review-code.md) | Trace callers, matchers, DTOs, SQL and executed evidence | Read-only; fixes and PR submission are separate requests |

All routes end in the [verify-changes](workflows/verify-changes.md) handoff.

## Open gaps observed at this commit

Found by reading source and documents; not reproduced at runtime and not fixed.

| ID | Severity | Observation | Where |
| --- | --- | --- | --- |
| G-1 | P2 | Manual setup grants writes only on `apartments`; fee configuration and issuance need the billing grants listed in the Sprint 2 integration table | `README.md` section 6 |
| G-2 | P2 | Real-data deployment skips demo seeds, but only seed 02 inserts `roles`, so creating an account would violate its foreign key | `docs/CI_CD.md`, `database/02_seed_demo.sql` |
| G-3 | P2 | Login limit keys on the remote address with no forwarded-header handling; behind the documented reverse proxy all users would share 30 attempts per minute | `LoginAttemptLimiter`, `AuthController` |
| G-4 | P3 | Runners grant resident writes although no resident write API exists | `scripts/start-local.ps1`, `scripts/smoke-image.sh` |

Gaps describe this commit only; recheck before acting on them. When instructions
change again, rerun the structure, link, secret and scenario checks.
