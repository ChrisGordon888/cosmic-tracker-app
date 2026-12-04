# Artist Atlas V3.3 — explicit camera focus

Root cause: ArtistStage discarded focusRequest on mobile. Desktop handled it by switching Realm
and requesting overview framing. UniverseScene never received an explicit public song focus command.

Correction: pass the sequenced command into the existing renderer, resolve the current node's live
position, flush OrbitControls damping and transition camera target/position to a bounded song frame.
The visitor's viewing direction is retained. Commands are consumed once; Recenter is independent.
Gesture start cancels the transition. Reduced motion applies the target immediately; mobile rendering
returns to idle after settling. Missing nodes produce an accessible status instead of silent failure.

Play/Pause no longer generates a focus command. Explicit Focus never invokes the player. Selected
node emphasis, World navigation, public projection, Realm 0 and existing fallback remain in place.
No relayout, filtering, audio, consent, database, environment, publishing or dependency changes.

Files:
- frontend/src/components/artists/ArtistAtlas.tsx
- frontend/src/components/artists/ArtistStage.tsx
- frontend/src/components/intelligence/UniverseScene.tsx
- frontend/src/lib/artistFocusFrame.ts (new)
- frontend/tests/mobileArtistAtlas.test.cjs
- docs/mobile-artist-atlas-v3.3.md (new)

Verification: 40 focused frontend tests passed. Frame math tested across portrait/desktop aspects,
rotated/panned cameras and distinct nodes. Actual Focus button fixture confirms command ID matches
selected song and does not call playback. Source assertions verify consumption, damping flush,
gesture cancellation and reduced-motion wiring. TypeScript, changed-file lint and diff checks passed.
Existing ArtistAtlas image warning remains. Isolated production build passed with existing repository
warnings. Logs: /private/tmp/atlas-v33-tests.log and /private/tmp/atlas-v33-build.log.

No rendered-browser or physical-device acceptance claimed. Owner checklist:
1. Play a song, orbit/pan/pinch, then Focus. The orb should become prominent; audio must not restart.
2. Focus again after moving; select another song, then focus it. Confirm matching title/World.
3. Drag during focus; gesture must take control. Recenter must restore the full overview.
4. Repeat in Realm 0, other Realm filters, after resizing, and on desktop.
5. Reduced motion should jump immediately. Check WebGL fallback and keyboard Focus/index controls.
6. Verify adjacent relationships, MiniPlayer clearance and focus distance at 320/375/390/430px.

All prior uncommitted work preserved. Nothing staged, committed, pushed, merged or deployed.
