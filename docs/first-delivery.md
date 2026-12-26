# First Delivery · local review only

The Shop uses existing CommerceOfferings. Two Original downloads have registered assets. Mission 005 limits isolated checkout to Session Blueprint. Mission 007 allows the two approved formats in explicit development test mode. Production delivery remains disabled. A draft, preview, CSV field, opaque deliverable reference or return URL never grants access.

## Mission 007 · populated development Shop

Use the existing Google login, 3000 frontend and 4000 backend. No import or second catalog. The existing .delivery-sandbox/operators.env BUYER_EMAIL must identify a separate registered development buyer. The backend reads only that email and the test key and listener secret in .delivery-sandbox/payment.env. It resolves the buyer ID from development. Studio credentials stay separate from Services. No 3001/4001 processes are required.

1. Keep the normal frontend running. If stopped, run `cd frontend && npm run dev` from the repository root. Use http://localhost:3000/shop. Signed-in operators see private Marketplace draft cards. Ordinary visitors see only approved previews and eligible listings. The existing Studio illustrations cover products without an HTTPS image.
2. With the isolated listener stopped, run the following in a private terminal under the same Stripe sandbox. Check the displayed signing secret matches STUDIO_TEST_WEBHOOK_SECRET privately. Stop on mismatch. Do not use a live key or forward to both backends.

```sh
stripe listen --events checkout.session.completed,checkout.session.async_payment_succeeded,checkout.session.expired --forward-to http://127.0.0.1:4000/commerce/studio/webhook
```

3. Replace only the development backend process. From the repository root:

```sh
cd backend
NODE_ENV=development COSMIC_STUDIO_VAULT=development-test npm run dev
```

4. Sign in at http://localhost:3000/auth. At /creator/marketplace inspect the saved $9 Session Blueprint and $5 Vocal Chain Cheat Sheet. Require two verified attached formats and one verified reference respectively. **Stop before writing provider or product changes until approved.**
5. Only after approval, Advanced provider settings → hosted_digital_product → Enabled → Save provider. Leave destination and hosts blank. Reopen each approved draft, Private delivery → Refresh delivery → Publish for sandbox testing. The server publishes the saved revision only. Keep the other five drafts unchanged. Publication persists in MongoDB. Turning off test mode hides checkout and delivery but does not undo these records.
6. In a separate browser profile sign in as the designated buyer. Use /shop/session-blueprint or /shop/vocal-chain-cheat-sheet. **Separate purchase approval is required before opening test checkout.** Follow the matched webhook and receipt checks below using port 3000. Confirm the operator sees the paid order and download counts under Private delivery. The Mission 005 proof command is only for the isolated database.
7. Stop the listener and restart the backend normally with `npm run dev` from backend/ to disable development test payments. Test downloads require the same configured buyer and payment mode during the 24-hour access window. Do not delete order history.

## Mission 003 · daily Marketplace development

Use your existing frontend on localhost:3000 and existing Google sign-in. From the repository root, replace only the running development backend process on 4000. No file edits, OAuth setup, imports or provider enablement are needed.

```sh
cd backend
NODE_ENV=development COSMIC_STUDIO_VAULT=inspect-drafts npm run dev
```

Open http://localhost:3000/creator/marketplace → Edit an existing Original download draft → Private delivery → Inspect. Only save the inspection copy to a private location. This mode blocks file association writes. Ordinary Marketplace functions still exist, so do not save unrelated changes. Stop here until actual draft writes are authorized.

After separate approval only, stop that backend and run from backend/:

```sh
NODE_ENV=development COSMIC_STUDIO_VAULT=attach-drafts npm run dev
```

Refresh Marketplace, reopen the saved draft and follow the Operator steps below. Use Save file associations only. The server checks ownership, draft status, provider, type, revision and registered file identities. Only asset IDs, revision and automatic update timestamp change. Verify after reopening. Stop and restart with ordinary npm run dev to switch off file access. Both flags are process-local. The backend binds to loopback and requires FRONTEND_URL=http://localhost:3000, port 4000 and database name cosmic-tracker. Neither mode enables Studio publication, checkout, webhook fulfillment or customer access.

For Mission 003, keep Stripe tests disposable. They require a test listing to become publicly eligible in the test catalog and create persistent sessions, payment references, buyer entitlements and download history. Replay, refund and expiration scenarios must never contaminate shared orders or catalog revisions. The default launcher strips payment credentials. A payment-enabled test environment requires separate approval and configuration.

## Mission 002 · optional isolated attachment review

For isolated testing only. Do not start index.js directly with vault settings. Without --payment-test the launcher excludes all payment configuration, including Stripe test keys. No provider activation or sandbox publication is part of this review.

Use a trusted single-user development machine with Node 20+, local mongod, and installed project dependencies. The disposable MongoDB process is loopback-only without database authentication. Never forward its port, use it on shared machines or put customer data in it. Keep 3001, 4001 and 27187 free. Use a separate browser profile because localhost cookies can cross ports.

From the repository root:

```sh
node scripts/delivery-sandbox.cjs init
node scripts/delivery-sandbox.cjs check
```

Init creates ignored owner-only templates once and never replaces them. Fill these privately:

- .delivery-sandbox/auth.env — a dedicated NEXTAUTH_SECRET (32+ characters) and at least one complete OAuth pair. Google alone is sufficient. Use the existing authorized GOOGLE_ID and GOOGLE_SECRET with http://localhost:3001/api/auth/callback/google. Leave GITHUB_ID and GITHUB_SECRET blank or omit them. Only complete pairs are registered. GitHub is optional with its own http://localhost:3001/api/auth/callback/github callback. Both test identities may sign in with Google.
- .delivery-sandbox/operators.env — OPERATOR_EMAIL and BUYER_EMAIL matching the exact emails returned by OAuth for two distinct owner-controlled test identities. The first becomes an active creator with commercial operator access. The second is a listener. Confirm both emails before provisioning.

Repeat check until it exits zero. It checks field presence, assets and draft template offline. It does not verify provider login. The isolated Next copy skips .env files and uses localhost:3001 for auth and localhost:4001 for GraphQL and the Services/commerce proxy. Backend dotenv is bypassed. Only the backend gets the review vault. Analytics and payments stay disabled.

After approval for local test identities, run in separate terminals:

```sh
# A · leave running
node scripts/delivery-sandbox.cjs mongo
# B · first time only, after Mongo is listening
node scripts/delivery-sandbox.cjs provision-empty
# B · every session
node scripts/delivery-sandbox.cjs backend
# C · once the backend is ready
node scripts/delivery-sandbox.cjs frontend
```

The URI is fixed to 127.0.0.1 port 27187, direct connection, database cosmic-delivery-review. The launcher checks the server's effective bind IP, port and .delivery-sandbox/mongo directory before accessing records. Provisioning refuses any existing collections. It inserts two new local identities and seven drafts from frontend/public/catalog/studio.csv with fresh IDs. The operator ID is resolved locally. Asset slots depend on slugs, never shared IDs. Shared record edits, existing associations and provider settings are not copied. If provisioning fails partway, stop processes and preserve the directory for review. For a fresh run, with Mongo stopped, move only the disposable mongo subdirectory to a private backup and repeat A through C. Never drop a shared database.

Sign in at http://localhost:3001/auth and open http://localhost:3001/creator/marketplace. Follow the steps below. Confirm the buyer cannot manage files in a second browser profile. Stop frontend, backend and Mongo in that order with Ctrl+C. No further steps are authorized for Mission 002.

## Operator steps

Open /creator/marketplace as the authorized operator. Edit each **existing** saved draft. Do not import again or change IDs or slugs. Stop on a slug mismatch. Keep Originals, download, hosted_digital_product, external display with blank destination, reviewed cover, description and proposed USD prices. Save draft edits first.

| Draft slug | Proposed price | Private delivery checkboxes |
| --- | --- | --- |
| vocal-chain-cheat-sheet | 5.00 | COSMIC_Vocal_Chain_Cheat_Sheet_V1.pdf |
| session-blueprint | 9.00 | COSMIC_Session_Blueprint_V1_Fillable.pdf and COSMIC_Session_Blueprint_V1_Printable.pdf |

In **Private delivery**, Inspect each verified file, check the matching set, choose **Save file associations**, reopen and verify Attached. Preview customer copy separately. Uncheck and save to detach on drafts. For replacement, review a new file and register a new immutable ID, filename, size and digest in the same manifest slot. Keep the old version. Select the replacement and save. Stale revisions require reload. Changed file sets suspend prior access, so resolve outstanding orders before any change. There is no upload endpoint.

Stop here. Digital provider disabled and checkout configuration warnings are expected even after attaching files. Missing artwork is acceptable for file review.

## Mission 005 · one controlled Session Blueprint acceptance

Ordinary 3000/4000 operation is unchanged. Use a trusted local machine and separate browser profiles for operator and buyer. Do not use a tunnel or share the unauthenticated Mongo port. Use the existing Stripe sandbox and OAuth applications. No payment secrets belong in the frontend, shared environment, terminal arguments or logs.

1. From the repository root run `node scripts/delivery-sandbox.cjs init --payment-test`. This only creates missing private templates. Fill auth.env and operators.env as above using the existing sandbox-authorized Google client with its 3001 callback. Do not copy production secrets. Both test accounts must be able to sign in and return distinct email addresses. The launcher resolves Mongo IDs itself.
2. Terminal A, in a private terminal, start the [Stripe CLI listener](https://docs.stripe.com/webhooks). Keep it open. Never share the displayed signing secret.

```sh
stripe listen --events checkout.session.completed,checkout.session.async_payment_succeeded,checkout.session.expired --forward-to http://127.0.0.1:4001/commerce/studio/webhook
```

3. Privately fill .delivery-sandbox/payment.env with STRIPE_SECRET_KEY (sk_test_ from the same account and sandbox) and STUDIO_TEST_WEBHOOK_SECRET (whsec_ from this listener only). The CLI login does not supply the backend key. Never reuse a Services signing secret. Run `node scripts/delivery-sandbox.cjs check --payment-test`. Offline checks verify fields, prefixes, catalog template and PDF integrity. They cannot validate account ownership, sign-in, webhook delivery or database state.
4. Terminal B and C, then D:

```sh
# B · leave running
node scripts/delivery-sandbox.cjs mongo --payment-test
# C · once on an EMPTY isolated database only
node scripts/delivery-sandbox.cjs provision-empty --payment-test
# C · every session
node scripts/delivery-sandbox.cjs backend --payment-test
# D · wait for backend readiness
node scripts/delivery-sandbox.cjs frontend --payment-test
```

Provisioning creates the same seven local drafts, with the three verified file references on the two registered downloads. It never publishes. Startup validates the loopback Mongo process, identities, prices and file sets. For a previous attachment-only database, use the original review mode to attach missing files or preserve the stopped database and use a fresh disposable directory. Do not re-import or touch the development database.

5. Operator: sign in at http://localhost:3001/auth and open /creator/marketplace. Enable only hosted_digital_product in Advanced provider settings with destination and hosts blank. Edit Session Blueprint. Use an existing approved public HTTPS cover via “Use an existing public image URL”. Do not upload a PDF. Keep USD 9.00 and blank destination. Save draft, reopen, verify both attached formats and refresh delivery. Sign in separately as the buyer. Confirm buyer cannot manage this Marketplace. **Stop for explicit sandbox publication approval.**
6. After publication approval only, use Private delivery → Publish for sandbox testing for Session Blueprint only. Leave Cheat Sheet and the other drafts unpublished. Open http://localhost:3001/shop/session-blueprint as buyer (the /shop/studio/ path is an editorial preview). **Stop before opening Checkout until separate payment approval.**
7. Once authorized, open test checkout, verify test mode and USD 9.00, cancel and check the pending order grants no files. Resume the same session. Complete once using [Stripe test card instructions](https://docs.stripe.com/testing). Never enter a real card. Look for checkout.session.completed and HTTP 200 in Terminal A. Refresh the receipt, not Checkout. If pending, check matching account, signing secret, raw Express path and forwarding before retrying. Independent reconciliation alone does not pass webhook proof.
8. Download both files into an empty private folder. Verify the operator profile receives 403 and a signed-out profile 401 on the buyer file endpoint /api/commerce/studio/buyer/orders/<order-id>/0. Refresh the receipt and operator order list. Check the persisted event and both download grants within 24 hours:

```sh
node scripts/delivery-sandbox.cjs proof --payment-test
# Replace the directory with the private download folder.
for file in COSMIC_Session_Blueprint_V1_{Fillable,Printable}.pdf; do
  cmp "product-assets/cosmic-studio/$file" "/private/download/folder/$file" && echo "Verified $file"
done
```

The proof command reads only the disposable database. Require one active paid order with a matched event ID and both grants. The HTTP regression replays signed synthetic events concurrently. A real provider replay remains a separate check if available. A fresh unrelated stripe trigger is not a matched replay. Stop frontend, backend, listener and Mongo after verification. Restart daily development normally without payment flags.

## Acceptance and recovery

- The server independently retrieves the Stripe session, intent and charge. Matching captured payment atomically changes the pending order into its entitlement. A repeated checkout can reconcile missed events. One active order per operator, buyer and product plus unique session ID prevents double grants. A browser return alone proves nothing. See [signature checks](https://docs.stripe.com/webhooks/signature) and [Checkout fulfillment](https://docs.stripe.com/checkout/fulfillment).
- Each download requires the same signed-in buyer, unchanged file set, fresh payment check and verified bytes. Repeat grants last 24 hours from charge creation. The count and last 50 grants record authorization, not completed transfers. Refunds/disputes are checked on download. Missing files, provider outages or inconsistent orders fail closed. Restore matching bytes or reconcile manually. Expired paid access requires operator review, never an automatic second charge.
- Before changes, back up the private files, manifest, database and order indexes separately with restricted encrypted storage. Rehearse restore and compare hashes. To roll back, stop new checkouts, reconcile open sessions and preserve paid obligations before disabling the local vault and reverting application changes. Keep order records and file versions.
- Live release requires approved final assets/prices and terms, durable private versioned storage with verified migration, controlled buyer access beyond the single tester, operational refund/dispute handling, rate limits, support and recovery policy, reconciliation monitoring, backups, actual sandbox acceptance and separately reviewed production code and credentials. Changing keys alone cannot enable live sales.
