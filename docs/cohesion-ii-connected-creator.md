# COHESION II · Connected Creator

Local branch `feat/cohesion-ii-connected-creator` from `60199a6`. No dependency, database schema, payment mode or deployment changes.

## What changed

- Public navigation shares destination and active-route rules. The menu supports focus and Escape, the dock accounts for safe areas, and the Artist Atlas places all six Realm controls within reach. The camera, shared player and catalog projection remain unchanged.
- Marketplace imports use stacked rows on phones. Invalid history responses lead to retry. Listening links authorized operators to Marketplace reporting, which links to engagement follow-up and catalog management.
- Test products prompt signed-out buyers to authenticate and return. Signed-in buyers can reopen up to 12 recent receipts from Shop while test offers are listed. History requires the configured buyer and operator scope, allowed products and test mode. It returns only order ID, title, creation time and status. The authenticated commerce proxy rejects redirects.
- Operator reports group orders created in the last 90 days by current state. Grants include repeat authorized requests. They cannot establish completed downloads, unique buyers or real revenue.

## Evidence

Baseline focused suites passed 49 frontend and 47 backend checks. Final focused runs passed 66 frontend and 62 backend checks including disposable MongoDB, simulated Stripe responses, signed raw webhook replay, receipt isolation, PDF byte checks and grant totals. TypeScript, isolated Next production build and diff check passed. Changed frontend lint had six image warnings. The build also warned about multiple lockfiles in its temporary workspace.

WebKit touch fixtures with reduced motion covered 320, 375, 390, 430, 768 and 1024 CSS pixels. No document-width overflow appeared on Nexus, artist, demo World, Services and inquiry, Shop, product, receipt, Marketplace, report, Projects or Intelligence. Projects used empty data and Intelligence exercised unavailable state only. Realm controls fit all widths and tapping the last selected it. Scene labels and carousel items can remain outside their visible regions. Check the inquiry navigation's Practice link at 320. The guest sign-in prompt, signed-in checkout action and recent orders were visible with simulated sessions. Selected axe WCAG A/AA rules reported no violations at 1024 on these fixtures.

## Before release

1. Repeat on physical iOS and Android with the populated creator account. Check Atlas pan, focus, playback across World navigation, keyboard focus, safe areas, Projects editing, Intelligence and Marketplace imports. Confirm inquiry navigation and form recovery without sending customer messages.
2. Review the untracked public catalog exports before release. The sandbox script expects frontend/public/catalog/studio.csv. Provide a reviewed reproducible fixture for fresh checkouts and ensure public exports contain only approved data.
3. Keep digital sales test-only. With separate authorization validate real OAuth return, Stripe sandbox purchase, webhook redelivery, repeat receipt access, wrong-account denial, revocation and download recovery. Confirm durable private storage outside the web root, operational monitoring, refunds and fulfillment reconciliation before any live-mode decision. Production delivery remains blocked by local vault and designated test-buyer restrictions.
