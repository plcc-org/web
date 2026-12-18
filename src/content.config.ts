import { defineCollection } from 'astro:content'
import { glob, file } from 'astro/loaders'
import { z } from 'astro/zod'
import { parse as parseYaml } from 'yaml'
import { checkLinkUrl } from '../tina/link-rules.mjs'
import { checkSunday, toIsoDate } from '../tina/sunday-links.mjs'
import { checkNoticeLink, checkNoticeMessage } from '../tina/site-notice.mjs'
import { heroFields, templates } from '../tina/templates.mjs'
import { checkClosingBanner } from '../tina/block-rules.mjs'
import { MANUAL_SECTION_IDS, SYSADMIN_SECTION_IDS } from './lib/manual'

// A list kept in one YAML file. The CMS edits it as a list field, which
// serializes to `{ <key>: [...] }`; parse tolerantly so a hand-authored bare
// array loads too. The position in the list is the display order, so an editor
// reorders by dragging, not by numbering — but getCollection() returns entries
// in id order, not file order ("kim-witherbee" before "kyle-harmon", and
// "quotes-10" before "quotes-2"), so each item carries its `position` and
// readers sort by it. `idOf` gives each item its store id; the default numbers
// them, which is fine for anything nothing links to.
//
// Each lives in its own directory so the CMS can model it as a one-document
// collection — Tina has no singleton type, and pointing a collection at a
// directory containing exactly one file is how its own starter does this.
const yamlList =
  (key: string, idOf: (item: Record<string, unknown>, i: number) => string = (_, i) => `${key}-${i + 1}`) =>
  (text: string): Array<Record<string, unknown>> => {
    const data = parseYaml(text)
    const items: Array<Record<string, unknown>> = Array.isArray(data) ? data : (data?.[key] ?? [])
    return items.map((item, i) => ({ id: idOf(item, i), ...item, position: i }))
  }

/** "Kim Witherbee" → "kim-witherbee": the id a leader's deep link (#kim-witherbee) uses. */
const slugOf = (value: unknown) =>
  String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

// Content lives under src/content/. Two shapes, by a simple rule:
//   • Things with an order an editor sets — people, youth moments, quotes —
//     and short flat lists → a single YAML file (file), edited as one list
//     the editor reorders by dragging.
//   • Things added independently, with no order between them — pages, short
//     links, a week of Sunday links → a folder of entries (glob), one file each.
// Schemas (Zod) make alt text required and give editor + build-time validation.

// The photo catalog: one JSON file listing every editorial photo in
// src/assets/images by filename, with its alt text written once. Blocks showing
// a catalogued photo may leave their alt blank — altFor (src/lib/photos.ts)
// falls back to the entry here — and an inline alt is a per-page override. The
// image bytes are resolved and optimized separately (src/lib/images.ts), so the
// catalog stays agnostic of where or how each photo is used. Logos and
// adornments (Instagram/YouTube marks, ministry logos, the PWA icon) are not
// photos and pass their own alt directly.
//
// Wrapped as `{ "photos": [...] }` in its own directory, like the quotes list,
// so the CMS can edit it as a one-document collection ("Photo descriptions").
//
// On disk each entry's `id` is the stored image reference,
// `/assets/images/<file>` — the one shape the CMS round-trips unchanged (see
// imageRef in tina/templates.mjs). The catalog itself is keyed by bare
// filename, which is what imageKey() reduces any reference to, so the parser
// strips the path here and altFor's lookups stay filename → alt.
const photos = defineCollection({
  loader: file('src/content/photos/photos.json', {
    parser: (text) =>
      JSON.parse(text).photos.map((p: { id: string; alt: string; focus?: string | null }) => ({
        ...p,
        id: p.id.split('/').pop(),
      })),
  }),
  schema: z.object({
    id: z.string(),
    alt: z.string().min(1),
    // Which part of the frame to keep when a layout crops the photo (focusFor
    // in src/lib/photos.ts). Unset is the centre. Nullish because the CMS
    // writes null when an editor clears the choice.
    focus: z.enum(['top', 'center', 'bottom']).nullish(),
  }),
})

// Signature youth moments: the big tentpoles of the youth program (trips,
// retreats, annual service). These are curated content with their own copy and
// dates, kept here rather than in the dated events feed (which only looks ~8
// weeks ahead) so they always show. `when` is a human label — a date range like
// "October 9–11, 2026" or a cadence like "Each spring". `featured` gives the
// biggest moments large cards; the rest fall into a compact list.
const youthMoments = defineCollection({
  loader: file('src/content/youth-moments/youth-moments.yaml', { parser: yamlList('moments') }),
  schema: z.object({
    title: z.string().min(1),
    when: z.string().optional(),
    blurb: z.string().min(1),
    featured: z.boolean().default(false),
    position: z.number(),
  }),
})

// Pastors and staff, in page order, in one YAML list. Each person's id is their
// name as a slug, which is also their profile's address (/about/leadership/becca-worl/),
// so renaming someone moves their page.
// The `bio` is a rich-text field in the CMS, which stores it as a Markdown
// string, rendered to HTML at build time; the portrait lives in src/assets/images.
// `portrait` is a path string resolved through imageFromRef, not Astro's image()
// helper, for the same reason the pages collection is: the CMS rewrites media
// paths, and only "/assets/images/…" survives a round-trip unchanged. image()
// requires a path relative to the file, which the CMS mangles into
// "/assets/images../../x.jpg" on save — and unlike a page image, which merely
// disappears, that fails the build outright with [ImageNotFound]. Verified by
// mangling one and building. Keeping both collections on one form also means one
// rule to remember rather than an exception.
const leadership = defineCollection({
  loader: file('src/content/leadership/leadership.yaml', { parser: yamlList('people', (p) => slugOf(p.name)) }),
  schema: () =>
    z.object({
      name: z.string().min(1),
      title: z.string().min(1),
      portrait: z.string().min(1),
      // Optional: absent falls back to "Name, Title", derived at render — the
      // five hand-written values were exactly that, one with a typo.
      portraitAlt: z.string().optional(),
      bio: z.string().min(1),
      position: z.number(),
      // Half a link renders as "undefined →", so an incomplete pair collapses
      // to no link rather than failing a CMS save or rendering garbage.
      link: z
        .object({ label: z.string().optional(), href: z.string().optional() })
        .optional()
        .transform((l) => (l?.label && l?.href ? { label: l.label, href: l.href } : undefined)),
    }),
})

const quotes = defineCollection({
  loader: file('src/content/quotes/quotes.yaml', { parser: yamlList('quotes') }),
  schema: z.object({
    id: z.string(),
    text: z.string().min(1),
    by: z.string().optional(),
    position: z.number(),
  }),
})

// The opening lines every hero shape shares. Spread into each member of the hero
// union below so only the parts that actually differ — photo, wordmark, photo
// stack — are written out per template.
const heroText = {
  eyebrow: z.string().optional(),
  subhead: z.string().optional(),
  lede: z.string().optional(),
  buttonLabel: z.string().optional(),
  buttonHref: z.string().optional(),
}

// CMS-built pages. Each is an .mdx file that is all frontmatter: a structured hero
// plus a `blocks` list the editor stacks in the CMS (Split, Callout, Photo band, …).
// Each block's `_template` maps to a thin Astro adapter at render time (see
// src/components/blocks/tina/registry.ts), so everything reuses the real site
// components.
//
// Nothing calls getCollection('pages') — src/pages/[...slug].astro renders from
// the CMS's GraphQL client. Do not delete this collection anyway: Astro syncs and
// validates every *declared* collection regardless, and this schema is the only
// thing that catches a page saved without a `hero`. Verified by test, not by
// assumption.
/**
 * Every block an editor can add to a page, straight from the CMS palette, so a
 * `_template` that no longer exists fails the build rather than rendering blank.
 */
const BLOCK_TEMPLATES = templates.map((template) => template.name) as [string, ...string[]]

/**
 * The hero union below and the CMS's "Kind of hero" select (heroFields in
 * templates.mjs) must name the same variants. The union can't be generated from
 * the options — each variant has its own shape — so it's checked instead: a
 * variant the CMS offers with no shape here would fail every page that picks it,
 * and one here the CMS doesn't offer is dead. Runs on every sync, so `npm run check`
 * and the build both catch a mismatch.
 */
function matchingCmsVariants<T extends { options: readonly { shape: { variant: { value: unknown } } }[] }>(
  union: T
): T {
  const fields = heroFields as { name: string; options?: { value: string }[] }[]
  const cms = (fields.find((field) => field.name === 'variant')?.options ?? []).map((option) => option.value).sort()
  const schema = union.options.map((option) => option.shape.variant.value).sort()
  if (cms.join() !== schema.join()) {
    throw new Error(`Hero variants disagree: the CMS offers [${cms}] but the schema knows [${schema}]`)
  }
  return union
}

const pages = defineCollection({
  loader: glob({ pattern: '**/*.mdx', base: './src/content/pages' }),
  // Hero/block images are stored as path strings and resolved at render time via
  // imageFromRef (src/lib/images.ts) — a nesting-agnostic registry — rather than
  // Astro's image() helper, so one reference works from both flat
  // (church-life.mdx) and nested (about/covenant.mdx) pages.
  //
  // The form is "/assets/images/…", and that exact shape matters: it is the only
  // one the CMS round-trips unchanged. Its cloud resolver strips `mediaRoot` by
  // substring, so a relative "../../assets/images/x.jpg" comes back as
  // "/assets/images../../x.jpg" and the photo silently disappears. Leadership
  // portraits use the same form and the same resolver — one rule, no exceptions.
  // See test/image-ref.test.ts, and imageRef in tina/templates.mjs for the hook
  // that keeps saves on this shape.
  schema: z.object({
    title: z.string(),
    seoTitle: z.string().optional(),
    seoDescription: z.string().optional(),
    draft: z.boolean().default(false),
    // A discriminated union over the hero's `variant` (tina/templates.mjs). This
    // is the whole value of making the kind of hero an explicit choice: the
    // single optional-everything object it replaced let a photo hero save
    // without a photo and render as a text-only header, and the schema couldn't
    // tell the difference because there was no stated intent to check against.
    //
    // The CMS form still shows every field regardless of variant — Tina can't
    // hide the irrelevant ones — so this is what catches a hero whose variant
    // and contents disagree. Leftovers from another variant are simply stripped:
    // switching a hero from photo to plain leaves an `image` behind, which is
    // ignored at render and isn't worth failing a build over.
    //
    // `.min(1)` throughout, not a bare `z.string()`: the CMS writes an untouched
    // field as '' rather than omitting it, and '' satisfies z.string() — so the
    // exact mistake this union exists to catch would pass. Same trap as the `||`
    // in src/pages/[...slug].astro.
    // `alt` is optional on photo slots: a blank one falls back to the photo
    // catalog at render (altFor in src/lib/photos.ts), and check-site.mjs fails
    // the build on any content image that still renders with an empty alt. The
    // wordmark needs no alt field: it is the page's <h1>, so its alt is the title.
    hero: matchingCmsVariants(
      z.discriminatedUnion('variant', [
        z.object({ variant: z.literal('photo'), image: z.string().min(1), alt: z.string().optional(), ...heroText }),
        z.object({ variant: z.literal('plain'), ...heroText }),
        z.object({
          variant: z.literal('wordmark'),
          logo: z.string().min(1),
          image: z.string().optional(),
          alt: z.string().optional(),
          ...heroText,
        }),
        z.object({
          variant: z.literal('cinematic'),
          photos: z.array(z.object({ image: z.string().min(1), alt: z.string().optional() })).min(1),
          ...heroText,
        }),
      ])
    ),
    // The page itself. Only `_template` is checked: it is the one field a block
    // can't render without, and the Tina schema (tina/templates.mjs) is what
    // validates the rest — restating eighteen templates here would be a second
    // copy to keep in step, and the two would disagree the first time one moved.
    // A page with no blocks is a legitimate stub, so the list is optional.
    blocks: z
      .array(z.object({ _template: z.enum(BLOCK_TEMPLATES) }).passthrough())
      .optional()
      .superRefine((blocks, ctx) => {
        const problem = checkClosingBanner(blocks)
        if (problem) ctx.addIssue({ code: 'custom', message: problem })
      }),
  }),
})

// Sunday links (/links/). The page itself renders from the CMS's GraphQL client, for
// visual editing, as pages do — these two collections are here for what the zod
// check catches that the CMS can't: a hand-edited file with a Tuesday date or a bare
// domain. The rules are the ones the CMS form runs (tina/sunday-links.mjs), so a save
// the editor was shown as valid can't fail here.
const sundayLink = z.object({
  label: z.string().min(1),
  url: z.string().superRefine((url, ctx) => {
    const problem = checkLinkUrl(url)
    if (problem) ctx.addIssue({ code: 'custom', message: problem })
  }),
})

// One file per Sunday. `sunday` arrives as a Date when the YAML date is unquoted
// (Astro's loader is js-yaml), so it's normalised before the check.
const sundayLinks = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/sunday-links' }),
  schema: z.object({
    sunday: z
      .union([z.string(), z.date()])
      .transform(toIsoDate)
      .superRefine((date, ctx) => {
        const problem = checkSunday(date)
        if (problem) ctx.addIssue({ code: 'custom', message: problem })
      }),
    links: z.array(sundayLink).default([]),
  }),
})

const sundayLinksEveryWeek = defineCollection({
  loader: file('src/content/sunday-links-every-week/every-week.yaml', { parser: yamlList('groups') }),
  schema: z.object({
    id: z.string(),
    heading: z.string().min(1),
    links: z.array(sundayLink).default([]),
  }),
})

// The site notice: one switchable message shown atop every page, for the morning the
// building is closed (SiteBanner.astro). One YAML file holding one object, so the
// parser wraps it as the collection's single entry. The rules are the CMS form's
// (tina/site-notice.mjs).
const siteNotice = defineCollection({
  loader: file('src/content/site-notice/site-notice.yaml', {
    parser: (text) => [{ ...parseYaml(text), id: 'site-notice' }],
  }),
  schema: z
    .object({
      enabled: z.boolean().default(false),
      message: z.string().default(''),
      link: z.string().default(''),
      linkLabel: z.string().default(''),
    })
    .superRefine((notice, ctx) => {
      const message = checkNoticeMessage(notice.message, notice.enabled)
      if (message) ctx.addIssue({ code: 'custom', path: ['message'], message })
      const link = checkNoticeLink(notice.link)
      if (link) ctx.addIssue({ code: 'custom', path: ['link'], message: link })
    }),
})

// The webmaster's manual, served at /webmaster/ (src/lib/manual.ts). It lives in
// docs/manual/ rather than src/content/ because it's maintained with the code, not in
// the CMS — so, like short links, it has no Tina collection — and because docs/ is
// formatted by Prettier, where src/content/ isn't. `description` becomes the page's meta
// description, which the post-build crawl requires to be unique.
const manual = defineCollection({
  loader: glob({ pattern: '*.md', base: './docs/manual' }),
  schema: z.object({
    title: z.string().min(1),
    description: z.string().min(1),
    section: z.enum(MANUAL_SECTION_IDS),
    order: z.number(),
  }),
})

// The sysadmin's manual, served at /sysadmin/: the same shape as the webmaster's, for
// whoever keeps the site running rather than whoever edits it.
const sysadmin = defineCollection({
  loader: glob({ pattern: '*.md', base: './docs/sysadmin' }),
  schema: z.object({
    title: z.string().min(1),
    description: z.string().min(1),
    section: z.enum(SYSADMIN_SECTION_IDS),
    order: z.number(),
  }),
})

export const collections = {
  photos,
  youthMoments,
  leadership,
  quotes,
  pages,
  sundayLinks,
  sundayLinksEveryWeek,
  siteNotice,
  manual,
  sysadmin,
}
