// @ts-check
import { defineConfig, envField, fontProviders } from 'astro/config'
import sitemap from '@astrojs/sitemap'
import mdx from '@astrojs/mdx'
import cloudflare from '@astrojs/cloudflare'
import tina from '@tinacms/astro/integration'
import { siteConfig } from './src/config/site.ts'
import { EVENT_SOURCES } from './src/lib/events/types.ts'
import { satteri } from '@astrojs/markdown-satteri'
import { manualLinksPlugin } from './src/lib/manual.ts'
import { OUTPUT_DIR } from './scripts/output-dir.mjs'
import { createReadStream, existsSync, statSync } from 'node:fs'
import { extname, join, normalize } from 'node:path'

// Dev only. Tina's media picker requests photos at /assets/images/<file>, but our
// bytes live in src/assets/images so Astro's sharp pipeline can process them —
// outside anything the dev server serves, so every thumbnail 404s and the picker
// shows a wall of broken images. Serving them here keeps the canonical location
// (and the build) untouched; the alternative, a public/ symlink, copies 41 MB of
// unoptimized originals into dist. In production the same path is a generated
// redirect to TinaCloud's CDN — see scripts/generate-redirects.mjs.
function tinaAssetsDevPlugin() {
  const root = new URL('./src/assets/images/', import.meta.url).pathname
  /** @type {Record<string, string>} */
  const TYPES = {
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.webp': 'image/webp',
    '.avif': 'image/avif',
    '.svg': 'image/svg+xml',
  }
  return {
    name: 'plcc:tina-assets-dev',
    apply: /** @type {const} */ ('serve'),
    /** @param {{ middlewares: { use: (fn: (req: any, res: any, next: () => void) => void) => void } }} server */
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const path = decodeURIComponent((req.url || '').split('?')[0])
        if (!path.startsWith('/assets/images/')) return next()
        const file = normalize(join(root, path.slice('/assets/images/'.length)))
        if (!file.startsWith(root) || !existsSync(file) || !statSync(file).isFile()) return next()
        res.setHeader('Content-Type', TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream')
        res.setHeader('Cache-Control', 'no-cache')
        createReadStream(file).pipe(res)
      })
    },
  }
}

// https://astro.build/config
// `site` and `base` are resolved per environment (development | staging | production)
// from DEPLOY_ENV — see src/config/site.ts. Unset, it resolves to a root-served
// localhost build.
// @astrojs/sitemap only emits when `site` is set (i.e. staging/production builds).
export default defineConfig({
  site: siteConfig.site,
  base: siteConfig.base,
  // Search engines were given the old site's sitemap at /sitemap.xml and keep asking for
  // it. @astrojs/sitemap can't take that name (it always writes `<filenameBase>-index.xml`),
  // so the old address forwards. The adapter writes this into _redirects; a short link
  // can't, because short-link paths don't allow a dot.
  redirects: {
    '/sitemap.xml': { status: 301, destination: '/sitemap-index.xml' },
  },
  // Cloudflare Workers host. `output` stays static (the default): every public
  // page is prerendered to HTML at build time. Two routes run on demand, both for
  // the CMS: `/tina-island/*`, which Tina injects to power visual editing, and
  // `/tina-preview/*`, the editor's view of a page not yet deployed. The adapter
  // ships only those as a function.
  //
  // `imageService: 'compile'` keeps Astro's build-time (sharp) image
  // optimization for our prerendered pages — emitting static, content-hashed
  // _astro/*.webp — instead of the adapter's default runtime Cloudflare Images
  // service (which would defer every image to a paid runtime endpoint).
  //
  // Build/preview only. In `astro dev` (ASTRO_DEV=1) we skip the adapter so SSR
  // routes run on Node; dev serves every route fine without one.
  //
  // node:async_hooks, which Tina's request store needs on workerd, comes from
  // `nodejs_compat` in cloudflare.config.ts.
  adapter: process.env.ASTRO_DEV ? undefined : cloudflare({ imageService: 'compile' }),
  integrations: [
    mdx(),
    tina(),
    // The admin SPA is a static file under public/admin, so unlike an SSR-only
    // route it *would* be picked up by the sitemap. The island and preview routes
    // are on-demand and already excluded; the filter covers them as a guard. Mirrors
    // the Disallow list in src/pages/robots.txt.ts. /links/ is a real page but
    // noindex — it's for people already in the building, and changes weekly — so a
    // sitemap listing it would contradict the page itself. It isn't disallowed in
    // robots.txt, because a crawler has to be able to fetch it to see the noindex.
    // /webmaster/ and /sysadmin/ are the two manuals, noindex for the same reason: they're
    // for the people who run the site, not for anyone searching for a church.
    sitemap({
      filter: (page) =>
        !/\/(admin|tina-island|tina-preview|links|webmaster|sysadmin)(\/|$)/.test(new URL(page).pathname),
    }),
  ],
  // Markdown is rendered only for the two manuals (docs/manual/, docs/sysadmin/); CMS pages
  // are all frontmatter. Their links are written as ./page.md and rewritten here.
  // No syntax highlighting: Shiki paints with literal colours, and the manuals' code
  // samples are styled from tokens instead (pages.css).
  markdown: {
    syntaxHighlight: false,
    processor: satteri({ mdastPlugins: [manualLinksPlugin({ base: siteConfig.base ?? '/' })] }),
  },
  // Self-hosted fonts via the Astro Fonts API. Sourced from version-pinned
  // @fontsource-variable npm packages (durable — no build-time fetch from a URL
  // that can rot) and emitted as content-hashed, CDN-cacheable static assets.
  // We point at the *full* variable woff2 so every axis the design uses survives:
  // Fraunces carries opsz (optical sizing) + SOFT + WONK; Instrument Sans carries
  // weight. Both include italic. See src/styles/tokens.css for how they're wired.
  fonts: [
    {
      provider: fontProviders.local(),
      name: 'Fraunces',
      cssVariable: '--font-fraunces',
      fallbacks: ['Georgia', 'serif'],
      options: {
        variants: [
          {
            weight: '100 900',
            style: 'normal',
            src: ['@fontsource-variable/fraunces/files/fraunces-latin-full-normal.woff2'],
          },
          {
            weight: '100 900',
            style: 'italic',
            src: ['@fontsource-variable/fraunces/files/fraunces-latin-full-italic.woff2'],
          },
        ],
      },
    },
    {
      provider: fontProviders.local(),
      name: 'Instrument Sans',
      cssVariable: '--font-instrument-sans',
      fallbacks: ['system-ui', 'sans-serif'],
      options: {
        variants: [
          {
            weight: '400 700',
            style: 'normal',
            src: ['@fontsource-variable/instrument-sans/files/instrument-sans-latin-wght-normal.woff2'],
          },
          {
            weight: '400 700',
            style: 'italic',
            src: ['@fontsource-variable/instrument-sans/files/instrument-sans-latin-wght-italic.woff2'],
          },
        ],
      },
    },
    // Only for the hidden `?theme=montserrat` heading experiment (src/styles/themes.css).
    // Its <Font> isn't preloaded, so a visitor outside the experiment never fetches it.
    {
      provider: fontProviders.local(),
      name: 'Montserrat',
      cssVariable: '--font-montserrat',
      fallbacks: ['system-ui', 'sans-serif'],
      options: {
        variants: [
          {
            weight: '100 900',
            style: 'normal',
            src: ['@fontsource-variable/montserrat/files/montserrat-latin-wght-normal.woff2'],
          },
          {
            weight: '100 900',
            style: 'italic',
            src: ['@fontsource-variable/montserrat/files/montserrat-latin-wght-italic.woff2'],
          },
        ],
      },
    },
  ],
  // Astro's default ('auto') inlines any CSS chunk under 4kB into every page that
  // imports it. Our component CSS sits just under that line, and the block
  // components are imported by the catch-all route, so a chunk gets stamped into
  // all ~20 pages the route generates whether or not they render the component —
  // ~66kB of duplicated inline CSS site-wide, most of it styling nothing. 'never'
  // emits those as shared, content-hashed files instead: fetched once, cached for
  // good, and with prefetchAll below they're already warm by the time a visitor
  // navigates. Costs one extra request on a cold first paint. The @font-face
  // blocks the Fonts API emits stay inline either way, which is what we want.
  //
  // `client` names the folder the Cloudflare adapter already writes to. The adapter doesn't
  // report it back to Astro, and Tina's integration copies admin/bridge.js, which visual
  // editing loads, to wherever this points: left at the default, that's a dist/ folder
  // nothing deploys. Astro resolves it from that folder, hence the ../.
  build: { inlineStylesheets: 'never', client: `../${OUTPUT_DIR}/` },
  // Prefetch internal links on hover/focus for snappier navigation between pages.
  prefetch: { prefetchAll: true },
  // Type-safe, validated build-time selection of the events source (see
  // src/lib/events/provider.ts). Omitted → the provider picks a sensible default.
  env: {
    schema: {
      EVENTS_SOURCE: envField.enum({
        context: 'server',
        access: 'public',
        values: [...EVENT_SOURCES],
        optional: true,
      }),
    },
  },
  vite: {
    plugins: [tinaAssetsDevPlugin()],
    // Bundle Tina's Astro package into the SSR build rather than resolving it
    // per-module on every cold request — otherwise each import of
    // `@tinacms/astro/TinaMarkdown.astro` triggers a full Vite resolve and
    // Astro-plugin compile of the package's source .astro files on first hit.
    // From tinacms/tina-astro-starter.
    ssr: { noExternal: ['@tinacms/astro', '@tinacms/bridge'] },
    server: {
      allowedHosts: ['plcc-dev.internal', 'plcc.internal', 'localhost'],
      watch: process.env.ASTRO_CONTAINER_DEV
        ? {
            usePolling: true,
            interval: 250,
          }
        : undefined,
    },
  },
})
