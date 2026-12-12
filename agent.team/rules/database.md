# Database rules (conditional: SQL/JPA/fixture operations or review)

Inspect the scripts in `database/`, relevant entities and billing SQL, datasource/test
configuration and the data designs of
[Sprint 1](../../docs/sprint-1/data-design.md) and
[Sprint 2](../../docs/sprint-2/data-design.md) before changes.

## Scripts and order

| File | Kind | Notes |
| --- | --- | --- |
| `01_schema.sql` | base schema | Creates and selects `an_cu_sprint1`; MySQL 8.0.16+ |
| `02_seed_demo.sql` | seed | Fresh demo DB only, once; selects `an_cu_sprint1`; no accounts |
| `03_queries.sql` | reference | Not a migration |
| `04_seed_demo_extended.sql` | optional seed | After 02, once; presentation data |
| `05_sprint2_receivables.sql` | migration | Billing tables, after 01; selected database |
| `06_seed_sprint2_demo.sql` | demo seed | After 02 and 05; selected database |
| `07_account_active.sql` | migration | Once; adds account status columns and deactivates the two legacy demo accounts |
| `08_sprint3_payments.sql` | migration | After 05 and 07; adds payment history and preserves issued snapshots |
| `09_seed_sprint3_demo.sql` | optional seed | Synthetic A101 receivable for an isolated Sprint 3 demo; after 02, 06 and account provisioning |
| `10_ht3_completion.sql` | migration | After 08 on MySQL 8.4; re-runnable DDL for payment methods, voids, resident heads, close metadata and rounded snapshots |
| `11_seed_ht3_20_apartments.sql` | optional seed | After 02 and 10; only on an isolated demo DB; includes apartment codes from optional seed 04 |

A new environment needs 01, 05, 07, 08 and 10. Apply missing migrations in order on
an existing database. Accounts are provisioned separately. Rows in
`roles` are inserted only by seed 02, and `app_users.role_code` references them: an
environment that skips demo seeds must insert both roles before creating accounts.

## Invariants

- SQL defines PK/FK/UNIQUE/CHECK/collation rules. JPA mappings use scalar IDs and do
  not mirror every constraint.
- Foreign keys restrict deletes. Apartment deletion maps
  `fk_billing_targets_apartment` to a specific error: renaming it changes behavior.
- `receivables` is unique per period, fee and apartment and stores a calculation
  snapshot. Do not update or delete issued rows; see [billing](billing.md).
- `payment_voids` has one append-only record per payment, with reason, actor and UTC
  time. App users get `SELECT` and `INSERT` on that table.
- A resident can keep the historical head flag after moving out. Only an active head
  occupies the unique slot per apartment.
- A101 / 70 m² / two residents is a fixture, not a rule for user data.

## Schema changes

- No migration runner exists. Add the next numbered script; do not rewrite an applied
  one to change existing environments. State preconditions, run-once behavior, data
  preservation and recovery (MySQL DDL auto-commits).
- Update every consumer: `scripts/smoke-image.sh`, `scripts/start-local.ps1`,
  `README.md`, `docs/CI_CD.md`, data design, entities/SQL and H2 test setup.
- A new write path needs a matching per-table grant in both scripts and the grant table
  in [Sprint 2 integration](../../docs/sprint-2/integration.md). Grant only what the
  code uses; `SELECT ... FOR UPDATE` also needs `UPDATE`, `DELETE` or `LOCK TABLES`.
- Runtime `ddl-auto` is `none`; tests use H2 create-drop. Never enable update or
  create-drop on a shared database.
- Test authorized changes on disposable MySQL 8. Adding a file does not authorize
  applying it anywhere.

## Operations

- `start-local.ps1` creates or upgrades `an_cu_local_demo`, seeds it, provisions
  accounts, a DB user and grants, then starts services. `run-backend.ps1 -PreparedDemo`
  may start a local MySQL. Neither is read-only.
- Never reset, drop, reseed or migrate shared data, or alter credentials/grants,
  without explicit permission for that target and operation.
