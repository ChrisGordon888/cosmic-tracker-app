# Publishing consistency, legacy compatibility and next implementation plan

Reviewed November 14, 2026. Branch `feat/public-creator-universe-v1`; baseline `f5b93f1e603dcd933f3b40b93bd5b1ca47e93178`, clean on entry. Documentation-only investigation. No application edits, database queries/writes, media requests, browser automation, configuration changes or deployments. One in-memory fictional predicate diagnostic was run; no anonymous playback or authenticated account acceptance is claimed.

This supplements the [inventory](creator-os-product-inventory.md), [field guide](creator-os-field-guide.md) and [workflow map](creator-os-workflow-map.md), rather than replacing them.

## Executive findings

1. **Confirmed compatibility conflict:** historical restoration deliberately created Glory & Command as `visibility: public`, `status: draft`. The public World route accepts that combination; Artist Universe rejects it. These are independent fields, not duplicate names for publication. Current stored values remain unverified.
2. **Confirmed UI gap:** Prepare Release calls any public World “currently public” and offers Unpublish rather than Publish, even when its lifecycle is Draft. Its readiness result does not certify Artist Universe inclusion.
3. **Confirmed audio-policy mismatch:** readiness checks nonempty audio fields; Artist Universe checks a particular source for credential-free HTTPS syntax. An internal playable source is not automatically a public Universe source. No evidence establishes the current URL format for the three named recordings.
4. **Confirmed Preview inconsistency:** readiness permits preview mode with full audio alone, while public preview projection/playback requires preview audio. Fix readiness, not by exposing full audio as a preview automatically.
5. **No Nexus defect inferred:** unset Nexus flags cannot explain Artist Universe exclusion. Official soundtrack, sampler, standalone Nexus publication and selected Worlds remain separate editorial authorities.

Evidence labels used below: **source-confirmed**, **historically reported**, **owner-reported**, **fixture-demonstrated**, **unverified**. Historical records and present reports must not be conflated.

## Glory & Command investigation

`docs/legacy-ep-restoration-v2.2.md:12–26` records the authorized restoration of four public, non-Canon, non-featured Worlds with Draft creative status. It records Glory & Command's sequence as Glory n Power → Bank → Mula; Mula was Private then, and only two children were publicly returned. It also records anonymous media-byte checks and local browser activation of Glory n Power in Skybound City. These are historical reports, not checks performed today. Later sections of that document retain earlier dry-run/no-creation findings; the opening applied-restoration section is the later outcome, not evidence of two current realities.

Christopher now reports all three children Listed, Playable and public access, plus no readiness blockers. That may reflect subsequent intentional changes or a different environment. Do not restore Mula's historical state or assume its current state from the audit.

**Established explanation:** if the World remains Public + Draft, all reported lifecycle messages are consistent with the implemented but incompatible predicates. Prepare Release reads visibility; Artist Universe additionally requires Active/Released. The historical restoration makes this a concrete legacy compatibility case, not an invented edge case.

**Still missing:** a current, same-environment owner-authorized snapshot of World owner/association, visibility/status, and each child's treatment, visibility, playback mode, access tier, dates and source classification. Also missing: current public profile/account eligibility and deployed commit parity. No selected database endpoint/session was established for this task; no environment credentials were opened to guess a target. No actual-record diagnosis is claimed.

A safe diagnostic should return only: matching owner/parent booleans; enumerated states; dates due/not due; source present/absent; full versus preview selected; URL category (relative, HTTP, credential-free HTTPS, malformed); and exclusion reason codes. Do not output audio URLs, credentials, account email, lyrics or private context. Prefer the existing authenticated owner query; any direct DB diagnostic must first confirm the intended environment and remain read-only.

## Cross-system source-of-truth matrix

All paths below are repository-relative.

| System / source | World and track requirements | Audio / identity / authority | Difference |
|---|---|---|---|
| Library Public Presence: `frontend/src/components/creator/PublicCurationReview.tsx:15–25`, `presenceIssues`; Library `myCatalogTracks` + `myReleaseWorlds` | Public/Listed; not archived/Vault/test; playable/preview; date due; associated owner World Public + Active/Released | Public access; selected URL credential-free HTTPS. Owner query audio comes through `ReleaseTrack` field resolvers. Profile/account explicitly still needs verification. | Local advisory fields mirror much of Universe policy, but do not prove public projection/delivery. Missing World and rejected lifecycle share one message. |
| Prepare Release: `backend/resolvers/index.js:467`, `evaluateReleasePublishingReadiness`; `frontend/src/app/creator/releases/[slug]/publish/page.tsx:421–470` | Owned World; archived blocks. Title/slug/profile/cover/track checks. Draft itself does not block. Private profile is warning. Child visibility assessed separately from full-public intent. | `hasText(audioUrl)` for Playable; Preview accepts preview OR full. No HTTPS requirement. Creator-authorized review; public heading uses visibility only. | Ready means ready for this publish operation, not currently admitted to every public surface. |
| Public World: `backend/resolvers/index.js:2254`, `getPublicReleaseTracks`; public World page | Parent Public and not archived; owner-matched nonarchived children outside Vault/test; Public/Listed OR absent visibility + legacy isPublic true | `canAccessTrackAudio` at 1476 + fields at 1600; frontend `getMusicAvailability` in `frontend/src/lib/musicAvailability.ts`; current user matters, owner bypass exists | Public + Draft works. No general HTTPS syntax gate. Signed-in owner playback cannot prove anonymous availability. |
| Artist Universe: `backend/lib/publicCreatorUniverse.js:6–43`, `publishedWorld`, `eligibleTrack`, `trackProjection`, `profileFor` | Public + Active/Released parent if associated; same owner; strict Public/Listed children; playable/preview; due; not archived/Vault/test. Standalone allowed. | Eligible current User + public CreativeProfile. Always anonymous rules even for signed-in requests. Restricted metadata may remain but audio is null. Selected audio must be credential-free HTTPS. | Lean query does not use ReleaseTrack GraphQL fallback resolvers. It deliberately emits a limited DTO. |
| Nexus / Realm: `backend/lib/realmEditorial.js`, `backend/lib/publicProjects.js`, resolver `getPublicNexusTracks` | Public nonarchived parents; track eligibility plus each independent explicit selection/publication authority; project Canon alone is insufficient for Nexus selection | Current owner eligibility, anonymous audio checks and capability-protected editorial operations remain authoritative | Not interchangeable with Artist Universe eligibility. Do not backfill selections or restore registry fallbacks. |

## Lifecycle and audio pipeline

### Lifecycle

`backend/models/ReleaseWorld.js:29–40` defines Draft/Scheduled/Active/Released/Archived separately from Private/Unlisted/Public. The historical restoration used that separation intentionally. `applyPublishedReleaseState` (`backend/resolvers/index.js:786–834`) publishes profile/cover and sets World Public + Active; this is a mutation with wider effects, not a harmless status refresh. `publishDueScheduledReleaseWorld` is an explicit guarded operation; no automatic scheduling infrastructure is established by this review.

A creator cannot invoke the ordinary Publish button on an already-public Draft through the current Prepare Release UI: only Unpublish is shown. Do not recommend unpublish/re-publish as a casual workaround; that temporarily changes public access and invokes profile/cover writes. Do not mass-activate restored Worlds to silence an inconsistency.

### Sources and fallback rules

- Library upload writes the returned Blob URL to canonical `ReleaseTrack.audioUrl` (`frontend/src/app/creator/library/page.tsx`, intake creation). ReleaseAsset audio can also populate track fields through existing asset handlers in `backend/resolvers/index.js`. Nothing inspected establishes a separate legacy URL migration as necessary.
- Library auditions trim full audio then preview; authenticated owner access bypasses listener gates. Existing public Blob objects do not become confidential because catalog metadata is Private.
- Public World uses GraphQL-authorized fields and `getMusicAvailability`. It recognizes fullAudioUrl/audioUrl/trackUrl as full-source aliases at the presentation layer, and previewAudioUrl separately. Source strings need not pass Artist Universe's HTTPS gate. Preview requires preview; ordinary full listening requires a full source in this helper.
- Universe uses raw canonical audioUrl/previewAudioUrl. Preview selects only previewAudioUrl; Playable selects audioUrl then preview fallback. It does not resolve arbitrary registry IDs or asset IDs into URLs. A nonempty invalid full source prevents fallback to a valid preview because selection precedes URL validation.
- Thus Preview/full-only readiness is a confirmed false assurance. Playable/preview-only also has different behavior across helpers: Universe can supply preview fallback, while readiness requires full audio. Do not “standardize” by broadening listener access without deciding the intended contract.
- HTTPS validation is syntax only. It cannot establish rights, media accessibility, CORS, decoding or absence of expiry. A signed HTTPS URL can still be transient; its query parameters must never be printed in diagnostics.

**Reuse:** a correctly authorized, stable HTTPS recording already in the canonical field needs no second upload. If a legacy relative source exists, first identify whether it maps to an approved stable public object. Never blindly prefix production origin, use a private/signed source publicly, or copy full audio into preview. Safe URL normalization would need a narrowly allowlisted, evidence-backed mapping; no such mapping was established here.

## Legacy compatibility and fixture evidence

Source-confirmed differences beyond the World lifecycle:

- Public World child query honors absent visibility + isPublic true; Universe's strict database query does not. An explicit Private must always override any legacy flag. Mongoose hydrated defaults and raw lean records are not interchangeable evidence.
- New model defaults: World Draft/Private; track visibility Private. Existing raw records may predate current fields. Do not infer their values from fixtures.
- Public audio access helper lowercases accessTier; Universe checks exact public. Noncanonical casing is a potential legacy condition, not a demonstrated record defect.
- Public World resolves its linked profile; Universe obtains a public owner profile through `profileFor`, ordered by ID, with eligible account requirement. Multiple/incorrect legacy profile associations need inspection if music remains absent after track/World conditions pass.
- Realm 55 is a valid group. Neither Realm assignment nor missing Nexus flag overrides eligibility. Realm 0 remains valid and null remains Unassigned.

The existing `backend/tests/publicCreatorUniverse.test.js` fixture explicitly contains a Public + Draft parent and excludes it. This is intentional current test coverage, so changing it requires an explicit compatibility decision, not merely deleting a failing assertion.

**Diagnostic executed today:** an in-memory fictional Public/Draft World passes the public-World predicate, fails `publishedWorld`, and its child fails Universe membership. Relative audio yields null projection; fictional HTTPS yields audio. The same eligible child without a parent remains eligible. No file, database, network or audio changes occurred. This demonstrates source behavior, not the cause of the real audio warning. No broad suite/build was run.

## Smallest recommended corrections

| Category | Intended change / files to reuse | Risk and required acceptance |
|---|---|---|
| **B — compatibility; product decision first** | Decide whether public creative-Draft Worlds remain legitimate public artist projects, as originally restored. Recommended: align Universe parent eligibility with established Public + nonarchived World semantics, with explicit treatment of anomalous Public + Scheduled before implementation. Change `backend/lib/publicCreatorUniverse.js`, matching `presenceIssues`, relevant tests; no record migration. | Changes public projection reach. Keep active/public identity, owner, track privacy, treatment, date, audio and editorial guards. Test Draft/Public legacy, Private/Unlisted, Archived, Scheduled/future, foreign/orphan parents, standalone, and private Mula-like child. Never enable scheduled content accidentally. |
| **Alternative A/D — if Active/Released is retained as intended policy** | Explain distinct lifecycle in Prepare Release and offer explicit owner-confirmed activation via existing publish mutation after showing its profile/cover effects. Do not require Unpublish first. | A deliberate record change, not compatibility repair. No automatic activation. Test ownership, readiness and no private-child promotion. Choose this OR compatibility policy, not both accidentally. |
| **C — readiness defect** | Tighten preview-source readiness to require actual preview audio; make URL/source diagnostics explicit and consistent with the intended public destination. Reuse existing resolver/readiness issue destinations and availability helpers. | Do not expose full audio as preview. Test full-only Preview rejected, real preview accepted, Playable missing/full/invalid HTTPS cases, restricted access and honest warnings for differing destinations. |
| **D — Public Presence guidance** | Replace “approved public HTTPS” with precise “No usable credential-free HTTPS source in the selected audio field.” Separate missing World from lifecycle; expose known current status. Reuse Workshop/Assets/Manage World links and public identity link. Add source-field-specific navigation where current controls support it. | No credentials/URLs in messaging. Standalone currently loops to Library rather than a focused audio editor; improve focus using existing controls only. Unknown profile/API state must not look approved. Test focus, stale/missing references, keyboard and owner-qualified routes. |
| **A/B — real source correction only after evidence** | Reuse valid existing asset through canonical authorized track controls if incorrect field confirmed. If only legacy local source is available, propose a documented allowlisted resolver or creator-directed transfer separately. | No re-upload by default; no storage access changes, guessed production URL, automatic rights approval or track visibility writes. Anonymous delivery remains owner acceptance. |

Refreshing Library after a mutation and the Artist page's network-only query help, but neither proves the other surface's eligibility. Show destination-specific status; do not label a saved mutation as verified public playback. Missing release date remains a warning unless an actual timed playback/publication rule applies.

## Workstream 1 — Publishing consistency and activation (before December 12)

1. **Read-only same-environment evidence:** owner checks World lifecycle and three child source categories/profile; compare browser served version to current branch. Benefit: stop treating potentially different snapshots as one defect. Risk low when URLs omitted. Acceptance: one reason set per track; no writes.
2. **Implement one explicit lifecycle compatibility policy** above. Benefit: public World and artist identity agree without forced record conversion. Moderate exposure risk; mandatory negative fixtures. Acceptance: intended public legacy music appears, private children and future scheduled work do not; standalone unchanged; editorial placements untouched.
3. **Correct readiness/source messaging and next actions.** Benefit: usable recovery without developer-written URLs or unnecessary uploads. Small/medium scope; use existing curation/Workshop. Acceptance: Preview cannot pass with only full audio, source warning is accurate, every supported correction has a focused existing destination.
4. **Owner signed-out listening acceptance:** verify the deliberate expected set/order in Skybound City, World and song routes, shared MiniPlayer and refresh. This is a release gate, not another feature.

## Workstream 2 — Intelligence spatial cohesion and usability (optional before reveal)

Reuse `frontend/src/components/intelligence/UniverseScene.tsx` and its `artistHierarchy` geometry/update primitives, not the public catalog adapter. Introduce a neutral optional structural-anchor input separate from public presentation/World semantics. `LivingIntelligence` supplies private catalog center, six region anchors and included song positions. Core→Realm persistent subtle lines, Realm→song softer structure, analytical/authored song edges distinctly styled. Existing live endpoints, camera freedom, architectural background, Paths, Compass, saved experiments and shared playback remain authoritative. Unassigned is not Realm 0. No backend/schema/data change.

Risk: public presentation assumptions leaking into private layout, camera jumps, increased per-frame allocations and hidden-song leakage. Acceptance: six anchors, correct live endpoints through focus/pause/reduced motion; hidden songs stay excluded; 390px/lightweight fallback; bounded draw work; no change to analysis or playback. Files likely: UniverseScene, LivingIntelligence, hierarchy primitive and existing scene tests. This is subsequent implementation, not included here.

Add brief in-context hints in existing controls, not a tutorial dashboard: Listen (temporary shared playback); Inspect (read details); Connect (review then save authored Path); Reframe (camera only); Shape/Compass (draft sequence); Save experiment (private persistence); Audition (ordered playback, no mix); Project perspective (advice, Workshop edits membership); Hide (collection preference, not deletion/publication). Verify exact control labels before edits. Reuse `CreativeCompass`, `IntelligenceWorkbench`, `useIntelligenceAudition`. Acceptance: creator can distinguish temporary exploration, saved authorship and actual Realm metadata updates. Can wait behind publication defects.

## Workstream 3 — Onboarding and commercial readiness

**Before reveal if demonstrating independent creators:** use two disposable invited accounts in isolated staging via normal login. A completes identity/private upload/project/artwork/activation, publishes deliberately and checks own Artist URL. B cannot read/change A's private tracks, assets metadata, Paths, experiments or commercial records using UI and authorized negative API tests. Anonymous sees only intentional public DTOs. Invitation grants neither editorial nor operator authority. Historical one-creator acceptance is meaningful but not current two-creator acceptance. Reuse onboarding mutations, `requireCreatorOnboarding`, `requireCreator`, upload authorization and public projection. No collaboration system needed.

**Before any actual service sale:** reuse Offering Studio and Engagements; test draft/private preview vs published offer, enabled provider validation, affiliate disclosure/allowed destination, canonical service intake, durable failure reporting, operator approval, sandbox payment, matched signed webhook/replay, reconciliation and distinct booking/delivery states. Fixtures are locally testable; Resend, Stripe, hosted scheduling, correct environment/operator and live activation require separate configuration/authorization. Live readiness is not inferred from code. Do not send customers tests or alter payment settings. Private-file intake/protected downloads remain a separate trust boundary; do not advertise them through public Blob URLs.

**Owner-only mobile/accessibility acceptance:** at 390px and desktop, use Artist Atlas/list/World tracklists, focused Library Manage and return navigation, private Intelligence lightweight/3D fallback, player-overlay clearance, keyboard focus/activation, OS reduced motion and signed-out public navigation. Distinguish explicit selection camera focus from automatic queue advance. No Chrome or other browser automation was used or requested for this pass. Existing owner visual approvals are preserved; these checks target changed publication/UI paths.

## Owner verification checklist and stop conditions

1. Confirm environment and current frontend/backend versions. Open existing Glory & Command Prepare Release and record visibility AND lifecycle; no edits.
2. In each named track, record public/listed/private, treatment, playback mode, access, due-date result and whether full/preview source is present and credential-free HTTPS. Do not paste URLs/tokens. Confirm parent owner/membership and public artist identity.
3. Compare Mula's current intended visibility with the historical Private record; report current intent without automatically changing it.
4. Report whether World signed-out playback already works, and which exact Artist tracks appear. Existing reported playback is not repeated by this audit. Stop if unexpected private material appears.
5. Approve the lifecycle policy and bounded implementation separately. Do not unpublish/re-publish or re-upload merely to test a hypothesis.
6. After implementation, owner repeats actual public listening, queue/order, Realm55 placement and mobile/keyboard acceptance. Keep Nexus/official selections unchanged.

The next smallest action is the sanitized same-environment snapshot, followed by the explicit legacy lifecycle decision. No evidence justifies a broad migration, new publishing model, automatic approvals or full Creator OS redesign.
