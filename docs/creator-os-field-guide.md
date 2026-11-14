# COSMIC Creator OS — field guide

November 14, 2026. This manual describes the current feature branch, not a guarantee that the deployed site has the same version. It is grounded in source inspection. Provider setup and authenticated real-account workflows were not re-tested for this document. The [inventory](creator-os-product-inventory.md) contains technical evidence and limitations; the [map](creator-os-workflow-map.md) explains how the systems connect.

## Start here

COSMIC has three different jobs:

- **Make and develop work:** Library, Intelligence, Projects and Workshop are your creator workspace.
- **Share deliberately:** Publish/Readiness and Public Presence control what listeners can encounter. Artist Universe is your playable public catalog; Release Worlds are individual project experiences.
- **Curate or do business:** Nexus/Realm editorial tools and commercial operator tools have separate permissions. They do not appear simply because someone becomes a creator.

Sign in at `/auth`. Google and GitHub are supported when configured. Your personal Profile (`/profile`) is different from your artist identity (`/creator/onboarding/profile`). The public Artist Universe lives at `/artists/{your creator ID}`; use the provided preview/share link rather than constructing an ID yourself.

Creator navigation groups Home, Library, Projects, Intelligence and Profile. Operators also get Media Studio, Marketplace and Engagements. If a tool is missing, check account activation and authorization. If the app reports an API/configuration problem, retry or contact the operator; do not interpret it as a permanent permission decision.

## A useful daily session

1. Open `/creator`. Resume the current project through **Open Workshop**, or choose/create a project if none is eligible.
2. Add or find music in Library. Keep new work private until ready.
3. Explore a song in Intelligence, listen to a supported connection, and save a small experiment if useful.
4. Return to Workshop to make the actual creative changes.
5. Use **Prepare Release** only when deciding to share. Check a signed-out listener view after publication.
6. Use Today’s 3 to capture a real opportunity, do its next action and record the result. This does not send outreach or promise revenue.

Creator Home can also notice the specific missing-cover condition on an explicitly featured release. Follow the existing Assets action or defer it. It is not a general readiness autopilot.

## 1. Upload and privately organize a demo

**Start:** Library → **+ Add Music**, or `/creator/library#intake`.

1. Choose or drop supported audio. Read the intake preflight: a new standalone track, duplicate or version decision is not interchangeable.
2. Complete the upload and confirm the new row. Upload requires active creator authorization and configured storage; invited onboarding artwork is a narrow separate exception.
3. Use the catalog Search, Release, Realm, Status and Library/Vault filters. Tracks, Releases and Realms offer different group views.
4. Press **Play** to audition. **Manage** opens that recording’s focused Public Presence. **More** contains rights, connections, placement, cleanup and project actions. **Creative signals · tags & context** holds inline tagging.
5. For a standalone recording, use existing **Project placement** to create a Single or attach it to a World. Do not create a duplicate recording merely to organize it.
6. If a link is broken, **Repair as standalone** asks the server to confirm the old project is invalid. It must not detach a valid World.

**Expected result:** an owned canonical recording, optionally organized into a project. None of these steps grants Nexus placement.

**Troubleshooting:** missing audio means inspect the actual source and upload result; a project-link error is not ordinary standalone status; authorization/configuration errors should be resolved before retrying. Private Library metadata does not revoke a public Blob URL someone already holds.

## 2. Explore creative direction in Intelligence

**Start:** Intelligence navigation, or Library → More → **Explore connections**.

- Select a record or search by title. Universe/Realm/Song controls change your view; drag to orbit and scroll to zoom on desktop. **Reframe** restores camera framing. **Pause motion**, OS reduced motion and **Use lightweight view** support quieter exploration.
- **Listen** plays through COSMIC’s existing player. **Hear together** means hear an ordered sequence, not an automatic mashup.
- **Inspect** opens the song’s details. Read **COSMIC Read → Why** to distinguish supplied tags/context from interpretation.
- **Measure recording** analyzes the authorized recording in your browser and saves a private measurement profile. It is separate from ordinary listening. A failed measurement does not mean the song disappeared. Large/unsupported/CORS-blocked files may not be measurable.
- **Enrich** records your own meaning, direction or role. **Play / moments** opens Song Lab for listening and authored time markers.
- **Connect** asks you to choose another song, then lets you review evidence and author a private Path. Save only if the connection is useful; it is not a public World membership change.
- **Experiment / Shape** opens Creative Compass. Add up to six songs, reorder them, write an intention and **Save experiment**. Without saving, the draft is temporary. Reopen under **Saved experiments**; **Audition sequence** uses the shared queue.
- **Discovery direction** offers Recognize, Explore and Stretch. “This feels like me,” “I want to explore this direction” and “Not where I’m going” are your preferences, not new facts about the music.
- **Project perspective** shows existing sequence, recurring signals and creator-supplied emotional movement. Open Workshop to change the project itself.
- **Hide from Intelligence** changes collection inclusion, not publication or storage. Restore songs in collection controls. Do not delete a recording merely to simplify the view.

**Expected result:** a clearer listening decision, authored context, a saved Path or experiment—not an automatically published project. Optional model reflection requires configured access and remains advisory. Follow evidence rather than treating every line as musical truth.

## 3. Develop a Single, EP or other Release World

**Start:** Projects `/creator/projects`, Library project placement or Creator Home → Open Workshop.

1. Create/select an owned project, then open `/releases/{slug}/board` through its existing link.
2. Work in **Tracks**: select a recording, edit identity/creative notes, artwork/audio and intended sequence/focus. Context links can preserve `?track={id}`.
3. Use **Assets** for canonical supporting media. Upload/link the correct item and usage rather than assuming a visual canvas object is the audio master.
4. Open **Studio Board** only when you want the canvas. Save/Reload/cloud controls belong to this mode.
5. Expand listener settings and Realm/Nexus controls only when needed. A Realm assignment is not an editorial placement.
6. Choose **Prepare Release →** to hand off to `/creator/releases/{slug}/publish`.

**Expected result:** a developed private or intentionally public project. A saved Intelligence experiment does not automatically create one; use the existing project controls. A recording has one canonical World association, so do not move shared historical songs without understanding membership.

## 4. Review rights and public exposure

**Start:** Library → More → **Vault / rights**, or **Advanced Tools**.

1. Record source, license/documentation information and review status accurately. These are your records, not a legal opinion or license verification.
2. Confirm Library visibility (Public/Listed/Private), access tier, playback mode, dates and catalog treatment (Current/Vault/Sandbox).
3. Review the exposure audit for saved listener rules. It cannot enumerate copied links outside COSMIC or prove that a remote audio request works.
4. Keep test or confidential material intentionally excluded. Archive is a lifecycle decision; Private is a visibility decision; Sandbox is a catalog treatment.

**Important:** authenticated upload protects who can obtain upload capability. It does not mean uploaded bytes are encrypted/private to their owner. Current public Blob links are not protected-download fulfillment.

## 5. Prepare and publish music

**Start:** Library → **Manage** for the recording.

1. Read its concise Public Presence result. **Needs attention** lists field-level blockers; **Private or intentionally excluded** may be exactly what you intend. “Recording eligible; public identity/account needs verification” is not final anonymous acceptance.
2. Follow **Overview & organization** to the existing Workshop for project audio/settings. For standalone material, return to its Library controls and rights/access review. The standalone audio correction path is less direct; do not assume a new public-audio upload system exists.
3. If the track belongs to a World, follow **Manage World**. Artist Universe requires the World to be Public and Active/Released, not just a checked Public visibility field. Private/draft/scheduled parents are not accepted there.
4. Inspect the exact audio field: Preview uses preview audio; Playable uses full audio with preview fallback in the public projection. A missing, relative, HTTP or credential-bearing URL fails the Universe’s HTTPS check. Reuse an existing appropriate HTTPS asset through established Assets/track controls when authorized; another upload is not inherently required.
5. Review opening dates and public audio access. Restricted access can retain public metadata but no playable audio.
6. Use **Advanced curation** only if intentionally changing Canon, Listed, Private or Sandbox. Read and confirm the existing impact dialog. Canon is not Nexus approval.
7. In **Prepare Release**, resolve readiness issues. **Make track public with release** is an explicit child action; use only for the intended child. Publishing the parent is not blanket approval for every private recording.
8. Review artist identity at `/creator/onboarding/profile`. Confirm the intended name, bio, approved assets and public setting. Account must be active/eligible.
9. Publish explicitly, then copy the provided World/Artist link. Prefer the World link containing `?world={id}`.
10. Open a separate signed-out window and refresh the Artist Universe. Verify exact tracks, Realm, order, sound and World navigation. Stop if private content appears.

**Standalone exception:** an eligible standalone public/listed recording can appear without a published World. The Library’s readiness labels may still encourage project creation; do not infer a World is universally required.

**Scheduling:** the code has an explicit owner-authorized due-publication operation. Do not promise exact automatic release times without separately verified scheduler infrastructure. For a controlled demonstration, use deliberate manual Publish.

## 6. Grow and use the public Artist Universe

**Start:** profile’s public preview/share link, `/artists/{creator ID}`.

The visitor sees compact artist identity, Atlas, complete catalog/list/search, World cards, then eligible media and offers. There is no separate catalog upload here.

- Click a playable song to listen. Selected-panel **Play / Pause / Resume** uses the same MiniPlayer.
- Explicit catalog clicks reveal the corresponding Realm/page in Atlas; automatic queue changes emphasize playback without forcing a new viewpoint.
- **List / Search** remains a complete alternative. Desktop scene objects are bounded; focused pages expose more. Mobile/lightweight views do not require WebGL.
- Core→Realm lines describe structure; Realm→song lines describe membership; contextual shared-World curves do not mean analytical private relationships.
- World **Play** uses eligible tracks in order. **Tracklist** expands eligible songs for direct playback. **Enter World** navigates separately.
- Changes appear on a fresh public query/page refresh when current eligibility is satisfied. Saving a tag or changing Nexus placement is not a substitute for publication.

If Skybound City is empty, inspect the relevant tracks and their parent—not the Realm color or editorial sampler. For Glory n Power and Bank, the reported conditions require real-record confirmation before any correction. This guide has not altered either song.

## 7. Curate Nexus and official Realm music (editors only)

**Start:** `/admin/editorial`. Use the existing legacy admin pages only when needed.

1. Choose the Realm (including InterSiddhi 0; Unassigned is separate).
2. In **Signals / Review**, inspect eligibility and review state. Approval is not publication.
3. Use explicit publication with the required capability. Then independently place eligible music in **Official Soundtrack**.
4. Use **Worlds / Discovery** for public World admission. Creator Canon and selected Nexus Worlds are separate choices.
5. In **Nexus Sampler**, choose and order 0–9 eligible soundtrack tracks. The sampler does not inherit the entire soundtrack automatically.
6. Configure Spotlight, anchors or ordering only when expressly intended. Review before/after and confirmation for changes/batches.
7. Verify stored versus effective state, then anonymous metadata and actual signed-out page/audio. Metadata verification alone does not prove the recording plays.

**Blockers:** missing capability, stale revisions, unavailable/private content, suspended creator, wrong Realm or invalid World membership. Reload after conflicts; batches are sequential and may be partially complete. Do not blindly repeat an uncertain write.

## 8. Add videos and external media (operator only)

**Start:** `/creator/media`.

Create title, identifier, description/topic, source and optional approved thumbnail; set order. Associate only eligible public records, preview, then explicitly publish. Draft withdraws the item. Save conflicts require reload.

YouTube/Shorts/playlists use supported normalized links and click-to-load presentation. Instagram is an external-link experience, not a native embedded feed. Provider-private or deleted media can still fail externally. Public destination is `/media`; eligible operator media can also appear on the public artist page. An ordinary creator does not automatically get this operator tool.

## 9. Present an affiliate or externally hosted offering

**Start:** `/creator/marketplace` → Offering Studio.

1. Select the correct category/provider: Selects/affiliate, music/BeatStars, services/COSMIC service, or Originals/hosted product.
2. Configure the enabled provider and exact approved destination hosts in advanced settings. Do not paste arbitrary embed code or unapproved tracking URLs.
3. Write an honest description, pricing text, merchant, recommendation, benefits/deliverables and FAQs; add authorized artwork/supporting media.
4. Confirm a real affiliate relationship where required. Preview the incomplete draft; resolve listed publication requirements.
5. Publish explicitly, then inspect `/shop/{slug}` signed out. A referral click is not a verified sale. Provider purchases/fulfillment remain external.

The Vocal Studio concept has a private-review lock. Do not promise a downloadable commercial template until rights or an independently authored replacement and fulfillment are approved.

## 10. Publish a service and review inquiries

**Start:** Offering Studio or the established `/services` page.

Use the existing canonical service selector, not a handmade provider URL. Four families are Creative Development, Songwriting/Production, Artist-World/Digital Work and Lessons/Workshops. The creative-development pilot is approximately $150; other services are separately scoped. “Not sure yet” is an intake option, not a fifth priced package.

The visitor chooses an offer at `/services/inquire`, supplies contact/context and links, then submits. Durable intake, Resend notification and operator access require configuration. A successful inquiry is not a confirmed booking or purchase. Do not ask clients to send confidential files through public uploads on the assumption that metadata privacy protects the file.

**Operator:** open `/creator/engagements`, locate the inquiry/reference, review context and next action, and approve scope only after agreement. If delivery/notification fails, investigate the explicit state; do not infer that an email was delivered because a record exists.

## 11. Manage an engagement, payment, booking and delivery

1. Open the authorized engagement. Confirm service, scope, amount and agreement; approve through the existing control.
2. Create/share the hosted payment link only when the configured mode is correct. Do not use live mode during QA.
3. Confirm payment through server reconciliation/webhook state. Browser return alone is not payment evidence.
4. Use free discovery scheduling separately from paid-session scheduling. Paid scheduling requires approved scope and verified payment.
5. Open the configured hosted scheduling URL. Record actual booking date/time zone/reference and meeting link through existing controls; opening the scheduler does not confirm a booking.
6. Track next action and delivery state, reload and confirm persistence. Delivery is an operational record, not a secure download system.
7. For an error or duplicate payment event, reconcile rather than manually declaring paid or creating a second charge.

**Dependency:** exact operator identity, MongoDB, Stripe keys/webhook/mode isolation, Resend and scheduling URLs. Current source supports guarded live-mode configuration, but this manual does not certify its activation. No native multi-seller payouts, licensing seats, entitlement download service or accounting suite is implied.

## 12. Invite/onboard a creator

**Admin start:** `/admin`, using the current invite/status controls and appropriate authority. Invite only the intended identity; do not grant editorial/operator privileges as a shortcut.

**Creator:** sign in normally, follow onboarding Profile → Release → Track → Artwork → Review, then complete activation as permitted. Draft work stays distinct from public publication. Invited artwork permission is restricted to onboarding covers, not a general inactive-user upload capability.

Before inviting external creators broadly, rehearse with two disposable accounts: neither may read/edit the other’s private catalog, paths, experiments, opportunities or assets metadata. Sign-out public verification must be a separate check.

## Common questions

**Why can a song play privately but not appear publicly?** Different source/access, dates, catalog treatment, public profile or parent World lifecycle. Public URL syntax and actual remote availability are also separate.

**Does Canon publish my music or place it in Nexus?** No. Creator curation and editorial admission are independent. Read each confirmation because curation can withdraw existing editorial state.

**Does Measure recording understand my lyrics or emotions?** No. PCM measurements are acoustic statistics. Supplied lyrics/context and model hypotheses are different evidence categories.

**Does an experiment change my project?** No. Explicitly saving an experiment saves a private sequence, not a Release World.

**Is Private a secure file vault?** It restricts catalog presentation; existing public Blob URLs can remain accessible.

**Where are all the buttons now?** Daily Play/Manage/More on rows; tags in Creative signals; publication in Publishing; bulk/analytical utilities in Advanced Tools. No new sidebar category was needed.

## Before the December 12 demonstration

Use an approved demonstration account and known public material. Verify profile/artwork, project identity, audio, Realm grouping, World queue and mobile player clearance in a signed-out browser. Keep a lightweight/List fallback ready. Rehearse upload/development only with disposable private material. Demonstrate commerce in an explicitly identified sandbox unless live activation is separately approved. Do not depend on automatic scheduling or unverified third-party embeds. Use the inventory's five priorities rather than expanding the feature set.

Source reference index: `frontend/src/lib/creatorNavigation.ts`; Library/Projects/onboarding/publishing pages; `components/intelligence`; `components/artists`; `components/creator/PublicCurationReview.tsx`; `backend/lib/{publicCreatorUniverse,serviceEngagements,hostedBookings,commerceCatalog}.js`; `backend/resolvers/index.js`. Detailed technical citations are consolidated in the inventory to keep this manual readable.
