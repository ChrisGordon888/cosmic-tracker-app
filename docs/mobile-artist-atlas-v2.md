# Living Artist Atlas V2 — implementation and acceptance

Branch: feat/listening-activation-v1. No commit, staging, data mutation, configuration change or deployment.

## Cause and reuse

V1 used the same fixed six-slot diagram for songs and Worlds. Membership did not determine
World placement; pages hid relationships, and World selection switched modes and reset the view.
Desktop publicArtistScene already uses the canonical Realm identities and actual shared-World
membership, but its overview is deliberately sparse and it does not render separate World objects.
Its Three.js camera/render loop is retained unchanged. Mobile uses the same public DTO, Realm
normalization, World membership and parent playback authority, with a different 2D layout appropriate
to upright touch navigation. It does not claim to share desktop coordinates.

## Implemented

- Deterministic ID-ordered World clusters. Single-Realm clusters occupy their Realm sector;
  mixed/unassigned associations occupy a neutral sector without inventing a dominant Realm.
  World accents expose every actual member Realm. Standalone songs remain independent clusters.
- Stable song positions around their actual parent World, derived from the complete public projection.
  Filtering does not recalculate positions. No popularity score or fabricated song relationship.
- Continuous bounded field; no primary pagination. Screen-space decluttering bounds visible nodes
  and labels. Zoom reveals detail; the collapsible destination index can focus every eligible item.
- Songs/Worlds preserve camera state when switching. Selecting a World keeps the perspective,
  focuses its location and exposes actual member songs, a compact public World link and All Worlds.
  The parent still owns filtering and the shared queue. No audio or analytics code was added.
- One-pointer pan; two-pointer midpoint-relative pinch; bounded zoom .08–1.8; Recenter; drag/tap
  suppression and pointer cancellation. Upright camera, no idle animation loops. Existing reduced
  motion preferences disable focus transitions. CSS artwork, shadows and layered glow provide depth.
- Realm/World changes now push URL history; popstate restores validated public filters without
  autoplay. Invalid/private World IDs cannot add records. Realm 0 remains distinct from unassigned.
- Desktop Three.js behavior, complete catalog, listening consent, source attribution and MiniPlayer
  remain on their existing paths. The lightweight stage is also the WebGL failure fallback.

## Verification scope

Automated fixtures exercise deterministic layout, membership, Realm 0, decluttering, pinch math,
World focus, pan/click suppression, shared player callback, safe URLs and desktop fallback.
Browser history wiring is source-asserted, not a real browser back/forward acceptance result.
The in-app browser attempt to localhost:3000 timed out. No screenshots, physical-device performance,
Safari gesture acceptance or visual approval is claimed. No populated catalog was modified.

## Owner acceptance

At 320, 375, 390 and 430px:
1. Open a public artist with one and several Worlds. Switch Songs/Worlds; playback and camera should
   not restart. Check labels, artwork, multi-Realm accents and absence of numbered pages.
2. Tap a World. Confirm its member songs and compact Enter World action. Tap a song and verify the
   shared MiniPlayer track, queue and playback controls. Return via All Worlds.
3. Drag, release over a song, and confirm no accidental playback. Pinch about an off-center point;
   check zoom bounds, pointer lift/cancel, Recenter and normal page scrolling outside the field.
4. Find an offscreen destination through the index, zoom and pan to nearby content. Check long titles
   and 30/100-song fixtures. Review decluttering and zoom limits visually before accepting art direction.
5. Copy a World/Realm link. Reload and open on desktop; use Back/Forward across multiple choices.
   Verify correct filters, no autoplay, Realm 0, invalid/private references and excluded recordings.
6. Keyboard through controls/index/nodes. Test reduced motion and WebGL-unavailable fallback.
7. Desktop: confirm original Three.js camera, Realm focus, catalog Focus in Atlas and playback.
8. Decline/withdraw analytics consent and confirm unchanged listening behavior.

## Limits and next opportunity

No inertial pan, automated rotation or true mobile 3D. Index is an accessibility/navigation aid,
not a second playback list. Extremely dense catalogs need owner visual review of decluttering;
no real battery, touch latency or memory profiling is claimed. The next useful improvement is
founder-reviewed artwork and label composition after actual iPhone/Safari acceptance, before
adding new immersive features.

## Proposed checkpoint only

Review staged files first; do not include existing Listening/Momentum or Mongo test changes.

```sh
git diff --cached --name-only
git add frontend/src/components/artists/ArtistAtlas.tsx frontend/src/components/artists/ArtistStage.tsx frontend/src/components/artists/MobileArtistAtlas.tsx frontend/src/lib/artistAtlasNavigation.ts frontend/src/lib/mobileAtlasField.ts frontend/src/styles/artistUniverse.css frontend/tests/mobileArtistAtlas.test.cjs docs/mobile-artist-atlas-v1.md docs/mobile-artist-atlas-v2.md
git diff --cached --check
git diff --cached
git commit -m "feat: evolve mobile artist atlas into continuous World discovery"
```

## File inventory

This pass changes existing, uncommitted V1 files:
- frontend/src/components/artists/ArtistAtlas.tsx
- frontend/src/components/artists/ArtistStage.tsx
- frontend/src/components/artists/MobileArtistAtlas.tsx (still untracked)
- frontend/src/lib/artistAtlasNavigation.ts (still untracked; obsolete six-slot helpers removed)
- frontend/src/styles/artistUniverse.css
- frontend/tests/mobileArtistAtlas.test.cjs (still untracked)

New in V2:
- frontend/src/lib/mobileAtlasField.ts
- docs/mobile-artist-atlas-v2.md

Existing untracked docs/mobile-artist-atlas-v1.md is preserved as the prior checkpoint record.

Unrelated pre-existing changes preserved:
- backend/tests/listeningMongo.integration.test.js
- frontend/src/app/creator/library/page.tsx
- frontend/src/app/creator/listening/page.tsx
- frontend/src/app/creator/projects/page.tsx
- frontend/src/components/listening/ListeningObserver.tsx
- frontend/tests/listeningDashboard.test.cjs
- .vscode/settings.json
- docs/creator-momentum-v1.2.md
- docs/creator-momentum-v1.md
- docs/listening-intelligence-v1.1.md
- frontend/src/components/listening/CreatorGoals.tsx
- frontend/src/components/listening/ListeningPerformance.tsx
- frontend/src/components/listening/ListeningPrivacy.tsx
- frontend/src/components/listening/ReleasePerformance.tsx
- frontend/src/components/listening/RevenueScenario.tsx
- frontend/src/components/listening/listeningPerformance.module.css
- frontend/src/lib/listeningInsights.ts
- frontend/tests/listeningPrivacy.test.cjs

## Final results (2026-11-28)

- 36 focused frontend fixture tests passed (11 Mobile Atlas tests plus desktop/catalog/player/listening regressions).
- 13 backend public projection fixture tests passed; no database connection or record changes.
- TypeScript passed; final isolated Next production build passed, including type/lint and route generation.
- Changed-file lint: zero errors, one existing ArtistAtlas selected-artwork image warning.
- Build retains unrelated existing lint warnings; hierarchy tests retain the Three CJS warning.
- git diff --check passed. Nothing staged or committed; HEAD remains aef8094.
- Final build log: /private/tmp/atlas-v2-build-final.log. Test log: /private/tmp/atlas-v2-final-tests.log.
- Running app build output was not overwritten. Browser/real-device acceptance remains outstanding.
