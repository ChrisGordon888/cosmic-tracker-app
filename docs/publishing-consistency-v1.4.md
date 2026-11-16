# V1.4 publishing consistency and creator activation

Implemented on `feat/public-creator-universe-v1` after `4c111e9`. No real records, media access, editorial selections or permissions changed. No browser automation used; authenticated and visual acceptance remains with the owner.

## Decision: explicit activation, no implicit legacy exemption

`backend/lib/curatedWorldMigration.js::worldDocument` and `backend/scripts/restorePublicLegacyWorlds.cjs` corroborate the historical Public + Draft restoration. They do not persist an immutable restoration/publication provenance marker on ReleaseWorld. Titles, slugs and IDs in documentation are not a runtime trust boundary. The schema has no authoritative legacy-publication marker.

Artist Universe therefore retains Public + Active/Released parent eligibility for both new and historical Worlds. Standalone eligibility is unchanged. Prepare Release now offers **Activate for Artist Universe** specifically for Public + Draft. The creator must confirm that this sets Active/Public and publishes the connected profile/cover. It calls the existing `publishReleaseWorld` mutation: current creator permission, owned World and readiness are checked server-side. It does not promote private children, Canon or editorial placement. Cancellation sends no mutation; readiness blockers disable activation. No unpublish/re-publish detour is required.

## Audio and Public Presence

- Preview readiness now requires nonblank previewAudioUrl, consistent with listener Preview selection. Full audio alone no longer passes. Full playback and access rules unchanged; no HTTPS-only restriction was added to all legacy World playback.
- `frontend/src/lib/publicPresence.ts` provides advisory reason codes and actions: missing source, invalid credential-free HTTPS, unsupported playback configuration, access restriction, date, catalog exclusion, visibility, missing World and lifecycle.
- The selected source still follows the existing Universe contract. A malformed nonempty full source is reported rather than silently replaced with preview. No URL is printed in diagnostics.
- Identity, rights, anonymous delivery and expiring-link access are explicitly unverified. HTTPS syntax is not approval.
- World issues lead to Prepare Release; project recording issues lead to its selected Workshop track; catalog issues open existing Vault/rights; visibility opens existing curation choices; broken links focus the existing guarded repair action.
- Standalone eligibility remains supported. There is no standalone audio editor today: the action openly offers project placement to reach existing Workshop audio controls, without automatically creating a project or implying a World is required for public eligibility. New standalone audio editing is deferred.

## Verification

25 focused backend tests passed: publishing lifecycle, public Universe and restoration planner. Coverage includes historically restored and new Draft exclusion; explicit owned activation; public Active/Released and private/unlisted Worlds; standalone and private recordings; Preview missing/blank/full-only/valid sources; owner denial; private-child and Canon preservation; public reads remaining nonmutating.

21 frontend tests passed: Public Presence/curation, public coherence and Library cleanup. Coverage includes missing/invalid HTTPS sources, embedded credentials, unsupported playback, independent Nexus flag, World states and confirmed curation behavior. Fixtures do not prove real media delivery or account state.

TypeScript passed (`--noEmit --incremental false`), backend syntax passed, changed-file lint passed with two pre-existing Library image warnings, and diff check passed. Isolated production build initially failed Google Fonts DNS access; network-enabled retry passed. Full build retained existing image/hook/unused-variable warnings. Temporary source copy excluded environment files; no running server/output was disturbed. No production deployment/configuration readiness is claimed.

## Owner-only acceptance

Use disposable staging records first, normal creator authentication, and the corresponding backend version. Do not alter real Glory & Command merely to test.

1. Create/use a fictional Public + Draft World with an owned profile/cover and eligible Listed song plus a Private child. Confirm Artist Universe excludes the Draft parent. Library Manage names the World/lifecycle and links to Prepare Release.
2. Confirm activation is available only for Public + Draft. Cancel its confirmation: no state change. Confirm it deliberately: World becomes Active/Public; profile/cover public; private child, Canon and Nexus placements unchanged. Refresh Library and signed-out Artist Universe; only eligible children should appear.
3. A different creator cannot invoke activation on that World. Private and new Draft Worlds do not gain public eligibility automatically. Existing Active/Released Worlds and eligible standalone songs continue working.
4. Set a disposable track to Preview with only full audio: readiness blocks and explains why. Add its intended preview through existing controls: readiness clears if remaining requirements pass. Verify anonymous preview playback separately.
5. Exercise missing source, relative/HTTP source, credential-bearing URL and valid HTTPS fixture states without exposing URLs in reports. Syntax success must still show the delivery/rights verification caveat. Test catalog/visibility/Workshop/identity/repair actions and refresh.
6. At 390px and desktop, navigate links and confirmation with keyboard, check focus after curation/repair actions and MiniPlayer clearance. Check actual signed-out audio; do not infer it from HTTP status or owner playback.
7. For the real three recordings, report only current World lifecycle/visibility, source category/presence, access/date/treatment and identity eligibility. Their precise live audio failure remains unverified. No automatic publication, re-upload or rights change is part of this implementation.
