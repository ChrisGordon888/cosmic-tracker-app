# Security remediation V1 — 2026-12-04

Baseline: `3292381`, branch `feat/listening-activation-v1`. No commits, database operations, provider transactions, deployment or configuration changes. Existing `.vscode/` is untouched. This supersedes dependency counts in the historical launch-readiness audit.

## Dependency changes

| Package | Before | Resolved after |
|---|---|---|
| frontend: next | 15.5.18 | 15.5.29 |
| frontend: next-auth | 4.24.11 | 4.24.15 |
| frontend: react | 19.1.0 | 19.1.10 |
| frontend: react-dom | 19.1.0 | 19.1.10 |
| frontend: eslint-config-next | 15.3.4 | 15.5.29 |
| frontend: @vercel/blob | 1.1.1 | 2.9.0 |
| frontend: undici | 5.29.0 | 6.29.2 |
| frontend: jws | 3.2.2 | 3.2.3 |
| frontend: sharp | 0.34.5 | 0.35.6 |
| frontend: postcss | 8.5.6 | 8.5.34 |
| backend: express | 4.18.2 | 4.22.3 |
| backend: mongoose | 8.16.0 | 8.24.12 |
| backend: mongodb | 6.17.0 | 6.20.0 |
| backend: @vercel/blob | 1.1.1 | 2.9.0 |
| backend: undici | 5.29.0 | 6.29.2 |
| backend: jws | 3.2.2 | 3.2.3 |
| backend: proxy-addr | 2.0.7 | 2.0.8 |
| backend: sha.js | 2.4.11 | 2.4.12 |
| backend: body-parser | 1.20.3 | 1.20.9 |

Next stays on 15; Auth on 4; Express on 4; Mongoose on 8. React/DOM remain 19.1. Blob 2 is the bounded major upgrade needed to remove the old Undici tree. It requires Node >=20 (tested Node24.22.1); deployed runtime compatibility remains a release gate. No storage access or asset migration occurred. Server supplies the Blob completion URL using NEXTAUTH_URL or the request URL; old client callback fields remain checked and new SDK requests without that field work. Existing signed callback, role, size, MIME/path and ownership tests pass. Local callbacks still require a publicly reachable approved origin for provider delivery.

Overrides: Next PostCSS 8.5.34 replaces pinned 8.4.31 within major8; Blob OIDC helper cli-config Zod4.6.7 replaces pinned4.1.11 within major4. Verify/remove overrides when upstream adopts patches. SDK change reviewed against https://github.com/vercel/storage/blob/main/packages/blob/CHANGELOG.md (2.0 callback change). Next patch evidence: https://github.com/vercel/next.js/releases/tag/v15.5.29 .

## Production audits

| Tree | Before | After |
|---|---|---|
| Frontend | 12: 2 critical, 8 high, 2 moderate | 0 |
| Backend | 22: 3 critical, 11 high, 5 moderate, 3 low | 7: 5 high, 2 moderate |

Counts are dependency-tree findings, not confirmed exploit paths. Full development dependency audit is not zero; lint/build tool advisories remain outside these production-only counts. Raw reports: `/private/tmp/security-{front,back}-{before,after}.json`.

### Remaining backend advisories

- GraphQL Tools mergeDeep prototype pollution GHSA-7mx3-vvmw-hjmv (utils <=12), propagated through merge/schema/mock. Application schema/resolvers are trusted code; no user-supplied schema construction is intended, but this is not proof of non-reachability.
- Apollo core GHSA-9q82-xgwf-vj6h: browser XS-Search protection bypass. Explicit Bearer authentication reduces cookie-based exposure but does not certify public query protection.
- UUID GHSA-w5hq-g745-h8pq: buffer bounds in v3/v5/v6 with supplied buffer; Apollo transitive usage remains.
- These produce seven package entries: utils, merge, schema, mock, core, express adapter, uuid. npm reports no compatible fix for the Apollo3 tree. Do not force GraphQL Tools13/UUID11 beneath old Apollo or suppress findings. Next bounded security checkpoint: supported Apollo migration retaining Express4/context/raw Stripe routing, with HTTP/auth/error/cache/CSRF tests. This remains a launch security gate.

## API protection

GraphQL only: 256KiB JSON body; 15,000 parser tokens; depth20; 1,000 expanded field selections per operation; batching explicitly disabled. Aliases/repeated fragments count; cyclic fragments fail. Existing static gql documents fit. Services raw webhook routes are untouched. This is a structural budget, not list-cardinality cost accounting, query timeout, per-user throttling or edge DDoS protection. Next operations milestone: validated proxy identity, distributed rate limiting, resolver-specific pagination/cost bounds, monitoring and load testing. Do not trust arbitrary forwarded IP headers.

## Compatibility evidence

- 62 frontend tests passed: real NextAuth token encode/decode/renewal and Blob SDK signing with fictional secrets; upload roles and restrictions; Atlas focus/interaction fixtures; shared player; navigation; consent/dashboard. No live OAuth/browser/device/upload acceptance.
- 81 backend fixture tests passed: public/private owner projection, listening attempts/reports/routes, publishing lifecycle, service signatures/replay/reconciliation, commerce. No Mongo connection or real payment API.
- 6 new security tests passed: depth/aliases/fragments/cycles, parser budget, real application schema/resolver initialization, localhost HTTP payload/batch rejection, shipped static frontend query compatibility. Schema startup is verified; Mongo connectivity/indexes are not.
- TypeScript noEmit/incremental false passed. Changed TS route lint passed. Backend syntax and diff checks passed.
- Final isolated production build PASSED with Next15.5.29 and final patched dependency tree; log `/private/tmp/security-build-final.log`. Existing repository warnings include image optimization, hook dependencies and unused variables. Running application .next output and env files were excluded. Google Fonts network access was authorized; no build blocker remains in this environment.

## Confidential media and acceptance gates

Private catalog metadata does not revoke existing public Blob URLs. No confidentiality guarantee can be made for those recordings. Proposed protected path: separate private storage objects; owner/grant-authorized delivery; short-lived signed URLs or streaming proxy with range support, cache controls, revocation, retention and upload validation. Existing public objects require a separately authorized migration/revocation plan. Do not migrate or change URL access automatically. Public playback remains as before.

Before rollout: Apollo remaining advisories; production Node/runtime and flag verification; authenticated OAuth renewal and two-creator isolation; actual disposable upload/callback; mobile/desktop Atlas/audio acceptance; isolated Mongo integration; hosted sandbox webhook; backups/monitoring/rollback. Keep listening production collection/report flags off unless separately approved.

## Exact intended file inventory

- frontend/package.json and package-lock.json
- backend/package.json and package-lock.json
- frontend/src/app/api/upload/route.ts
- frontend/tests/creatorUpload.test.cjs
- backend/index.js
- backend/lib/graphqlRequestLimits.js (new)
- backend/tests/graphqlRequestLimits.test.js (new)
- docs/security-remediation-v1.md (new)

## Proposed checkpoints — NOT executed

After authorization, inspect each staged diff before committing; do not stage .vscode.
```sh
git add -- frontend/package.json frontend/package-lock.json backend/package.json backend/package-lock.json frontend/src/app/api/upload/route.ts frontend/tests/creatorUpload.test.cjs
git diff --cached --check
git diff --cached
git commit -m "Patch runtime dependencies and preserve Blob upload callbacks"
git add -- backend/index.js backend/lib/graphqlRequestLimits.js backend/tests/graphqlRequestLimits.test.js docs/security-remediation-v1.md
git diff --cached --check
git diff --cached
git commit -m "Bound GraphQL requests and document security baseline"
```

## Before-audit advisory inventory

Direct and transitive findings below are registry evidence; patched-tree counts above are authoritative.

### front

- `@fastify/busboy` (transitive, high, affected `<=3.2.1`): GHSA-x8mw-p69m-v3mx, GHSA-gxm5-99cw-xjw9.
- `@vercel/blob` (direct, moderate, affected `0.0.3 - 2.0.0`): inherited dependency finding.
- `jws` (transitive, high, affected `<3.2.3`): GHSA-869p-cjfg-cm3x.
- `nanoid` (transitive, high, affected `<=3.3.17`): GHSA-28wg-ghj8-5hjv, GHSA-2v37-7h3g-55p8, GHSA-xwg4-73v4-xw9w.
- `next` (direct, critical, affected `<=16.3.0-preview.10`): GHSA-m99w-x7hq-7vfj, GHSA-89xv-2m56-2m9x, GHSA-68g3-v927-f742, GHSA-4633-3j49-mh5q, GHSA-4c39-4ccg-62r3, GHSA-p9j2-gv94-2wf4, GHSA-q8wf-6r8g-63ch, GHSA-955p-x3mx-jcvp, GHSA-p293-qw3h-jr36, GHSA-2xp9-vwfh-vxw4, GHSA-4jqv-mc3x-m676, GHSA-mcj8-r9mp-w47p, GHSA-2464-fhr4-w9xw, GHSA-p3m5-59mp-jv5r, GHSA-7qx7-33qx-rqx2, GHSA-f3mh-rxg3-f5g2, GHSA-pc58-hwjq-p385.
- `next-auth` (direct, critical, affected `<=4.24.14`): GHSA-5jpx-9hw9-2fx4, GHSA-7rqj-j65f-68wh, GHSA-xmf8-cvqr-rfgj, GHSA-x445-f3h2-j279.
- `postcss` (transitive, high, affected `<=8.5.22`): GHSA-qx2v-qp2m-jg93, GHSA-6g55-p6wh-862q, GHSA-fxqj-rqcc-2cmp, GHSA-r28c-9q8g-f849.
- `preact` (transitive, high, affected `10.26.5 - 10.26.9`): GHSA-36hm-qxxp-pg3m.
- `sharp` (transitive, high, affected `<=0.35.5-rc.1`): GHSA-f88m-g3jw-g9cj, GHSA-rgj7-g3m4-5g8c, GHSA-wq5f-xc86-pv6w.
- `source-map-js` (transitive, high, affected `1.0.0 - 1.2.1`): GHSA-68fv-2mgg-jv7q.
- `undici` (transitive, high, affected `<=6.29.0`): GHSA-g9mf-h72j-4rw9, GHSA-2mjp-6q6p-2qxm, GHSA-vrm6-8vpv-qv8q, GHSA-v9p9-hfj2-hcw8, GHSA-4992-7rv2-5pvq, GHSA-p88m-4jfj-68fv, GHSA-g8m3-5g58-fq7m, GHSA-8xcm-r25x-g524, GHSA-m8rv-5g2x-5cg5, GHSA-v3r7-h72x-cjcm, GHSA-35p6-xmwp-9g52, GHSA-r53p-7pc4-xj5r, GHSA-2m5v-pch6-74hx, GHSA-qrxm-fqhp-jwvm, GHSA-9fm3-97px-rjf6, GHSA-vxpw-j846-p89q.
- `uuid` (transitive, moderate, affected `<11.1.1`): GHSA-w5hq-g745-h8pq.

### back

- `@fastify/busboy` (transitive, high, affected `<=3.2.1`): GHSA-x8mw-p69m-v3mx, GHSA-gxm5-99cw-xjw9.
- `@graphql-tools/merge` (transitive, high, affected `<=9.2.3-alpha-20260811213401-1eff5799faeb287f78dcafd6415e2afe144cee07`): inherited dependency finding.
- `@graphql-tools/mock` (transitive, high, affected `<=9.1.13-alpha-20260811213401-1eff5799faeb287f78dcafd6415e2afe144cee07`): inherited dependency finding.
- `@graphql-tools/schema` (transitive, high, affected `<=10.1.0-alpha-20260811213401-1eff5799faeb287f78dcafd6415e2afe144cee07`): inherited dependency finding.
- `@graphql-tools/utils` (transitive, high, affected `<=12.0.0`): GHSA-7mx3-vvmw-hjmv.
- `@protobufjs/utf8` (transitive, moderate, affected `<=1.1.0`): GHSA-q6x5-8v7m-xcrf.
- `@vercel/blob` (direct, moderate, affected `0.0.3 - 2.0.0`): inherited dependency finding.
- `apollo-server-core` (transitive, high, affected `*`): GHSA-9q82-xgwf-vj6h.
- `apollo-server-express` (direct, moderate, affected `*`): inherited dependency finding.
- `body-parser` (transitive, high, affected `<=1.20.8 || 2.0.0-beta.1 - 2.0.2`): GHSA-qwcr-r2fm-qrc7, GHSA-v422-hmwv-36x6, GHSA-27r3-jxmh-p828.
- `cookie` (transitive, low, affected `<0.7.0`): GHSA-pxg6-pf52-xh8x.
- `express` (direct, high, affected `<=4.22.2 || 5.0.0-alpha.1 - 5.0.1`): GHSA-qw6h-vgh9-j6wx, GHSA-rv95-896h-c2vc.
- `jws` (transitive, high, affected `<3.2.3`): GHSA-869p-cjfg-cm3x.
- `mongoose` (direct, critical, affected `8.0.0 - 8.24.9`): GHSA-wpg9-53fq-2r8h, GHSA-664h-wqgq-64gw, GHSA-gg4r-jv3p-qx3c, GHSA-pcrw-h46h-c93h, GHSA-wr5m-5jph-8m96, GHSA-8332-j7wj-wjw4, GHSA-6972-9mcm-vhwj, GHSA-25v4-hrwm-qj9f, GHSA-xfcm-rmv3-crmq.
- `path-to-regexp` (transitive, high, affected `<=0.1.12`): GHSA-9wv6-86v2-598j, GHSA-rhx6-c78j-4q9w, GHSA-37ch-88jc-xwx2.
- `proxy-addr` (transitive, critical, affected `1.1.0 - 2.0.7`): GHSA-jqcg-44mw-7w3h.
- `qs` (transitive, moderate, affected `<=6.16.0`): GHSA-w7fw-mjwx-w883, GHSA-6rw7-vpxm-498p, GHSA-q8mj-m7cp-5q26, GHSA-4mjr-xmp4-gh2g, GHSA-6pq8-jhm2-2vcw.
- `send` (transitive, low, affected `<0.19.0`): GHSA-m6fv-jmcg-4jfg.
- `serve-static` (transitive, low, affected `<=1.16.0`): GHSA-cm22-4g7w-348p.
- `sha.js` (transitive, critical, affected `<=2.4.11`): GHSA-95m3-7q98-8xr5.
- `undici` (transitive, high, affected `<=6.29.0`): GHSA-g9mf-h72j-4rw9, GHSA-2mjp-6q6p-2qxm, GHSA-vrm6-8vpv-qv8q, GHSA-v9p9-hfj2-hcw8, GHSA-4992-7rv2-5pvq, GHSA-p88m-4jfj-68fv, GHSA-g8m3-5g58-fq7m, GHSA-8xcm-r25x-g524, GHSA-m8rv-5g2x-5cg5, GHSA-v3r7-h72x-cjcm, GHSA-35p6-xmwp-9g52, GHSA-r53p-7pc4-xj5r, GHSA-2m5v-pch6-74hx, GHSA-qrxm-fqhp-jwvm, GHSA-9fm3-97px-rjf6, GHSA-vxpw-j846-p89q.
- `uuid` (transitive, moderate, affected `<11.1.1`): GHSA-w5hq-g745-h8pq.
