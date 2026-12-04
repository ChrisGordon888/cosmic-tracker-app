# Security remediation V2 — Apollo migration — 2026-12-04

## Result and baseline

Branch `feat/listening-activation-v1`, HEAD `3292381`. V1 was uncommitted and preserved. No commits, provider changes, environment changes, database connections, catalog writes or deployment. Existing `.vscode/` remains untouched. This report supersedes V1's remaining Apollo assessment, not its historical evidence.

Production audits: backend **7 (5 high, 2 moderate) → 1 high**; frontend remains **0**. This is a tested improvement, NOT a zero-advisory certification or launch approval. Remaining high finding needs upstream resolution or separately reviewed remediation; no unsupported override was introduced.

## Supported migration and exact dependency chains

Removed `apollo-server-express@3.13.0` → `apollo-server-core@3.13.0` with:
- `@graphql-tools/mock@8.7.20`, schema8.5.1/9.0.19, merge8.3.1/8.4.2, utils8.9.0/9.2.1. Utils <=12.0.0: GHSA-7mx3-vvmw-hjmv, mergeDeep prototype pollution, high; four dependent packages inherited this finding.
- Core <=3.13.0: GHSA-9q82-xgwf-vj6h, browser XS-Search prevention bypass, high.
- `uuid@9.0.1` (<11.1.1): GHSA-w5hq-g745-h8pq, supplied-buffer bounds, moderate. Express adapter inherited a moderate finding.

Installed:
- `@apollo/server@5.5.4`
- `@as-integrations/express4@1.1.2`
- Apollo → `@graphql-tools/schema@10.1.1` → merge9.2.4 → utils12.0.1 (also Apollo's direct dependency).
- Express4.22.3, GraphQL16.11.0, Mongoose8.24.12/MongoDB driver6.20.0 and V1 Blob2.9.0 retained.
- Apollo3, GraphQL Tools mock and UUID removed from the backend lockfile.

Official integration supports Express4; Apollo5 requires Node20+ and GraphQL16.11+. Backend manifest/lock now declare Node>=20; no provider runtime was changed. Tested on Node24.22.1. Deployment must verify a supported Node LTS, preferably the tested version, rather than assume runtime parity.

References:
- https://www.apollographql.com/docs/apollo-server/migration
- https://www.apollographql.com/docs/apollo-server/api/express-middleware
- https://github.com/apollographql/apollo-server/releases/tag/%40apollo%2Fserver%405.5.4

## Remaining advisory — explicit upstream constraint

GHSA-c4qx-w738-7hr3, high: `@graphql-tools/utils >=10.10.1 <=12.0.1`, prototype pollution in `mergeIncrementalResult` through non-primitive incremental response path segments. Fixed12.0.2.

Apollo5.5.4 explicitly declares utils `^10.9.1 || ^11.0.0 || >=12.0.0 <12.0.2`; its merge/schema caps are `<9.2.5`/`<10.1.2`. A fresh compatible npm audit fix does not resolve this constraint. Apollo5.5.3 has the same caps. No downgrade or cap-bypassing override was applied. Do not mistake npm's generic “fix available” message for a successful fix.

Source: https://github.com/advisories/GHSA-c4qx-w738-7hr3

Exposure assessment: no COSMIC federation gateway, upstream incremental-result merging, subscriptions, @defer/@stream configuration or direct mergeIncrementalResult use was found. No references were found in installed Apollo server, schema or merge code either. That reduces the demonstrated attack surface; it is not proof that every transitive path is unreachable. The installed affected package remains auditable and must not be suppressed. Next smallest dependency action: adopt a supported Apollo release that admits patched utils, or separately review/test a vendor-supported patch once available. Do not claim zero high findings meanwhile.

Audit artifacts: `/private/tmp/security-v2-before.json`, `security-v2-after.json`, `security-v2-front-audit.json`; dependency tree `/private/tmp/security-v2-back-tree.txt`. Full dev-dependency audit is not represented by production-only counts.

## API and authentication compatibility

- `/graphql` remains the endpoint. Same schema DocumentNode (now parsed with existing GraphQL dependency rather than Apollo3's gql export), resolvers, Mongo models, owner checks and return fields.
- Extracted server creation/mounting into `backend/lib/graphqlServer.js` so HTTP tests exercise production middleware configuration.
- Explicit `express.json` at `/graphql`, after existing Services/Commerce/Listening routes. Raw Stripe parsing remains untouched. CORS uses the existing app origin allowlist once; Apollo3's implicit adapter middleware is gone.
- Context moves from Apollo constructor to Express middleware. `graphqlContext.js` preserves database-derived roles/grants, identity lookup and existing first-login defaults; tests inject fake User methods. Production first-login provisioning is existing behavior, not a migration. No real provisioning was invoked.
- JWT accepts the frontend's HS256 contract explicitly; missing/invalid email is rejected before lookup. Forged role/grant claims do not set permissions. Context failures return anonymous without logging token/database details. Existing resolver errors remain meaningful; stacktraces are excluded from GraphQL responses.
- CSRF prevention explicitly enabled. JSON POST works unchanged. A bare GET without content-type/preflight header is now rejected; legitimate GET clients must send Apollo-Require-Preflight or a supported non-simple content type. Browser preflight follows the origin allowlist. CORS is not authentication.
- Invalid variable coercion returns HTTP400 under Apollo5. Valid query/mutation response envelopes remain data/errors. Internal executeOperation tests now use body.singleResult and explicit contextValue; the test helper only unwraps the supported result shape.
- No subscriptions or custom plugin configuration existed to migrate. No new telemetry service, gateway or player introduced.

V1 controls retained: 256KiB JSON payload, 15,000 parse tokens, depth20, 1,000 expanded fields, bounded cache, no batched HTTP operations. Malformed/oversized bodies return sanitized errors. Static shipped gql documents fit. These are not full resolver-cost limits, pagination enforcement, distributed rate limiting or request-timeout protection. Those operational controls remain separate launch work.

## Verification

- Backend: **227 passed, 1 skipped, 0 failed** from `backend/` with `LISTENING_DISPOSABLE_TEST` and `LISTENING_TEST_MONGODB_URI` explicitly removed. The skipped test is opt-in real Mongo integration. Includes models/aggregation fixtures, creator isolation, editorial/public projection, commerce signatures/replay, Atlas-related catalog and publishing tests.
- New Apollo tests exercise actual HTTP middleware + actual application schema/resolvers with mocked models: anonymous/protected queries, expired/invalid/HS512 JWT rejection, missing identity, forged role/grant claims, current suspended status, A/B-owned catalogs, mocked first-login defaults, DB failure fail-closed, CORS allow/deny, CSRF GET behavior, coercion400, safe malformed JSON and raw webhook routing.
- V1 structural controls retained and verified, including payload413, batch400, token/depth/alias/fragment bounds and static frontend query compatibility.
- Frontend: **62 passed**, covering session token renewal, upload SDK/signatures/permissions, Atlas interaction/focus fixtures, shared playback, navigation and listening privacy.
- TypeScript passed (`--noEmit --incremental false`). Changed upload route lint passed. Backend changed JS/test files passed ESLint no-undef/no-unreachable/no-dupe-keys/no-unused-vars with Node globals, plus syntax checks. No backend project lint config existed; this is a targeted rule check, not a claim of repository-wide lint coverage.
- Isolated Next15.5.29 production build **passed**: `/private/tmp/security-v2-build.log`. Existing image/hook/unused-variable warnings remain. Network access allowed Google Fonts; `.env*` and running `.next` excluded.
- Manifest/lock consistency, installed dependency tree and diff checks passed.

Initial whole-backend run from repo root had five ENOENT fixture-path failures; rerunning from the required backend directory passed all 227 tests. Initial schema-string migration broke three DocumentNode assumptions; retaining the original AST export corrected them. No failing regression remains hidden.

No real OAuth, browser/device acceptance, actual upload/callback, Mongo connectivity/index/transaction test, provider webhook or deployment acceptance performed. Do not equate fixture isolation or a build with authenticated production acceptance.

## File inventory and checkpoint plan

V2 changes to existing files: backend/index.js; backend/package.json; backend/package-lock.json; backend/schemas/index.js; backend/tests/blockerAssist.test.js; catalogProjectIntegrity.test.js; leaderboardPrivacy.test.js; opportunities.test.js. V1's new graphqlRequestLimits.test.js updated for Apollo5 without dropping assertions.

New V2 files: backend/lib/graphqlContext.js; backend/lib/graphqlServer.js; backend/tests/apolloMigration.test.js; backend/tests/helpers/executeGraphQL.js; docs/security-remediation-v2.md.

Preserved V1: frontend manifests/lock, upload route/test; backend GraphQL budget module; V1 documentation; all dependency patches. Backend entry/manifests overlap V1 and V2; checkpoint them as an integrated backend security change rather than staging a nonfunctional intermediate state. No unrelated product files changed.

Proposed only, after authorization and staged review:
```sh
git add -- frontend/package.json frontend/package-lock.json frontend/src/app/api/upload/route.ts frontend/tests/creatorUpload.test.cjs
git diff --cached --check
git diff --cached
git commit -m "Patch frontend security dependencies and preserve upload callbacks"
git add -- backend/package.json backend/package-lock.json backend/index.js backend/schemas/index.js backend/lib/graphqlContext.js backend/lib/graphqlServer.js backend/lib/graphqlRequestLimits.js backend/tests/apolloMigration.test.js backend/tests/graphqlRequestLimits.test.js backend/tests/helpers/executeGraphQL.js backend/tests/blockerAssist.test.js backend/tests/catalogProjectIntegrity.test.js backend/tests/leaderboardPrivacy.test.js backend/tests/opportunities.test.js docs/security-remediation-v1.md docs/security-remediation-v2.md
git diff --cached --check
git diff --cached
git commit -m "Migrate Apollo and verify backend security boundaries"
```
Do not use git add .; preserve local .vscode. No commands above were executed.

## Remaining controlled-launch gates

1. Resolve/explicitly review the remaining high upstream dependency constraint; no blanket security clearance.
2. Confirm production Node LTS, frontend/backend compatibility, CORS/OAuth/media settings and listening flags; no configuration inspection/activation claimed here.
3. Authorized isolated staging OAuth/renewal, two-creator upload/private-data boundary and actual anonymous playback/Atlas acceptance.
4. API abuse budgets/rate controls, monitoring, backup/restore and rollback verification.
5. Confidential media remains a separate blocker for any private-storage promise: catalog restrictions cannot revoke public Blob URLs. No media migration performed. Live commerce and protected digital delivery retain their separate activation gates.
