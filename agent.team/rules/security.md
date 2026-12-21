# Security boundaries (mandatory)

## Sessions and login (current behavior)

- Opaque random Bearer tokens, not JWT. The backend keeps SHA-256 digests with
  user/account-version snapshots in memory: absolute TTL 1800 s by default, at most
  8 sessions per user (the oldest is dropped) and 10,000 in total.
- Each authenticated request rechecks the account. Deactivation, role or username
  change, or a new `session_changed_at` revokes the token.
- `POST /api/v1/auth/logout` revokes only the current token. The UI clears its session
  at once and warns when the server does not confirm revocation.
- Login is limited, in memory, to 30 attempts per minute per account at one remote
  address (`app.auth.login-max-per-minute`) and 120 per minute per remote address
  (`app.auth.login-max-per-minute-per-address`). No forwarded-header handling is
  configured, so clients behind one proxy share the address bucket. Do not trust forwarded headers without an
  explicit proxy trust design.
- BCrypt cost 12; passwords at most 72 UTF-8 bytes; unknown users still run a hash
  comparison and receive the same 401. Preserve this unless a task changes it.

## Access control

- The backend is the authority. UI labels and hidden controls never replace server
  checks. `SecurityConfig` denies unlisted routes: every new endpoint needs an
  explicit method/path matcher and tests for 401, 403 and the allowed role.
- Preserve the [role matrix](../../docs/sprint-3/business-rules.md#permission-matrix-final).
  BQL manages users, apartments, residents, registrations, vehicles, billing configuration,
  period closure and campaigns. ACCOUNTANT records and voids payments and records
  donations. Both roles can change their own password, record readings, preview,
  issue, read reports and export CSV. Check [routes](api-contracts.md) for details.
- `/api/test/**` exists only under the `test` profile. Never enable it elsewhere.
- Public surface is login, CORS preflight and the listed static files; do not extend
  it by wildcard.

## Input and error handling

- JSON is strict: unknown fields, duplicate keys, trailing tokens and scalar coercion
  are rejected. Do not relax this to accommodate a client.
- Keep error responses generic, `/api/` responses `no-store`, and the auth challenge.
  Unexpected errors log only the exception class: never log SQL, request bodies,
  headers, tokens or credentials.
- Use parameterized SQL. Concatenate only fixed fragments, never request values.

## Secrets and data

- Never copy passwords, live tokens, real password hashes, private env values or
  personal data into code, instructions, commits, evidence or messages.
- Demo accounts have no committed password. Provision them with distinct private
  values in `AN_CU_BQL_PASSWORD` / `AN_CU_ACCOUNTANT_PASSWORD` (12+ characters, at
  most 72 UTF-8 bytes). Never print them, pass them as CLI arguments or reuse old
  demo credentials found in history.
- `VITE_*` values are public. Keep tokens out of browser storage, URLs and query
  strings; only the theme preference is stored locally.
- The runtime DB account is least-privilege per table (see
  [database](database.md)); never run the application as DB admin.
- Inspect provisioning and smoke scripts and their target before running. Do not
  touch shared/production data without authorization for that operation.
- Do not disable authentication, CORS limits, validation or tests to make an
  environment work. Report missing infrastructure instead.

For interface behavior load [api-contracts](api-contracts.md). These documents do not
grant production access.
