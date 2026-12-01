# Review code

## Purpose and inputs

Provide findings for the requested diff/PR. Inputs: review target/base/head or local
diff, scope and requirements. Do not fetch/checkout/reset over local work merely to
review a remote PR; choose read-only inspection when practical.

## Load

Read [root](../../AGENTS.md), mandatory rules, [reviewer](../roles/reviewer.md) and
its conditional rules for the changed layers. Load affected technical role guidance
only when useful to assess the actual cross-layer scope.

## Steps

1. Establish changed paths and baseline. Separate unrelated/preexisting work.
2. Inspect accepted requirements/open questions, current contracts/schema and callers.
3. Trace concrete failure/security/compatibility paths; inspect tests and whether
   reported results were actually executed against the reviewed version.
4. Prioritize findings by impact (P0 blocker, P1 high, P2 medium, P3 low).
   Give path:line, trigger, impact and actionable next step. Label speculative ideas
   as suggestions, not defects; do not invent a finding to fill a severity category.
5. Stay read-only unless separately asked to fix. Do not refactor reviewed files.

## Verify and complete

Use safe inspections or existing relevant tests if authorized and infrastructure is
available. State precisely which paths/layers were not verified. No unit-test result
alone establishes browser/MySQL/E2E acceptance. Complete when findings or a clear
no-material-findings result and review limitations are ready.

## Handoff

Findings first (ID/severity/path/trigger/impact/action), then evidence/commands,
coverage limits, open decisions and unchanged/changed Git state. Review approval,
PR submission and fixes are separate actions, not automatic outcomes of this workflow.
