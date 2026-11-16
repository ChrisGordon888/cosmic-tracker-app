# V1.5 — public audio, publication layout and private spatial hierarchy

Branch: `feat/public-creator-universe-v1`; starting checkpoint `86d5cf2`. No populated database reads/writes, publication changes, browser automation, upload duplication, permission changes or deployment. Owner-reported activation of Glory & Command is not independently reverified.

## Public audio contract

`shared/publicAudioSource.js` is a pure reference classifier reused by backend Artist Universe audio projection, frontend Public Presence and anonymous public World playback. Keep this shared directory with both frontend and backend source when packaging the monorepo.

Allowed:
- Plain root-relative `/music/realms/{0|44|55|101|202|303}/{filename}.{mp3|wav|m4a|ogg|flac|aac}`. Basenames use ASCII letters, digits, spaces, underscores, periods and hyphens; no traversal. The URL stays relative to the browser's public frontend origin; no localhost/production origin is hardcoded.
- Credential-free absolute HTTPS references without query/fragment or protected application endpoint paths.

Rejected: arbitrary leading-slash paths, APIs, admin/creator/auth routes, protocol-relative URLs, backslashes/filesystem paths, percent-encoded relative paths, traversal, unknown Realm namespaces, unsupported extensions, non-HTTPS absolute sources, embedded credentials, and query/fragment-bearing URLs. Query-bearing HTTPS is intentionally conservative: authorization, expiry and redirect semantics cannot be established by syntax. Existing clean HTTPS media remains supported. Remote server redirects and successful decoding remain unverified; this helper does not fetch or certify them.

Only recordings already admitted by the owner/profile/visibility/treatment/date/parent-lifecycle predicates receive references. Restricted audio stays null; standalone remains supported; Nexus and official soundtrack authority unchanged. Reachable static bytes do not imply rights clearance or change metadata privacy. Existing copied public URLs are not revoked by catalog privacy.

Artist queue keeps accepted paths unchanged and shared MusicPlayerProvider assigns them to its existing audio element. Public World anonymous playback uses the same source classifier; owner review preserves its existing source behavior. Preview still selects preview audio, not the full recording. No new playback engine or Asset record is created.

Asset registration remains useful for organizing usage and canonical links, but is not required merely to play an already valid track Audio / Master reference. Registration does not itself approve public access or rights.

## Local delivery evidence

Read-only unauthenticated range requests to the existing localhost:3000 static files returned HTTP 206, content-type audio/mpeg for Glory-n-Power.mp3, bank.mp3 and mula.mp3 under Realm 55. No database query or side-effecting World resolver was used. This proves local byte delivery only, not complete decoding, Atlas interaction or production availability.

Glory n Power's owner-reported canonical path is now supported. Bank/Mula require no additional upload if their actual selected fields already contain the corresponding allowed paths (or accepted stable HTTPS). Their stored source fields were not queried. Do not rewrite them based solely on filename existence.

## Prepare Release

Publication status occupies full width rather than competing with an unshrinkable action column. Activation explanation spans the action area; buttons wrap/stack and text wraps on narrow widths. Confirmation, ownership, readiness, activation, unpublish and archive handlers are unchanged. Layout contract test passes; actual 390px visual acceptance remains owner-only.

## Private Intelligence

`UniverseScene` accepts optional neutral `structure` configuration separately from public `presentation`. LivingIntelligence supplies “Your private catalog”; it never imports the public Artist data adapter. Reuses existing core/Realm primitives and `artistHierarchy` live buffer updates. Six core-to-Realm links persist; Unassigned stays separate from Realm 0. Realm-to-song links reconcile only included nodes and are softer than analytical/authored tubes. Selected song emphasis works without changing playback authority.

Existing private environment, saved cameras, focus/navigation, Paths, evidence, Compass, experiments, collection filters, reduced/pause motion, WebGL fallback and mobile MiniUniverse remain. No per-frame geometry recreation was introduced for structural lines; endpoint buffers update in place and removed links dispose. One small disclosure and tooltips explain temporary exploration, explicit Path/experiment saves, sequence audition and non-publication.

## Automated and owner acceptance

Focused checks: 17 backend tests (source policy, projection/isolation, lifecycle and Preview regression); 42 frontend tests (queues, curation, layout, geometry, private collection/focus, shared player and Realm controls). All passed. TypeScript and syntax passed. Changed-file lint: no errors, three existing image warnings. Three.js fixture import emits its existing CommonJS deprecation warning. Diff check passed.

Owner-only checks:
1. On current local frontend/backend, refresh the signed-out Artist Universe. Play each Skybound City song and a World sequence; verify MiniPlayer identity, next/previous, seeking and pause. No production success is claimed.
2. Inspect Public Presence: accepted same-origin or HTTPS source must still say delivery not verified. Unsupported/private configuration must not be shown as ready. Do not paste signed URLs into reports.
3. Confirm a Private child, restricted audio and an unactivated Draft parent remain absent/unplayable; use disposable staging fixtures for changes. Standalone eligible songs still play.
4. At desktop and 390px, verify full-width Prepare Release description, wrapping activation explanation and usable action buttons. Cancel confirmations when testing real projects.
5. In private Intelligence, verify six Realm anchors/core, distinction from evidence/Paths, selection and Realm0/Unassigned; drag camera, switch focus, Reframe, pause motion and OS reduced motion. Listen/Connect/Shape and reopen saved experiments only with disposable test content. Check lightweight fallback and MiniPlayer clearance.
6. After a separately authorized deployment, verify the same static files and actual signed-out playback again. Local byte checks and fixtures are not production delivery evidence.

Build closeout: isolated V1.5 compilation and type/lint stages succeeded, but prerendering failed for `/services/inquire` with a missing React Client Manifest module. A fresh directory reproduced it. An unchanged `86d5cf2` V1.4 build in the same isolated environment reproduced the identical route failure. This is not specific to V1.5, but a complete production build is **not passed** and release readiness remains blocked pending build-environment/bundler diagnosis. Initial restricted-network attempt additionally failed fetching Google Fonts. No Services code was changed to mask either failure.
