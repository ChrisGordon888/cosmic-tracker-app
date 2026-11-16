# COSMIC Creator OS — connected workflow map

Source snapshot: `feat/public-creator-universe-v1` at `f88e9fd`, November 14, 2026. Documentation-only review; no live records/provider settings inspected. This map separates implemented flows from future systems. See [inventory](creator-os-product-inventory.md) for evidence and [field guide](creator-os-field-guide.md) for instructions.

## Core creative loop

```mermaid
flowchart LR
  Auth[Normal authentication] --> Identity[Invited onboarding / active creator identity]
  Identity --> Home[Creator Home]
  Home --> Library[Library: owned ReleaseTrack catalog]
  Library --> Intelligence[Private Intelligence]
  Intelligence --> Context[Authored context / Paths / saved experiments]
  Context --> Intelligence
  Intelligence -->|existing project link| Workshop[Workshop: Tracks / optional canvas / Assets]
  Library -->|place canonical track| Projects[Projects: ReleaseWorld]
  Projects --> Workshop
  Workshop -->|Prepare Release| Readiness[Publish / Readiness]
  Readiness -->|explicit owner action| PublicWorld[Public Release World]
  Library --> Presence[Focused Public Presence]
  Presence -->|existing controls only| Readiness
  Presence --> Profile[Public CreativeProfile]
  Profile --> Projection[Fresh anonymous public projection]
  PublicWorld --> Projection
  Library -->|eligible standalone or World track| Projection
  Projection --> Atlas[Artist Universe / List / World tracklists]
```

These arrows represent navigation/data dependencies, not automatic mutations. Intelligence experimentation does not create a project. Library placement changes canonical membership only through existing owner-authorized mutations. Readiness is not automatic publication. Public projection is read-only and must not repair records.

## Records and authority

| Layer | Source of truth | Writes and authority |
|---|---|---|
| Identity | User + CreativeProfile | Normal auth, creator onboarding/profile saves, admin status/roles. OAuth identity is not the canonical owner ID. |
| Recording | ReleaseTrack, linked ReleaseAsset | Owner Library/Workshop mutations; track metadata, audio, visibility, access, dates, treatment and one canonical World membership. |
| Creative environment | ReleaseWorld + BoardArtifact + Assets | Owner Workshop/canvas. Canvas persistence and project publication are separate. |
| Private reasoning | Song context/moments, AudioFeatureProfile, CreativePath, CreativeDirection, CreativeExperiment, HypothesisFeedback, MusicCollection, IntelligenceRun | Explicit owner actions. Measurement cache/source versioning; preference and evidence kept distinct. No publication authority. |
| Opportunity | Opportunity | Creator action/result history; deterministic Today’s 3. Operator service engagement is a scoped extension of this record, not an independent CRM. |
| Public catalog | Derived DTOs, not a duplicate catalog collection | Fresh server filters; no visitor authority to promote content. |
| Editorial | NexusEditorialConfig + track review/publication fields | Capability-checked review, publish and editorial placement operations, independent selections and bounded history. |
| Commerce | CommerceOffering/Provider/Media/Event + Opportunity.engagement | Configured operator; published DTO validation, revisions and payment reconciliation. No automatic creator storefront entitlement. |
| Practice | MoodEntry, PracticeQuest, SacredYes, Rituals and User progression | Authenticated personal actions. Public reflection is ephemeral. Not a commercial calendar or education entitlement system. |

## Exact Artist Universe dependency chain

```mermaid
flowchart TD
  Owner[Owner matches; active eligible account; not suspended] --> Profile[Public CreativeProfile]
  Profile --> Track[Owned Public or Listed track]
  Track --> Treatment[Not archived; not Vault or Sandbox]
  Treatment --> Playback[Playable or Preview; opening date reached]
  Playback --> Membership{Has World membership?}
  Membership -->|No| Metadata[Eligible public song metadata]
  Membership -->|Yes| World[Owned World: Public AND Active or Released]
  World --> Metadata
  Metadata --> Access{Public or unset access tier?}
  Access -->|No| NoAudio[Metadata may remain; audio null]
  Access -->|Yes| Source[Preview uses preview URL; Playable uses full URL then preview fallback]
  Source --> HTTPS{HTTPS without embedded credentials?}
  HTTPS -->|No| NoAudio
  HTTPS -->|Yes| Queue[Public player queue candidate]
  Queue --> Delivery[Browser must still fetch/decode/play actual media]
```

Source: `backend/lib/publicCreatorUniverse.js` — `profileFor`, `eligibleTrack`, `trackProjection`, `get`. `artistQueue` and `artistWorldQueue` in `frontend/src/lib/publicCreatorUniverse.ts` omit null audio; World queue sorts by track number. `app/artists/[id]/page.tsx` requests network-only data. A refresh sees changed eligibility; no projection migration or editorial backfill is necessary.

**Not dependencies:** official soundtrack, Nexus sampler, Spotlight, project Canon, public track Canon or XP. Realm assignment controls grouping, including real Realm 0 and a separate Unassigned state. Unknown Realm is not silently InterSiddhi.

**Audio truth:** Library/Workshop may play an internally available URL that fails anonymous access or public projection. URL syntax is not storage confidentiality, delivery availability or rights clearance. ReleaseAsset public flags and track access are metadata controls; public Blob bytes can outlive withdrawal. Existing compatible HTTPS audio can be reused through authorized canonical asset/track assignment; no universal “approve audio” switch exists.

## Distinct publication and discovery operations

| Setting/operation | What it means | What it does not prove |
|---|---|---|
| Public/Listed recording visibility | Permits candidate public catalog metadata subject to other filters | Active World/profile, open audio or editorial placement |
| Canon | Creator representative-work choice, priority/eligibility context | Nexus selection or final publishing readiness |
| Private / Sandbox / Vault / Archived | Distinct restrictions/treatment/lifecycle choices | Revocation of copied media URLs |
| Public World visibility + lifecycle | Parent public page/intended published state | Every child is public, or every public consumer uses identical lifecycle predicates |
| Publish | Explicit owner readiness-checked public World operation | Drop semantics or permission to expose all private children |
| Drop | Separate explicit release operation with child effects | Safe substitute for ordinary Publish |
| Schedule | Saved future state with explicit due-publication mutation | Punctual unattended scheduler |
| Public artist identity | Approved public CreativeProfile for eligible owner | All catalog songs accepted |
| Direct `/listen/{id}` | Existing share route evaluated by its own public resolver | Artist Universe inclusion, free premium access or public file confidentiality |
| Nexus flag/review/publication | Independent editorial submission/review/publish state | Artist Universe inclusion or other editorial destinations |

The recent Library wording “Nexus flags” replaces a misleading Published label based solely on showInNexus. Public Presence remains advisory until public identity/account and actual listener delivery are verified. Rights review is informational; it is not legal clearance.

### Editorial independence

```mermaid
flowchart LR
  Candidates[Eligible public owned music / Worlds] --> Review[Signal review]
  Review --> Publish[Nexus Signal publication]
  Candidates --> Official[Explicit Official Realm Soundtrack]
  Official --> Sampler[Independent ordered Nexus sampler: 0–9]
  Candidates --> Discovery[Independent Realm Discovery Worlds]
  Canon[Creator-Canon eligible World] --> Selection[Independent Nexus World selection]
  Publish --> Promotion[Explicit Spotlight / Realm anchors / order]
```

Official soundtrack is uncapped. Sampler membership is explicitly selected, ordered and revision-checked; no automatic inheritance/backfill. Discovery World admission does not place every child into the soundtrack. Public Realm order is Soundtrack then Discovery. Nexus World shelf remains separate from music samplers. Editors use `/admin/editorial`; old admin routes remain compatible. No visitor or ordinary creator can self-grant these authorities.

Sources: `backend/lib/{realmEditorial,realmSampler,editorialAssessment}.js`, `backend/resolvers/index.js`, `frontend/src/app/admin/editorial/page.tsx`, existing Studio components. Source predicates differ: Realm editorial World filter is public/nonarchived, Artist Universe requires active/released. That difference must be diagnosed before changing any records.

## Commerce loop and boundaries

```mermaid
flowchart LR
  Offering[Operator Offering Studio draft] --> Valid[Provider / content / rights checks]
  Valid --> Shop[Published shop / service presentation]
  Shop --> Inquiry[Service inquiry]
  Inquiry --> Durable[Persistent Opportunity engagement]
  Durable --> Notify[Resend notification state]
  Durable --> Agreement[Operator scope agreement / approval]
  Agreement --> Checkout[Hosted Stripe Checkout]
  Checkout --> Verified[Signed event + independent server reconciliation]
  Verified --> Booking[Paid hosted scheduling / recorded booking]
  Agreement --> Discovery[Separate free discovery scheduling]
  Booking --> Delivery[Recorded delivery / follow-up]
  Shop --> External[Approved external affiliate / BeatStars / hosted product]
```

External purchases are not verified COSMIC sales. Offering artwork may be public even while the draft record is private. Stripe return URL does not prove payment. Booking link does not prove a reservation. Delivery status does not deliver protected files. Notifications and persistence are separate outcomes. Reconciliation binds account/mode/environment/session/amount/reference, not browser assertions.

Sources: `backend/routes/{commerce,services}.js`, `backend/lib/{commerceCatalog,serviceEngagements,servicePaymentMode,hostedBookings,commercialOperations}.js`; frontend Services API/proxies and Engagements. Live-mode guards are implemented but activation is unverified. `hosted_digital_product` is external destination support, not native entitlement/download infrastructure. Vocal Studio remains private-review locked.

## User journey matrix

| Journey | Start → principal handoff → expected result | Primary gate / failure to inspect |
|---|---|---|
| New private demo | Library intake → preflight/upload → owned standalone track | Session/creator permission, Blob configuration, duplicate/version decision |
| Creative exploration | Library connections → Intelligence Listen/Inspect/Experiment → explicit private save | Authorized source, collection inclusion, optional analysis failure distinct from empty catalog |
| Develop project | Projects/placement → Workshop Tracks/Assets/canvas → Prepare Release | Owner membership, canonical assets, readiness; no experiment conversion implied |
| Publish music | Manage → audio/access/World checks → existing publish controls → signed-out verification | Parent lifecycle, open source/dates, profile, rights responsibility |
| Grow Universe | Existing public catalog changes → refresh projection → bounded scene + complete list | No duplicated public-song record; null audio cannot enter playable queue |
| Editorial curation | Admin Studio → independent review/publication/placement → anonymous metadata and real playback | Capabilities, stale revision, public/private eligibility; batch partial results |
| Publish Media | Media Studio → normalize/preview/save → published Media | Operator/provider permission, approved assets, eligible associations |
| Affiliate offer | Offering Studio → approved provider + relationship → preview/publish → external purchase | Approved host/disclosure; click metrics not commission/sale evidence |
| Creator service | Existing service selector → inquiry → operator review | Canonical offer ID, durable intake + notification configuration |
| Paid engagement | Approval → Checkout → reconciliation → scheduling → delivery record | Mode isolation, signature/replay correctness, no unpaid paid-session booking |
| Creator invitation | Admin → invite → normal auth/onboarding → activation | Role/status distinction; two-account isolation acceptance |
| Rights/exposure | Library More/Advanced Tools → review → explicit intended settings | Metadata vs bytes; no automatic legal validation or revocation |

## Before presentation: decision gates

1. **Current branch release gate:** inspect clean Git and exact frontend/backend parity; builds and fixtures are not deployed evidence. No deployment implied by these docs.
2. **Music gate:** establish actual Glory & Command parent and child conditions with read-only authenticated diagnostics; do not print media URLs. Correct only confirmed defects through a separately approved code pass, or let the creator make deliberate data changes.
3. **Trust gate:** rehearse two-creator isolation, signed-out privacy and no automatic public exposure using disposable data. Do not offer confidential intake via public blobs.
4. **Commerce gate:** demonstrate the existing sandbox approval/payment/replay/booking path; only separately authorize live activation. Do not add a marketplace engine to solve configuration.
5. **Usability gate:** founder accepts populated desktop and 390px Library/Atlas/World sequence, explicit versus automatic camera behavior and lightweight fallback.

Optional private Intelligence anchor integration is described in the inventory. It reuses structural geometry only; no public data adapter or shared publication semantics. Protected fulfillment, licenses, punctual scheduling, education products and general shared ownership are future work, not hidden prerequisites for the current musical demonstration.
