# Creator Momentum V1 — implementation and acceptance

2026-11-26 · `feat/listening-activation-v1` · HEAD remains `aef8094`.
Extends the uncommitted Listening Intelligence V1.1 work; no commit, configuration, database,
index, dependency or deployment changes. The pre-existing Mongo disposable-name fix and
`.vscode/settings.json` are preserved. This guide supersedes V1.1's blank-scenario description.

## Working journeys

- Library → recording More → Listening performance; Projects → Manage presentation & publishing
  → Listening performance. Next.js links preserve the shared app/player during navigation.
  Snapshot selection follows URL track/World changes without a separate data request.
- Listening → compare tracks by qualified plays or seconds → inspect a recording/World in the
  same owner-scoped report. Ranking is descending metric, seconds, stable key; bars are the
  selected metric divided by the leading value, not a popularity score.
- Goals → name, plays/hours/sessions, preset or custom target → save/remove → observe progress.
  One goal per reporting period (7/30/90 days). Definitions use owner+period sessionStorage keys;
  no metrics are persisted. Missing owner identity/storage falls back to this view only.
  Account/window changes remount the editor. No database writes, XP or financial awards.
- Progress = min(100, current / target × 100); remaining = max(0, target − current).
  Hours = seconds/3600. Positive targets capped at 1 billion; plays/sessions must be integers.
  The completion card is recomputed from the current rolling window, not earned forever.
- Opportunities → metric and window → suggested action → snapshot evidence for track/World.
  World leader uses listening seconds; track and entry surface use plays; Realm uses seconds.
  Explicit-skip review requires at least 20 starts, 5 skips and 50% skip share. This is a product
  heuristic, not statistical confidence, early-exit measurement or evidence of dissatisfaction.
- Revenue Explorer opens at an explicitly fictional 1,000 streams × $0.003 = $3. No internal
  plays feed it. Spotify illustrative, Apple historical and Custom modes remain editable.

## Financial sources and limits

Verified source pages, not verified 2026 median payouts:

- [Spotify Loud & Clear](https://loudandclear.byspotify.com/faqs/i-heard-spotify-pays-a-fraction-of-a-penny-per-stream-is-that-true/): streamshare, not a fixed per-stream payment. The $0.003 UI preset is explicitly a COSMIC illustration, not a source-derived Spotify average.
- [Apple Music royalty disclosure](https://artists.apple.com/support/1124-apple-music-insights-royalty-rate), published June 2, 2021: $0.01 average for individual paid subscriptions in 2020, including label and publisher royalties. It is NOT recording-only revenue, artist take-home or a current universal rate.

Scenario = creator-editable hypothetical external eligible count × assumed USD amount.
Fees, territories, eligibility, subscription mix, publishing/label splits and taxes matter.
Actual royalty statements and commerce earnings remain unavailable, never inferred as $0.
No assumptions are persisted. `serviceEngagements.js`, `servicePaymentMode.js` and
`commerceCatalog.js` already support guarded service payment/provider handoffs; they are not
an all-creators earnings ledger. A future earnings view must separate reconciled charges,
refunds/disputes, fees and merchant settlement from independently imported royalty statements.
Affiliate/merchant clicks are not sales. No commerce or financial integration changed here.

## Scope boundaries

Existing PracticeQuest stores dated repetition goals; SacredYes stores dated commitments.
Neither is reused as an analytics goal or granted XP. Listening achievement recognition is
period-based only. Profile-completion, historical publishing, World-building achievements,
release-activity goals and share/export cards remain deferred: this report does not supply
trustworthy lifecycle history or profile evidence. Existing onboarding/readiness operations
remain the authority, rather than inferring achievement from a listening count.

Snapshot provides plays, minutes, starts, skips and window. The report does not contain
per-track World/Realm metadata or historical membership; the UI explicitly redirects to the
catalog rather than guessing a relationship. A missing snapshot means no match in the capped
report, not zero audience or an ownership conclusion. Breakdowns remain capped at 100.

The report is tied to its authentication request identity before rendering, and aborted
responses cannot replace current data. Actual owner filtering remains server-side. No new
API, aggregation, models, permission rules or telemetry introduced.

Completion remains unavailable without trusted duration. Growth comparison remains unavailable
without equivalent coverage history. Sessions are not people; own eligible listening can count.
No promotional timing, demographics, prediction, external stream count or revenue is inferred.

## Privacy inspection and future two-tier research (not activated)

The existing root ListeningObserver and compact native-dialog control are unchanged. Consent
is read from sessionStorage after mount, survives normal same-tab navigation/refresh, and
is not cross-device persistence. A fresh independent tab starts unset; browser duplicate/opener
behavior can copy sessionStorage, so this is not a promise that every new tab resets consent.
Storage failure falls back to memory. DNT/GPC blocks collection; saved consent can still be
withdrawn. Changing a choice does not call player controls. Existing tests cover opt-in,
withdrawal, blocked browser preference, modal callbacks and instrumentation cleanup. Actual
new-tab, screen-reader and mobile browser acceptance was not performed.

Future design for separate approval:

1. Minimal aggregate-only tier: if applicable law permits, promptly aggregate coarse counts,
   no retained per-listener attempts, session linking, cross-site IDs, sequence histories or
   demographic segmentation. Define deduplication tradeoffs, small-group suppression, very short
   transient retention and abuse protection without fingerprinting. Explain purpose and provide
   an objection control before activation. It cannot reuse current linked attempts and simply
   rename them anonymous. Accuracy and replay/session analysis would be reduced.
2. Enhanced tier: retain explicit consent and existing bounded attempt evidence, short session
   identities, 90-day retention and withdrawal. Keep coverage labels separate; do not sum the
   two tiers if the same play can appear in both. No comparable-growth claim across a switch.

[ICO guidance on exceptions](https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/guidance-on-the-use-of-storage-and-access-technologies/what-are-the-exceptions/) describes a narrow statistical-purpose exception with transparency and easy objection requirements. It does not establish that COSMIC's creator-performance purpose qualifies, or settle rules in other jurisdictions. Review purpose, device access, hosting logs, personal-data processing, lawful basis, retention and applicable jurisdictions with qualified counsel. No legal-compliance claim or notice-only collection is implemented.

## Verification and owner acceptance

Automated tests use synthetic data/mock storage only. No real catalog writes or authenticated
browser acceptance. Preserve the earlier Christopher-reported local milestone separately.

Owner checks:
1. Play a song, open Library More → Listening performance. Verify playback continues, correct
   recording selected, period change updates evidence. Try Projects' equivalent World link.
2. Compare plays/time; verify relative bars against report values and Realm 0 vs Unassigned.
3. Save a 7-day goal, reload, switch 30 days and back, edit/remove; switch to a different
   authenticated creator and confirm no goal/report crossover. Verify blocked storage fallback.
4. Target below current activity shows tasteful reached state; raising target returns to in-progress.
   This never adds XP and is not historical achievement. Inspect long names and 390px layout.
5. Initial scenario clearly says example, $3; Apple selects historical $0.01 with combined-rights
   caveat; custom invalid/negative input produces no result. Reload resets financial assumptions.
6. Keyboard selects/forms/details, visible focus, dialog Escape/Tab return, reduced-motion setting,
   consent enable/decline/withdraw while playing, DNT/GPC, refresh and independent/duplicated tabs.
7. Foreign track/World query key must show no matching report entry, never fetch another owner's
   record. Sparse/empty/API failure should remain distinct.

## Next nine priorities

| # | Priority / value | Dependencies / size | Acceptance |
|---|---|---|---|
| 1 | Independent second-creator acceptance / isolation trust | Existing app, two authorized disposable identities / small | A/B create, publish, listen, report and goal isolation; private sources excluded; no playback interruption. |
| 2 | Trusted source duration / truthful completion | Source-versioned metadata and access policy / medium | Full and preview correct; replacement invalidates metadata; 80%/90% thresholds verified. |
| 3 | First authorized service transaction / revenue evidence | Current commercial mode/provider setup, approved terms / operational medium | Scope → verified payment → booking → delivery/refund reconciliation; no analytics-derived revenue. |
| 4 | Controlled production analytics / real audience learning | 1, privacy review, explicit configuration approval / medium | Index/origin/flag readiness, logs/retention review, abuse monitoring and kill switch. |
| 5 | Cross-device goal persistence / continuity | Approved owner-scoped storage and concurrency / small–medium | A/B denial, validated targets, reliable edit/reload; no new reward engine. |
| 6 | Coverage-aware period comparisons / trustworthy trends | Collection availability history and retention design / medium | Equal periods only; gaps/disabled collection suppress growth. |
| 7 | Publication/profile achievement evidence / creator motivation | Existing readiness + reliable lifecycle events / medium | Current state vs historical achievements explicit; no duplicate XP or false streaks. |
| 8 | Verified earnings read model / business clarity | Commerce reconciliation, approved statement ingestion / medium–large | Gross/net/refunds/royalties distinguished, owner-isolated, auditable source and currency. |
| 9 | Realm Echo arcade prototype / useful discovery | Licensed/eligible sample set, explicit isolated scope / medium | Accessible memory loop, no unconsented telemetry, no stakes or economic rewards. |

**Recommended next major milestone: independent second-creator acceptance.** One-creator
local listening is reported successful; it does not prove end-to-end independent creator
boundaries. Duration is the next bounded engineering step. Commerce needs operational
acceptance; production analytics requires explicit approval. Arcade is deliberately later.

## Future prototype: Realm Echo

One short, original audio-memory game: hear a sequence of two to five creator-approved motifs,
repeat via large keyboard/touch pads, receive deterministic accuracy feedback, then optionally
open the credited recording or Realm. Offer a parallel visual-sequence mode, adjustable pace,
replay, reduced motion and no timed elimination. No cash prizes, paid chance, wagering or tokens.

Technical scope: one isolated development route, pure sequence reducer, fixed licensed/approved
fixtures, existing Realm themes and shared player adapter. No new audio authority or catalog
publication rule. Game auditions must be excluded from qualified listening by explicit source
policy before any public release. No automatic XP; begin with session-only cosmetic recognition.
Estimate one bounded prototype plus accessibility/playback acceptance (roughly 3–5 engineering
days, not a delivery commitment). No arcade platform, wallet or marketplace dependency.

## Changed files in this increment

- `frontend/src/app/creator/listening/page.tsx`
- `frontend/src/app/creator/library/page.tsx`
- `frontend/src/app/creator/projects/page.tsx`
- `frontend/src/components/listening/ListeningPerformance.tsx`
- `frontend/src/components/listening/listeningPerformance.module.css`
- `frontend/src/components/listening/CreatorGoals.tsx` (new)
- `frontend/src/components/listening/RevenueScenario.tsx` (new)
- `frontend/src/components/listening/ReleasePerformance.tsx` (new)
- `frontend/src/lib/listeningInsights.ts`
- `frontend/tests/listeningDashboard.test.cjs`
- `docs/creator-momentum-v1.md` (new)

The remaining V1.1 uncommitted privacy files and its documentation are preserved.

## Proposed combined checkpoint — do not run without review

```sh
git add frontend/src/components/listening frontend/src/lib/listeningInsights.ts frontend/src/app/creator/listening/page.tsx frontend/src/app/creator/library/page.tsx frontend/src/app/creator/projects/page.tsx frontend/tests/listeningDashboard.test.cjs frontend/tests/listeningPrivacy.test.cjs docs/listening-intelligence-v1.1.md docs/creator-momentum-v1.md
git diff --cached --check
git diff --cached
git commit -m "feat: connect creator momentum goals and listening performance"
```

Intentionally excludes unrelated `.vscode/` and the separate existing disposable Mongo test fix.

## Final automated results

- 74 frontend tests passed: listening measurement/client/observer/privacy/dashboard/goals,
  shared player, Realm Music V2, listener navigation, Library cleanup and Projects.
- 26 backend listening validation/ownership/report fixture tests passed. No backend code changed.
- TypeScript `tsc --noEmit --incremental false` passed after final nullable search-param fix.
- Changed-file ESLint: zero errors, five existing Library/Projects image/hook warnings. New
  listening components passed lint. No unrelated warning cleanup.
- Final isolated production build passed. An intermediate build caught nullable search params;
  corrected with optional access and added a regression. Existing repository-wide warnings remain.
- `git diff --check` and new-file whitespace checks passed.
- Browser, authenticated A/B, real database, mobile-device and screen-reader acceptance NOT run.

Commands (frontend working directory, Node 24.22.1):

```sh
node --test tests/listening*.test.cjs tests/playerPresentation.test.cjs tests/realmMusicV2.test.cjs tests/listenerFreedom.test.cjs tests/projectWorkspaceView.test.cjs tests/libraryCleanup.test.cjs tests/publicProjects.test.cjs
node node_modules/typescript/bin/tsc --noEmit --incremental false
node node_modules/eslint/bin/eslint.js src/components/listening/*.tsx src/lib/listeningInsights.ts src/app/creator/listening/page.tsx src/app/creator/library/page.tsx src/app/creator/projects/page.tsx
```

Backend fixtures (repository root):
`node --test backend/tests/listeningAttempts.test.js backend/tests/listeningReport.test.js`.
Build: copied source without `.env*`/`.next*`, linked existing dependencies, ran `next build`
in `/private/tmp/cosmic-momentum-build.Lv5px1/frontend`; final log:
`/private/tmp/cosmic-momentum-build.Lv5px1/build-final.log`.
No running app build output or server was replaced. Google Fonts network access succeeded.
