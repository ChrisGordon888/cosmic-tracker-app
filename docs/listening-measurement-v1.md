# Listening measurement contract — listening-v1.0.0

Checkpoint 1 is a pure CommonJS JavaScript reducer in `shared/listeningMeasurement.js`.
There are no imports, timers, random IDs, network calls, persistence, React hooks or audio elements.
It does not replace `logMusicListen`, award XP or instrument any application surface.

## Identity and API

`createAttempt({attemptId, sessionId?, sourceId, sourceKind, durationSeconds?, realmId?})`
creates an idle attempt. IDs are caller-assigned opaque strings, not personal identifiers.
`sourceKind` is explicitly `preview` or `full`; duration describes that playable source,
not necessarily the full recording. Unknown duration is null. Realm 0 is valid and distinct
from null (unassigned). Creator/World ownership and public eligibility are deliberately not
inferred here; a later authorized boundary must resolve them.

`reduceAttempt(state, event)` returns a new state, without mutating its input. Every event
requires matching attemptId/sourceId, an increasing nonnegative integer seq and strictly
increasing nonnegative finite atMs. Times are injected monotonic elapsed milliseconds,
not calendar time. Duplicate, reordered, equal-time, wrong-source and wrong-attempt events
are ignored. The adapter must serialize same-instant controls in monotonic order.

Events:
- `playing`: media is capable of progressing; this is not evidence of a start.
- `sample`: includes positionSeconds. Two consecutive eligible samples establish evidence.
- `pause`, `buffering`, `seeking`, `stalled`: suspend evidence and clear its baseline.
- `ended`, `navigation`, `source-replaced`, `error`: terminal reasons, not skips.
- `skip`: terminal only with userInitiated:true; used for explicit next/other-song selection.

Controls do not extrapolate unobserved listening. Resume requires `playing` and a new sample
baseline. Terminal attempts ignore all further events. A source replacement requires a new
attempt, even if the track identity is unchanged. `replayAttempt(previous, {attemptId, reason})`
returns a fresh attempt and preserves source classification/session; reason is explicit
`restart` or `after-ended` (the latter requires an ended attempt). Retain the old attempt
separately; restart intent is supplied by the adapter, never inferred from a backward seek.

## Bounded evidence and definitions

V1 supports normal 1x playback only. Sample gaps must be at most 2,000 ms, with positive
position advance within 0.15 seconds of elapsed wall time. Credited seconds are the smaller
of wall-time and position deltas. Credited coverage starts at the prior position and extends
only by that smaller delta. Tolerance therefore cannot credit more than elapsed time.
Rejected jumps, stationary samples and long gaps establish a new baseline but add nothing.
Invalid positions clear the baseline. A future adapter must emit seeking/buffering controls;
a seek indistinguishable from ordinary 1x advance cannot be detected from samples alone.

- Started: first accepted positive evidence interval, not a Play click or promise.
- Listening seconds: sum of accepted intervals, including genuine repeat listening.
- Qualified: at least min(30 seconds, 80% of known source duration); unknown duration uses 30s.
- Coverage: union of merged nonoverlapping accepted source intervals.
- Completed: at least 90% coverage of known source duration. Unknown duration never completes.
- Natural ending alone never establishes completion; seeking near the end does not qualify.
- Preview completion is labeled preview, never full-recording completion.
- Backward/loop jumps add nothing; subsequent progression can add listening time but only
  previously uncovered intervals increase coverage. A natural end/restart opens a new attempt.

At most 512 disjoint intervals are retained. Additional evidence that would exceed this bound
is discarded for both time and coverage, setting evidenceLimited:true. This is conservative
undercounting, not fabricated completion. Merging existing intervals can still be accepted.

## Assumptions and limitations

This is deterministic evidence processing, not an anti-fraud or authorization boundary.
Synthetic clients can fabricate coherent events. It does not prove human attention, audible
output, listener identity, unique people, or licensing. No raw media URL or personal data is
needed. No session ID is generated or stored here; later consent/session policy owns expiry.

Gaps over two seconds, terminal tails and paused/resumed boundaries may undercount. Background
throttling can cause undercounting; do not extrapolate it. Report coverage/quality limits rather
than claiming exact real-world listening. Mute and playback-rate gating belong in the future
adapter: stop evidence when muted or running outside supported 1x speed. Duration is fixed
for an attempt; wait for reliable metadata or accept unknown-duration semantics rather than
rewriting its denominator midway. Source errors preserve already accepted evidence but never
add more. Consuming adapters should retain both terminal reason and completion status.

## Verification and next boundary

Run `node --test frontend/tests/listeningMeasurement.test.cjs` from the repository root.
Fixtures exercise time/coverage thresholds, pause/resume, buffering, seeking, stalls, failure,
preview/unknown duration, looping/replay, rapid replacement, duplicates/reordering, timer
suspension, late same-source attempts, fragmentation bounds and Realm 0/null.

Next checkpoint: separately approved server validation and idempotent storage with fictional
fixtures. Later provider integration translates real media events into this contract, preserves
existing playback/XP, and explicitly excludes private auditions, previews by operators and demo
contexts from public audience reporting. No integration is activated by this checkpoint.
