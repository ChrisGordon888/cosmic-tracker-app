# Artist Universe and Projects refinement — V1.11

## Boundaries

- Public features use `User.artistFeaturedWorldIds`, an ordered, owner-only preference (maximum 50). Empty by default; no import from private stars, profile featured World, Canon or Nexus.
- `myArtistFeaturedWorldIds` / `setMyArtistFeaturedWorldIds` require active creator access. New additions must be owned, included, Public and Active/Released. Expected IDs protect against stale concurrent writes. Only the preference array is written.
- Existing selections can be reordered/removed after eligibility changes. Public projection filters every ID against currently eligible included Worlds, so private, excluded, missing or foreign Worlds cannot leak. Re-including an otherwise eligible World can restore its previously explicit selection; Unfeature clears that intent.
- Existing profile featured reference remains available for its existing consumers; it is not automatically promoted into the new shelf.
- No project records, publication flags, private stars, Nexus, soundtrack, audio or player state are changed by featuring.

## Interface

Atlas remains the default. Explore Music consolidates discovery controls and List/Search, collapsed initially. Closing it returns to Atlas; Focus in Atlas retains selection without starting another player. Complete song buttons no longer appear outside discovery.

Explicit featured Worlds appear in owner-defined order in a horizontal shelf. Remaining Worlds are searchable under All Release Worlds. Existing World card transport, links and tracklists are reused.

Projects preserves its 3/2/1-column responsive grid and all categories. Starred/artwork cards retain prominence; unstarred artwork-free cards use smaller full-title artwork areas. Public Feature / Unfeature is in Manage, and its ordered list is a separate disclosure. Private stars remain separate.

## Acceptance (owner only)

Use the same branch for backend and frontend; the new GraphQL fields require the updated backend. No migration or population script is needed.

1. In Projects → Manage, feature two eligible fictional/disposable Worlds, reorder and reload. Confirm the public shelf matches. Check an unrelated active creator cannot change these selections.
2. Verify private/draft/excluded Worlds cannot be newly featured. Exclude an already featured disposable World: public shelf/card disappears while its independently eligible songs and other public surfaces retain their existing behavior. Unfeature removes selection without publishing/unpublishing anything.
3. On the artist page, inspect Atlas first, open Explore Music, filter/search/sort, listen and Focus in Atlas. Close discovery and confirm Atlas returns without interrupting music.
4. Inspect shelf transport/tracklists and the full World disclosure; verify long full-title fallbacks. Test desktop, tablet and 390px, keyboard focus and reduced motion.
5. Check Projects stars/reordering, category search, archived recovery and compact cards. No populated data was mutated during implementation.

Automated tests use synthetic fixtures and rendered React markup, not authenticated database acceptance or browser visual checks. Owner visual review remains required.

## Verification results

- 21 focused backend tests and 36 focused frontend tests passed, including projection filtering, ordering, permission rejection, owner preferences, curation, full-title markup, queues, tracklists, layout and shared-player regressions.
- TypeScript, backend syntax and diff checks passed. Changed-source lint: zero errors, six existing image/hook warnings. Three.js test CommonJS deprecation remains.
- Isolated production builds passed, including final source at `/private/tmp/cosmic-v111-build.ox2C1h/closeout-build.log`. Existing application build outputs and servers were untouched.
- No Chrome/browser automation, populated MongoDB writes, publishing changes, dependencies, new project records, push, merge or deployment.
