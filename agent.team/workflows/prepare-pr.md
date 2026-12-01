# Prepare PR handoff

## Purpose and inputs

Make the completed task reviewable. Inputs: task objective, current diff/branch/HEAD,
actual verification results, requirement references and known limitations. Preparing
this handoff does not authorize creating a PR, committing, pushing or merging.

## Load

Read [root](../../AGENTS.md), mandatory rules, role(s) for affected components and
[verification](verify-changes.md). Load API, database, billing or delivery rules for
corresponding changes.

## Steps

1. Inspect final diff and ownership; exclude unrelated/preexisting work from the
   proposed change. Never stage all files just to prepare a description.
2. Lead title/description with the concrete problem and resulting behavior, then
   summarize changed files and applicable requirements. Use a small before/after
   example when it helps a reviewer understand the change.
3. State API/DTO, schema/data, role/security and environment implications; say none
   if absent. Identify coordinated changes or unresolved acceptance decisions.
4. List actual test commands/results and skips. Historical audit evidence is not a
   fresh CI run. Link existing evidence without rewriting it. After an authorized PR
   exists, report the observed CI result for its head commit.
5. Give reviewer focus, remaining risks and next actions. Do not claim branch
   protection/review approval/check success not observed.

## Verify and complete

Use verify-changes, verify referenced files exist and ensure the description matches
the final implementation. Complete when a reviewer can assess scope/results/limits.
If publishing is later explicitly requested, recheck branch/status/auth and publish
only the authorized action; that request does not implicitly authorize merging.

## Handoff format

Title; problem/result; files/scope; API/schema/security implications; verification
(command/result/skip); limitations/reviewer focus; branch/HEAD and preexisting edits.
