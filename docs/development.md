# Development & Architecture

How the site is built and the conventions that keep it consistent. For the visual layer
(tokens, layout, components), see [design-system.md](./design-system.md); for the CMS, see
[cms.md](./cms.md); for "What's On", see [events.md](./events.md). Hosting, deploys and the
dashboards are operations, covered in the [sysadmin's manual](./sysadmin/index.md).

---

## Stack

- **Framework:** [Astro 7](https://astro.build/) — static output (SSG). Every public page is
  prerendered to HTML; only the CMS admin's two routes run on demand.
- **Language:** TypeScript.
- **Styling:** Vanilla CSS with design tokens, split into partials under `src/styles/`
  (entry: `global.css`). See [design-system.md](./design-system.md).
- **Images:** Astro's `<Image>` pipeline via the `<Photo>` wrapper component.
- **CMS:** [TinaCMS](https://tina.io), a Git-based editor at `/admin`, with visual editing. See
  [cms.md](./cms.md).
- **Host:** Cloudflare (Workers) via `@astrojs/cloudflare` (`imageService: 'compile'` keeps
  images optimized at build time). See [Cloudflare settings](./sysadmin/cloudflare.md).

Public pages ship **no framework JavaScript** — there are no `client:*` directives
anywhere. The handful of interactive behaviours are hand-written progressive
enhancement, each with a reduced-motion path and a no-JS fallback. That's a property
worth preserving, not an accident.

---

## Browser support

**Baseline Widely available only.** New work uses only web platform features that
are [Baseline](https://web.dev/baseline) _Widely available_, meaning they have shipped
in every major engine for at least 30 months. A feature that's only _Newly
available_ or has _Limited availability_ is out, even behind `@supports`. Polyfills
are out too.

The rule covers what ships to the browser: HTML, CSS and client scripts. Build-time
Node code (`src/lib/events/`, `scripts/`, anything `getStaticPaths` runs) runs on the
pinned `.node-version`, not in a visitor's browser, so it's exempt.

Check a feature's status before reaching for it. The `modern-web-guidance` skill
reports it for each guide, and so do [webstatus.dev](https://webstatus.dev) and MDN's
Baseline badge.

### Known exceptions

These were built before the policy and stay. Each is a progressive enhancement:
without it, the page still works and nothing is hidden. Re-check each one when it
reaches Widely, and remove its row then.

| Feature                         | Status (2026-11)        | Where                                         | Without it                                                                                  |
| ------------------------------- | ----------------------- | --------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `popover` / `popovertarget`     | Newly, since 2025-01-27 | `SiteHeader.astro`, `nav.css`                 | The rule that hides the closed drawer is dropped, so the link list stays open under the bar |
| Anchor positioning              | Limited                 | `nav.css`, inside `@supports (anchor-name:…)` | The drawer uses a fixed `inset` instead                                                     |
| Scroll-driven animations        | Newly, since 2026-10-27 | `animations.css`, inside `@supports`          | Sections render in place, with no reveal                                                    |
| `sibling-index()`               | Newly, since 2026-08-18 | `animations.css`, inside `@supports`          | Staggered items rise together                                                               |
| Cross-document view transitions | Limited (no Firefox)    | `pages.css` (`@view-transition`)              | An ordinary page load                                                                       |
| `text-wrap: balance`            | Newly, since 2024-05-13 | `base.css`, `blocks.css`                      | Headings wrap greedily                                                                      |
| `text-wrap: pretty`             | Limited (no Firefox)    | `base.css`, `components.css`                  | Body copy wraps greedily                                                                    |

### Deferred until Widely

These were considered and set aside under the rule. Pick each one up when its
feature reaches Widely:

- **Animated drawer open and close.** Needs `@starting-style` (Newly, since
  2024-08-06), plus `overlay` and discrete `display` transitions (Limited).
- **The header frost without a scroll listener.** Needs scroll-state container
  queries (Limited) or a scroll-driven animation (Newly). The listener in
  `SiteHeader.astro` stays until then.
- **Temporal in the browser.** It's Limited (no Safari), so `src/lib/livestream.ts`
  keeps `Intl`. Build-time code is exempt: the curated calendar's recurrence
  (`src/lib/events/adapters/curated.ts`) runs on `temporal-polyfill`.

---

## Project structure

```
src/
  assets/images/    Photo library (source for the <Image> pipeline; CMS uploads land here)
  components/       Astro components (Hero, Split, MomentsSection, cards, …)
    blocks/mdx/     Thin wrappers exposing site components to the CMS block palette
    chrome/         Header + footer, full and slim (BaseLayout's `chrome` prop)
    sunday-links/   The /links/ page's week, groups and link rows
  config/
    site.ts         Environment-aware site/base/index config (resolves DEPLOY_ENV)
    church.ts       Name, address, service time — the facts that must not drift
  content/          Editable content collections
    pages/          CMS-built MDX pages (rendered by pages/[...slug].astro)
    leadership/     leadership.yaml, the people in page order
    youth-moments/  youth-moments.yaml, the youth photo captions in page order
    short-links/    Redirects + 410s (NOT an Astro collection — see below)
    photos/         The photo catalog (photos.json): filename → alt, written once
    quotes/         quotes.yaml, the homepage carousel list; beside it
                    quotes-and-placeholders.yaml, reference only (nothing loads it)
    sunday-links/   One file per Sunday for /links/ (past weeks pruned nightly)
    sunday-links-every-week/  The groups of links under every week
    site-notice/    The closure notice across the top of every page
  data/             Machine-written data (events-pco.json, the nightly PCO capture)
  content.config.ts Collection definitions + Zod schemas
  layouts/          BaseLayout.astro (head, chrome, skip link, JSON-LD)
  lib/              Image registry, photo catalog, URL/markdown helpers, events, messages
  pages/            Routes (file-based); [...slug].astro renders the pages collection
  styles/           Design tokens + global CSS (entry: global.css)
scripts/            Build and verification scripts (see "The build pipeline")
test/               Vitest unit tests
tina/               TinaCMS config: config.ts (collections) + templates.mjs (block palette),
                    plus rules shared with scripts (short-link-rules.mjs, sunday-links.mjs)
public/             Static assets served as-is (favicon, manifest, _headers)
docs/               Project documentation (you are here)
  manual/           The webmaster's manual: Markdown rendered at /webmaster/
  sysadmin/         The sysadmin's manual: Markdown rendered at /sysadmin/
Dockerfile          Container image: builds the site and serves it via astro preview
```

---

## Building and running

Requires Node.js and npm. The version is pinned in `.node-version` (24 LTS), which CI and
Cloudflare both read — deliberately not the newest release
([why](#a-build-stuck-at-indexing-local-files)).

```bash
npm install
npm run dev          # local dev server at http://localhost:4321/
npm run dev:tina     # dev server + the CMS at /admin (see cms.md)
npm run build        # production build to dist/ (the CMS compiles the client first)
npm run preview      # preview the production build locally
```

The full gate, in the order CI runs it:

```bash
npm run format        # Prettier — write
npm run format:check  # Prettier — verify only
npm run lint:css      # Stylelint — enforces tokens-first
npm run check         # astro check (type + template diagnostics)
npm test              # Vitest unit tests
npm run build         # then:
npm run test:site     # post-build crawl of dist/
```

> Run `npm run format` before committing. Cloudflare builds and publishes whatever lands
> on `main` and does **not** run these checks — `.github/workflows/ci.yml` is the only
> gate, which is why it runs on direct pushes as well as pull requests.

---

## The build pipeline

`npm run build` wraps `astro build` in `tinacms build`, which compiles the CMS
schema and generates the GraphQL client that `src/pages/[...slug].astro` queries at build
time. Plain `astro build` fails at prerendering with `fetch failed` — nothing is listening.
The Astro build itself is four steps, not one.

> **Why this is `build` and not `build:tina`.** It was a separate script once, and a
> Cloudflare deploy failed because the dashboard's build command still said `npm run build`
> — which ran a bare `astro build` and died on the unresolvable generated client. The
> dashboard is a setting the repo cannot assert, so the fix is not to document the right
> command harder: it's to make the obvious name be the correct build. There is no valid
> use of a plain `astro build` in this repo.

### `prebuild`

```
npm run clean:vite && node scripts/generate-redirects.mjs
```

- **Clearing the Vite cache** is not superstition: the Cloudflare workerd build and
  `astro check` write mutually incompatible SSR dep caches, so a stale one surfaces as
  `The file does not exist at node_modules/.vite/deps_ssr/…` on the next run.
- **`generate-redirects.mjs`** turns the `short-links` collection into
  `public/_redirects` (gitignored — the collection is the source of truth) plus one
  generated route per `gone` entry. It validates as it goes: bad paths, duplicates,
  reserved prefixes and missing review dates all fail the build.

### `build`

`scripts/build.mjs`, which wraps `NODE_ENV=production astro build` in `tinacms build` and
picks the CMS flags from the environment. Three parts are load-bearing:

- **The flag choice.** Without TinaCloud credentials it uses `--local`; with them,
  `--content=local`. Both read content from the files on disk — no account, no network, no
  third party is involved in a build — but only the second emits a client that a
  **deployed** site can talk to. Both also pass `--skip-cloud-checks`, because the defect
  that check exists for is caught earlier and more precisely by `check-tina-lock.mjs`, while
  the check itself fails on preview builds by construction. See
  [cms.md](./cms.md#deployed-setup) for both, and what the trade gives up.

- **`NODE_ENV=production` is not redundant.** `tinacms build` sets `NODE_ENV=development`
  for the command it wraps, which makes `import.meta.env.PROD` false inside the Astro
  build. That inverts both `PROD` branches in the codebase at once: events fall back to
  the curated list instead of the Planning Center capture, and draft pages get published.
  Nothing fails; you just get a development build under a production name.
- **Nothing in the bundle reads `DEPLOY_ENV`.** Routes are prerendered through a Vite SSR
  runner targeting workerd, where `process.env` is an empty shim. `robots.txt` decides
  indexability from the configured `site` instead (`isIndexableSite` in
  `src/config/site.ts`), and the post-build crawl asserts the result per target.

### `postbuild`

`scripts/prune-admin.mjs` keeps the CMS admin out of the published site. A deployed static
site has no data layer, so the admin SPA would load and fail every call it makes.
Publishing it is opt-in via `TINA_PUBLISH_ADMIN=true` — set on the Cloudflare staging
build, where TinaCloud provides the login (see [cms.md](./cms.md)); unset everywhere else,
including CI. Local dev is untouched: it serves `/admin` from `public/`, which this never
looks at.

That same flag now also decides whether the SPA is **compiled** at all — see
[the admin SPA is not built unless it ships](#the-admin-spa-is-not-built-unless-it-ships).
So on a clean build there is usually nothing left to prune. The script still runs because
`public/admin` is a working directory, not a build output: a local `dev:tina` session
leaves one behind, and `astro build` would copy it into `dist/`.

`scripts/prune-dist.mjs` deletes emitted image originals that nothing references.
`src/lib/images.ts` registers the entire photo library through `import.meta.glob` (which
is what makes a photo selectable by filename), and Vite emits an original for every
registered image whether or not a page renders it. Without the prune the deploy carries
roughly 15 MB of images no page can reach. It refuses to run if it finds no HTML, and
`check-site.mjs` verifies every remaining asset reference resolves — which is what proves
the prune only ever removed unreachable files.

`scripts/check-tina-lock.mjs` fails the build when `tina/tina-lock.json` no longer matches
`tina/config.ts`; `npm run tina:lock` regenerates it. Why that file matters, and why nothing
else catches it, is in [cms.md](./cms.md#the-lock-file-is-the-schema-tinacloud-sees).

### The admin SPA is not built unless it ships

`patches/@tinacms+cli+4.0.5.patch` (applied by `postinstall`, via `patch-package`) makes
`tinacms build` compile the admin bundle only when `TINA_PUBLISH_ADMIN=true`. Stock, it
compiles unconditionally.

That bundle is the single largest cost in the whole pipeline, and on any build that
doesn't ship the editor — CI, a local build, a deploy with the flag unset — it is thrown
away every time. Measured on a 4-core Linux container — a Mac is roughly 4× faster, but
the proportions hold:

| Stage                                     | Stock  | Patched | Note                     |
| ----------------------------------------- | ------ | ------- | ------------------------ |
| `tinacms build` (codegen only, CI step 1) | 70.4s  | 7.8s    | 61s was the admin bundle |
| `npm run build` — staging, cold images    | 105.3s | 49.5s   |                          |
| `npm run build` — production, warm images | 90.2s  | 32.7s   |                          |
| **CI `verify`, all stages after install** | 287.6s | 111.7s  | **−61%**                 |

The gate is unchanged: both deploy targets are still built and crawled, and `dist/client`
— every byte a visitor receives — is byte-identical to a stock build. (`dist/server` chunk
hashes differ, but they differ between two _stock_ builds too; Vite's chunk naming is not
deterministic here.)

Two things this is **not**, both checked before landing:

- **Not indexing.** Tina's content indexing costs under a second on this site.
  `--skip-indexing`, `--partial-reindex` and a plain run all land within noise of each
  other (7.3–8.3s). The indexing spinner is simply what is on screen while the bundle
  compiles behind it.
- **Not search.** `--skip-search-index` does nothing here: `tina/config.ts` has no `search`
  block, and that code path is skipped for `--local` builds anyway. The `searchable: true`
  fields on `shortLinks` are untouched, so the findability mitigation in
  [cms.md](./cms.md) still stands.

Re-generate the patch with `npx patch-package @tinacms/cli` if you bump the CLI, and drop
it entirely if Tina ever grows a flag for this — there is none as of 4.0.5. Every patched
dependency is recorded in [`patches/README.md`](../patches/README.md), which is also where
the upgrade procedure lives.

### What is still slow

`npm ci` is now the largest single item: ~2m30s on Cloudflare, and it is not a broken
cache. `node_modules` is **1.8 GB across ~99,000 files**, most of it Tina's admin UI tree
(`@tinacms/app`, `monaco-editor`, `mermaid`, `react-icons`, `react-aria`). Restoring that
much from any cache costs minutes.

Nothing safe cuts it. `@tinacms/app` is a hard dependency of `@tinacms/cli`, which is
needed for codegen, so the tree comes along even though the deploy never compiles the
admin. An `overrides` stub would shrink it and break `npm run dev:tina`, which is the
point of having a CMS. This is Tina's dependency graph to fix, not ours.

### A build stuck at "Indexing local files"

Two causes land there, and both are pinned in the repo rather than left to a host's
defaults, because neither looks like a CMS problem:

- **The heap.** The CMS indexer needs more than the 2 GB Node defaults to in a build
  container, and dies with _"Ineffective mark-compacts near heap limit"_.
  `scripts/build.mjs` forces 4096 MB.
- **Node 25.** A race in the CMS's datalayer client makes it connect before its own server
  is listening, and every query then queues forever
  ([tinacms/tinacms#7295](https://github.com/tinacms/tinacms/pull/7295)). `.node-version`
  pins 24 LTS, which Tina supports. **Don't move it to 25** without reading that PR.

With both correct, a hang there is a Cloudflare-side stall; the sysadmin's manual covers
[cancelling it](./sysadmin/deploys.md#a-build-that-never-finishes).

---

## Conventions

- **Internal linking.** Use the `withBase()` helper (`src/lib/url.ts`) so links work under
  a subpath deploy: `href={withBase('about/')}`. Never hard-code a leading `/`. For links
  that may be external or a `mailto:`/`tel:` — anything an editor can type into a CMS
  field — use `resolveHref()`, which passes those through untouched.
- **Content collections.** Editable content lives under `src/content/`, defined and
  validated in `src/content.config.ts`: `photos`, `youthMoments`, `leadership`, `quotes`,
  `pages`, `sundayLinks`, `sundayLinksEveryWeek`, `siteNotice`, and `manual` (loaded from
  `docs/manual/`, see below). Query with `getCollection(...)` — don't hand-author lists in markup or add new
  `src/data/*.ts` arrays. Editing copy shouldn't mean touching layout. Keep
  `tina/config.ts` in step (see [cms.md](./cms.md)).
  - **What earns a collection**: data reused across the site, or referenced from inside
    content. A single hand-built page's own one-off list is that page's content, and
    belongs in the page — a collection of one, read by one file, buys nothing and costs a
    sidebar entry. `about/leadership/`'s page ordering is its own, for that reason.
    This is not licence to inline anything an editor should be able to change: if the page
    is a CMS page, the list goes in a block; if the data has a second reader, it goes in a
    collection. The homepage's four "Start here" cards used to be the example here, as an
    array in `src/pages/index.astro` — they're a `LinkCards` block now that home is a CMS
    page, which is the first branch of that same rule, not an exception to it.
- **`short-links` is the one exception**, and deliberately so. It lives in
  `src/content/` and is edited in the CMS like everything else, but it is _not_ in
  `content.config.ts`, because nothing renders it — it's build-time configuration read
  directly by `generate-redirects.mjs`. Registering it as an Astro collection would imply
  a page could query it, which is exactly backwards.
- **Tokens & components first.** Prefer existing design tokens and components over new
  one-off CSS (see [design-system.md](./design-system.md)). This is enforced by Stylelint,
  not just asked for.
- **All CSS lives in `src/styles/`.** No `.astro` file carries a `<style>` block; a
  test enforces it. See §2 of [design-system.md](./design-system.md) for which file a
  new rule belongs in and why the site doesn't use Astro's scoped styles.
- **Don't reach for `:global()`.** It's Astro syntax that only means something inside
  an `.astro` `<style>` block. In a plain `.css` file the browser doesn't recognise the
  pseudo-class and drops the whole rule — the styling vanishes with no error. Since
  every rule now lives in a `.css` file, there's nothing left for it to do: a rule that
  needs to reach an `<img>` inside `<Photo>` is just a normal selector. Both Stylelint
  and `test/styles.test.ts` catch a stray one.

### CMS-built pages

Pages in the `pages` collection are **`.mdx` files whose content is all frontmatter**: a
structured hero, plus a `blocks` list the editor composes from the palette. Nothing lives
below the frontmatter fence — a page is assembled from components, never typed into.
`src/pages/[...slug].astro` fetches each page through the CMS's GraphQL client and
`PageBody` maps each block to a component through
`src/components/blocks/tina/registry.ts`. The filename is the URL slug
(`src/content/pages/church-life.mdx` → `/church-life/`). Drafts render in dev and are
excluded from production builds.

Adding a block type means touching **two** places, and they have to agree — see
[cms.md](./cms.md) for the detail:

1. `tina/templates.mjs` — the editor UI for the block.
2. `src/components/blocks/tina/registry.ts` — **the key must match the template `name`.**
   A block with prose inside needs an adapter in `src/components/blocks/tina/`, because its
   prose arrives as a `body` rich-text tree rather than a slot; a self-closing block can
   reuse its existing adapter in `src/components/blocks/mdx/` or map straight to the real
   component (`Roadmap` does exactly that).

If a name isn't in the registry, `PageBody` throws at build time, so a mismatch between (1)
and (2) fails CI rather than dropping the block silently off the page.

### The manuals

Two folders of Markdown are published as small reference sites, with the slim chrome,
`noindex`, and out of the sitemap: `docs/manual/` at `/webmaster/` for editors, and
`docs/sysadmin/` at `/sysadmin/` for whoever runs the site. Both render through
`src/components/manual/ManualPage.astro` and share the `.manual` styles in `pages.css`.
Each file's frontmatter holds its `title`, a unique `description` (the meta description),
its nav `section` and `order`; the sections are listed per manual in `MANUALS`
(`src/lib/manual.ts`).

- **Links are written for GitHub and rewritten for the site.** A page links to its own
  manual as `./page.md`, to the other manual as `../manual/page.md` or
  `../sysadmin/page.md`, to the site as `/visit/`, and to any other repo file as a relative
  path (`../development.md`), which becomes a GitHub link because the developer docs
  aren't published. `manualLinksPlugin`, a Sätteri mdast plugin registered in
  `astro.config.mjs`, does the rewriting. `test/manual.test.ts` checks every link, anchor
  and repo file from the source, and the crawl fails any `.md` href that escaped.
- **The file name is the address, and the CMS depends on it.** Field help in
  `tina/templates.mjs` links to webmaster pages with `guide('<file>', …)`;
  `test/manual.test.ts` fails if one has no page.
- **Markdown runs through Astro 7's Sätteri processor**, which takes plugins only through
  `@astrojs/markdown-satteri`'s `satteri()`, hence the direct dependency. Syntax
  highlighting is off: Shiki's literal colours wouldn't pass the token rules, and the
  manuals' code is styled from tokens in `pages.css`.

---

## The image system

Photos are the primary visual material, and the pipeline keeps them fast and consistent.

- Image files live in `src/assets/images/`. The library is deliberately larger than what
  the site renders, so there's a real pool to select from. `prune-dist` keeps the surplus
  out of the deploy — don't prune the source.
- Render through **`<Photo>`** (`src/components/Photo.astro`), a wrapper over Astro's
  `<Image>` that emits an optimized, responsive WebP with intrinsic dimensions (no layout
  shift). It takes a resolved `image` (`ImageMetadata`, from `imageFromRef`) plus its
  `alt`, and renders nothing without an image.
- **The photo catalog is the single source of truth for photo descriptions.** Every
  editorial photo has one entry in `src/content/photos/photos.json` (the `photos`
  collection; "Photo descriptions" in the CMS): its `id` stores the `/assets/images/<file>`
  reference (the CMS round-trip shape; the loader keys by filename) and `alt` is its
  description, written once. The catalog is **agnostic of how photos are used** — it
  knows nothing about pages, sections, or order.
- **Blocks inherit the catalog description.** A block's alt field is optional: blank
  falls back to the catalog entry for that file, an inline value is a per-page override.
  The resolution lives in `altFor()` (`src/lib/photos.ts`), called by every image-bearing
  block adapter. The crawl (`scripts/check-site.mjs`, run in `postbuild`) fails on a
  content image that renders with no description from either source.
- **A catalog entry can also say where to crop.** The optional `focus` (`top` | `center` |
  `bottom`; "When cropped, keep" in the CMS) is read by `focusFor()` beside `altFor()`, and
  `<Photo focus>` turns it into a `focus-*` utility class that sets `object-position`.
  Split, PageHero and the photo band pass it through. Where the faces are is a fact about
  the photo, so it's set per photo rather than per page.
- **Logos and adornments are not photos.** Partner logos (`ecc.png`), the Pine Lake Youth
  mark, the Instagram/YouTube icons and the PWA icon are _not_ in the catalog; pass their
  `alt` explicitly to `<Photo>`. SVG icons live in `src/assets/icons/`, outside the CMS
  media root, so they can't be picked as photos. A decorative image needs **both**
  `alt=""` and `aria-hidden="true"` — the crawl treats `alt=""` on its own as an
  oversight and fails.
- **CMS page blocks carry their own photos.** Blocks on CMS-built pages store an uploaded
  image reference via CMS image fields, resolved at render time
  through `imageFromRef` rather than Astro's `image()` helper — so one reference works
  from both flat and nested pages. The stored form is
  **`/assets/images/…`**, and that shape is load-bearing: it is the only one the CMS
  round-trips unchanged, and a relative path comes back mangled with the photo silently
  gone. See [cms.md](./cms.md#gotchas).
- **Favour portrait imagery** (see [design-system.md](./design-system.md)).

---

## What's enforced, and where

The repo's rules are mechanical wherever they can be, because conventions alone don't
hold — they drift back a little at a time, and each step looks harmless.

| Guard                       | Catches                                                                                                                                                                                      |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Prettier**                | Formatting. `format:check` in CI.                                                                                                                                                            |
| **Stylelint**               | Non-token colours, type sizes and radii, and the full-strength accent colours used as text. Runs over `.astro` too, so a reintroduced `<style>` block is still linted rather than unchecked. |
| **`astro check`**           | Types and template diagnostics.                                                                                                                                                              |
| **Vitest** (`test/`)        | Pure logic only — no `astro:` imports, so it stays unit-testable. Plus `styles.test.ts`, which pins CSS to `src/styles/`: no `<style>` block in any `.astro`, no `:global()` in any `.css`.  |
| **`check-site.mjs`**        | Seven classes of post-build defect (below).                                                                                                                                                  |
| **CI: 410 routes in sync**  | A `short-links` edit in the CMS that never regenerated its route.                                                                                                                            |
| **CI: both deploy targets** | Environment-dependent output — `site`, sitemap, `robots.txt`.                                                                                                                                |

### The post-build crawl

`scripts/check-site.mjs` crawls the built `dist/`. It runs as the last step of every build
(`postbuild`), and `npm run test:site` runs it on its own. It fails on:

1. Internal `<a href>` links that don't resolve to a generated page.
2. Content `<img>` with missing or empty `alt`.
3. `<img>` `src`/`srcset` pointing at an asset that isn't in the build.
4. Missing public permalinks — URLs promised to the outside world (yard signs, printed
   material, Google Business). Add an entry to `externalPermalinks` **only** for URLs
   referenced off-site, and say where; ordinary internal pages are already covered by (1).
5. Meta descriptions that are missing, duplicated, or leaking Markdown.
6. Short links that shadow a real page — Cloudflare resolves `_redirects` before it looks
   for an asset, so this would take a page off the site with no build error.
7. A `robots.txt` that doesn't match the target it was built for.

Several of these exist because the failure has **no symptom on the rendered page**. A
production build that isn't indexable looks perfect and simply never appears in search.

### Unit tests

`test/*.test.ts`, run by `npm test`. They test code, not content: nothing here fails
because of something an editor saved in the CMS. The crawl above is where rendered
output gets checked.

**Site logic**

- `url.test.ts` — `withBase()`, `resolveHref()` (including under a sub-path base),
  `isWebUrl()`
- `site.test.ts` — `resolveDeployEnv()` and `isIndexableSite()`, the two halves of
  "is this build production?"
- `markdown.test.ts` — `renderMarkdown`, `renderInline`, `renderPlain`, and entity
  decoding that never double-decodes
- `page-meta.test.ts` — `pageDescription`, including the `??`-vs-`||` trap that shipped
  `/families/` with no description
- `structured-data.test.ts` — the schema.org graph, and a JSON-LD document that can't end
  its own `<script>`
- `messages.test.ts` — the YouTube feed parser behind `/messages/`
- `livestream.test.ts` — `isStreamLive()`, the Sunday window for the "Live now" banner
- `rich-text-href.test.ts` — the href allowlist for CMS rich text, on both sides: the
  schemes the site uses keep working, and script-bearing ones stay blocked
- `hrefs.test.ts` — no root-relative `href`/`src` literals in components

**Events**

- `events.test.ts` — `mapCategory`, `normalizeUpcoming`, `groupIntoSeries`,
  `buildSections`, and `withinDays` across both DST switches
- `curated.test.ts` — the fallback calendar's dates and offsets either side of DST
- `format.test.ts`, `place.test.ts`, `text.test.ts` — church-local times, venues, and
  summary cleanup
- `pco-map.test.ts` — the Planning Center mapper: visibility failing closed, published
  times, tag-first categories — plus the committed capture's freshness
- `pco-capture.test.ts` — the capture's query (the `include=event` pairing), paging, and
  its refusals to write

**CMS schema and short links**

- `blocks-registry.test.ts` — every palette block has a renderer and a thumbnail
- `save-check.test.ts` — the Save-time page check catches what an open block would, and
  passes every page on disk
- `enum-parity.test.ts` — the Featured events categories match `EVENT_CATEGORIES`
- `image-fields.test.ts`, `image-parse.test.ts`, `image-ref.test.ts` — image fields go
  through `image()`, and every stored reference shape resolves
- `date-field.test.ts`, `sunday-links.test.ts`, `seo-description.test.ts`,
  `video-rules.test.ts` — the form-side rules shared with the build
- `short-link-rules.test.ts`, `generate-redirects.test.ts` — per-entry rules, then the
  generator itself: 301/302, slash pairs, duplicates, shadowed pages, 410 routes
- `media-pipeline.test.ts` — upload types agree end to end; the CDN media rule
- `manual.test.ts` — the manual's link rewriting, every link and anchor in
  `docs/manual/` resolving to a real page and heading, and every `guide()` link in the
  CMS having a page

**Build and design guards**

- `assets.test.ts` — every image referenced in source or the catalog exists on disk
- `contrast.test.ts`, `brand.test.ts` — the accent tokens still clear WCAG AA against the
  surfaces they're painted on, computed from `tokens.css`; brand colours match the tokens
- `styles.test.ts` — no component `<style>` blocks, no `:global(` in the stylesheets
- `headers.test.ts` — the security headers in `public/_headers`
- `nap.test.ts` — phone numbers and addresses in source match `church.ts`
- `patched-deps.test.ts` — each patched package is installed once, at its patched version

### Dependency updates

`.github/dependabot.yml` watches npm and the workflow actions. The cadence, the groups and
the merge policy (green, then merge: a merge is a deploy) are in the sysadmin's
[Dependency updates](./sysadmin/updates.md).

Three things a bump can break that aren't obvious from the diff:

- **`@tinacms/cli` and `tinacms`** carry patches, applied on every install and documented —
  motivation, hunk by hunk — in **[`patches/README.md`](../patches/README.md)**. They are
  the only exact versions in `package.json`; everything else takes a caret range. A bump
  invalidates them, and `patch-package` then warns rather than fails, so the fix quietly
  reverts. The procedure is written down as the `/upgrade-patched-dep` command — fetch
  upstream, rebase our changes onto it, verify each patch's "How to check it", then replace
  the version.
- **Node** is pinned in `.node-version`, not by Dependabot. It's on 24 LTS, which Tina
  supports, and skips 25, where Tina's datalayer race hangs builds — see the note in
  `ci.yml`.
- **TypeScript** stays on 6. TypeScript 7 is the native Go compiler, and its npm package
  drops the programmatic API — `require('typescript')` returns `version` and nothing else.
  `astro check` runs on Volar, which embeds that API, so it cannot run under 7: the
  language server throws before it checks a file. The blocker sits two levels upstream of
  us. Volar needs a stable Language Service API. TypeScript lists that for 7.1, but no
  build ships it yet
  ([microsoft/TypeScript#63703](https://github.com/microsoft/TypeScript/issues/63703)).
  `@astrojs/check` can widen its `typescript` peer range once Volar ships against it
  ([withastro/roadmap#1321](https://github.com/withastro/roadmap/discussions/1321)).
  There is a second route: `@astrojs/ts-content-mapper` lets `tsc` 7.1+ check `.astro`
  files directly, with no Volar involved
  ([withastro/astro#17835](https://github.com/withastro/astro/pull/17835)). Swapping
  `astro check` for it would be a CI change, not a version bump: register the mapper in
  `tsconfig.json` and run `tsc --noEmit --runExternalCode`. The flag is a permanent
  opt-in, because mappers run code from `node_modules`. This route opens when 7.1 is
  stable. Dependabot's TS 7 PR is left open as a tracker and stays red until one of the
  two routes opens. Either route is taken in a fresh PR, and the tracker then closes. To
  check: run
  `npm view @astrojs/check peerDependencies` and `npm view typescript dist-tags.latest`.

The Dockerfile has no entry: its `node:24` base follows `.node-version`, and moves when
that does.

Keep pure logic in dependency-free modules so it stays testable. When you add a guard,
**break it once** to confirm it fires — a clean run proves nothing on its own.

---

## Optional: run with Apple `container` (macOS)

The repo includes a `Dockerfile` that works with Apple's `container` CLI, for building
and serving the site, or running dev, with no Node on the host. The npm workflow above is
the simplest path; these are optional.

```bash
container system start
container system property set dns.domain internal   # optional: friendly local names
```

### Serve the built site

```bash
container build --tag plcc-web .
container run --name plcc --detach --rm plcc-web
```

The image builds the staging target (`--build-arg DEPLOY_ENV=production` for the other)
and serves it with `astro preview` on port `8080` inside the container. That is the
Cloudflare adapter's own preview, running the built Worker in workerd, so short links,
the `_headers` security headers, the 410 routes and the 404 page all behave as deployed.
With `dns.domain=internal`, open `http://plcc.internal:8080`; otherwise find the IP with
`container ls` and open `http://<container-ip>:8080`. Stop with `container stop plcc`.

### Develop in a container (no host npm)

```bash
npm run dev:container       # start
npm run dev:container:stop  # stop
```

Open `http://plcc-dev.internal:4321` (with `dns.domain=internal`) or the container's own
IP from `container ls`. `--publish` doesn't forward to `localhost` on this CLI, so
`localhost:4321` won't answer. Live reload works while editing local files;
`node_modules` stays inside the container (`tmpfs`), not in your repo.

If a build fails on Rosetta and you only need ARM builds:

```bash
container system property set build.rosetta false
container system stop
container system start
```
