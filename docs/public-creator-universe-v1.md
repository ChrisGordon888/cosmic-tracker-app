# Public Creator Universe V1

Implemented on `feat/public-creator-universe-v1`, based on `8be2097`. Canonical route: `/artists/{creatorId}` (existing owner ID, not a new identity). Profile slugs are only unique per owner, so they are not used as global artist addresses. The first public profile by stable ID supplies the identity when an owner has multiple profiles. With no public profile or an ineligible/suspended owner, the Universe is unavailable.

## Delivered
- Public name, tagline, biography and eligible public profile images; featured World first.
- Artist Atlas: six real selectable song targets, actual Realm colors, World filters, search and the complete list alternative. The scene indicates artist/World membership, not inferred song relationships. No private Intelligence query/import or additional rendering dependency.
- Listen delegates to the existing MusicPlayerProvider with canonical `release-{trackId}` identities and actual Realm values (0 and unassigned stay distinct). The entire anonymous-playable artist queue is available; gated songs link to the existing song experience.
- Public World cards and canonical song/World links; associated published Media using existing click-to-load MediaPresentation; eligible studio offerings link to existing Shop pages.
- Contextual artist links from the featured Nexus World, Release World navigation and public song page. Existing Profile publication control now explains catalog visibility and links to the public Universe.
- Error/retry, unavailable and intentional empty states; scoped responsive CSS, native keyboard buttons, list alternative, reduced-motion rule and no continuous animation. Mobile retains the full list and six bounded targets.

## Server boundary
`backend/lib/publicCreatorUniverse.js` supplies a new explicit GraphQL projection. It performs reads only, no scheduled publication, editorial initialization or mutation. Public creator identity plus eligible owner is required. World reads are owner-scoped and restricted to public active/released Worlds; draft, scheduled, private, unlisted and archived Worlds do not enter this surface. Tracks are owner-scoped public/Listed, non-vault/test/non-archived, playable/preview and not future-gated; attached tracks require a qualifying owned parent. A creative lifecycle such as demo/mastered is not independently treated as a publication decision: explicit public/Listed visibility and playback/date gates govern songs.

Only projection fields exist in the GraphQL public types: no owner email, rights notes, Paths, experiments, internal contexts, source filenames or engagements. Preview exposes preview audio only. Signup/premium tracks never receive audio URLs here, even for an authenticated owner request. This V1 intentionally uses anonymous permissions for everyone. Profile asset URLs require owner-scoped public image/cover assets attached to qualifying Worlds; cover asset references are similarly checked. Existing published direct cover URLs retain their existing publication semantics. No private Blob delivery claim is made.

Media and commerce currently belong to the configured studio operator. The Universe respects that existing restriction rather than inventing per-creator commerce. Published media referencing unavailable Worlds/tracks is omitted; draft/invalid/disabled-provider offerings are omitted through existing commerce validation. Other creators get their music/Worlds without Christopher’s services attached to them.

## Reuse and changes
Reused: CreativeProfile, User eligibility, ReleaseWorld/ReleaseTrack/ReleaseAsset, catalog privacy treatment, commerce provider validation, CommerceMedia, existing MediaPresentation, `playerRealm`, MusicPlayerProvider, song and World routes. New: public projection/query, ArtistAtlas, public artist route, small queue/filter adapter and scoped CSS. Private Intelligence’s spatial language informs the composition; its data/analysis engine is deliberately not reused publicly.

No model/collection/migration, new dependency, private-data copy, editorial change or automatic publication. No production/staging data was written.

## Verification
- 26 focused backend tests passed: 7 new Universe/schema/isolation tests plus existing Public Projects, Canon and sampler regressions. An initial run from repository root hit a relative-path test harness error; rerun from backend passed all 26.
- 5 frontend tests passed: queue mapping, filtering, 100-song bounded presentation, empty state and actual Listen callback delegation to a mocked shared player.
- TypeScript and backend syntax passed; diff check passed.
- Changed-source lint: zero errors, nine warnings (three new unoptimized image warnings, six existing Nexus/World warnings).
- Affected frontend production build passed in an isolated copy. First build found a disallowed extra page export, which was removed; corrected build passed. Existing repository-wide lint warnings remain.
- Browser attachment timed out. A fictional static layout was prepared outside the repository, but no browser screenshots, 390px rendered acceptance, real audio or authenticated/database acceptance are claimed. Temporary preview server stopped. Tests use fixture models and mocked player, not live records.

## Populated COSMIC walkthrough
1. Run the updated backend and frontend together in the intended development/staging environment. Backend GraphQL additions must be available before the updated public frontend queries. Do not deploy as part of this walkthrough.
2. Sign in normally → Creator Profile. If its existing saved identity is public, use **View your public artist universe**. Do not toggle real publication just to test this feature; use disposable staging content for publication-state tests.
3. Open the copied URL signed out. Verify approved name/bio/artwork, published Worlds and Canon-first public/Listed songs against the existing catalog. Private/scheduled/draft parents and protected songs must be absent. Missing publicly approved profile artwork intentionally uses the atmospheric fallback.
4. Select a World pill; select a song node or list item; Listen. Verify MiniPlayer identity, pause/resume and actual Realm, then open the song/World. Test the shared player while moving between these existing pages.
5. Switch Atlas/List, search, select an overflow song, clear search and return to All music. Check keyboard focus/Enter/Space and 390px narrow layout, long titles, complete-list reachability and MiniPlayer clearance; repeat with reduced motion.
6. From featured Nexus World and a public World/song, follow Artist universe. Existing editorial placements and their queues should be unchanged.
7. Verify only this creator’s approved Media/offer links appear. Media remains click-to-load; no commerce actions are fired by viewing the Universe.
8. With fictional isolated fixtures: compare creators A/B; withdraw profile visibility, private/archive/schedule a parent and protect/future-gate a song. Fresh anonymous reads must omit withdrawn content. Also test empty eligible creator and network failure/retry.

Outstanding acceptance: actual populated-account content, browser visual review and real shared playback. No share-image/SEO system, autoplay, 3D engine, collaboration permissions, private Intelligence publishing or commercial expansion was added.
