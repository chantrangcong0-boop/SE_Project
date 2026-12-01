# Implement feature

## Purpose and inputs

Deliver the requested accepted behavior. Inputs: task scope, applicable US/AC or
engineering objective, current branch/HEAD/local changes, affected components,
constraints and explicit actions authorized by the user.

## Load

Read [root](../../AGENTS.md), its mandatory rules and [task routing](../README.md).
Select relevant role(s); load their conditional rules and [verification](verify-changes.md).

## Steps

1. Inspect requirements, Question Log, current code/contracts, SQL if relevant and
   existing tests. Identify current vs intended behavior and cross-layer effects.
2. Give a short implementation approach/files/checks proportional to the task.
   Do not implement an unresolved AC: report the blocking decision while continuing
   independent authorized work. An engineering task need not invent a business US.
3. Use a task branch under Git rules; preserve existing work. Make minimal coherent
   edits within scope; coordinate callers/contracts/fixtures only when required.
4. Add or adjust meaningful regression checks for changed behavior. Do not add
   dependencies or infrastructure unrelated to the requested feature.
5. Update relevant docs for the resulting behavior; preserve historical evidence.

## Verify and complete

Follow verify-changes for applicable layers. Completion requires scoped implementation,
accepted behavior covered by suitable checks where executable, consistent docs and
no hidden unresolved assumption. Skipped infrastructure checks must be disclosed;
if essential acceptance remains unverified, describe the implementation as awaiting
that verification rather than fully accepted.

## Handoff

Use the structured handoff in verify-changes: scope/result, files/contracts/data
impact, executed checks, skips/limitations, decisions and Git state. Do not publish,
commit or deploy unless explicitly requested.
