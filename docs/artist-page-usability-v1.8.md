# Artist Page usability — V1.8

## Implemented

- Library and selected Intelligence songs share a verified curation status: explicit exclusion, exact known setup blocker, or membership in the existing public projection with a usable configured audio source. Loading and API errors remain distinct.
- One public projection request per workspace, using the canonical PlatformAccess owner. Preference saves refetch the owned catalog and public evidence; no new publishing authority.
- Setup links route to existing World publication, Workshop audio controls, identity settings, or focused Library Manage. No automatic activation, visibility changes or editorial actions.
- Projects prioritizes featured work in an artwork-first horizontal active-release shelf. Drafts, all-current and archives remain accessible. Existing settings remain in Manage.
- Pause motion retained: it drives both the environment pause and scene reduced-motion flag. No scene, camera, player, Paths or experiments implementation changed.

## Evidence limits

Read-only diagnostics for Not Enough, War Ready and Mula could not connect to the configured MongoDB target (server-selection failure). No writes or indexing were attempted; no credentials, IDs or media URLs were printed. Exact current record blockers remain unverified. Named synthetic tests explicitly model conditional draft-parent/preview-source/exclusion scenarios; they are not evidence of those songs' real state. Mula's owner-reported exclusion is preserved by unchanged backend preference semantics.

The confirmed UI defect was conflating saved inclusion with public presence and offering only generic requirement text. This pass fixes that distinction without relaxing any eligibility rule. Public presence means projected/configured eligibility, not a network media-delivery test or rights certification.

## Owner acceptance

1. Open `/creator/library`, play each named recording, and inspect its status. Capture the exact Needs setup reason if present.
2. Resolve only desired changes through the linked existing controls. World activation and recording publication are separate owner decisions.
3. Include an eligible disposable recording; open the artist link from profile settings and verify Atlas, List/Search and queue membership. Exclude and reload; verify removal. Separately published Worlds, Nexus and official soundtracks must remain unchanged.
4. Confirm Mula stays excluded. No populated records were changed by this implementation.
5. Test selected-song curation in `/creator/intelligence`, camera/playback and Pause motion; inspect Projects at desktop and 390px using keyboard navigation.

No browser automation or populated-record acceptance was performed. No dependencies, migrations, publishing-rule changes, push or deployment.

## Verification

- 15 focused backend tests passed; 42 focused frontend tests passed across targeted runs (state/control, public projection presentation, curation, project grouping, scene buffers and player behavior).
- Additional legacy suites: 41/44 passed. The same three failures reproduced at untouched V1.7 HEAD: old Projects disclosure assertion, Creator navigation test-loader dependency, and obsolete metadata-only Intelligence assertion. These were not rewritten to mask failures.
- TypeScript passed. Changed-source lint: zero errors, four existing image/hook warnings. Diff check passed.
- Fresh isolated build and final-source repeat both passed under Node 24.22.1, with existing repository warnings. Output: `/private/tmp/cosmic-v18-build.7yofYv/final-build.log`. Running application outputs untouched.
- No browser visual acceptance, live-record curation, media delivery or populated-database persistence was claimed.
