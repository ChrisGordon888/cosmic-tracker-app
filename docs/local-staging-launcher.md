# RC1 local staging launcher

Only `node scripts/staging.cjs check` was executed against local configuration. Neither service was started; no provider or database connection was made. Nine synthetic tests passed; backend/launcher syntax and diff checks passed. HEAD9951cb7 is preserved; changes are uncommitted.

## Inputs and missing configuration

Read explicitly, without shell sourcing or variable expansion:
- `backend/.env.staging.local`: existing `MONGODB_URI` targets exactly `cosmic-v6-staging`; `SERVICES_INTAKE_SECRET`, `SERVICES_OPERATOR_ID`, `SERVICES_PUBLIC_URL`, Stripe sandbox keys.
- `frontend/.env.staging.local`: existing `SERVICES_BACKEND_URL`, matching `SERVICES_INTAKE_SECRET`, `BLOB_READ_WRITE_TOKEN`, `RESEND_API_KEY`, `SERVICES_INQUIRY_FROM`, `SERVICES_INQUIRY_TO`.
- **Missing:** `frontend/.env.staging.auth.local` (already covered by Git ignore). Owner must independently provision approved staging `NEXTAUTH_SECRET` (32+ characters, distinct from development), `GOOGLE_ID`, `GOOGLE_SECRET`, `GITHUB_ID`, `GITHUB_SECRET`. No credential was generated/copied. Both services receive the same dedicated staging NEXTAUTH_SECRET. OAuth apps must authorize `http://localhost:3001/api/auth/callback/google` and `/github` respectively. Provider configuration has not been inspected or changed.

The auth file may contain only those five authentication keys. It is not a general environment override. Existing staging files were not modified. Their intake secrets match; the frontend staging Blob credential differs from development, but distinct credentials do not prove distinct storage/account ownership. Stripe API credential has a test prefix; webhook secret prefix alone cannot identify its mode. Real provider validation remains outstanding.

## Exact usage

From the repository, first check without starting anything:

```sh
cd ~/Desktop/CosmicApps/cosmic-tracker-app
node scripts/staging.cjs check
```

Currently this **fails closed** for the missing auth file. Do not launch until configuration passes and starting staging is authorized. If the check reports inherited application environment, use a clean process rather than exporting development values:

```sh
env -i HOME="$HOME" PATH="$PATH" "$(command -v node)" scripts/staging.cjs check
```

After the owner supplies approved missing configuration and check passes, run in two terminals (commands prepared, NOT executed):

```sh
# Terminal 1, repository root
env -i HOME="$HOME" PATH="$PATH" "$(command -v node)" scripts/staging.cjs backend
```

```sh
# Terminal 2, repository root
env -i HOME="$HOME" PATH="$PATH" "$(command -v node)" scripts/staging.cjs frontend
```

Use Node20+; tested validation on24.22.1. Stop with Ctrl-C. Do not use plain npm dev, NODE_ENV=staging, shell `source`, or a dotenv preload as substitutes: those do not guarantee isolation. Development commands remain unchanged.

## Effective configuration and isolation

Launcher supplies explicit constants (existing file values must match if present):

| Key | Value |
|---|---|
| Backend PORT / frontend PORT | 4001 / 3001 |
| FRONTEND_URL / NEXTAUTH_URL / SERVICES_PUBLIC_URL | http://localhost:3001 |
| NEXT_PUBLIC_GRAPHQL_URL | http://localhost:4001/graphql |
| SERVICES_BACKEND_URL | http://localhost:4001 |
| LISTENING_COLLECTION_ENABLED / LISTENING_REPORTS_ENABLED / NEXT_PUBLIC_LISTENING_ENABLED | false |
| SERVICES_PAYMENT_MODE / SERVICES_LIVE_ENABLED | disabled / false |

Configuration validation occurs before spawn and backend validates again before requiring models or connecting MongoDB. Wrong database, ports, routes, authentication, analytics/payment activation or live Stripe credentials fail. Startup strips inherited environment except basic OS PATH/HOME/TMPDIR. Application-variable inheritance and NODE_OPTIONS/NODE_PATH are rejected. Neither frontend credentials nor routing derive from development config.

Backend staging skips dotenv.config entirely. Development .env and .env.local are read **only to compare secret equality**, never merged into staging. Normal backend startup still uses its existing dotenv behavior.

Next automatically searches .env files, so frontend runs in a temporary source snapshot that excludes all .env*, .next*, node_modules and tsbuildinfo; shared source is copied and installed node_modules symlinked. No private Next flags are used. Its build output stays separate from development. Backend-only Mongo/Stripe/operator variables are removed from the frontend child. No secrets are written into the snapshot. Snapshot remains in OS temp storage for debugging; source changes require stopping and relaunching staging to refresh it. This is a local acceptance snapshot, not a new deployment environment or live source watcher.

Database name isolation is configuration validation, not a claim about DB user privileges: development and staging currently use different database names on the same hostname. Verify Atlas least-privilege credentials separately. Starting backend later connects to MongoDB and can invoke normal Mongoose startup behavior; only check/tests are connection-free.

## Tests and remaining gates

`node --test scripts/staging.test.cjs`: nine passed. Covers safe constants, wrong/missing DB, missing/short/development-reused/mismatched auth secret, inherited development/Node variables, wrong GraphQL/origins/ports, live credentials/analytics, missing OAuth/intake, backend pre-connection guard, and temporary frontend snapshot env/build exclusion. No network, actual audio or service runtime acceptance performed.

Remaining: owner-provided staging auth; provider OAuth callback validation; runtime startup after separate authorization; actual signed-out listener acceptance; existing security advisory decision. Backend Blob token is not present in its staging file: asset deletion requiring backend Blob access remains unavailable, and is not needed for listening-only acceptance. Do not copy production tokens to fill it. Resend and upload credentials remain capable of provider actions—payments/analytics being disabled does NOT disable inquiry emails or uploads. Do not submit inquiries/upload/delete assets during listening acceptance. Use a private browser window because localhost ports share cookie scope; dedicated secrets prevent trusting development sessions but do not separate browser cookie names.

## Anonymous listening mode — 2026-12-05

For RC1 signed-out listening, OAuth credentials are unnecessary. Public artist projection, Atlas, World navigation and shared playback do not require a NextAuth login. PlatformAccessProvider skips its private `me` query while signed out. Add **`--anonymous` explicitly to each command**:

```sh
# Validation only, safe now; currently refuses the missing auth file.
node scripts/staging.cjs check --anonymous
# Later, after owner configuration and startup authorization, two terminals:
env -i HOME="$HOME" PATH="$PATH" "$(command -v node)" scripts/staging.cjs backend --anonymous
env -i HOME="$HOME" PATH="$PATH" "$(command -v node)" scripts/staging.cjs frontend --anonymous
```

Minimum remaining owner-supplied authentication configuration: ignored file `frontend/.env.staging.auth.local` containing **only `NEXTAUTH_SECRET`**, a dedicated approved staging secret of at least32 characters, distinct from development. No value was generated or copied. Existing two staging files and matching SERVICES_INTAKE_SECRET remain required; all DB, URL, test-prefix, disabled-payments and disabled-analytics checks still apply. Existing service/Blob/Resend values are not replaced. In this mode Google/GitHub keys are optional and stripped before child startup, even when present.

NextAuth keeps its secret, signed JWT/session callbacks and validation, but receives an empty provider list. The server-only flag is accepted only with the local-staging marker, NODE_ENV=development, port3001 and exact staging auth/GraphQL URLs. It is not inferred from missing OAuth values and cannot serve as a production login bypass. There is no guest account, fake session or fabricated authority. Existing valid staging sessions are not revoked by disabling providers: use a fresh private window. No sign-in provider can create a new session in this mode; sign-in UI may still show existing buttons, which cannot complete OAuth. Authenticated mode without `--anonymous` still requires all four OAuth keys.

Protected GraphQL creator reads/writes, upload token issuance and commerce/operator routes retain their existing session/role checks. Anonymous public commerce discovery may remain visible; this does not authorize protected commerce actions. Public inquiry/email is still an existing unauthenticated flow—do not submit it during listening acceptance. This option is for testing anonymous playback, not for testing login, creator management or uploads.

Verification:11 launcher tests,6 frontend auth/upload/token tests,16 backend public-projection/catalog/privacy tests and1 additional actual-schema anonymous authorization test passed without database connections or starting services. Public projection fixture tests cover playable public records/private exclusions; authorization test rejects anonymous catalog reads and recording creation before database access. Live audio/browser acceptance is still outstanding. TypeScript and changed frontend lint are checked separately. No full build or OAuth/provider calls needed for this bounded change.
