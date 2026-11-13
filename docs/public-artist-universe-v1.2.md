# Public Artist Universe V1.2 — living Realm catalog

Branch: `feat/public-creator-universe-v1`. Predecessor: `83d216b`.

## Implemented

- ArtistStage adapts the actual Intelligence `UniverseScene`, Three.js objects, OrbitControls, lighting, camera framing, Realm anchors and deterministic song placement. An optional presentation contract adds a silver artist core and six colored Realm spheres. Private Intelligence does not enable that contract.
- Midnight/graphite atmosphere replaces the staircase. No public video, new engine, dependency or asset is required. Eligible artist avatar and public World artwork are reused when supplied.
- Overview shows at most five songs per Realm (plus an honest Unassigned group). Realm focus exposes pages of twelve; complete List/Search and the shared queue are uncapped. Empty Realm anchors remain navigable. Coordinates are art direction, not sonic similarity.
- Connections represent actual shared published World membership only. No private analysis, Paths, experiments or inferred song relationships are requested.
- Song buttons and mesh clicks start/pause/resume/switch the shared MusicPlayerProvider. No second player. MiniPlayer track changes update selection. Unavailable audio disables play; separate song-page navigation remains available. Realm focus does not autoplay.
- Motion is ambient core/halo rotation and playback-state glow, not frequency measurement. Pause/reduced motion stop ambient changes while retaining interaction. The V1.1 stage used stationary targets and paused all animations on hover/focus; that blanket rule is removed.
- Mobile and WebGL failure use direct-listening cards, Realm navigation and paging. Desktop dynamically loads the renderer; its existing 30fps limit, 1.5 pixel-ratio cap, visibility handling and disposal remain.

## Catalog and publishing

The existing `publicCreatorUniverse` query is network-only on entry. Reloading reads current owner-authorized public projection; no mirror catalog, second upload, duplicate records or automatic publishing was added. An already-open page is not a real-time subscription.

Library rows now open the existing PublicCurationReview for a particular track. Intelligence's selected-song actions link to `/creator/library?track={id}&presence=1#public-presence`. The existing World publishing link and Profile public-identity/preview route remain the handoff. Review whole catalog restores the broader review.

All current curation effects, confirmations, concurrency and owner guards remain unchanged. In particular, choosing Listed/private can remove existing editorial selections under the established curation rules: this pass does not alter those effects. Visibility alone is not proof of public playback. Access tier, dates, catalog classification, public artist identity and parent World publication still apply.

## Privacy

No backend production code, GraphQL contracts, records, permissions or editorial configuration changed. Fixture tests exercise publication/revocation, owner isolation, scheduled/draft parents, Vault/Sandbox and protected URLs. Existing intentionally public metadata for access-gated songs can remain present with null audio and disabled playback. This does not make legacy public Blob URLs confidential or revoke a URL already obtained elsewhere.

## Verification

- 25 frontend tests: publicCreatorUniverse, publicCuration, livingUniverse, creatorAccessReliability.
- 37 backend tests: publicCreatorUniverse, publicCanon, publicProjects, trackVault.
- TypeScript noEmit passes; changed-source ESLint: zero errors, five no-img-element warnings; diff check passes.
- Production build passes from an isolated source copy, with network available for the existing Google Fonts dependency. Existing repository-wide build warnings remain.
- Hydrated fictional browser fixture uses actual ArtistAtlas, UniverseScene, MusicPlayerProvider and MiniPlayer, synthesized local audio, anonymous providers and a no-network Apollo link. No fixture route or authentication override was added to this repository.
- Browser verified spatial click and keyboard Enter play; pause/resume; switching; MiniPlayer identity and advancing seek state; Realm focus without autoplay; List/Search; paused-motion playback-label updates; 390px width equals document width; Realm 0 focus; disabled unavailable audio.
- Reduced-motion preference and WebGL constructor failure were simulated in the temporary fixture. Reduced-motion playback remained usable; WebGL failure mounted the lightweight view and still played audio. This is fixture acceptance, not a native-device compatibility certification.
- 100-song bounding/paging and publication-state transitions are automated fixtures, not authenticated database tests.

## Remaining manual acceptance

1. In the populated account, use Creator Home → View Public Universe. Confirm the approved artist identity, featured music, six Realm colors, real artwork and published Worlds.
2. Signed out, click a spatial song; click again to pause/resume; switch songs. Confirm MiniPlayer identity, seeking and next-track behavior with real hosted media.
3. Focus a populated Realm; use More songs where applicable. Check empty Realms and Unassigned. Recenter; drag/zoom; pause motion; test native OS reduced motion.
4. At 390px, use Realm navigation and direct song cards, scroll the complete list with MiniPlayer present, use List/Search, and open a song/World separately.
5. In Library, choose Manage Public Presence on a known owned song. Confirm the focused existing controls and current visibility, then Review whole catalog. In Intelligence, select a song, open Song understanding, and follow Manage Public Presence back to that song. Profile provides View/Copy Public Link.
6. Do not change the populated catalog just to test. With an explicitly disposable isolated staging song only, use existing curation and, if project-associated, existing World publishing controls. Reload the public page to verify eligibility, then revoke and reload again. Confirm other creators' private work never appears.

No push, merge, deployment or data changes performed. Visual acceptance and real-account publication/playback acceptance remain with Christopher.

## File inventory

- backend/tests/publicCreatorUniverse.test.js
- frontend/src/app/creator/library/page.tsx
- frontend/src/components/artists/ArtistAtlas.tsx
- frontend/src/components/artists/ArtistStage.tsx
- frontend/src/components/creator/PublicCurationReview.tsx
- frontend/src/components/intelligence/IntelligenceWorkbench.tsx
- frontend/src/components/intelligence/UniverseScene.tsx
- frontend/src/lib/publicArtistScene.ts (new)
- frontend/src/styles/artistUniverse.css
- frontend/tests/publicCreatorUniverse.test.cjs
- frontend/tests/publicCuration.test.cjs
- docs/public-artist-universe-v1.2.md (new)
