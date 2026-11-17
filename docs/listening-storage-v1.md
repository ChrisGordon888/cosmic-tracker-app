# Listening Intelligence — Checkpoint 2 (historical inactive-core checkpoint)

Superseded for current activation, retention and transport behavior by `listening-intelligence-v1.md`. The following records the original checkpoint boundary.

## Checkpoint 1 review

Reviewed all three Checkpoint 1 files and reran their 19 deterministic tests. No blocking
metric defect found. Seek jumps do not count, ordered evidence is mandatory, replay needs a
new identity, and source kind survives replay. Coherent forged events or a small unreported
seek indistinguishable from progression cannot be proved false by browser telemetry.
The pure reducer bounds gaps/intervals and safe-integer sequences, but does not limit an
attempt's absolute lifetime. This backend adds admission bounds without changing
`listening-v1.0.0` or its thresholds. Checkpoint 1 files remain unchanged.

## Activation and proposed HTTP contract

There is deliberately NO mounted endpoint, frontend caller, GraphQL exposure or application
startup import. `createListeningAttempts` requires an explicit server configuration
`enabled: true`; omitted/false is disabled (503), including updates. Tests alone enable it.
Do not wire this to a public router in this checkpoint. Future approved routes would be:

- POST /listening/attempts → begin({attemptId, trackId, sourceKind, sessionId?, consent:true,
  consentVersion:"listening-consent-v1"}). attemptId/sessionId are opaque UUIDv4 values.
  Returns credential once, attempt ID, revision, expiry, classification and null duration.
- POST /listening/attempts/:id/checkpoints → update({attemptId, consent:true, events}, credential).
  Credential must travel in an authorization header, never URLs or logs. No client totals.
  Events contain type, seq, atMs, optional positionSeconds/userInitiated, not ownership metadata.

Begin retries with the same attempt ID return 409 and cannot create a second row. Lost begin
responses require a new attempt; orphan rows expire. Do not issue repeated credentials to
anyone who guesses an existing attempt ID. Update retries submit the unchanged batch.
400 invalid evidence/consent, 401 bad or expired credential, 404 unavailable recording,
409 changed source/concurrent update, 413 oversized payload, 503 disabled. A future HTTP
adapter must sanitize database exceptions to 503 without raw error/log payloads.

A future router also needs a 32 KiB streaming body limit, exact-origin policy, distributed
admission/rate limits, consent UX and explicit approval for anonymous collection. Current
validation measures serialized objects after parsing; it is not a transport memory limit.
No claim of public-ingestion readiness is made.

## Canonical resolution and scope

Initial scope is anonymous Artist Universe eligibility, reusing eligibleTrack,
publishedWorld, ownerEligibility and publicAudioSource. Server loads track/owner/public
profile and, where present, the public active/released World with matching owner and artist
inclusion. Private, archived, Vault/test, protected access, future unlocks, invalid sources,
inactive owners, missing public profiles and excluded artist material fail closed.

Public recordings from another creator are valid anonymous listening targets; the client
cannot choose whose analytics receives them. A foreign-owner World association is rejected.
This narrow boundary intentionally does not claim coverage of all World/Realm/Nexus surface
rules. Future adapters must identify and validate those surfaces independently.

Creator, track, World, Realm and source kind are server-derived. Realm 0 is not null.
Preview status selects preview audio; playable with only preview audio is classified preview.
Expected sourceKind is a mismatch assertion, not authority. Source references are validated
syntactically using the existing helper, not fetched or certified playable/licensed.
Only a SHA-256 source digest is retained, never the URL. Updates reject changed canonical
identity/classification/digest and recheck eligibility even for duplicate submissions.

ReleaseTrack has no trusted playable-source duration field. Owner/browser audio-analysis
profiles are not trusted duration authority. Stored duration is null: qualification uses
30 seconds and completion remains false, including previews shorter than 30 seconds.
This conservative limitation is preferable to accepting a fabricated denominator. Trusted
source-duration validation is a separate prerequisite for production completion reporting.

## Storage and concurrency

ListeningAttempt stores canonical identity, source digest, credential hash, measurement
version, reducer state, revision, consent/version, optional session label, creation/update,
credential expiry and retention expiry. It stores no listener account/email, fingerprint,
raw IP, raw URL or browsing history. Session labels are untrusted optional correlation
labels; no unique-person metric or cross-attempt session verification exists yet.

Random 256-bit credential, hash stored with select:false, valid for 15 minutes; expiry is
checked by service, independent of delayed TTL cleanup. New replay needs a new attempt.
Limits: 32 KiB object, 128 events/batch, sequence 0..1,000,000, monotonic attempt-relative
time 0..900,000 ms, position 0..86,400 seconds, engine maximum 512 coverage intervals.
Event times and accumulated seconds may not exceed server elapsed time since creation.
No timestamp grace period; delayed delivery may undercount but future credit is rejected.

Mongo's unique _id provides begin uniqueness. Each update reads revision then performs one
atomic updateOne matching _id/revision/unexpired credential, replacing state and incrementing
revision. One racing update wins; the other receives 409 and must retry. Duplicate/older
events cannot increment totals. No cross-document counter is maintained.

Indexes: built-in unique _id; expiresAt TTL expireAfterSeconds:0; ownerId/trackId/createdAt.
Retention is 30 days from creation, never extended by updates. autoIndex and autoCreate are
false. No init/syncIndexes or connection is called; provision/review indexes separately in
an authorized isolated database before activation. TTL is asynchronous, not exact deletion.

Access validation and attempt CAS are separate reads/writes: concurrent catalog revocation
can race a checkpoint already validated. Subsequent requests are denied; no public metadata
or playback grant is returned. A source URL reused with different bytes is not detected.
These limits require acceptance/review before public activation, not a publication rewrite.

## Verification / next boundary

Run node --test backend/tests/listeningAttempts.test.js frontend/tests/listeningMeasurement.test.cjs.
Tests use in-memory model doubles, including a competing revision update. Schema indexes are
inspected without connecting. This is not real Mongo multi-process or TTL acceptance.
No playback import or existing model write is present. Database failures reject analytics
operations; production nonblocking playback remains to be verified when an adapter exists.

Checkpoint 3 should first validate indexes/CAS/expiry against an expressly authorized disposable
Mongo database, settle trusted duration and surface-specific eligibility, then prepare a gated
transport with rate limits and consent. Do not turn on anonymous collection merely by importing
this service. No dashboard, integration, deployment or data migration has been performed.
