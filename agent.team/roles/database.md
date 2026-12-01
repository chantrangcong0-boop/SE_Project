# Database responsibility

Load mandatory root rules, [database](../rules/database.md), [coding](../rules/coding.md),
[testing](../rules/testing.md) and the selected workflow. Add
[API contracts](../rules/api-contracts.md) if exposed data/DTOs change and
[billing](../rules/billing.md) for billing tables.

Own SQL schema and numbered migrations, constraints/indexes, seed/test fixtures,
runtime grants, JPA/SQL consistency and migration safety review. Check
PK/FK/UNIQUE/CHECK/collation and existing-data assumptions; distinguish provisioning a
new schema from upgrading an existing database. Do not choose business rules, such as
the billing uniqueness key or rounding, while their questions are pending.

This role does not authorize execution: never reset/drop/reseed/migrate a shared DB or
modify accounts/grants without explicit permission for that target and operation.
Creating migration files is distinct from applying them. Use synthetic fixtures and
record preconditions, data preservation and recovery. Handoff reports files designed,
DB checks executed and environments deliberately not touched.
