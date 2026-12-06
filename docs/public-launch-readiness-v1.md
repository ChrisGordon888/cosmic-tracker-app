# Public launch readiness V1 — 2026-12-04

Verdict: BLOCKED for a new controlled rollout until dependency remediation and deployment gates
are closed. This is not a claim the deployed site is compromised. No deployment/dashboard or
production database was inspected in this pass. Branch feat/listening-activation-v1, HEAD aef8094.

## Evidence and status

| Area | Status | Evidence / remaining gate |
|---|---|---|
| Atlas, shared audio, Worlds and public links | NEEDS ACCEPTANCE | Owner reports successful orbit/direct playback. V3.3 focus is fixture-tested; complete anonymous desktop/iPhone journey still required. ArtistAtlas.tsx, ArtistStage.tsx, UniverseScene.tsx. |
| Public projection / owner boundaries | READY at fixture level | backend/lib/publicCreatorUniverse.js:24–50 owner-scoped queries and explicit public DTO; private/protected/archived/orphan filtering. Not a blanket certification of all resolvers. |
| Creator onboarding / activation | NEEDS ACCEPTANCE | Historical owner-reported one-creator staging milestone is valid. creatorUpload.ts:32 permits only invited onboarding cover paths; normal audio requires active creator. Complete two-creator isolation remains outstanding. |
| Listening collection/report gates | READY in code; NEEDS ACCEPTANCE in production | backend/routes/listening.js:7,21 and ListeningObserver.tsx:7 default off. Actual production flags not inspected. |
| Creator Momentum | NEEDS ACCEPTANCE | Uncommitted goals, listening/release performance, revenue scenario and navigation. Revenue scenarios are not verified earnings; require owner review of labels, empty/error states and responsive presentation. |
| Security dependencies | BLOCKED | See registry/official advisory evidence below. |
| Confidential recording storage | BLOCKED for a confidentiality promise | Public Blob URLs can remain readable even when catalog metadata is private. Creator media is not protected file delivery. |
| Services | NEEDS ACCEPTANCE for live commerce | Existing approval, hosted Checkout, signed webhook and reconciliation; fixture coverage and historical staging evidence. Current provider settings/payment mode not verified. |
| Protected native digital products | FUTURE | commerceCatalog.js hosted_digital_product requires external destination. Vocal Studio privateReview lock prevents publication; no native download entitlement/fulfillment flow found. |
| Backups, monitoring, deploy parity | NEEDS ACCEPTANCE | Provider dashboards not accessed. /health reports process liveness, not ongoing Mongo readiness. |

## Dependency audit

Installed/lockfile agree: Next15.5.18, React/DOM19.1.0, NextAuth4.24.11, Blob1.1.1;
backend Express4.18.2, Mongoose8.16.0, Apollo-server-express3.13.0, JWT9.0.2.
Production-only npm audit: frontend12 findings (2 critical/8 high/2 moderate), backend22
(3 critical/11 high/5 moderate/3 low). These are package-tree counts, not 34 proven exploit paths.
Raw reports retained locally: /private/tmp/cosmic-frontend-audit.json and cosmic-backend-audit.json.

Official/reviewed evidence:
- Next AVIF optimization RCE range includes 15.5.18, fixed in15.5.24:
  https://github.com/vercel/next.js/security/advisories/GHSA-2xp9-vwfh-vxw4
- Later Server Actions DoS fixed15.5.28:
  https://github.com/vercel/next.js/security/advisories/GHSA-p3m5-59mp-jv5r
  No `use server` declarations found in src; don't claim this specific vector is reachable.
- React RSC advisory is about react-server-dom packages, NOT proof React19.1.0 itself is exploitable:
  https://github.com/react/react/security/advisories/GHSA-xqc2-xf4c-x3h3
  Resolve Next's bundled RSC patch level when choosing the final supported patch release.
- Auth OAuth check-cookie issue fixed4.24.15:
  https://github.com/advisories/GHSA-x445-f3h2-j279
  Google/GitHub configured; exploit also requires account-linking conditions not established here.
- Express official security fixes postdate4.18.2: https://expressjs.com/en/advanced/security-updates/
- Mongoose advisory review: https://github.com/Automattic/mongoose/security/advisories
  Registry reports fixes through8.24.10 for current findings. Typed/allowlisted inputs reduce some
  exposure but do not justify retaining the vulnerable tree.

Do not npm audit fix --force. Separate dependency checkpoint: select current supported patched
Next15/React-compatible versions, matching eslint-config-next (currently15.3.4), NextAuth4 patch,
Express4 patch and Mongoose8 patch. Blob2 migration changes SDK/storage compatibility and needs
upload/callback tests; Apollo3 has no automatic audit fix and needs a bounded migration decision.
Test OAuth renewal, upload callbacks, GraphQL, public playback, service raw-body signatures and
Mongo casting against disposable fixtures. Re-audit after the lockfile change; no upgrade applied here.

## Security review and minimal fix

backend/index.js no longer logs Mongo host/database/query suffix or full connection error objects.
Syntax checked. This does not sanitize every runtime exception: uncaught/rejection logging remains
an operational review item. No credentials were printed, read from env files or rotated.

NextAuth JWT sessions:24h, refreshed backend HS256 token from authenticated identity; backend resolves
current database roles rather than accepting role claims (server/backendAccessToken.ts:7,
backend/index.js:112). OAuth provider/email linking and suspended-account enforcement need A/B
acceptance across all tools. Resolver guards at backend/resolvers/index.js:163,191,252,296.

Upload route authenticates token issuance, checks current permissions, limits JSON16KiB and Blob
path/MIME/size/expiry, verifies callback using SDK. Path owner metadata is server-derived.
MIME/extension checks are not malware scanning or byte-level content verification. Blob privacy
and draft artwork URL exposure are separate from metadata authorization.

CORS uses explicit origins including FRONTEND_URL but also localhost/Apollo Studio. CORS is not
API authentication. No general GraphQL request budget/depth/cost limiter found in backend/index.js;
Apollo bounded cache is not abuse control. Add/test an anonymous API budget and query-cost policy
before broad exposure. Listening global Mongo buckets can be exhausted by a hostile client;
they constrain spend, not bot identity. Review service/commerce endpoint budgets separately.
No explicit application security-header policy in next.config.ts/backend startup: verify provider
headers then add tested CSP/frame/referrer/nosniff policy compatible with player/providers.

## Analytics activation and rollback — no activation authorized

1. Keep Render LISTENING_COLLECTION_ENABLED=false and LISTENING_REPORTS_ENABLED=false; build
   Vercel NEXT_PUBLIC_LISTENING_ENABLED=false. Confirm exact deployed values without printing secrets.
2. In isolated staging only, separately approve index provisioning: model autoIndex/autoCreate off;
   verify unique/CAS/TTL via disposable Mongo integration test, never against populated databases.
3. Configure independent LISTENING_SESSION_SECRET (>=32 chars), exact LISTENING_ALLOWED_ORIGINS.
4. Enable staging backend collection, then staging frontend flag/build, and opt in normally.
   Verify denial/withdrawal/DNT=1/GPC, expired sessions, duplicated checkpoints, revocation, A/B reports.
5. Reports are a separate flag. Approve production privacy notice/retention and rollout before
   mirroring activation to production. Check /listening/health readiness without generating listens.
6. Rollback: disable backend collection first, reports if required, then rebuild frontend flag off.
   This stops ingestion independent of cached frontend bundles. Do not delete records automatically.

Consent is tab sessionStorage with memory fallback; random server session30m, attempt credential15m,
no email/IP/raw media URL in attempt DTO. Accepted attempts expire after90 days; TTL is asynchronous,
reports also filter expiry. Withdrawal stops pending/future evidence, not previously accepted records.
Provider HTTP logs and privacy/legal notice review are separate requirements.

## Automated verification

This pass:60 frontend tests passed (Atlas, upload, access/navigation, privacy/listening/dashboard/player).
81 backend fixture tests passed (public projection, listening storage/routes/reports, Services,
commerce routes/catalog/media and publishing lifecycle). Initial route test run was sandbox-blocked
on localhost bind; allowed fixture rerun passed. No real Mongo test run; no users or records created.
node --check backend/index.js and git diff --check passed.
Prior V3.3:40 focused frontend tests, TS/lint and isolated production build passed. No frontend code
changed in this pass; that build was not re-run and is not proof of patched dependency readiness.
No new live browser, provider-dashboard, real-device or authenticated A/B acceptance performed.

## Required manual acceptance

Public preview: anonymous artist URL → complete Atlas → focus/orbit/recenter → Realm → exact song →
MiniPlayer → World queue → back → shared Realm/World URL. Test refresh and back/forward while playing,
320/375/390/430px Safari/iPhone + desktop, keyboard/labels/reduced motion/WebGL fallback, slow media,
404 audio, autoplay rejection and no analytics requests with gates off. Verify private URLs/records
cannot be obtained through public DTOs. Public Blob secrecy is not promised.

Creator beta: two owner-approved disposable creators in staging, normal invitation/login, identity,
invited cover restriction, activation, audio/assets, World membership, preview readiness, explicit
publish, artist projection, public revocation, private Intelligence/Listening reports. Swap IDs on
read/update/delete/pin/feature/analytics and asset operations; anonymous and creator B must fail
against A. Verify admin/editorial authority remains separate from creator Canon. Restore only
approved disposable data manually. Historical one-creator acceptance does not replace this gate.

Commerce: fictional service inquiry → durable Opportunity → notification → operator approval →
sandbox Checkout → matched signed webhook → replay → one paid result → refresh/reconcile → scheduling.
Verify mismatch/refund/failure handling and live/test environment guard. Browser redirects never
prove payment. Actual live setup, bookings, payouts, royalties and protected delivery are NOT certified.

## Deployment preflight and rollback

Owner/operator must record existing Vercel/Render project, branch/SHA, runtime version, build command,
frontend API origin, OAuth callback URLs, Mongo target alias/database, Blob store and Stripe mode.
Confirm local3000/4000, staging3001/4001 and production target separation without revealing URIs.
Confirm production backup/PITR and rehearse restore into an isolated database; record RPO/RTO.
Check /health plus an approved safe DB readiness probe, frontend/backend commit parity, media HTTPS,
CORS/range/seek, notification errors, monitoring alerts and spend limits for Blob egress, Render,
Vercel image optimization and Mongo. Existing /health alone is insufficient readiness evidence.

No production queries until scheduled-read behavior is checked on the release candidate. No
editorial mutations for smoke tests. Capture a known-good deployment pair and feature-flag snapshot.
On failure: stop rollout, disable newly enabled collection, redeploy/promote the recorded compatible
frontend/backend pair through approved provider workflow (no force-push). Verify parity and smoke
checks. Code rollback does not undo database/media/payment writes; don't restore backups blindly.

## Logical checkpoint plan — proposed only

Before each group: git diff --cached --name-only must be empty; stage explicit paths, then
`git diff --cached --check` and `git diff --cached`. Commit only after owner authorization.
1. Listening privacy: ListeningObserver.tsx, ListeningPrivacy.tsx, listeningPrivacy.test.cjs,
   docs/listening-intelligence-v1.1.md.
2. Disposable Mongo test guard: backend/tests/listeningMongo.integration.test.js.
3. Creator Momentum: creator/library, creator/listening, creator/projects page.tsx; CreatorGoals,
   ListeningPerformance, ReleasePerformance, RevenueScenario TSX and listeningPerformance.module.css;
   listeningInsights.ts, listeningDashboard.test.cjs; creator-momentum-v1 and v1.2 docs.
4. Unified Atlas V1–V3.3: ArtistAtlas, ArtistStage, MobileArtistAtlas, UniverseScene; publicArtistScene,
   artistAtlasNavigation, mobileAtlasField, artistOrbitControls, artistFocusFrame; artistUniverse.css,
   mobileArtistAtlas.test.cjs and all mobile-artist-atlas-v*.md guides. Keep these together because
   tracked components import currently untracked helpers. Do not commit only git diff --stat paths.
5. Log redaction: backend/index.js plus this readiness report.
6. Future dependency remediation: package manifests/lockfiles and verified compatibility corrections,
   separate from product checkpoints. No broad staging (`git add .`). Preserve .vscode/settings.json.

V1/V2 documentation is historical, not current activation guidance. Old touch-stage CSS selectors
remain superseded; retain until a visual comparison proves safe removal. MobileArtistAtlas is the
current WebGL fallback and must NOT be deleted. mobileAtlasField now contains fallback gesture math,
not the superseded V2 layout. No duplicate player is present in the Atlas change set.

## Rollout gates / priority

P0: dependency remediation and fresh audit/build; production flag/environment confirmation.
P1: public browser acceptance including focus; API abuse controls and reviewed monitoring/rollback.
P1 beta: authenticated A/B isolation, upload/privacy expectations and backup restore acceptance.
P2: staged analytics activation after separate approval, followed by a small invited cohort.
FUTURE: native protected product fulfillment, royalties/payout systems, expanded marketplace.

Sequence: logical checkpoints → security fixes → isolated staging acceptance → approved anonymous
listening preview with measurement off → observe errors/media costs → invite-only creator beta →
separate analytics/commercial activation. Do not couple the preview to new commerce features.

## Exact proposed staging commands (NOT executed)

Execute one block only after approval; inspect it before committing.

### Listening privacy

```sh
git diff --cached --name-only
git add -- frontend/src/components/listening/ListeningObserver.tsx frontend/src/components/listening/ListeningPrivacy.tsx frontend/tests/listeningPrivacy.test.cjs docs/listening-intelligence-v1.1.md
git diff --cached --check
git diff --cached
# Only after review and explicit approval: git commit -m "Listening privacy"
```

### Disposable Mongo test

```sh
git diff --cached --name-only
git add -- backend/tests/listeningMongo.integration.test.js
git diff --cached --check
git diff --cached
# Only after review and explicit approval: git commit -m "Disposable Mongo test"
```

### Creator Momentum

```sh
git diff --cached --name-only
git add -- frontend/src/app/creator/library/page.tsx frontend/src/app/creator/listening/page.tsx frontend/src/app/creator/projects/page.tsx frontend/src/components/listening/CreatorGoals.tsx frontend/src/components/listening/ListeningPerformance.tsx frontend/src/components/listening/ReleasePerformance.tsx frontend/src/components/listening/RevenueScenario.tsx frontend/src/components/listening/listeningPerformance.module.css frontend/src/lib/listeningInsights.ts frontend/tests/listeningDashboard.test.cjs docs/creator-momentum-v1.md docs/creator-momentum-v1.2.md
git diff --cached --check
git diff --cached
# Only after review and explicit approval: git commit -m "Creator Momentum"
```

### Unified Atlas

```sh
git diff --cached --name-only
git add -- frontend/src/components/artists/ArtistAtlas.tsx frontend/src/components/artists/ArtistStage.tsx frontend/src/components/artists/MobileArtistAtlas.tsx frontend/src/components/intelligence/UniverseScene.tsx frontend/src/lib/publicArtistScene.ts frontend/src/lib/artistAtlasNavigation.ts frontend/src/lib/mobileAtlasField.ts frontend/src/lib/artistOrbitControls.ts frontend/src/lib/artistFocusFrame.ts frontend/src/styles/artistUniverse.css frontend/tests/mobileArtistAtlas.test.cjs docs/mobile-artist-atlas-v1.md docs/mobile-artist-atlas-v2.md docs/mobile-artist-atlas-v3.1.md docs/mobile-artist-atlas-v3.2.md docs/mobile-artist-atlas-v3.3.md docs/mobile-artist-atlas-v3.md
git diff --cached --check
git diff --cached
# Only after review and explicit approval: git commit -m "Unified Atlas"
```

### Launch log safety

```sh
git diff --cached --name-only
git add -- backend/index.js docs/public-launch-readiness-v1.md
git diff --cached --check
git diff --cached
# Only after review and explicit approval: git commit -m "Launch log safety"
```
