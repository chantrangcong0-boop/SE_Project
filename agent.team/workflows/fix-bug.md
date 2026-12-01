# Fix bug

## Purpose and inputs

Repair an evidenced defect without unrelated changes. Inputs: symptom/reproduction,
expected accepted behavior, affected version/environment, task permissions and
current worktree state. If expected behavior is undecided, report that decision gap.

## Load

Read [root](../../AGENTS.md), mandatory rules, relevant role(s) from
[task routing](../README.md) and their conditional rules. Use [verification](verify-changes.md).

## Steps

1. Reproduce safely or establish a concrete failing path from code/test evidence.
   Do not send probes to shared/production systems without appropriate permission.
2. Inspect the failing layer and callers; distinguish app defect, test defect,
   configuration/dependency problem, missing infrastructure and unknown cause.
3. Explain root cause and narrow fix. If evidence is insufficient, gather safe
   evidence/report uncertainty instead of applying a speculative workaround.
4. Make the minimal authorized fix. Preserve security/contract/data boundaries;
   do not disable checks or broaden role access to make the symptom disappear.
5. Add/adjust a regression check that fails for the bug where practical; explain
   if the defect can only be verified manually or infrastructure is unavailable.
6. Update only documentation affected by changed behavior.

## Verify and complete

Verify the original failure and relevant regressions per verify-changes. Report
which environment reproduced and which executed check now passes. If reproduction
or essential verification is unavailable, disclose it; do not assert the bug is
proven fixed merely because code changed.

## Handoff

Use verify-changes handoff, including symptom, root cause, fix, regression evidence,
remaining uncertainty and Git state. Fixing a bug does not authorize commit/push/merge.
