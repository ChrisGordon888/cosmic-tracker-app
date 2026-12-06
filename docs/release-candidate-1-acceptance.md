# COSMIC RC1 — owner acceptance kit

Candidate: `feat/listening-activation-v1` / `9951cb7`. Prepared 2026-12-04.
Scope: small public **listening-only** preview. Baseline: [RC1 preflight](release-candidate-1-preflight.md). This kit records decisions; it does not authorize deployment or claim checks have passed.

## 1. Start here: confirm the local candidate

Run these read-only commands; do not paste environment files or secret values:

```sh
cd ~/Desktop/CosmicApps/cosmic-tracker-app
git branch --show-current
git rev-parse --short HEAD
git status --short
node --version
node -e 'const p=require("./backend/package.json"); console.log("Required Node:",p.engines.node,"Apollo:",p.dependencies["@apollo/server"]); if(Number(process.versions.node.split(".")[0])<20)process.exit(1)'
curl --max-time 5 -sS -o /dev/null -w 'Staging frontend HTTP %{http_code}\n' http://localhost:3001/auth
curl --max-time 5 -sS -o /dev/null -w 'Staging backend HTTP %{http_code}\n' http://localhost:4001/health
```

**PASS:** expected branch/SHA; changes limited to known documentation/local files; Node20+; existing staging responds. **STOP:** unexpected application changes, runtime failure or unavailable staging. Request help rather than restart servers or change configuration. Shell Node version is not proof of a running server/provider runtime. Health200 is liveness, not database or interaction acceptance.

Before listening, confirm the existing3001 frontend calls4001 and that4001 uses the isolated staging database. Inspect approved local setup/provider evidence privately; do not print the Mongo URI. In browser Network, confirm the GraphQL request destination. Do not use3000/4000 as an assumed staging substitute.

## 2. Signed-out listener walkthrough

Owner-approved public artist ID: __________  Expected songs/Worlds: __________
Desktop browser/version: __________  Phone/browser/version: __________
Open a **new private/incognito window**, remain signed out, and visit:
`http://localhost:3001/artists/OWNER_APPROVED_PUBLIC_ID` (replace the placeholder).

Record PASS / FAIL / NOT TESTED for every row. NOT TESTED is not a pass. No uploads, publishing actions, inquiries or payments.

| Check | Exact action and PASS criterion | Result |
|---|---|---|
| Entry | Artist identity, artwork and expected music load without login. No unexpected private/draft/Vault items. | ___ |
| Atlas | Orbit/pan/zoom; choose a Realm and a song orb. The chosen title and actual audible recording match. | ___ |
| Focus | After rotating/panning, press Focus in Atlas. Correct orb becomes visibly prominent; Recenter restores overview without restarting music. | ___ |
| Shared player | Select a second song. Atlas and MiniPlayer agree on title/Realm/play state. Pause/resume and seek work; only one audio stream plays. | ___ |
| Browsing | Open/close Explore Music, search and filter. Music continues; Focus in Atlas targets the selected recording. | ___ |
| World | Enter an approved World, inspect its intended track order, play and advance. Back returns to a usable artist view without accidental restart. | ___ |
| Public discovery | Follow existing Nexus/Realm links; listen without login or progression requirements. Enter returns to the expected public destination. | ___ |
| Sharing | Copy Atlas link with a Realm/World filter; open it in another private tab, then refresh/back/forward. Same valid view resolves; no hidden content. A reload need not preserve playback or autoplay. | ___ |
| Mobile | Repeat selection, Focus, seek and Enter World on an actual phone. Check320/375/390/430px separately using responsive mode. Controls fit and MiniPlayer does not cover them. Record real-device vs emulated results. | ___ |
| Accessibility | Tab/Enter operates controls with visible focus. Enable reduced motion. With WebGL disabled in a separate test browser, fallback still permits choosing and playing music. | ___ |
| Failure recovery | Temporarily use DevTools offline/request blocking for one media request; UI remains usable and retry/another song works after restoring networking. No infinite loading or duplicate audio. | ___ |
| Privacy gates | Signed-out `/creator/library`, `/creator/listening`, `/admin/editorial` reveal no protected records. Network shows no listening session/attempt submissions; do not log in or create an account. | ___ |

For actual-phone localhost access, use only an already approved local-network/tunnel setup; `localhost` on the phone means the phone. If none exists, mark phone acceptance outstanding and arrange it separately—do not change server binding/CORS here.

## 3. Environment verification — dashboard read-only

Record presence, approved origin/target alias, flag state and runtime; **never copy secret values**. Do not change settings during this check. A mismatch becomes a separate authorized action.

| Location | Verify |
|---|---|
| Vercel `cosmic-tracker-app` | Correct Git repo/branch, root `frontend`, lockfile install/build commands and current deployment SHA. **Node20+**, preferably tested Node24.22.1-compatible supported LTS. `NEXT_PUBLIC_GRAPHQL_URL` is the intended HTTPS backend `/graphql`, not localhost. `NEXT_PUBLIC_LISTENING_ENABLED=false` in the deployment's build environment. |
| Vercel auth/media | `NEXTAUTH_URL` matches public origin; `NEXTAUTH_SECRET` present and aligned with backend. `GOOGLE_ID`, `GOOGLE_SECRET`, `GITHUB_ID`, `GITHUB_SECRET` present for configured providers; callbacks match. `BLOB_READ_WRITE_TOKEN` belongs to intended store. These preserve existing functionality; do not perform uploads/OAuth provisioning in this signed-out test. |
| Render `cosmic-tracker-backend` | Root `backend`, lockfile install, `node index.js`, correct branch/SHA, actual startup **Node20+** (check logs, not just package declaration), platform `PORT`, exact `FRONTEND_URL` origin, `MONGODB_URI` target verified privately, `NEXTAUTH_SECRET` aligned. Health and connection evidence show no startup failure. |
| Analytics | Render `LISTENING_COLLECTION_ENABLED=false`, `LISTENING_REPORTS_ENABLED=false`; Vercel build flag false. `LISTENING_SESSION_SECRET` and `LISTENING_ALLOWED_ORIGINS` are future activation requirements, not reasons to turn collection on now. |
| Commerce | Record `SERVICES_PAYMENT_MODE` and `SERVICES_LIVE_ENABLED`. Without separate payment authorization, require disabled payment mode and no live activation. `test` is not disabled. Do not alter an existing separately authorized production workflow; flag any conflict for owner resolution. No Stripe key changes or charges. |
| MongoDB Atlas | Privately verify production/staging cluster+database separation, least-privilege database user, approved network access, backup/PITR availability and recovery evidence. No queries that write, index creation or migrations. |

Vercel status: ___ Render status: ___ Atlas status: ___ Evidence/date: ___
Actual Node versions — shell: ___ running staging backend: ___ Render: ___ Vercel: ___

## 4. Public catalog/artwork approval

- [ ] I approve the exact songs, preview/full access, World order, artist identity and artwork shown to anonymous listeners.
- [ ] Public playback URLs deliver the intended recordings; no confidential notes, files, draft artwork or unexpected recordings appear in public responses/pages.
- [ ] I understand private catalog labels **do not secure existing public Blob URLs**. Excluding an item does not revoke its URL. Any known confidential exposure is recorded for separate containment.
- [ ] This preview invites listeners, not confidential uploads or unrestricted creators. No copyright/licensing clearance is inferred from URL validation or playback success.

Approved catalog reference (titles/IDs, no private media URLs): __________
Owner/date: __________

## 5. Remaining high advisory — required decision

Reused RC1 finding: GHSA-c4qx-w738-7hr3, `@graphql-tools/utils@12.0.1`; fixed12.0.2 is excluded by Apollo5.5.4's dependency cap. No compatible upstream release was identified in the preflight. Incremental upstream merging was not found in COSMIC; this is reduced demonstrated exposure, **not proof of safety**. See [advisory](https://github.com/advisories/GHSA-c4qx-w738-7hr3) and [V2 report](security-remediation-v2.md). Recheck before any later release; no forced override.

Choose one:
- [ ] **HOLD / NO-GO** until supported remediation is validated.
- [ ] Supported fix validated: new SHA ___; focused security results ___ (reassess this candidate).
- [ ] **Explicit temporary risk acceptance** for this small listening preview only. Owner/security reviewer ___; rationale ___; audience/traffic limit ___; expiry/review date ___; follow-up owner ___. Stop if exposure changes, suspicious API behavior appears or acceptance expires.

Unchecked/undocumented decision = NO-GO. Risk acceptance does not authorize deployment by itself.

## 6. Monitoring and rollback readiness

- [ ] Named operator ___; feedback contact ___; first-session monitoring time ___; review date ___. Check provider errors, failed media, API latency and Blob/hosting/database usage; record actual alert/spend thresholds ___ without enabling listener analytics.
- [ ] Known-good compatible Vercel deployment ID ___ and Render commit/build ___; operator can access rollback controls; runtime/config compatibility checked.
- [ ] Stop invitations on privacy/auth failure, persistent audio/API breakage or threshold breach. Restore the approved compatible pair, then verify SHA/health/listening. No force-push or blind database restore. Prior vulnerable code is not a permanent safe fallback; suspend preview if necessary.
- [ ] Before any approved main update, re-fetch/review remote ancestry and entire release diff; use branch-protected PR or verified fast-forward. Both providers' actual deployment SHAs and a post-deploy smoke pass are required before audience invitation.

## 7. Owner signoff

All required checks PASS? ___  Remaining failures/NOT TESTED: __________
Catalog approved? ___ Advisory decision recorded? ___ Operations/rollback ready? ___

Decision: [ ] **NO-GO**  [ ] **GO to request a separately authorized deployment**
Candidate SHA: __________ Owner: __________ Date/time: __________
Audience limit: __________ Preview end/review date: __________

GO requires all gates closed, including either validated remediation or explicit scoped advisory acceptance. It does not enable analytics, live commerce or open creator beta. Deploy only after a separate explicit authorization; invite listeners only after deployed SHA parity and the same smoke journey pass.

Preparation evidence: branch/HEAD checked; existing RC1 conclusions reused; no new suites, builds, provider access or live acceptance performed. Only this documentation file was created; preflight and `.vscode/` preserved.
