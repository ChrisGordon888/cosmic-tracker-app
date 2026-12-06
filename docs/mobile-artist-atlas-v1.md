# Public Artist Universe — Mobile Atlas V1

2026-11-28 · `feat/listening-activation-v1`. Existing Listening Intelligence / Momentum,
Mongo disposable-test fix and VS Code settings preserved. No data, configuration, permissions,
publication, dependency, commit or deployment changes.

## Architecture and experience

ArtistAtlas remains the single authority for public songs, World/search/Realm filters,
selection and shared `artistQueue` → `playOrToggleTrack`. MobileArtistAtlas is a rendering and
input adapter inside ArtistStage, not a second catalog/player. It receives only the already
public ArtistUniverse projection. No private Intelligence queries or inferred relationships.

Desktop retains UniverseScene, camera/focus and live connection hierarchy. Phones at <=600px
and desktop WebGL failure use the same lightweight SVG/HTML fallback. The old deliberate mobile
stage suppression/catalog auto-opening is removed. Explore Music remains available and collapsible.

- Upright 320px mobile stage, static atmosphere and central artist/selected-World identity.
- Six real targets maximum per page; all songs/Worlds remain accessible through pagination.
  One-to-four target layouts are centered/adaptive; larger pages use bounded two-sided positions.
- Songs carry established Realm colors; World nodes use neutral gold rather than inventing a
  single Realm identity for multi-Realm Worlds. Labels have full accessible names; visual labels
  are clamped to two lines. Selected song detail exposes the complete title and normal actions.
- Songs/Worlds mode controls. Selecting a World clears the Realm filter, shows its projected
  music and does not start playback. Selecting a song uses the existing public queue.
- Drag pan bounded to +/-100px; zoom buttons clamp 1–1.8x; Recenter restores transform only.
  No hover dependence, spinning, animation timers, canvas, WebGL or pixel-ratio buffers in mobile.
  Pinch zoom is not implemented; explicit 44px controls are provided. Drag suppresses accidental
  playback clicks; keyboard interaction clears gesture suppression.
- Lines mean artist→published World/song or selected World→member song; no song-to-song inference.
- Existing Realm controls and complete catalog are retained. Choosing a Realm synchronizes the
  parent filter and share URL. Selected-song focus continues through the existing stage request.

## Sharing, privacy and playback

Canonical path: `/artists/{publicCreatorId}?world={projectId}&realm={realmId}#music`.
World IDs must exist in the public projection; invalid/stale/private references are ignored.
Realms accept only the six established IDs (including 0), plus `unassigned`. Invalid values
fall back to All Realms. A valid empty combination shows an empty state, never fabricated music.
Both desktop/mobile read the same URL state; copying never includes search text or private data.
Copy has a normal public-link fallback if clipboard access fails. Changing filters replaces the
current URL without a full navigation; shared link uses Next.js Link to preserve the provider.

The existing backend projection still filters owner, identity, publication, protected/private
children and included Worlds. Deep links perform no additional queries or access grants.
Playback keeps `release-{id}`, actual Realm and World identity, public artist origin and existing
consent/measurement path. No new audio element or analytics event. Consent UI is unchanged.

## Verification and limits

34 targeted frontend tests passed across mobile Atlas, desktop geometry/hierarchy, artist-page
eligibility, shared player and listening privacy/client/observer. Nine new tests cover safe
links/Realm 0, geometry at 320/375/430 logical widths, 0/1/5/9/100 tracks, pagination, zoom/recenter,
World selection, actual Atlas→shared-player callback, gesture suppression, desktop scene/fallback
and small-count layout. Backend publicCreatorUniverse: 13 fixture tests passed, including
owner/private isolation, revocation, schema, orphan/protected exclusion and featured ordering.

TypeScript passed. Changed-file lint: zero errors; one existing selected-artwork `<img>` warning.
Final isolated production build completed successfully, including static page generation and
route output. Build log: `/private/tmp/cosmic-mobile-atlas-build.zbDqrQ/build-final.log`.
Repository-wide lint warnings remain; the running application's build output was not replaced.
Existing Three CJS deprecation warning appears in hierarchy tests. No unrelated cleanup.
No authenticated browser, screenshot, physical-device, Safari gesture or battery profiling
acceptance was performed. Logical geometry/SSR tests are not visual device acceptance.
The entire legacy frontend suite was not run; focused tests above are the verification boundary.

Commands (frontend directory, Node 24.22.1):

```sh
node --test tests/mobileArtistAtlas.test.cjs tests/artistCatalogLayout.test.cjs tests/artistHierarchy.test.cjs tests/artistPageState.test.cjs tests/listeningClient.test.cjs tests/listeningObserver.test.cjs tests/listeningPrivacy.test.cjs tests/playerPresentation.test.cjs
node node_modules/typescript/bin/tsc --noEmit --incremental false
node node_modules/eslint/bin/eslint.js src/components/artists/ArtistAtlas.tsx src/components/artists/ArtistStage.tsx src/components/artists/MobileArtistAtlas.tsx src/lib/artistAtlasNavigation.ts
```

Backend (root): `node --test backend/tests/publicCreatorUniverse.test.js`.
Build uses an isolated source copy without `.env*`/`.next*`, existing dependencies linked,
Google Fonts network access; active app/server output remains untouched.

## Owner acceptance

1. Open a public artist at 320, 375 and 430px. Confirm stage/controls fit, title labels are useful,
   page scroll works outside the interaction stage, selected detail and MiniPlayer do not overlap.
2. Tap Realm 0 and another Realm; check music matches. Worlds → choose a public World → tap song.
   Confirm one shared player, actual Realm, normal pause/resume and full queue continuity.
3. Paginate a large catalog; pan, zoom +/- and Recenter. Drag across a song must not audition it.
   Use keyboard Tab/Enter for all controls; disabled audio must not be playable.
4. Copy a Realm/World link; open in another signed-out browser and desktop. Verify same filters,
   no auto-play. Invalid/private World ID must not reveal any private record.
5. Desktop: confirm Three.js camera/focus/playback and Realm filtering. Force WebGL unavailable
   only in a disposable browser context: lightweight view must still work.
6. Reduced-motion preference: no mobile ambient animation; desktop keeps its existing reduced
   behavior. Decline/withdraw listening analytics and verify uninterrupted playback.
7. Compare 0/1/5/9/100-song scenarios using authorized fictional fixtures only; no database writes
   are needed for automated checks. Real browser performance/long-title polish remains owner review.

## Files and proposed checkpoint (not executed)

Changed: ArtistAtlas.tsx, ArtistStage.tsx, artistUniverse.css.
New: MobileArtistAtlas.tsx, artistAtlasNavigation.ts, mobileArtistAtlas.test.cjs, this guide.

```sh
git diff --cached --name-only
git add frontend/src/components/artists/ArtistAtlas.tsx frontend/src/components/artists/ArtistStage.tsx frontend/src/components/artists/MobileArtistAtlas.tsx frontend/src/lib/artistAtlasNavigation.ts frontend/src/styles/artistUniverse.css frontend/tests/mobileArtistAtlas.test.cjs docs/mobile-artist-atlas-v1.md
git diff --cached --check
git diff --cached
git commit -m "feat: add shared mobile artist atlas and public view links"
```

Review the staged diff first. This excludes listening/Momentum, Mongo test and VS Code changes.
No push, merge, database configuration or deployment is authorized by this checkpoint proposal.
