# Public Creator Universe V1.1 — Artist stage

Branch `feat/public-creator-universe-v1`, based on V1 `610f5e2`. Canonical route remains `/artists/{creatorId}`. No database changes, additional publication, dependencies or Realm/editorial changes.

## Reuse and visual changes
- Reuses `chamberPositions` and `chamberConnection` from the existing Realm chamber's presentation-only geometry. Uses zero energy in connections: no synthetic spectrum claims.
- Adapts Intelligence's full-stage atmosphere/focus hierarchy, but imports neither private Intelligence data nor its environment video. No video, WebGL renderer, capture loop or new audio engine is introduced.
- New `ArtistStage` is visual only: projected song objects, central artist identity, dimensional sphere, layered rings/floor lighting, public artwork atmosphere and restrained animation. All interactive song targets remain stationary; hover/focus settles ambient motion.
- The six-target bound preserves selected and currently playing songs when they are within the current filtered catalog. The complete list, search and World filters remain authoritative. Selection never starts playback automatically.
- Selected song details use its publicly projected World artwork; missing artwork uses a neutral authored material, not fabricated artist imagery. The hero uses the public profile image or published World artwork and introduces a featured World/music action through the shared player.
- Release World cards and destinations remain unchanged; offerings remain secondary.

## Playback semantics
ArtistAtlas remains selection/catalog authority. MusicPlayerProvider remains audio/queue authority. Song state distinguishes selected, playing, paused, ready and unavailable. Playback in this artist's current filtered catalog increases core light and animates the corresponding center connection; this is explicitly playback-state animation, not measured audio analysis. Pause motion and OS reduced motion stop animation without pausing music. Public projection/audio gates remain unchanged.

## Public-link discovery
Creator Home shows **View Public Universe** for a server-confirmed eligible public profile. Profile shows **View Public Universe** plus **Copy Public Link**, with selectable manual-copy fallback. New `CreativeProfile.publicUniverseHref` delegates to V1's public profile/owner eligibility check; unpublished identities and suspended/ineligible creators receive null. The client accepts only canonical relative ID routes. No permission bypass or visibility mutation.

The backend schema addition must be running before the updated Home/Profile queries. The canonical owner route still uses the first public profile by stable ID if several exist.

## Responsive/accessibility/performance
Desktop retains six projected song targets. At <=600px the same stage becomes an artist core plus two columns of touch targets; no moving or clipped orbital targets on phones. Complete list remains independent of the scene. Native buttons/links, pressed states, full accessible song labels, focus outlines, long-title wrapping and 44px-minimum controls. Public artwork below the hero is lazy-loaded. Existing bottom spacing for MiniPlayer remains. CSS-only ambient animation, bounded objects and no added dependency.

## Verification performed
- 15 focused frontend tests passed: existing navigation states, public-link visibility, catalog/queue, shared Listen callback, 100-song bounded stage, empty states, selected/playing/paused/unavailable, overflow selection and responsive/motion stylesheet contracts.
- 8 backend Universe/schema/privacy tests passed, including private-profile and suspended-owner navigation suppression. All use fictional models; no real-account DB verification claimed.
- TypeScript, backend syntax and diff checks passed.
- Changed-source lint: zero errors, nine unoptimized-image warnings (existing and new image usage).
- Affected frontend production build passed in an isolated copy, using network access for existing Google Fonts. Existing broader build warnings remain.
- Browser-rendered **static fictional fixture** checked at 1280px and 390px. Both had document width equal to viewport width. All six mobile targets fit within x=33..357, each 157px wide. Long title/list remain visible. Missing-artwork desktop composition and mobile arrangement visually inspected. Fixture-only encoding issue fixed with UTF-8 metadata; actual Next page encoding unaffected.
- This fixture is static SSR: it does NOT prove live button state transitions, actual media delivery, MiniPlayer overlay clearance, clipboard permission or authenticated populated COSMIC acceptance. No temporary fixture route was added to the application. Temporary local server stopped after review.

## Exact populated-account acceptance
1. Run updated backend/frontend in the intended local/staging environment, keeping existing data and publication state. Sign in normally. On Creator Home, **View Public Universe** should appear if a public profile and eligible owner exist. If absent, inspect existing identity visibility/eligibility rather than publishing content just for this test.
2. Open Profile: View and Copy must resolve to the same `/artists/{creatorId}`. Paste the copied link into a signed-out tab. With a disposable unpublished profile, neither active link should render.
3. Check approved name, biography, profile/World imagery and featured World. Missing imagery should produce the restrained fallback, not unrelated/private artwork. Listen from the hero; confirm the actual track in MiniPlayer.
4. In Atlas select a different song without listening: selected details change while current playback remains. Press Listen: MiniPlayer changes to that exact song. Pause through MiniPlayer: stage labels paused and active energy stops. Play another artist outside this catalog: no false active energy here.
5. While playing, select a song beyond the initial six through the full list. Confirm selection and playing target remain represented when within the active filter. Search/filter Worlds, then open the selected song and its existing World. No editorial placement should change.
6. Toggle Pause motion; audio continues. Enable OS reduced motion and reload: no animation, controls still usable. Use keyboard Tab/Enter/Space through song selection, Listen and navigation.
7. At390px inspect hero, two-column targets, long titles, selected artwork/actions, full list and actual MiniPlayer clearance. Repeat with one song and no artwork using disposable fixtures, not publication changes to real content.
8. Confirm Nexus featured EP/Spotlight, Realm chambers, existing Release Worlds and private Creator OS still behave normally. Verify two creators' public pages contain only their own approved work; private Paths, rights/context and gated audio remain absent.

No push, merge or deployment performed. Founder visual review and live-account playback acceptance remain required.
