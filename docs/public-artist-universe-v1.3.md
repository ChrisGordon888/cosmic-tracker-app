# Public Artist Universe V1.3

## A — Public presence

Confirmed code discrepancy: Library's `Published` classification was driven by `showInNexus` alone. It now says `Nexus flag set`. This is not proof of active publication or Artist Universe eligibility.

Confirmed navigation defect: the focused curation panel was nested inside closed Organize Library details. Focusing a recording now opens its disclosure ancestors, scrolls and focuses the panel. Existing confirmation, owner-authorized mutation and concurrency checks remain.

Public projection requires an eligible active owner and public CreativeProfile; Public/Listed nonarchived, non-Vault/Sandbox tracks; Playable/Preview; opening date reached; and an associated World that is Public and Active/Released. Restricted access tiers have no audio in the public DTO. HTTPS audio is needed for playback. Track lifecycle demo versus released is not itself a publication switch. Realm assignment groups songs, not admission. Official soundtrack, Discovery, Nexus publication/samplers and project Canon are independent editorial authorities.

The focused panel explains track/World checks from authorized Library data, shows Realm and World links and retains existing curation controls. It explicitly leaves public identity/account eligibility unverified rather than asserting public parity.

Glory n Power / Bank: exact live-data cause remains unverified. No database was queried or changed. Check Glory & Command visibility AND lifecycle status, track opening dates, catalog treatment, playback and access tier, then public artist profile/account. Public/Listed alone and a Nexus flag are insufficient. No eligibility rules were loosened to populate Skybound City.

Verification: backend public-projection fixtures cover ownership, protected/private/future/draft-parent exclusion, Realm zero, fresh eligibility and revocation. Frontend focused curation tests cover public/Listed checks, restricted audio, draft World, future opening date, private visibility and explicit mutation confirmation.

## B — Explicit listening navigation

User song selection carries a focus request separate from current player state. The stage reveals the correct Realm and 12-song page, and explicitly reframes even when already in that Realm. Automatic queue changes only update selected playback identity, not the focus request. List mode retains the request for return to Atlas; mobile remains non-WebGL.

## C — Expandable Worlds and acceptance

World cards retain approved imagery in a slightly shorter crop and separate Play / Enter World / Tracklist actions. Tracklists use only the eligible public audio queue, ordered by track number, and directly play individual tracks without navigation. Playing/paused labels come from MusicPlayerProvider.

Current fictional browser acceptance: focused Public Presence opened both nested disclosures and received focus; a draft parent produced the explicit World-status explanation. Catalog click selected/focused Moonlit Roads; MiniPlayer next changed playback to InterSiddhi without changing that focus. Tracklist Blue Hour playback and next to Still Water preserved World queue order. 390px document width matched viewport. No database requests/writes or publication mutations used.

Automated: 23 focused frontend tests and 9 backend public-projection tests passed. TypeScript passed. Changed-file lint: six warnings, zero errors. OS reduced-motion and forced WebGL failure were not re-exercised in this pass; existing fallback and motion controls are unchanged.

Manual: open each reported track's Public Presence, record World lifecycle/visibility, dates, access and catalog state; verify active public identity; refresh public artist page after any separately authorized creator change. Select a song from another Realm and from a focused page beyond twelve; verify explicit focus, then MiniPlayer next without camera movement. Expand a World and play its middle track; confirm next order and Enter World remains independent. Check full-shell mobile player clearance and OS reduced motion.

Build resolution: normal checkout compiled then failed to locate generated page modules for unrelated routes. A fresh disposable source copy completed the production build successfully (48 static pages). This supports a local output/artifact issue rather than a reproducible source failure; no active output was deleted or existing server restarted.

## Recovery + Library workflow checkpoint

V1.3 closed at `9b53043`. Library refinement retains all existing action handlers and mutation authorization:
- Rows: Play / Manage / More. More contains rights, connections, placement, cleanup/archive/sandbox, Workshop/project organization and contextual destinations. Creative signals remain in their own collapsed row disclosure.
- Publishing: focused one-song Public Presence, concise requirements, optional technical explanation and Advanced curation. Overview links to existing Workshop when available; World publishing remains its established route. World controls are compact disclosures named by title, visibility, lifecycle and Canon state, scoped to the focused song when applicable.
- Advanced Tools: rights review, Smart Sort, cleanup, Intelligence and exposure audit. Existing catalog search/filter/group and Vault controls unchanged. Nexus flag totals are labeled as flags, not publication proof.
- Eligibility wording does not certify identity/account eligibility from incomplete Library evidence. Private/excluded records are labeled explicitly. No real Glory n Power/Bank data was inspected or modified; owner-reported diagnostics are not independent runtime verification.

Verification: 17 focused curation/sorting/Library cleanup tests passed; TypeScript passed; changed-file lint had two existing image warnings and no errors; isolated production build passed. Browser used actual Library component with fictional session/query responses, no backend and saves disabled: Manage focused one song; More opened with keyboard; Play synchronized MiniPlayer; Private Vault filter hid the Listed fixture and resetting restored it; 390px had no horizontal overflow. This is not authenticated account acceptance. Final post-build change only renames the misleading Published statistic to Nexus flags.

Remaining: populated-account usability and full-shell mobile review; actual World lifecycle/audio URL diagnosis for Glory n Power and Bank; authenticated publishing links, without changing publication until separately intended by the creator. No new authorization, models, mutation logic or publication rules.
