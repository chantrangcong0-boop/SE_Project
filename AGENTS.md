# An Cư - coding agent entry point

## Project and current boundaries

An Cư is the IT3180 apartment-management project for one building. Authenticated
users are BQL and ACCOUNTANT; residents are managed records, not login users.
Facts below were checked against `release/v2.0` at `2d2b54d`; recheck current source.

| Area | Implemented now | Not implemented / undecided |
| --- | --- | --- |
| Auth | Login, server-side logout, session invalidation, login rate limit, password change, BQL user administration and password reset | Self-service password recovery |
| Apartments | List, exact-code search, detail (both roles); create, area update, conditional delete (BQL) | Code change, archive/history policy |
| Residents and vehicles | Both roles read by apartment. BQL manages profiles, moves, registrations and vehicles | Resident login outside scope |
| Billing | Fees, rates, readings, monthly periods, scope edit, close, preview, issue, HALF_UP rounding | Reopen, cancel/reissue |
| Collections | Payments, voids, receipts, balances, donations, statistics, period reports, CSV and browser print/PDF | No separate approval step |
| Delivery | GitHub Actions verify; image published to GHCR from `main` | Automated deployment, migration runner |

See the [Sprint 3 decisions](docs/sprint-3/decision-log.md) and
[role matrix](docs/sprint-3/business-rules.md#permission-matrix-final).
Recheck implementation against controllers and tests.

Auth uses opaque random Bearer tokens, not JWT: sessions live in backend memory and
the token in frontend memory, so a restart or page reload ends the session. The
frontend defaults to mock mode (read-only apartments, no billing screens); real
integration requires explicit `VITE_APARTMENT_DATA_SOURCE=api`.

## Repository map

| Path | Responsibility |
| --- | --- |
| `frontend/` | React 19/Vite 8 JavaScript; `src/main.jsx` -> `src/App.jsx`; Node tests, Oxlint |
| `backend/` | Java 25/Spring Boot 4.0.9, Maven Wrapper; packages `auth`, `security`, `apartment`, `billing`, `common` |
| `database/` | MySQL 8.4 schema 01 and migrations 05, 07, 08, 10, 12, 13, 15, 16, 17. See [database rules](agent.team/rules/database.md) for seeds |
| `tests/api/` | Python HTTP smoke tests (Sprint 1, Sprint 2) and Playwright browser scenario |
| `scripts/` | Local launch/provisioning, HTTP checkers, image smoke test; inspect side effects first |
| `.github/workflows/`, `Dockerfile` | CI/CD and single release image (API plus built frontend) |
| `docs/README.md` | Entry point: which document answers which question |
| `docs/final/`, `docs/van-hanh/` | Current v2 documents: SRS, SDD, API index, testing, known limits, user guide; local run, CI/CD, deployment. Update these with the code |
| `docs/sprint-1/`, `docs/sprint-2/`, `docs/sprint-3/` | Context, rules, use cases, stories/AC, API contracts, Question Logs, tests, traceability |
| `docs/lich-su/` | Historical handovers and evidence, not a fresh test run. Do not rewrite |
| `agent.team/` | Detailed shared instructions; explicit loading required |

## Source of truth and conflicts

1. Accepted decisions, stories and acceptance criteria:
   Sprint 1 [stories](docs/sprint-1/user-stories.md),
   [AC](docs/sprint-1/acceptance-criteria.md),
   [rules](docs/sprint-1/business-rules.md),
   [Question Log](docs/sprint-1/question-log.md);
   Sprint 2 [stories/AC](docs/sprint-2/acceptance.md),
   [rules](docs/sprint-2/business-rules.md),
   [Question Log](docs/sprint-2/question-log.md). Proposed or pending items are not
   approved just because they have an ID or an implementation.
   Consult [Sprint 3 decisions](docs/sprint-3/decision-log.md) for superseded questions.
2. Current controllers/DTOs/security/client code describe implemented behavior.
   Interface context: [Sprint 1 API](docs/sprint-1/apartment-api.md),
   [billing API](docs/sprint-2/receivables-api.md), [auth](docs/lich-su/sprint-1/api-dang-nhap-t6.md),
   [T7 handover](docs/lich-su/sprint-1/ban-giao-can-ho-cu-dan-t7.md). Check historical sections against code.
3. Check all [schema migrations](agent.team/rules/database.md) against JPA and
   JdbcTemplate. H2 alone cannot verify MySQL constraints.
4. Test results, sprint reviews and evidence record earlier runs. Neither an old PASS
   nor a draft review overrides accepted requirements or current code.

If these disagree, report the exact conflict and its impact. Do not invent a
business resolution or implement an unresolved AC. Continue independent authorized
work; ask for a decision only when the conflict blocks the requested behavior.

## Non-negotiable task boundaries

- Inspect relevant source before edits; stay within the user's requested scope.
- Reuse architecture/contracts; redesign or dependency additions need a task-based
  reason and authorization. Avoid unrelated refactors and opportunistic cleanup.
- Preserve existing local changes/untracked files, including ignored `tmp/`.
- Do not mutate shared/production data, reset DBs or run provisioning without
  authorization covering that environment and operation.
- Do not expose credentials/tokens or put secrets in public `VITE_*` variables.
- Report only executed checks as PASS; distinguish historical/documented results.
- Keep related docs accurate; never mark proposed behavior as implemented/accepted.
- Do not commit, push, merge, open a PR or deploy without an explicit request covering
  that action. A merge or push to `main` also publishes a release image.

## Commands and prerequisites

Commands mirror [CI](.github/workflows/ci-cd.yml) and manifests. Listing one is not
a claim that it ran; record actual results in each handoff.

| Working directory | Command | Prerequisites / meaning |
| --- | --- | --- |
| `frontend/` | `npm ci` | Lockfile install; only when installation is within the task |
| `frontend/` | `npm run lint -- --deny-warnings` | Oxlint; CI fails on warnings |
| `frontend/` | `npm test` | Node built-in runner; logic and simulated HTTP, no DOM |
| `frontend/` | `npm run build` | Set API mode first for an integration artifact |
| `backend/` (Windows) | `.\mvnw.cmd -B verify` | JDK 25; tests use isolated H2, not MySQL |
| `backend/` (Linux/macOS) | `bash ./mvnw -B verify` | JDK 25 |
| Root | `docker build -t ancu:ci .` | Docker, plus built backend JAR and API-mode `frontend/dist` |
| Root (Bash) | `bash scripts/smoke-image.sh ancu:ci` | Docker, OpenSSL, curl, Python 3; disposable MySQL, runs both API smoke tests |
| Root (Bash) | `bash scripts/smoke-image.sh ancu:ci browser` | Also Node and Playwright/Chromium; Sprint 1 smoke plus browser scenario |
| Root | `python -B tests/api/test_sprint1.py` | Running backend, seeded isolated MySQL, private demo passwords |

Use `npm.cmd` if PowerShell blocks the npm script shim. Locked Vite tools require
Node `^20.19.0 || >=22.12.0`; CI uses Node 24 and Temurin 25. If the default Java is
not 25, set `JAVA_HOME` for that process only.

API mode: `$env:VITE_APARTMENT_DATA_SOURCE='api'` (PowerShell) or a command prefix
(POSIX). Backend reads `DB_URL`, `DB_USER`, `DB_PASSWORD`, and
`APP_AUTH_ALLOWED_ORIGINS` for CORS. Demo provisioning and smoke tests use
`AN_CU_BQL_PASSWORD` and `AN_CU_ACCOUNTANT_PASSWORD`. Run `test_sprint2.py` only
through the smoke runner or on a fresh disposable demo: it writes receivables.

## Instruction loading protocol

Files under `agent.team/` are not assumed to load automatically.

1. Read this root file and always load [Git rules](agent.team/rules/git-workflow.md),
   [security rules](agent.team/rules/security.md), and
   [documentation/scope rules](agent.team/rules/documentation-scope.md).
2. Use the [task routing table](agent.team/README.md) to select the relevant role(s)
   and exactly the workflow matching the task. Multiple roles apply only to actual
   cross-layer scope; no automatic delegation or extra permissions follow.
3. Load the conditional rules listed there, then inspect relevant source,
   requirements and existing tests. Do not read every role/workflow by default.
4. Execute authorized work, run applicable verification and give the structured
   handoff defined in [verification workflow](agent.team/workflows/verify-changes.md).
