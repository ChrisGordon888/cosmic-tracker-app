# Living Artist Atlas V3 — unified rendering

2026-12-03. Branch feat/listening-activation-v1; existing uncommitted Listening/Momentum and
MongoDB disposable-test changes preserved. Nothing staged, committed, deployed or written to a database.

## Cause and correction

V2's independent membership layout, screen-space collision culling and viewport culling changed
which nodes appeared during zoom. Worlds/Songs introduced a second discovery model. V3 removes
that model from the primary view. ArtistStage now uses UniverseScene on phones and desktops.

Mobile gets every eligible song in the current public filter, using publicArtistScene. Both
screen sizes calculate coordinates from the same complete input. Desktop retains its existing
sparse overview policy (five per Realm) and full Realm focus. Shared coordinate calculation can
shift desktop overview nodes compared with the previous subset-based placement; this is the
intentional shared change and requires visual regression acceptance.

The existing materials, artwork, lighting, artist core, Realm anchors and contextual shared-World
connections are reused. Mobile has portrait bounds framing, upright touch pan and pinch dolly/pan,
DPR 1 and state-driven rendering with ambient motion paused. Zoom requests only adjust camera
distance. Recenter restores framing; resizing reframes mobile. Dragging across labels uses the
same gesture surface and suppresses accidental clicks. Keyboard activation remains available.

World access remains through the selected-song panel and existing public World filters/links.
The complete Explore Music index remains available without interrupting playback.

## Fallback and integrity

MobileArtistAtlas is now only the non-WebGL fallback, using the same projected node coordinates
and Realm anchors. It retains all nodes and changes label detail rather than removing songs.
It is a planar projection, not identical perspective/material rendering. Old V2 independent
layout/collision helpers have been removed; bounded fallback pan/pinch math remains.

No backend, public eligibility, ownership, Realm identity, listening consent or audio changes.
Existing parent queue/playOrToggleTrack, URL validation and popstate behavior remain authoritative.
No automatic World publication or extra public queries.

## Owner acceptance (not performed automatically)

Use Chrome responsive emulation at 320/375/390/430 and an actual Safari/iPhone:
1. Open the same public artist on desktop/mobile. Count fixture nodes; confirm whole-catalog
   mobile framing, recognizable Realm geometry and no Songs/Worlds toggle.
2. Zoom repeatedly: verify only scale changes, no replacements or selection changes. Recenter.
3. Pan from canvas and labels; pinch off-center; lift one finger, cancel, resize/rotate. No
   unintended playback; ordinary scrolling works outside the canvas.
4. Tap and keyboard-select a song, verify MiniPlayer continuity and Enter World. Use Explore
   Music and public Realm/World links, refresh, Back/Forward and invalid references.
5. Verify denied analytics consent changes no playback behavior. Confirm private exclusions.
6. Test reduced motion and WebGL unavailable; all projected songs remain accessible.
7. Desktop: inspect coordinate changes, camera orbit, Realm focus, shared-World lines, playback.
8. Profile a 100-song catalog on a real phone. DPR and idle work are limited, but texture memory,
   frame time, label legibility and battery behavior are not established by fixture tests.

## Files in this pass

- frontend/src/components/artists/ArtistStage.tsx
- frontend/src/components/artists/MobileArtistAtlas.tsx (untracked V1/V2 work evolved)
- frontend/src/components/intelligence/UniverseScene.tsx
- frontend/src/lib/publicArtistScene.ts
- frontend/src/lib/artistAtlasNavigation.ts (untracked V1 work evolved)
- frontend/src/lib/mobileAtlasField.ts (untracked V2 work reduced to gesture math)
- frontend/src/styles/artistUniverse.css
- frontend/tests/mobileArtistAtlas.test.cjs
- docs/mobile-artist-atlas-v3.md

ArtistAtlas.tsx and the earlier V1/V2 guides remain part of the uncommitted Atlas change set.
The V2 handoff lists the unrelated preserved files.

## Proposed checkpoint, not executed

```sh
git diff --cached --name-only
git add frontend/src/components/artists/ArtistAtlas.tsx frontend/src/components/artists/ArtistStage.tsx frontend/src/components/artists/MobileArtistAtlas.tsx frontend/src/components/intelligence/UniverseScene.tsx frontend/src/lib/publicArtistScene.ts frontend/src/lib/artistAtlasNavigation.ts frontend/src/lib/mobileAtlasField.ts frontend/src/styles/artistUniverse.css frontend/tests/mobileArtistAtlas.test.cjs docs/mobile-artist-atlas-v1.md docs/mobile-artist-atlas-v2.md docs/mobile-artist-atlas-v3.md
git diff --cached --check
git diff --cached
git commit -m "feat: unify public artist atlas rendering across screen sizes"
```

Review only these paths; leave unrelated Listening/Momentum/Mongo test work unstaged.

## Final automated results

- 34 focused frontend tests passed (shared spatial data, complete node projection, portrait fit,
  fallback, playback, privacy/client/observer and existing geometry/hierarchy tests).
- 13 backend public-projection fixture tests passed. No populated database access.
- TypeScript passed. Changed-file lint passed; the pre-existing ArtistAtlas image warning remains.
- Initial isolated build failed on Google Fonts DNS. Network-enabled final retry passed compilation,
  type/lint validation, static generation and route output. Existing repository-wide warnings remain.
- Logs: /private/tmp/atlas-v3-tests-final.log, /private/tmp/atlas-v3-backend.log,
  /private/tmp/atlas-v3-build-final.log.
- git diff --check passed. No files staged. HEAD remains aef8094.
- No browser or physical-device acceptance performed in this pass. Gesture integration assertions
  are source/fixture checks, not real multitouch WebGL execution. Visual acceptance remains required.
