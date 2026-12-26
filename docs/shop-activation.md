# Shop activation · local acceptance

Baseline `08b1cd9`. Live checkout remains closed.

## Public evidence

The deployed [catalog](https://cosmic-tracker-app.vercel.app/api/commerce/public) returned one affiliate merchant, Unison. Both `/api/commerce/public/session-blueprint` and `/api/commerce/public/vocal-chain-cheat-sheet` returned 404. The [Blueprint editorial preview](https://cosmic-tracker-app.vercel.app/shop/studio/session-blueprint) returned 200. These responses establish what visitors can access, not the private status of any production row.

- `frontend/src/app/shop/page.tsx` fills missing editions from `studioCollection.ts`. Proposed prices and descriptions are editorial copy. They have no checkout authority.
- `backend/routes/commerce.js` omits drafts, projects announcements without checkout, and omits published downloads failing vault or provider checks. `backend/lib/studioVault.js` requires an explicit local test mode, matching port/origin, operator and distinct designated buyer, test secret and dedicated webhook secret, supported product, approved PDF set and price validation. Hosted deployments are denied. Signing in cannot activate a product.
- A verified digital listing can point visitors to its product detail from both Shop and a bookmarked preview. The authenticated buyer status endpoint only reads the matching active order. New and pending orders can start or resume test checkout. Paid and ended orders link to their receipts. The POST and file routes independently enforce authorization. No automatic repurchase.

## Evidence and sandbox handoff

**FIRST SALE passed in Stripe test mode.** The owner completed Google buyer sign-in and reported opening both PDFs. A separate read of Stripe confirmed a test Checkout Session, matching checkout.session.completed event, PaymentIntent and captured USD 9.00 charge without refund or dispute at verification. The session reference matched the isolated order. The verified webhook handler recorded the matching Stripe event ID, not a reconciliation fallback. No raw signed body was retained for retrospective signature verification or provider replay.

The proof command found exactly one active paid Blueprint order matching the designated buyer, operator, product, price and file set in cosmic-delivery-first-sale. Two distinct grants were present. A repeat fillable download from the authenticated receipt produced a third grant on that order. Counts measure authorized requests. The existing expired order in cosmic-delivery-review was preserved. Do not reprovision either database or retry payment. Proof is time-sensitive and will reject expired access after 24 hours.

**Normal development.** localhost:4000 health, public catalog, localhost:3000 Shop and public proxy returned 200. Both catalog reads returned one offering and zero sandbox listings. Google was configured. Anonymous Blueprint status returned 401 through both services. No populated records, payment configuration or publication states were changed. Existing development-test mode in [FIRST DELIVERY](first-delivery.md) remains opt-in. Do not use a sandbox receipt on 3000 or forward the same webhook to both environments. Real payment acceptance applies only to 3001/4001. The development-test route and published test products were exercised with disposable fixtures.

**Automated evidence.** 84 frontend and 39 backend/launcher tests passed, including simulated Stripe transport, signature rejection, concurrent replay, owner isolation, expiry and PDF integrity. TypeScript, isolated production build (56 pages), changed TS/TSX lint (six image warnings), and diff checks passed. WebKit with synthetic sessions and API responses covered Shop, guest, restricted, pending, new, paid and expired states and receipt refresh at 320/375/390/430/768/1024 CSS pixels.

Read-only proof while the entitlement is active and the original loopback MongoDB is available:

```sh
node scripts/delivery-sandbox.cjs proof --payment-test --first-sale
```

## Universe Shuffle

The expanded MiniPlayer cycles Off → Realm → All → Off. It queries the existing official Realm soundtrack and independent public Nexus catalogs on demand. It never adds artist-only, private, Vault, locked, future or sign-in-gated music from a caller queue. Public previews retain the preview source. Realm follows the current recording, including Realm 0. With no assigned Realm, choose All. A full pass exhausts unique IDs before refill. Flow governs automatic advance. Previous restarts after three seconds, otherwise follows eligible recent history. Off restores original order when the song belongs to it and uses public catalog order when shuffle leaves that queue.

Anonymous local queries returned 32 soundtrack and 18 Nexus rows, 32 unique playable recordings after deduplication. Counts for 303, 202, 101, 55, 44 and 0 were 7, 8, 7, 3, 4 and 3. WebKit used local demo audio and synthetic catalog responses to verify a single-track start, unchanged position, Realm 0, All, Next, Previous, keyboard Off and control fit at six widths. Real-device background transitions and uninterrupted streaming of every catalog source remain manual checks.

## Manual staging after approval

Run from the repository root. Review each group independently. Do not stage local backups, editor settings, sandbox databases, credentials, PDF assets or the public catalog CSV/XLSX exports. The fixture loader still needs a locally reviewed studio.csv and private assets. Keep these out of release artifacts and check public directories before packaging.

```sh
git add -- backend/lib/studioVault.js backend/routes/studioDelivery.js backend/tests/studioDelivery.test.js backend/tests/studioWebhook.test.js scripts/delivery-sandbox.cjs scripts/delivery-sandbox.test.cjs
git add -- 'frontend/src/app/shop/[slug]/page.tsx' 'frontend/src/app/shop/orders/[id]/page.tsx' frontend/src/app/shop/page.tsx frontend/src/app/shop/shop.module.css 'frontend/src/app/shop/studio/[slug]/page.tsx' frontend/src/app/shop/studio/Availability.tsx frontend/src/components/commerce/OfferPresentation.tsx 'frontend/src/pages/api/commerce/[[...path]].ts' frontend/tests/commercePresentation.test.cjs
git add -- frontend/src/components/music/MiniPlayer.tsx frontend/src/context/MusicPlayerProvider.tsx frontend/src/lib/universeShuffle.ts frontend/tests/listenerDiscovery.test.cjs frontend/tests/releaseWorldQueue.test.cjs docs/shop-activation.md
git diff --cached --check
git diff --cached --stat
git status --short
```

## Owner verification before any live proposal

Use [Stripe's website checklist](https://docs.stripe.com/get-started/checklist/website). Dashboard verification is separate. The reviewed Shop surfaces describe planned contents and disclose affiliate relationships. They do not establish these remaining items.

- [ ] Confirm legal/trading identity, public website, statement descriptor, customer-facing business details, required location information and account verification status directly in Stripe.
- [ ] Approve final descriptions, PDF formats, license, compatibility, price and currency, applicable taxes, delivery timing, access duration, restrictions and recovery process.
- [ ] Add direct support contact and alternative contact, refund, return and cancellation rules for downloads, terms and privacy links before checkout. Obtain actual policy wording from the owner. Keep external merchant terms distinct.
- [ ] Replace machine-local delivery with versioned private storage and audited backups. Rehearse restore, checksum verification, authenticated streaming, revocation, expired access and support recovery. Keep buyer and order scope on every request.
- [ ] Separately review production buyer authorization, rate limits, production credential separation and signed webhook handling. Monitor pending orders, missed or replayed events, reconciliation failures, refunds, disputes, denied downloads and storage errors. Grant counts do not prove completed transfers.
- [ ] Demonstrate reconciliation and support procedures before release. Rollback must stop new checkout while preserving paid delivery and processing outstanding events. Live mode requires separate implementation and approval.
