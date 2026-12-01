# Verify changes

## Purpose and inputs

Produce evidence proportional to the change. Inputs: task diff/affected paths,
applicable requirements, commands from manifests/config and available environment.
Read [root](../../AGENTS.md), mandatory rules, relevant role and
[testing](../rules/testing.md). Add domain rules only for changed claims/layers.

## Procedure

1. Inspect branch/HEAD/status and diff; identify preexisting files and task-owned edits.
2. Classify change: docs/instructions, frontend logic/UI, backend, billing, DB,
   delivery or integration. Select checks using testing rules; confirm commands exist
   and side effects fit authorization before installing, starting services or
   executing DB/HTTP probes.
3. For docs/instructions, check required structure, every instruction link/path,
   source-backed commands/facts, permissions, current/planned scope, no secrets and
   no personal absolute paths. Check the routing scenarios when instructions change.
   Do not require executable app suites for documentation-only work.
4. For code, run relevant existing tests/lint/build; use real MySQL/browser checks
   only when those claims are in scope and isolated infrastructure is provisioned.
5. Record exact command, working directory, exit/result, covered layer and environment.
   Use PASS/FAIL/SKIPPED/NOT VERIFIED as defined by testing rules. Diagnose actual
   failures; do not report unavailable dependencies/infrastructure as an app failure.
6. Reinspect diff/status. Preserve preexisting changes; check only authorized paths
   changed and evidence has not been overwritten. Repeat checks after new edits
   only where they affect prior evidence.

## Completion and structured handoff

Required checks must pass or limitations remain explicit. An unrun critical check
means acceptance is still pending, not a fabricated PASS. Use this handoff shape:

- Result: requested objective and actual implemented behavior/scope.
- Changes: task-owned files, API/schema/security effects (or none).
- Verification: commands/checks, working directories, actual results and layer covered.
- Limits: skips, historical-only evidence, residual risks and blocking decisions.
- Git: branch/HEAD, preexisting vs task-owned modifications/untracked files;
  commit/push/PR/merge/deploy actions actually performed (normally none).

For instruction changes simulate UI feature, billing API bug, DB migration, CI/script
change and cross-layer PR review: identify loaded rules/roles/workflow, checks and
permission boundary. These are mental consistency checks, not execution of those
example tasks.
