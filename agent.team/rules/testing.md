# Testing rules (conditional: verification or implementation/review)

Use the command/prerequisite table in [root AGENTS](../../AGENTS.md). Do not invent
scripts, coverage thresholds or CI checks, and do not copy old test counts: report the
counts from the run.

| Change | Appropriate checks |
| --- | --- |
| Instructions/docs only | Structure, relative links, facts against source, command existence, permission consistency, no secrets or personal absolute paths; no application suite |
| Frontend logic/client | Node tests, lint with `--deny-warnings`; API-mode build for imports/bundling |
| React UI/navigation | Above, plus the browser scenario or a manual browser flow; state if DOM was not verified |
| Backend logic/auth/API | Focused tests, then `mvnw -B verify`; check 401/403 and unchanged data for denied writes |
| Billing | Backend billing tests and frontend DTO/presentation tests; MySQL smoke for locking, concurrency or constraint claims |
| SQL/JPA/grants | Official scripts on disposable MySQL 8; H2 only as an extra layer |
| Dockerfile/CI/scripts | Image smoke in a disposable environment; a workflow change is verified only by an observed run |
| Integration/demo claim | `smoke-image.sh` API and browser suites, or an equivalent isolated stack |

## What each layer proves

- `node --test` covers JavaScript logic with simulated transport; it renders no React.
- Maven tests use H2 in MySQL mode. JPA create-drop builds JPA-mapped tables from
  entities; the billing API test applies migration 05 to H2, so the migration must stay
  runnable there. H2 cannot prove MySQL constraints, collation, grants or locking.
- `smoke-image.sh` creates its own MySQL 8.4 and random passwords, then removes them.
- `test_sprint1.py` sends a PATCH that must be denied; `test_sprint2.py` and the
  browser scenario write data. Run them only against a disposable demo database.
- `verify-local.mjs` needs the Vite dev server in API mode; it is not a browser test.
  `check_auth.py` checks auth over HTTP.

## Recording results

Record command, working directory, environment/commit, exit/result and scope:
PASS = executed successfully; FAIL = executed with a failing check (classify app,
test, config, infrastructure or unknown cause); SKIPPED = intentionally not run, with
reason; NOT VERIFIED = insufficient evidence. Label earlier results Documented. A
green CI run is evidence for its own commit only.

Do not install tools, start services or mutate data outside task authorization. After
relevant checks pass, repeat or broaden only for new changes or unresolved risk.
