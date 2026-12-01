# Frontend responsibility

Load mandatory root rules, [coding](../rules/coding.md), [testing](../rules/testing.md)
and the workflow for the requested action. Load [API contracts](../rules/api-contracts.md)
for transport/DTO/auth-session work, [billing](../rules/billing.md) for fee, period or
receivable screens, and [database](../rules/database.md) only if the task explicitly
crosses into persistence or fixtures.

Own React pages/components, UI state/navigation, the auth-session lifecycle, API
adapters and response validation, explicit mock/API modes, user-facing errors,
accessibility and relevant tests. Inspect `App.jsx`, affected pages and current clients
before changes. Keep tokens in the existing owner; preserve 401 vs 403, cancellation,
stale-response and double-submit protection. Cover loading, empty, not-found, conflict
and error states as relevant, in both themes and on narrow screens.

Do not independently change backend contracts, role policy or DB design. Identify
cross-layer impacts and load the other role only when that work is authorized. Do not
add forms for undecided stories or present mocks as authenticated APIs. Node checks
prove logic and a build proves bundling; browser or API claims require that execution.
Handoff lists actual modes and skipped layers.
