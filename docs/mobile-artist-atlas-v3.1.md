# Living Artist Atlas V3.1 — orbital camera

2026-12-04. feat/listening-activation-v1. No commit, staging, database, configuration or deployment changes.

V3 disabled mobile rotation and mapped one finger to PAN. V3.1 adapts the existing OrbitControls:
- One finger ROTATE, two fingers DOLLY_PAN.
- Mobile damping .12, rotation speed .5; vertical polar bounds .45 to PI-.45 prevent inversion.
- Existing distance bounds and complete portrait framing remain unchanged.
- Recenter flushes residual damping, then interpolates to the original forward overview.
- Reduced-motion preference disables inertia and makes Recenter immediate.
- Mobile ambient motion remains paused. Controls settle through updates; no continuous idle rendering.
- Desktop keeps no damping, no pan, .65 rotation speed and its existing polar limits.
- Existing tap/drag suppression, label gesture surface, zoom-only buttons and cleanup remain.

Depth comes from orbiting the existing real 3D positions, lighting and materials. Song faces retain
camera-facing artwork, and hierarchy connections continue following live positions. No artificial
node depth, particles or relationships were added. Selected nodes retain their emphasis without
resetting the camera; the parent player, World links, sharing, consent and catalog are unchanged.
Fallback stays honest planar pan/zoom; no claim of 3D rotation there.

Files changed this pass:
- frontend/src/components/intelligence/UniverseScene.tsx
- frontend/src/components/artists/ArtistStage.tsx
- frontend/src/lib/artistOrbitControls.ts (new)
- frontend/tests/mobileArtistAtlas.test.cjs
- docs/mobile-artist-atlas-v3.1.md (new)

Existing uncommitted Atlas, Listening Intelligence, Creator Momentum and Mongo test work preserved.

Verification: 35 focused frontend tests passed. TypeScript, changed-file lint and git diff --check
passed. Tests cover control policy, existing suppression wiring, projection, portrait fit, fallback,
links, shared player and listening regressions. They do not execute physical multitouch/WebGL gestures.

Owner checklist at 320/375/390/430px, particularly Safari/iPhone:
1. Initial complete constellation matches accepted V3. Drag horizontally then vertically; verify
   depth, bounded tilt, reversible orbit and readable artwork/attached connections.
2. Pinch and two-finger pan, lift one finger, cancel and resume. No accidental playback.
3. Recenter during/after inertia; repeat at zoom extremes. Check original orientation and bounds.
4. Tap songs and labels, confirm shared MiniPlayer, Play/World/share links and stable camera.
5. Reduced motion: no inertia or animated recenter. WebGL fallback: predictable pan/zoom/index.
6. Desktop orbit, selection, Realm focus, resize and playback remain intact.
7. Scroll normally outside the stage; review battery/frame time on an actual phone.

No rendered browser or real-device acceptance is claimed in this pass. The controller policy and
fixture checks are not a substitute for founder review of gesture feel.

Final isolated production build passed (including type/lint and route generation), with existing
repository warnings. Build log: /private/tmp/atlas-v31-build.log. The running app's build output was
not overwritten. Test log: /private/tmp/atlas-v31-tests.log. No files staged or committed.
