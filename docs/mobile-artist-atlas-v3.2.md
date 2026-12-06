# Artist Atlas V3.2 — direct orb activation

Branch feat/listening-activation-v1. Existing uncommitted work preserved. No staging, commit,
database, environment or deployment changes.

## Confirmed code defects

Public OrbitControls captures on the scene container. The pointer-up handler previously required
its event target to equal the canvas, rejecting captured taps. Only shell/artwork had track IDs;
the visible halo did not. Raycasting searched songs first, independently of foreground core/Realm
occlusion. These are code-confirmed paths, not a reproduced physical-device diagnosis.

## Correction

- Track pointer membership and control-origin taps instead of requiring canvas event identity.
- Group, artwork, shell, halo and an invisible radius-1.26 sphere share the projected song ID.
  The sphere is only slightly larger than the existing radius-1.22 halo; it is not a guaranteed
  44px target at every camera distance. The DOM catalog remains the accessible alternative.
- Raycast all song groups, Realm spheres and artist core together; nearest hit wins. A foreground
  unavailable song/core does not permit playback through it to a rear song.
- Labels and orb hits use activateSong: current-node membership, availability and 300ms same-ID
  duplicate suppression. Existing parent selection/queue/MiniPlayer is unchanged.
- Existing drag/pinch/cancel suppression remains, with a 180ms post-drag settling guard.
  This is a bounded guard, not a physical measurement of all inertia; device review is required.
- No standalone World mesh exists in this public scene. Realm anchors retain Realm actions;
  World routes remain in the selected-song panel. No song is substituted for a World.
- Existing selected-node halo/emissive feedback, label decluttering, layout and camera remain.

## Files

frontend/src/components/intelligence/UniverseScene.tsx
frontend/tests/mobileArtistAtlas.test.cjs
docs/mobile-artist-atlas-v3.2.md

## Verification and acceptance boundary

37 focused frontend tests passed: Atlas, geometry/hierarchy, public artist state, shared player,
listening client/observer/privacy and new raycast fixtures. The Three fixture checks nearest-hit
behavior after camera orbit, zoom and aspect changes, plus foreground occlusion. Handler wiring
and debounce are source assertions; this is not actual DOM pointer-capture or physical touch testing.
TypeScript, changed-file lint and git diff --check passed. Backend unchanged; no new backend run.

Owner: tap orb centers, artwork and halo edges with labels hidden; compare label activation and
MiniPlayer identity. Try overlapping/foreground orbs, empty space, Realm anchors, rapid double taps,
orbit then tap, two-finger pinch/pan and cancellation. Repeat after resize/Recenter at 320/375/390/430
and desktop. Confirm unavailable songs never play; keyboard catalog and World links still work.
Verify actual Safari/iPhone gesture settling and tiny distant targets before final acceptance.

No real-browser/physical-device acceptance or screenshots claimed.

Final isolated production build passed, including type/lint checks and route generation. Existing
repository warnings remain. Log: /private/tmp/atlas-v32-build.log. Test log:
/private/tmp/atlas-v32-tests.log. Running app build output was not overwritten. Nothing committed.
