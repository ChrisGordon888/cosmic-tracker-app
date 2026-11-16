# V1.6 — personal Artist Universe curation

Branch `feat/public-creator-universe-v1`. No populated database changes, migrations, browser automation, secrets, push, merge or deployment. All new persistence/authorization acceptance is fixture-based, not a real account write.

## V1.5 recovery

Preserved audio compatibility (`777df0b`, protected-endpoint follow-up `59d09ac`) and publication layout (`17d6e5b`). Completed/checkpointed Intelligence anchors and the interrupted handoff at `df67c4d`.

Build status remains **blocked**: isolated V1.5 compilation/type checks succeeded, but `/services/inquire` failed prerendering with a missing React Client Manifest module. A fresh V1.5 directory and untouched `86d5cf2` V1.4 baseline reproduced it. Initial restricted-network build also encountered Google Fonts DNS failure. V1.6 reproduced the same Services failure after compilation/type/lint stages. Do not claim a full passing build or release readiness. Diagnose the build environment/bundler separately; Services source was not modified to mask it.

## Preferences and safeguards

Both ReleaseTrack and ReleaseWorld gain optional `artistUniverseIncluded` Boolean. Null/unset means included **by preference**, preserving existing eligible presentation without migration. False is an explicit exclusion; true is explicit inclusion. Inclusion never overrides identity, account, visibility, catalog treatment, dates, public access, audio or parent lifecycle.

Dedicated `setTrackArtistPresentation` and `setWorldArtistPresentation` GraphQL mutations require an active authorized creator and an exact owner/version match. The helper updates only the preference (plus normal timestamp behavior). It accepts both ISO and GraphQL numeric timestamp strings. Stale versions, other owners and inactive/anonymous actors cannot save. Preference fields on other public record types resolve only for the owner.

No Canon/Listed/Private/Sandbox, Realm, release membership, official soundtrack, Nexus selection/review, profile or World publication field is changed. No duplicated records, bulk operations or migration.

## Authoritative public projection

`backend/lib/publicCreatorUniverse.js` applies exclusion before assembling the Artist DTO. All consumers—Atlas, List/Search, counts, direct play, World tracklists/queues and artist-associated media—receive the same filtered tracks. Explicit inclusion cannot return a private/ineligible track. Restricted-access tracks are now omitted from this Artist DTO entirely rather than retained as metadata with null audio. Separate World/Realm/Nexus queries remain unchanged.

World preferences govern cards/featured World references, not independent song preferences:
- A hidden World has no artist-page card, World artwork card, featured reference or expandable tracklist.
- Its otherwise eligible, included songs can remain. Their artist-page `worldId` becomes null so they do not retain hidden World grouping/artwork through that DTO. The real stored association remains untouched.
- An excluded song never appears through an included World's artist tracklist/queue.
- A World card's public title/summary remains independently authored content; preference filtering is not text redaction.
- Profile avatar/hero assets remain separately authorized profile choices; hiding a World card does not remove a profile image merely because it originated in that eligible World.
- Independently published World URLs remain accessible under their existing rules; personal exclusion is not global unpublication or file revocation.

## Creator controls

`ArtistPresentationControl` is shared by Library rows, focused Manage, selected private Intelligence and World controls. It shows Included/Excluded/default, offers one deliberate change, and reports save failures. It calls only the dedicated mutations, refreshes/revalidates and disables saves without a loaded version. Record eligibility remains a separate message; “Included” is not a claim of public playback.

Library retains Play/Manage/More, filters and sorting. **Listen & curate Artist Universe** uses the current filtered order, Previous/Next and the existing `playLibraryTrack`/MusicPlayerProvider. Navigation changes only the review selection; Listen deliberately starts/toggles audio. It displays Realm/World, preference and known eligibility reasons; Manage opens the existing focused requirements panel. No new audio element or bulk mutation.

World-card preference is available in Projects and Library's World presentation controls. It explicitly explains that separately included songs can remain. Private Intelligence's selected-record control uses the same saved data and links to Library eligibility; it does not change camera/focus, collection inclusion, Paths, Compass, experiments or playback.

Terminology: Artist Universe = personal shareable catalog; Realm assignment = creative home; official soundtrack = curated platform placement; Nexus = separately selected discovery. Existing editorial routes and permissions are preserved; no new submission process.

## Checkpoints and file groups

- `1d606dd`: model/schema, owner/version helper and authoritative projection, backend tests.
- `815e048`: shared control and private Intelligence query/integration.
- `9545edf`: Library/Projects/Manage controls, filtered catalog listening review, timestamp compatibility and frontend/backend regressions.
- Documentation closeout is a separate commit.

Core files: `backend/lib/artistPresentation.js`, `backend/lib/publicCreatorUniverse.js`, `backend/models/{ReleaseTrack,ReleaseWorld}.js`, `backend/schemas/index.js`, `backend/resolvers/index.js`; frontend `components/creator/{ArtistPresentationControl,CatalogArtistReview,PublicCurationReview}.tsx`, `components/intelligence/IntelligenceWorkbench.tsx`, `graphql/intelligence.ts`, `app/creator/{library,projects}/page.tsx`.

## Verification and limitations

32 distinct relevant backend checks passed across presentation, public projection, audio, lifecycle, public projects and independent Realm/sampler suites. One existing project schema test initially failed from repo-root cwd; rerunning its suite from backend passed. 43 frontend checks passed across presentation control/review, schema documents, Library, artist queues, private scene geometry/collections and shared player behavior. Synthetic 55-record review fixture verifies bounded single-record UI and existing player callback.

TypeScript, backend syntax and diff checks passed. Changed-file lint had no errors and four existing image/hook warnings. Three.js test import retains its CommonJS deprecation warning. Production build: **failed**, as described above. No Chrome or other browser automation; no authenticated persistence, mobile layout or actual artist-page playback success claimed.

Backend schema must be available before using the new frontend queries. This is a compatibility requirement for a future authorized release, not permission to restart servers or deploy now. Optional fields need no data migration.

## Owner-only acceptance, including Mula

First use disposable staging records and normal creator authentication:
1. Open Library with at least two public-eligible tracks, one Private and one restricted. Unset preferences display Included (default); private/restricted content must remain absent from the anonymous Artist page.
2. Exclude one eligible song. Refresh Library and selected-song Intelligence: both show Excluded. Anonymous Atlas/List/Search/counts and all artist-page World queues omit it. Verify its private Library/Intelligence record, Realm, membership and publication classifications are unchanged.
3. Re-include deliberately; public eligibility still applies. Test stale-tab save failure and an unrelated creator's denied mutation. Do not grant permissions to bypass a denial.
4. Exclude a World card. The artist card/featured reference disappears; independently included songs can remain without World grouping. Its separate published URL continues to work. Re-include only if desired.
5. Filter/sort Library, enter Listen & curate, move Previous/Next, choose Listen and save single-item preferences. Confirm queue/MiniPlayer synchronization and no auto-save on navigation. At 390px and desktop check wrapping, keyboard focus, buttons and player clearance.
6. Confirm pause/reduced motion, selection and saved experiments in Intelligence survive preference refresh. No new public eligibility should result from a hidden-collection setting.
7. Only when intentionally choosing your real presentation: find Mula and press Exclude in Library or Intelligence. This is an owner action, not a script run. Refresh the signed-out artist page and its Glory & Command tracklist. Mula should be absent there while its separately published World, Realm and Nexus eligibility remain governed by their existing rules. No real Mula change was made during this pass.
8. Keep the build blocker separate from functional staging acceptance; resolve it before any production release authorization.
