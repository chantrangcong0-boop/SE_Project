# API contracts (conditional: interface/auth changes or review)

Inspect current controllers, DTOs, `SecurityConfig` and frontend callers first, then
the [Sprint 1 API](../../docs/sprint-1/apartment-api.md),
[billing API](../../docs/sprint-2/receivables-api.md) and
[auth contract](../../docs/lich-su/sprint-1/api-dang-nhap-t6.md). This is a map of current behavior, not a
new contract.

## Current routes (all under `/api/v1`)

| Route | Roles | Notes |
| --- | --- | --- |
| `POST /auth/login` | public | Returns `accessToken`, `tokenType`, `expiresIn`, `user` (id/username/role) |
| `POST /auth/logout` | authenticated | 204; revokes the current token |
| `GET /apartments[?code=]`, `/apartments/{id}`, `/apartments/{id}/residents` | both | Plain arrays/objects, no envelope |
| `POST /apartments` | BQL | `code`, `areaM2`; 201 with `Location` |
| `PATCH` / `DELETE /apartments/{id}` | BQL | PATCH takes only `areaM2`; DELETE 204 |
| `GET /billing/fees`, `/billing/fees/{id}/rates`, `/billing/periods[/{id}]` | both | Period includes `scopeVersion` and fee targets |
| `POST` fees, rates, periods; `PATCH` fee, rate, `/billing/periods/{id}/scope` | BQL | Scope PATCH replaces all fees and targets |
| `POST /receivables/preview`, `/receivables/issue` | both | Preview is read-only; issue returns 201 |
| `GET /receivables?periodId=` | both | Empty array before issuance |
| `POST /auth/password` | both | Own password |
| `GET`, `POST /users`, `PATCH /users/{id}`, `POST /users/{id}/password` | BQL | Account administration |
| Resident, registration and vehicle writes | BQL | Both roles read via apartment endpoints |
| `POST /billing/periods/{id}/close` | BQL | Close a period |
| `GET`, `POST /billing/periods/{id}/fees/{feeId}/readings` | both | Utility readings |
| `GET /receivables/balances`, `/receivables/{id}/payments`, `/payments/{id}/receipt` | both | Balances, history, receipts |
| `POST /receivables/{id}/payments`, `/payments/{id}/void` | ACCOUNTANT | Record and void |
| `/donations/campaigns` and subroutes | both read | BQL opens/closes campaigns, ACCOUNTANT records donations |
| `GET /statistics/overview`, `/reports/periods/{id}`, `/reports/periods/{id}/export.csv` | both | Statistics, reports and CSV |

## Shared behavior

- Errors are `code`, `message` and optional `field`: 400 validation (including bad
  JSON or media type), 401, 403, 404, 405, 409 business conflict, 429 login limit,
  500 generic. Clients branch on `code`; keep existing codes stable.
- Permission is checked before the body is parsed or a record is looked up.
- Dates are `YYYY-MM-DD`, periods `YYYY-MM`, timestamps UTC ISO-8601.
- Money is integer VND. Keep `amountVndExact` and `totalVndExact` strings beside the
  numeric fields so JavaScript can display exact values.
- API search and quick search strip outer whitespace and match the whole code,
  ignoring case; a blank API code is 400. The list-page table filter matches partially
  and a blank filter shows all. Wording of the UI criterion is open (Q-08).
- `previewKey` is optional on issue for older clients; the UI must send the key it
  displayed. A mismatch is 409 `PREVIEW_CHANGED` with nothing written.

## Changing a contract

Preserve route/version, DTO types, status/error shape, validation and authorization
unless the task requires a coordinated change. Update together: controller/service,
security matcher, backend tests, frontend adapter or `billingDto.js`, mock adapter if
the read shape changes, smoke/browser tests and the contract docs. No OpenAPI file is
tracked in this repository. If callers, requirements and schema conflict, report the
evidence and obtain the blocking decision instead of designing it unilaterally.
