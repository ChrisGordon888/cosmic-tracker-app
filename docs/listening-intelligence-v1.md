# Listening Intelligence V1 — implementation and activation guide

This document supersedes the Checkpoint 2 **inactive-core** transport/retention description.
The measurement definition remains `listening-v1.0.0`; no XP history is imported and its
30-second/80%, 90% coverage and 1x evidence rules are unchanged.

## Implemented architecture

- Existing MusicPlayerProvider remains audio/queue authority. Three supplemental intent
  signals identify an explicit origin, manual track change and restart. They make no requests.
- ListeningObserver, inside that provider in root layout, attaches read-only media listeners
  only after explicit consent and only when the public build flag is enabled. It never calls
  play, pause, seek or volume setters. Timers sample at 500ms; small batches flush every 10s.
- Public artist, release, Nexus, Realm, shared-link and Finder paths can originate measurement.
  Explicit private/admin/demo paths cannot. Automatic public queues retain their entry surface
  when the listener navigates elsewhere. A new private audition clears public attribution.
- Only canonical `release-<MongoID>` recordings are accepted. Registry-only/demo identities
  are not guessed. The browser hashes its current source and compares the server digest;
  mismatched source configuration stops measurement without touching playback.
- Backend service resolves anonymous public eligibility, owner, World, Realm and preview/full
  source. Personal Artist Universe exclusions apply to the artist surface only, never to
  independent public World/Realm publication. Other surface labels are attribution claims,
  not proof of editorial placement or impression. No publication resolver is invoked.
- The /listening router uses bounded JSON, origin allowlisting, signed short-lived sessions,
  opaque attempt credentials, source/access revalidation, expiry and atomic revision updates.
- Creator reports aggregate current attempts in one Mongo $facet, with an authenticated owner
  match first. No owner query parameter, individual rows or session identifiers are returned.
  There are no independently incremented rollups that can double count retries.

## Accurate metric boundaries

Playback starts require observed advance. Qualified listening and coverage are separate;
seeking, pause, buffering, muted output, unsupported rates and timer gaps do not count.
Natural automatic advance is not a manual skip. Replays require an authorized predecessor
for the same recording in the same session, ended or explicitly restarted. Linked song
transitions require a completed predecessor request; missing batches conservatively omit them.
A unique partial predecessor index prevents one old attempt from creating multiple links.

**Trusted playable duration is not available in existing track records.** Client duration is
not accepted. Backend duration stays null, qualification uses 30 seconds, and completion is
unavailable (not zero). Short previews may record listening without qualifying. Completion
calculation is tested in the pure engine but will not be reported as real until a safe trusted
source-duration workflow exists. Public URL syntax is neither playback nor rights verification.

The report exposes starts, qualified plays, seconds, sessions, skips, replays, source-kind
breakdowns, tracks, Worlds, Realms, entry surfaces and daily trends. Completion denominators
include only trusted known-duration starts. Each group counts distinct session IDs directly;
World/global uniques are not sums of track uniques. Day/World/Realm attribution is the attempt's
start-time snapshot, not seconds split at UTC midnight. Rates include currently open attempts
and can change. Each breakdown is capped at 100 groups; transitions at 20 pairs with at least
three occurrences across three sessions. Titles are loaded only through owner-scoped queries.

## Privacy and bounds

- Default OFF: absent flags collect nothing and expose no report data.
- Consent lives in sessionStorage for this tab; blocked storage falls back to memory.
- DNT=1 or Global Privacy Control disables collection even if consent was previously given.
- Signed random session token held in memory; 30-minute lifetime. No account linkage.
- Attempt credentials last 15 minutes and renew without changing attempt/counts, only within
  session expiry and a two-hour absolute safety bound. The session's 30-minute expiry wins.
  After expiry/failure, the current song is not automatically re-counted; a new explicit
  action or track transition may start a fresh session. Long continuous listening can be
  undercounted rather than generating fake replays.
- Withdrawal clears pending evidence and linkage immediately. Already dispatched requests
  may finish; previously accepted records are not automatically erased. No pre-consent data
  is buffered. Disabling measurement never disables music.
- No listener email/account, raw IP, raw source URL, fingerprint or page URL stored.
  Source hash and coarse six-value surface label only. Platform/provider request logging
  must still be reviewed independently; do not log authorization headers or bodies.
- Raw attempts retained **90 days**, explicitly increased from Checkpoint 2's 30 days to
  support requested 90-day reports. Mongo TTL is asynchronous; reports also filter expiresAt.
- 32KiB transport/object limit, 128 events/batch, seq <=1,000,000, time <=7,200,000ms,
  position <=86,400s, 512 merged coverage intervals. Server elapsed time bounds accepted events.
- Client has four pending batches maximum, three tries/batch and five-second request timeouts.
  Exhausted retries drop evidence. They do not pause audio or extrapolate missing time.
- Shared Mongo rate buckets: global 120 begins/min, 1,200 write requests/min, 60 reports/min.
  No IP needed. This is deployment-safe budget protection, not bot/person verification;
  a hostile caller can exhaust the shared budget and cause measurement undercounting.

## Configuration (no values changed by this implementation)

Render/backend:
- LISTENING_COLLECTION_ENABLED=true to enable write routes; default off.
- LISTENING_REPORTS_ENABLED=true to enable authenticated creator reports; default off.
- LISTENING_SESSION_SECRET: independent random secret, at least 32 characters. Do not reuse
  auth/payment secrets. Rotation expires session credentials; existing attempt credentials
  expire independently within 15 minutes.
- LISTENING_ALLOWED_ORIGINS: comma-separated exact frontend origins, no wildcard.
- Existing MONGODB_URI, NEXTAUTH_SECRET and CORS configuration remain authoritative.

Vercel/frontend:
- NEXT_PUBLIC_LISTENING_ENABLED=true to expose optional consent/instrumentation; default off.
- Existing NEXT_PUBLIC_GRAPHQL_URL determines backend origin (/graphql → /listening).
  Its environment must match the frontend; never point fictional tests at production.

No new external provider, dependency or scheduled worker is required. Runtime aggregation
avoids rollup-job consistency issues; large catalogs may eventually need reviewed daily
materialization. Ingestion availability checks required indexes; failures return sanitized
errors. /listening/health reports enabled/ready without credentials or database identifiers.

## Index provisioning — explicit operation, not startup migration

Models disable autoCreate/autoIndex. Before activation, review/provision:
- ListeningAttempt: built-in unique _id; expiresAt TTL; ownerId/createdAt;
  ownerId/trackId/createdAt; unique previousAttemptId where type is string.
- ListeningRate: built-in unique _id and expiresAt TTL.

`node backend/scripts/provisionListeningIndexes.cjs` requires ALL of:
LISTENING_INDEX_URI, LISTENING_INDEX_DATABASE, and
LISTENING_INDEX_CONFIRM=PROVISION_LISTENING_INDEXES.
It never reads .env or defaults to application Mongo. This is a write operation; do not run
against any existing environment without its owner's explicit activation approval.
It creates only these collections/indexes, never syncIndexes or catalog migrations.

## Disposable Mongo acceptance

Integration harness is opt-in, not run by default:
LISTENING_DISPOSABLE_TEST=YES and LISTENING_TEST_MONGODB_URI must be supplied explicitly.
Run `node --test backend/tests/listeningMongo.integration.test.js`.
It uses a new random cosmic_listening_disposable_* database, never the URI's default database,
and drops only that exact new database afterward. Use a dedicated disposable Mongo account.
It checks actual competing CAS updates, duplicates, index definitions and aggregate results.
TTL monitor deletion timing is not proven by checking index definitions; expiry filtering is
checked independently. No disposable URI was supplied during implementation.

## Manual acceptance (fictional, approved isolated environment only)

1. Provision the new indexes; set matching flags/origin/secret in that isolated environment.
   Confirm /listening/health reports enabled/ready. Keep production flags absent/false.
2. Signed out, play fictional eligible audio without consent. Verify no listening POSTs and
   normal transport/queue/MiniPlayer operation. Try DNT/GPC and blocked browser storage.
3. Allow measurement using “Listening privacy” below the page. Play 35 seconds. Check a
   successful begin and checkpoint; compare actual listened time, not audio position.
4. Pause, buffer, seek near end, mute, change speed, resume and switch. None should create
   phantom seconds/completion. Test natural queue advance separately from explicit Next.
5. Navigate while playing; use MiniPlayer. Start a Library/Intelligence/admin audition and
   confirm no new measurement. Test all supported public entry surfaces and Realm 0.
6. Withdraw; confirm no subsequent batches. Reload and check tab consent behavior. Simulate
   failed requests, expired credentials and revoked publication using disposable records only.
7. Sign in as creator A: /creator/listening, 7/30/90-day filters, real aggregates, empty/error
   states, preview/full separation. Creator B must see only B's measurements. Listener denied.
8. At 390px, keyboard-tab through consent, filter and Refresh; inspect wrapping/trend labels.
   Compare desktop. No visual/browser acceptance is claimed from source or SSR fixtures.

## Rollout and rollback

Deploy backend first with flags OFF; health must show disabled. Provision approved indexes,
then enable only isolated test collection/reports and test the steps above. Deploy frontend
with flag OFF before any approved rollout. Activation requires independent configuration
and consent review. No real deployment/configuration operation was performed here.
Rollback: disable backend collection immediately and disable frontend flag on the next build;
reports can stay readable if desired. Do not drop collections or edit catalog records.

## Remaining risks

Browser evidence can be coherently forged; timing/credential/rate limits are not proof of
attention. Source URLs may change content without changing digest. Revocation can race an
already validated checkpoint (future checkpoints fail). Collection depends on ordinary
browser lifecycle delivery; closing a tab may lose its tail. Session counts are not people,
and creator self-listening through public pages is included. Metrics exclude private work,
registry-only identities, unsupported sources, no-consent listeners and rejected/missing
batches. Completion remains unavailable without trusted duration. No production readiness
claim substitutes for authenticated staging and actual disposable-Mongo acceptance.

## Implementation verification (2026-11-16)

- 48 backend service/public-projection regression tests passed.
- Listening and existing Commerce HTTP router tests passed on temporary loopback ports,
  with mocked models only (2 tests). No production/staging requests or submissions.
- 50 focused frontend tests passed: measurement, client retry/consent, observer synthetic
  media lifecycle, dashboard SSR states, existing player, Realm Music V2 and listener freedom.
- TypeScript and changed-file ESLint passed with no errors/warnings.
- Isolated frontend production build passed; existing repository-wide image/hook/unused
  warnings remain. Existing local build outputs were untouched.
- Nine additional legacy frontend failures were reproduced against an untouched HEAD
  snapshot: two listenerDiscovery fixture module-resolution errors and seven
  publicCreatorUniverse assertions/hook mocks stale against the current Atlas implementation.
  Those unrelated files were not changed.
- Disposable Mongo integration test skipped: no explicitly configured disposable database.
- No authenticated browser/mobile acceptance or screenshots claimed. Follow the manual
  steps above at desktop and 390px.
- No dependencies, production data, environment configuration, commits or deployments changed.

## Exact working-tree file inventory (includes preserved Checkpoints 1 and 2)

Modified tracked files:

- `backend/index.js`
- `frontend/src/app/layout.tsx`
- `frontend/src/context/MusicPlayerProvider.tsx`
- `frontend/src/lib/creatorNavigation.ts`

New files:

- `backend/lib/listeningAttempts.js`
- `backend/lib/listeningReport.js`
- `backend/models/ListeningAttempt.js`
- `backend/models/ListeningRate.js`
- `backend/routes/listening.js`
- `backend/scripts/provisionListeningIndexes.cjs`
- `backend/tests/listeningAttempts.test.js`
- `backend/tests/listeningMongo.integration.test.js`
- `backend/tests/listeningReport.test.js`
- `backend/tests/listeningRoutes.test.js`
- `docs/listening-intelligence-v1.md`
- `docs/listening-measurement-v1.md`
- `docs/listening-storage-v1.md`
- `frontend/src/app/creator/listening/page.tsx`
- `frontend/src/components/listening/ListeningObserver.tsx`
- `frontend/src/lib/listeningClient.ts`
- `frontend/tests/listeningClient.test.cjs`
- `frontend/tests/listeningDashboard.test.cjs`
- `frontend/tests/listeningMeasurement.test.cjs`
- `frontend/tests/listeningObserver.test.cjs`
- `shared/listeningMeasurement.js`
