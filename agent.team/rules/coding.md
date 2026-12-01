# Coding rules (conditional: implementation or code review)

- Inspect neighboring modules and tests first. Make the smallest coherent change;
  preserve public behavior unless the task explicitly changes it. No unrelated
  refactors, and match local formatting instead of reformatting whole files.
- Reuse declared dependencies. A new one must be necessary, justified in the handoff
  and authorized; keep manifest and lockfile aligned.
- User-facing messages are Vietnamese. Preserve structured errors and never swallow a
  failure as success.

## Frontend

- JavaScript ES modules and function components/hooks in the existing
  `pages`/`components`/`api`/`auth`/`data`/`mocks` layout; single quotes, no
  semicolons. No TypeScript, router or state library for a small task.
- Navigation uses query parameters (`view`, `apartmentId`, `periodId`, `feeTypeId`)
  with the history API in `App.jsx`.
- `api/auth.js` owns the token; `auth/authSession.js` owns the session lifecycle.
  Apartment data goes through the data-source adapters, billing through
  `api/billingApi.js`. Pages present state.
- Validate responses at the client boundary (`apartmentApiAdapter.js`,
  `billingDto.js`); a malformed response is an `INVALID_RESPONSE` error.
- Preserve abort signals, stale-response guards, the single in-flight write guard and
  explicit API/mock separation.
- Preserve keyboard focus movement, labels, roles and narrow-screen layout. The
  browser scenario selects by accessible names and visible text, so update
  `tests/api/sprint2-browser.mjs` when they change.

## Backend

- Controllers parse HTTP/DTO input; services own rules and transactions. Reuse
  constructor injection, record DTOs, `ApiException`/`ErrorResponse` and the central
  handler.
- `apartment` and `auth` use JPA repositories; `billing` uses `JdbcTemplate` with
  explicit SQL, nested records and package-private classes. Follow the package being
  changed instead of converting it.
- Keep entities and persistence details behind DTOs; never expose password hashes.
- Use `BigDecimal` for area and money and the injected `Clock` for time.
- Keep write checks transactional and translate expected constraint violations to the
  documented error code.
- PascalCase Java types and React components; descriptive JavaScript module names.

Load [testing](testing.md) for verification, [api-contracts](api-contracts.md) for
interface changes, [database](database.md) for persistence and [billing](billing.md)
for fee/period/receivable behavior.
