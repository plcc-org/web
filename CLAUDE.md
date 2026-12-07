# Pine Lake Covenant Church Website

A photo-rich, editorial website for Pine Lake Covenant Church (PLCC), optimized for young
families and first-time guests. Built with Astro 7 + TypeScript, statically generated.

This file is the thin entry point. The full reference lives in **[`docs/`](./docs/)** —
read the doc that matches your change before editing.

## Documentation map

- **[docs/manual/](./docs/manual/index.md)** — the webmaster's manual, published at
  `/webmaster/`: task recipes for CMS editors. Two of its pages bind every contributor:
  - **[why.md](./docs/manual/why.md)** — why the site exists and the guardrails for what
    belongs on it. Read before adding or restructuring pages.
  - **[voice.md](./docs/manual/voice.md)** — tone and word choices. Read before writing copy.

  The CMS's field help links to manual pages by address, so don't rename a manual file.

- **[docs/design-system.md](./docs/design-system.md)** — visual language, design tokens,
  layout, components. Read before any visual change.
- **[docs/development.md](./docs/development.md)** — stack, project structure, build/run,
  conventions, the image system, CI.
- **[docs/cms.md](./docs/cms.md)** — CMS internals: what's editable and why, how a page
  renders, the photo model, visual editing, and the deployed setup. Read before changing
  content collections, blocks, or `tina/config.ts`. (Using the editor is in the manual.)
- **[docs/events.md](./docs/events.md)** — how "What's On" gets its data: the provider
  seam and the nightly Planning Center capture. Read before touching anything under
  `src/lib/events/`.
- **[docs/sysadmin/](./docs/sysadmin/index.md)** — the sysadmin's manual, published at
  `/sysadmin/`: deploys and rollbacks, Cloudflare and TinaCloud settings, the nightly
  calendar job, dependency updates. Operations only and evergreen; developer detail stays
  in the docs above.

## Non-negotiables

Even if you don't open the docs, never violate these:

- **The filter test.** If a sentence could describe any church, rewrite it with a
  specific, human signal. The site is a filter, not a persuasion site.
  → [why.md](./docs/manual/why.md), [voice.md](./docs/manual/voice.md)
- **No churchy jargon.** Avoid "fellowship," "discipleship," "ministry," "outreach,"
  "plug in." Belief-neutral but not diluted. Proper nouns are exempt — "Stephen Ministry"
  is a name, not a category. → [voice.md](./docs/manual/voice.md)
- **Tokens first.** Reference `var(--color-…)`, `var(--text-…)`, `var(--space-…)`. Never
  hard-code colors, sizes, radii, or shadows. → [design-system.md](./docs/design-system.md)
- **Portrait-first photos**, rendered through `<Photo>`. Photo bytes live in
  `src/assets/images`; each photo's `alt` is written once in the catalog
  (`src/content/photos/photos.json`, editable in the CMS as "Photo descriptions") and
  inherited everywhere the photo appears — a block's own alt field is a per-page
  override, resolved by `altFor()` (`src/lib/photos.ts`). Logos/adornments aren't
  catalogued — pass their `alt` directly. Avoid landscape crops. In the CMS schema,
  image fields are declared only via the `image()` helper (`tina/templates.mjs`), which
  pins the stored shape TinaCloud can round-trip — enforced by `test/image-fields.test.ts`.
  → [development.md](./docs/development.md)
- **Internal links use the `withBase()` helper** (`src/lib/url.ts`): `href={withBase('about/')}`.
  → [development.md](./docs/development.md)
- **Content lives in `src/content/` collections** (defined in `src/content.config.ts`),
  queried with `getCollection()` — don't hand-author lists in markup or add `src/data/*.ts`
  arrays. A collection is earned by data that's reused across the site or referenced from
  inside content; a single hand-built page's own one-off list stays in that page.
  `short-links` is the other exception: it's build-time routing config, not renderable
  content. The `manual` and `sysadmin` collections load from `docs/manual/` and `docs/sysadmin/`
  rather than `src/content/`.
  → [development.md](./docs/development.md)
- **Tokens are enforced, not requested.** `npm run lint:css` rejects non-token colours,
  type sizes and radii. The full-strength accents (`--color-moss`, `--color-clay`) are
  rejected as text colours — use `--color-moss-ink` / `--color-clay-ink` for anything
  involving type, including a fill under white text.
  → [design-system.md](./docs/design-system.md)
- **Baseline Widely available only.** Anything that ships to the browser may use only
  features that are Baseline Widely available: no Newly-available or Limited features,
  even behind `@supports`, and no polyfills. Build-time Node code is exempt. A handful
  of older enhancements are grandfathered, and are listed with the features waiting on
  Widely status. → [development.md](./docs/development.md#browser-support)
- **Run `npm run format` before committing.** CI runs `format:check`, `lint:css`, `check`,
  `test`, then builds and crawls both deploy targets. Cloudflare runs none of it.
  → [development.md](./docs/development.md)
