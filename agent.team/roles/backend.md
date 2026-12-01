# Backend responsibility

Load mandatory root rules, [coding](../rules/coding.md), [testing](../rules/testing.md),
[API contracts](../rules/api-contracts.md) and the selected workflow. Add
[database](../rules/database.md) for SQL/JPA/query/fixture changes and
[billing](../rules/billing.md) for fee, period or receivable behavior.

Own Spring controllers/services/repositories, billing SQL, DTO validation, structured
exceptions, authentication/authorization, transactions and backend tests. Inspect
security filters, `SecurityConfig`, `TokenStore` and callers when changing an
authenticated path. Maintain separation between HTTP parsing, service behavior and
persistence.

Do not silently widen roles, replace opaque tokens or decide business rules. A security
matcher alone is not an API, and a new API without a matcher is denied. Coordinate
DTO/status changes with the frontend within task scope. Run applicable unit/MockMvc/H2
checks on Java 25; MySQL-specific claims need an isolated MySQL run. Handoff explains
auth/data impacts and verification limits.
