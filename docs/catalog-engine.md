# COSMIC catalog operations

## Marketplace

1. Sign in as the configured operator. Open /creator/marketplace and expand Spreadsheet import & export. For existing records, export current CSV first. The two starter files contain seven proposed Studio drafts only. Remove unwanted starter rows before upload. Never re-add Unison from a template.
2. Keep the entire header. Save the Products sheet as comma-delimited UTF-8 CSV. Upload CSV only. Split large exports into batches of 250 products or fewer and 384 KiB per file. Treat IDs and slugs as text.
3. Preview and check each row, action and changed field. Correct the first reported error in each conflicting row and preview again. Any conflict blocks the whole batch. Confirmation expires after ten minutes. A confirmed import can only create or update drafts. Each write checks ownership and revision independently. A failure can leave earlier rows saved. Check Recent imports, refresh, export again and compare before retrying. An applying entry after a crash requires reconciliation. History keeps counts and failed row numbers, never the CSV.
4. Reopen the saved row in Edit. Add approved public artwork and optional gallery images. Review the price explanation, requirements and preview. Publish coming soon deliberately for an Original or service announcement. This exposes cover, public gallery, descriptions, metadata, price, benefits and inclusions. Save as draft removes the managed listing. Only the seven public editorial concepts remain available independently. Matching Studio slugs in the COSMIC Studio collection replace the editorial card while publicly eligible.
5. Check /shop and the product URL signed out. Full publication still requires a validated provider. Service links start an inquiry only. Verify the configured intake separately. Affiliate changes require merchant review, approved host and explicit confirmation. No spreadsheet cell grants approval. All hosted digital sales and enrollment, including older hosted listings, remain blocked until a trusted fulfillment and post-purchase access integration is available. A private reference is metadata only.

## CSV fields

- New rows need slug (lowercase letters, digits, single hyphens), title, productType and topic. Leave id and revision empty. Use draft. Existing rows require the original slug, id and revision. Change product type, public records and visibility in Marketplace. Missing rows never delete anything. Blank cells preserve values. Use [CLEAR] for optional text or zero to reset order. Keep an apostrophe escape on formula-like text.
- productType supports download, bundle, affiliate, course, service, free and legacy license. topic supports Music & Production, Creative Technology, Daily Practice, Movement and Lifestyle. shopCollection supports COSMIC Studio (first party only), Studio Essentials, Creative Workflow and Creator Infrastructure.
- price accepts up to seven whole digits and two decimal places. Pair with currency USD, GBP, EUR, CAD or AUD. Clear both together. Free resources use zero. pricing is the public explanation. Check it before publication. featured 1–999 places an item ahead of ordinary items, zero removes featuring. sortOrder 0–999 sorts ascending within a tier.
- description is the summary. subtitle, longDescription, productRequirements, included, tags, seoTitle and seoDescription are optional. merchant, recommendation and cta support provider review. Keep all copy safe for public display. Never paste credentials. Exports omit artwork, destination, deliverableRef, gallery, provider settings and URL-bearing text. Private-review rows export identity and state only.
- artwork accepts a public HTTPS cover. destination accepts an approved affiliate or licensing destination or canonical service inquiry path. deliverableRef is an opaque ID using letters, digits, underscore or hyphen. Never enter a signed URL or a private download link. Attach gallery and structured FAQ content in Edit.

## Terminal practice

Run from the repository root with a disposable local MongoDB on loopback. The CLI ignores environment configuration and uses only 127.0.0.1:27017, database cosmic-catalog-dev and owner catalog-local-fixture. It cannot populate your normal Marketplace. Use the authenticated UI for that. No account or data is provisioned by validation.

```sh
node backend/scripts/catalog.cjs export ./before.csv
node backend/scripts/catalog.cjs validate frontend/public/catalog/studio.csv
node backend/scripts/catalog.cjs preview frontend/public/catalog/studio.csv
node backend/scripts/catalog.cjs import frontend/public/catalog/studio.csv --confirm REPLACE_WITH_PREVIEW_DIGEST
node backend/scripts/catalog.cjs check
```

Export refuses to overwrite a file. Check validates records, duplicate slugs and configured destinations without contacting providers. Keep exports outside version control.
