# COSMIC RC1 — launch preflight

Date: 2026-12-04. Recommendation: **CONDITIONAL GO for a small, owner-invited public listening preview; not authorization to deploy.** Do not invite an audience until the gates below are recorded as passed or explicitly risk-accepted. No open creator beta, analytics activation or commercial launch is included.

## Evidence and checkpoint

Verified now: branch `feat/listening-activation-v1`, HEAD `9951cb7` (`fix(security): patch dependencies and migrate Apollo Server`). Tracked tree clean at entry; only existing `.vscode/` untracked. This document is the sole change in this assessment.

Reused evidence from security-remediation-v1.md, security-remediation-v2.md and public-launch-readiness-v1.md: 227 backend tests passed, one real-Mongo integration test skipped; 62 frontend tests passed; TypeScript, targeted lint and isolated production build passed. Production audits previously reported frontend0/backend1 high. These suites/audits were NOT repeated. Historical owner acceptance covers mobile orbit/direct playback, not complete RC1/device/deployment acceptance. Older reports' HEAD/uncommitted descriptions are historical; the current checkpoint is authoritative.

## Five gates — current findings

### 1. Security

Lock/installed tree: Apollo5.5.4 → GraphQL Tools utils12.0.1. GHSA-c4qx-w738-7hr3 affects10.10.1–12.0.1; patch12.0.2 exists, but Apollo5.5.4's declared range excludes it. Upstream latest release page still resolves to5.5.4 at this check; **no upstream-compatible patched release was identified**. No dependency changes/overrides made. Prior code inspection found no gateway/upstream incremental merging or direct mergeIncrementalResult use; this reduces demonstrated exposure, not the advisory's severity or certainty of non-reachability.

Before rollout: either supported remediation with focused validation, or explicit documented owner/security acceptance of this bounded preview risk, with a patch follow-up and stop condition. Without either: NO-GO. Do not describe the backend as vulnerability-free.

Sources: [Apollo latest release](https://github.com/apollographql/apollo-server/releases/latest), [advisory and fixed version](https://github.com/advisories/GHSA-c4qx-w738-7hr3). Local evidence: backend/package-lock.json; backend/lib/graphqlServer.js; backend/lib/graphqlRequestLimits.js. Existing payload/token/depth/field budgets and CSRF/batching protection remain; distributed rate limiting and full resolver-cost control are not implemented.

### 2. Public versus confidential media

The concrete upload surfaces explicitly request public Blob access through authenticated `/api/upload`:

| Surface | Source | Exposure |
|---|---|---|
| Creator Library recording intake | frontend/src/app/creator/library/page.tsx:641–642 | Catalog audio URLs public at storage level, including recordings later marked private |
| Release Workshop audio and assets | frontend/src/app/releases/[slug]/board/page.tsx:1806–1807,2058–2059 | Public Blob objects for audio and supported image/video/document assets; private parent/asset metadata does not revoke URL |
| Onboarding artwork | frontend/src/app/creator/onboarding/artwork/page.tsx:197–198 | Public cover URL, including before activation |
| Offering artwork | frontend/src/components/commerce/ArtworkPicker.tsx:10 | Public image URL, even if offer remains a draft |

frontend/src/app/api/upload/route.ts:6–32 authenticates issuance/validates completion; frontend/src/server/creatorUpload.ts controls roles, paths, MIME and size. It is not a protected media-download route. Browsers upload to Blob directly and retain returned public URLs; anyone already holding those URLs can retrieve objects independently of COSMIC authorization. No private streaming/signed-download boundary was found in the reviewed flow. Existing content URLs were not opened or inventoried.

Intentionally public playable/preview recordings are appropriate for this preview. backend/lib/publicCreatorUniverse.js:9–37 filters owner/public profile, eligible public/listed recordings, World lifecycle, access and public artwork before returning playback URLs. This is metadata/public projection protection, not storage confidentiality.

**Not automatically a blocker for public-listening-only preview**, provided the owner approves the specific existing public catalog/artwork and no confidential intake or secrecy promise is offered. If confidential files are known to have public URLs, their exposure needs separate containment before promising privacy; merely omitting them from a preview does not secure them. Do not invite creators to upload confidential work yet. No asset migration is required solely to play already-approved public music.

### 3. Deployment

No tracked Render blueprint, Vercel deployment config, Dockerfile, .nvmrc, .node-version or deployment workflow was found in the targeted inventory. Actual provider commands/branches/settings are therefore unverified. Existing Vercel `cosmic-tracker-app` and Render `cosmic-tracker-backend`/GitHub-main automation are owner-reported architecture, not independently inspected today.

backend/package.json declares Node>=20, start `node index.js`; tested Node24.22.1. Frontend scripts use `next build`/`next start` and do not pin Node. Pin/confirm a currently supported LTS compatible with all dependencies, preferably the tested Node24 runtime, in the providers before release. Backend `/health` (backend/index.js:80) is liveness, not ongoing Mongo readiness. frontend/src/lib/apollo.ts:4 falls back to localhost4000: production NEXT_PUBLIC_GRAPHQL_URL must be explicit. backend/index.js:32–37 uses FRONTEND_URL in its CORS allowlist.

Manual provider checks below are prerequisites. No live dashboard, configuration or database access occurred.

### 4. Listener journey

Code trace: `/artists/[id]` public query/loading/error state (frontend/src/app/artists/[id]/page.tsx:13–18) → ArtistAtlas → ArtistStage shared UniverseScene or MobileArtistAtlas fallback → `selectAndPlay` finds `release-${id}` in `artistQueue` and calls shared `playOrToggleTrack` (ArtistAtlas.tsx:23–27) → existing MusicPlayerProvider/MiniPlayer → selected-song/ArtistWorldCard World link and ordered World queue → atlasSharePath + URL navigation/popstate (ArtistAtlas.tsx:19–21,32). Deep links resolve against the eligible projection, not private catalog lookups.

No new obvious disconnected-player or sign-in gate found. Existing tests cover focus, queue actions, fallback and public projection; source inspection does not prove actual audio delivery, Safari behavior, camera framing or deployed routing. Full reload may reset playback; acceptance should verify a usable restored page and no accidental autoplay, not promise playback across reload. Existing publishingLifecycleV5.test.js:91 asserts public query resolvers do not perform scheduled-publication writes; no live resolver invoked here.

### 5. Rollout scope

Expose: owner-approved public artist links, Atlas/Explore Music, shared player, public Worlds, existing public Realm/Nexus discovery. Start with a small invited audience and explicit feedback route. Publicly reachable features elsewhere remain reachable; sharing one URL is not an access-control mechanism.

Keep invitation/activation and creator authorization in place for Library, Workshop, publishing, private Intelligence, Momentum and operator/editorial tools. Do not open general creator intake until A/B acceptance and media expectations are settled.

Keep `NEXT_PUBLIC_LISTENING_ENABLED`, `LISTENING_COLLECTION_ENABLED`, `LISTENING_REPORTS_ENABLED` false unless separately approved. Consent UI alone is not approval to collect. Live Stripe, bookings/delivery automation and native protected sales are outside preview scope. For a listening-only release, confirm `SERVICES_PAYMENT_MODE=disabled` if no payment acceptance is authorized and `SERVICES_LIVE_ENABLED` is not true; test mode is not disabled (backend/lib/servicePaymentMode.js:3–6). Any change to an already authorized production commerce workflow needs separate owner approval—do not blindly disable it. Existing Services inquiry can remain only under its separately approved operational scope.

## Ranked launch blockers — maximum five

1. **Unresolved advisory decision:** supported patch or explicit scoped risk acceptance; otherwise stop.
2. **Deployment parity/configuration unknown:** Node, API URL/CORS, actual Mongo target, disabled measurement/payment activation and compatible rollback pair must be verified.
3. **Complete signed-out browser acceptance outstanding:** actual Safari/mobile audio and Focus/World navigation, not HTTP200 or fixture tests.
4. **Public-content/media approval:** owner confirms intended public songs/artwork and no confidential content is exposed through public DTOs; do not promise private Blob confidentiality.
5. **Operational containment:** named operator, error/usage monitoring, provider spend alerts and tested rollback access. No broad promotion without adequate abuse/rate controls; the existing structural budget alone is not DDoS protection.

## Exact next three engineering actions

1. Record the remaining advisory disposition against9951cb7: supported patch + focused tests when available, or obtain explicit time-bounded preview risk acceptance. No forced overrides.
2. Complete the provider/runtime/flag/backup checklist below and record known-good frontend/backend deployment IDs. Prepare the exact reviewed main comparison and rollback pair; change nothing until authorized.
3. Run the complete anonymous acceptance below on isolated staging, fix only reproduced blockers, then request release authorization for the exact SHA. Repeat the same smoke journey on the deployed pair before inviting listeners.

## Manual acceptance checklist — record PASS/FAIL, SHA, device and evidence

- [ ] Owner approves the exact artist URL and expected public song/World list; private/Vault/unpublished items absent from public response and queues. No catalog edits needed for this check.
- [ ] Existing staging3001/4001 uses isolated Mongo target; production is distinct. Record aliases/database names privately, never URIs/secrets in the ledger.
- [ ] Vercel: project/root `frontend`, lockfile install, build command, supported Node, NEXT_PUBLIC_GRAPHQL_URL HTTPS backend endpoint, NEXTAUTH_URL/callbacks, secret presence only, Blob store identity, measurement false. Confirm build-time flags require a rebuild.
- [ ] Render: project/root `backend`, lockfile install/start command, Node, PORT binding, FRONTEND_URL exact allowed origin, auth secret alignment, Mongo target/network permissions, listening flags false, authorized commerce mode. Verify deployment SHA and health; separately inspect Mongo connectivity without writes.
- [ ] MongoDB Atlas: correct cluster/database, least-privilege service user/network controls, backup/PITR status and recovery evidence. No index provisioning/migration for disabled analytics.
- [ ] Signed out/private window: artist URL loads without login; API error does not appear as an empty successful catalog.
- [ ] Desktop + actual iPhone/Safari (record device): Atlas orbit/pan/zoom, exact orb selection, Focus in Atlas after rotation, Recenter; repeat320/375/390/430px as viewport checks, distinguishing emulation from real-device evidence.
- [ ] Select two tracks; correct title/audio/Realm in MiniPlayer, pause/resume/seek and natural queue transition. No duplicate audio. Test slow/failing media and autoplay rejection recoverably.
- [ ] Enter World: correct destination, eligible track order, play/switch; back returns to a usable artist view without unintended restart. Refresh restores an operable route; playback resumption may require a new gesture.
- [ ] Copy/share artist, Realm and World-filter URLs; open in another signed-out tab. Unsupported/private identifiers never reveal hidden content. Test browser back/forward.
- [ ] Keyboard focus, touch targets, reduced motion and WebGL fallback remain usable. Expanded MiniPlayer does not obstruct controls at390px.
- [ ] Anonymous private Creator/Listening/operator routes reject access; no listening-ingestion requests with gates off. Do not create accounts or exercise first-login provisioning during read-only smoke tests.
- [ ] Record provider logs/error rates/media failures and usage costs without copying tokens or private URLs. Confirm operator can stop preview and restore both prior deployments.

## Safe Git/deployment sequence — proposed only

1. Review this documentation diff. Commit only after authorization; preserve `.vscode/`. Never `git add .`.
2. On release authorization, fetch origin, inspect `origin/main...feat/listening-activation-v1`, ancestry and full accumulated release diff. Do not assume9951cb7 is a direct successor to remote main or release only the security commit without its product ancestors.
3. Use protected PR workflow or explicit fast-forward if verified possible; no force push. If divergence/conflicts occur, stop for a reviewed plan. Obtain approval for the exact release SHA and changed scope before triggering main auto-deploy.
4. Coordinate existing Render/Vercel deployment of the compatible pair; record both actual SHAs. If backend changes first, hold audience invitation until frontend also matches and smoke tests pass. No new staging service or data migration.
5. Confirm deployed health, API/CORS/media and listener checklist. Invite the small preview cohort only after all gates close; do not enable analytics or live payments as part of release.

## Rollback and deferred work

Record prior known-good Vercel deployment and Render commit/build, runtime/settings compatibility, rollback access and responsible operator BEFORE release. On auth/privacy/audio/API regression or cost spike: stop invitations, pause the new rollout, restore the known-good compatible pair through approved provider workflow, verify SHA/health/listening again. Do not force-rewrite Git or restore production DB blindly. Code rollback does not undo media/payment/data writes. A prior vulnerable version is not a safe permanent fallback: suspend the preview if no secure compatible pair is available.

Deferred: open creator beta and full A/B acceptance; confidential asset migration/protected delivery; analytics activation and real-Mongo integration; live commerce/booking/payment acceptance; expanded rate/cost infrastructure for broad traffic; visual redesign, new marketplace features. None should be bundled into this small listening preview.
