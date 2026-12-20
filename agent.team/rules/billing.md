# Billing invariants (conditional: fees, rates, periods, receivables)

Read [business rules](../../docs/sprint-2/business-rules.md),
[AC](../../docs/sprint-2/acceptance.md) and the
[Question Log](../../docs/sprint-2/question-log.md). [Decision Log](../../docs/sprint-3/decision-log.md)
records the final rules and the HT3 tasks that implement them.

## Configuration

- Fee method is `fixed`, `per_m2`, `per_unit`, `per_motor` or `per_car`. Fee code is normalized to upper case and cannot
  change; the method is locked once a rate exists.
- A rate is a positive whole VND amount (at most 12 digits) over a half-open
  `[effectiveFrom, effectiveTo)` range with no overlap. Overlap is enforced by the
  service under a fee-row lock, not by a database constraint.
- After use in issuance, price and start date are locked; a new end date must be after
  the latest issue date in `Asia/Ho_Chi_Minh`.
- A period is one calendar month, from its first day to before the first day of the
  next month, with explicit apartment targets per active fee. Scope can change only
  while `OPEN`, before any issuance, with the current `scopeVersion`.

## Calculation and issuance

- `fixed` uses the unit price. Area, consumption and vehicle fees multiply by
  the applicable quantity. `FeeCalculation` rounds HALF_UP to whole VND.
- The rate is the single one effective on the issue date in Vietnam time (Q-S2-02).
  None or several is a conflict.
- Preview writes nothing. Issuance is one transaction for the whole period and fee: any
  invalid target blocks all rows, and a repeat or concurrent request gets 409
  `ALREADY_ISSUED` (Q-S2-07).
- Issued rows snapshot method, area, rate, unit price, amount, UTC time and issuer,
  with initial status `UNPAID`. Derive balances from payments excluding voids. Later configuration changes must not alter them.

## When changing the code

- Preserve lock order: period, then fee type(s) in ID order, then period-fee. Writes
  and issuance depend on it for serialization.
- Keep the database safeguards (unique target, snapshot CHECK, foreign keys) even
  where the service also validates.
- Use `BigDecimal` in Java and `BigInt` over the exact-string fields in JavaScript;
  never do money arithmetic in floating point.
- If an input that affects amounts is added, include it in the preview key and extend
  the stale-preview test.
- Migration 08 adds payment history. Migration 10 adds a separate append-only void
  record per payment. Apply the decision log when wiring API behavior.
  See [Sprint 3 data design](../../docs/sprint-3/data-design.md).
- Concurrency and constraint claims need disposable MySQL, not H2 alone.
