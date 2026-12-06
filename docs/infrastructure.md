# Infrastructure & Deployment

How the site is hosted and shipped. For the codebase and build scripts, see
[development.md](./development.md).

---

## Environments

Hosting is on **Cloudflare**, which builds from the GitHub repo on every push. The adapter
(`@astrojs/cloudflare`) targets the **Workers** platform (static assets + the two CMS
function routes); it emits a `wrangler.json` under `dist/server/` at build time. The target
is selected by the `DEPLOY_ENV` variable, resolved in `src/config/site.ts` (consumed by
`astro.config.mjs`):

| Env           | Where                                  | Base | Indexed |
| ------------- | -------------------------------------- | ---- | ------- |
| `development` | localhost + Cloudflare preview deploys | `/`  | no      |
| `staging`     | `plcc.dev` (`DEPLOY_ENV=staging`)      | `/`  | no      |
| `production`  | `plcc.org` (`DEPLOY_ENV=production`)   | `/`  | yes     |

Staging and production are two Workers built from the same `main`: `plcc-web-staging`
serves `plcc.dev` and `plcc-web-production` serves `plcc.org`. Both build from `main` because
that's where the CMS saves edits; a production branch would hold editors' changes back
until someone promoted them.

Everything is served from the root, so `base` is `/`. Internal links still go through the
`withBase()` helper (harmless at root, and it keeps the subpath option open) — see
[development.md](./development.md).

The site is **static** except for two CMS routes — the visual-editing endpoint
(`/tina-island/*`) and the editor's preview of pages not yet deployed (`/tina-preview/*`) —
which run as a Cloudflare function. See [cms.md](./cms.md) for the CMS, and
[Setting up the Worker](#setting-up-the-worker) below for the one-time Cloudflare setup.

---

## What changes per environment

- **Indexing.** `robots.txt` switches to `Allow` + sitemap only in `production`; everything
  else stays `noindex`.
- **Canonical / social URLs.** OG and canonical URLs use the real domain in `production`.
- **Sitemap.** Emitted only when `site` is set (i.e. `staging` and `production`).

---

## CI / build

**Cloudflare** builds and deploys on every push (via Cloudflare's Git integration / Workers
Builds): the connected branch publishes to `plcc.dev`, other branches get preview URLs. The
build command is `npm run build`; the adapter needs the `nodejs_compat` compatibility flag
(see [Setting up the Worker](#setting-up-the-worker)).

`.github/workflows/ci.yml` runs the checks on every pull request and every push to `main`
— `format:check`, `lint:css`, `check`, `test`, then a build and crawl of _both_ deploy
targets (see [development.md](./development.md)). Cloudflare does not run these, so this
workflow is the only gate.

`.github/workflows/capture-events.yml` runs nightly (12:00 UTC) and is the **second way a
deploy happens**: it captures the Planning Center calendar, verifies it with a full build and
crawl, and commits the refreshed capture — and that commit to `main` is what triggers the
Cloudflare rebuild. So the site redeploys daily even when nobody touches it, which is also
what ages past events off "What's On". If the calendar ever looks stale, check this workflow
before anything else. See [events.md](./events.md).

Cloudflare is the only host, and the site needs it to stay that way: visual editing depends
on its function routes (`/tina-island/*`, `/tina-preview/*`), so a static-only host
can't serve the CMS. The production cutover (point `plcc.org` DNS at Cloudflare) is covered
in [Cutover and production](#cutover-and-production).

### Settings that live in the Cloudflare dashboard

These can't be committed. `@astrojs/cloudflare` generates `dist/server/wrangler.json`
itself; the repo's root `wrangler.jsonc` only adds `nodejs_compat` on top of it (required —
see [Setting up the Worker](#setting-up-the-worker)) and names the production Worker. Everything else has to be set in the dashboard, so the settings
below are recorded here because nothing in the repo can assert them:

| Setting                 | Value                                  | If it's wrong                                                                                                 |
| ----------------------- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Build command           | `npm run build`                        | Without the CMS wrapper the build fails at prerendering with `fetch failed`                                   |
| `DEPLOY_ENV`            | `staging` (production: `production`)   | Falls back to staging with a build-log warning; on the production Worker that means the site is never indexed |
| Node version            | _not set_ — comes from `.node-version` | Cloudflare's default (22.16.0) trips an `EBADENGINE` warning; Node 25 risks a datalayer hang (see below)      |
| CMS auth credentials    | per the CMS backend (see cms.md)       | Editors can't sign in to /admin                                                                               |
| `TINA_PUBLISH_ADMIN`    | `true` on deploys that ship the editor | `/admin` 404s — the SPA is neither compiled nor deployed (see development.md)                                 |
| `PUBLIC_TINA_CLIENT_ID` | the TinaCloud project's client ID      | Beyond auth, it feeds the `/assets/images/*` → CDN redirect; unset, admin thumbnails and previews 404         |

`DEPLOY_ENV` is read at build time by `astro.config.mjs`, and Workers Builds only takes
build variables from the dashboard, so nothing in the repo can catch it being unset.
`resolveDeployEnv()` warns when it has to guess — see `src/config/site.ts`.

Add the variables **before** a Worker's first build. Workers Builds starts building as
soon as the repository is connected, and a variable added afterwards only reaches the
next build: retry the first one once they're in.

The zones (`plcc.dev`, `plcc.org`) carry a few settings of their own, also dashboard-only:

| Setting             | Zones    | Value           | Why                                                                                                         |
| ------------------- | -------- | --------------- | ----------------------------------------------------------------------------------------------------------- |
| Always Use HTTPS    | both     | on              | Redirects `http://` before a first visit has seen the HSTS header; DNS-only records (email) are unaffected  |
| Minimum TLS version | both     | 1.2             | Older versions only serve devices a decade old                                                              |
| Web Analytics       | plcc.org | automatic setup | Cookie-free visitor counts; Cloudflare injects the beacon at the edge, so there's no snippet in the repo    |
| Bot Fight Mode      | both     | off             | Can't be tuned on the free plan, and challenges legitimate automated visitors                               |
| AI crawler blocking | both     | off             | `robots.txt` in the repo decides; families asking an AI assistant about local churches should find this one |

Web Analytics injects into HTML only when the response allows it: a `Cache-Control` with
`no-transform` turns it off silently.

### Setting up the Worker

Both Workers live in the church's Cloudflare account (Pine Lake Covenant Church). Repeat
these steps for each:

| Worker                | `DEPLOY_ENV` | Custom domain | Indexed |
| --------------------- | ------------ | ------------- | ------- |
| `plcc-web-staging`    | `staging`    | `plcc.dev`    | no      |
| `plcc-web-production` | `production` | `plcc.org`    | yes     |

Use the names in the table. Workers Builds deploys to the Worker it's connected to
whatever the config says, but a deploy by hand goes by the config's `name`, which the
build picks from `DEPLOY_ENV`: `scripts/build.mjs` sets `CLOUDFLARE_ENV` to match, selecting
`env.staging` or `env.production` in `wrangler.jsonc`.

1. Cloudflare dashboard → **Workers & Pages → Create** → **Import a repository** (Workers
   Builds), pick `plcc-org/web` and the `main` branch.
2. Build settings: **build command** `npm run build`, **deploy command**
   `npx wrangler deploy`. The adapter emits the Worker config (`main`, `assets` from
   `dist/client`, the `SESSION` KV binding); `wrangler deploy` picks it up automatically.
3. **`wrangler.jsonc` at the repo root** sets `nodejs_compat`. This is required, not
   optional: Tina keeps its per-request store in an `AsyncLocalStorage`, so the Worker bundle
   imports `node:async_hooks`. Without the flag the build prerenders every page to a 0-byte
   file _and_ the deployed `/tina-island` route 500s — both silently, with the build
   exiting 0.
4. **KV namespace (`SESSION`)**: wrangler auto-provisions it on first deploy; if CI can't do
   interactive provisioning, create a KV namespace named `SESSION` in the dashboard first.
5. **Environment variables**: `DEPLOY_ENV` from the table above. Leave
   `NODE_VERSION` unset — `.node-version` decides (see the table above). Add the CMS
   variables too ([cms.md](./cms.md#deployed-setup)).
6. **Custom domain**: add the Worker's domain from the table. The domain must be a zone in
   the same Cloudflare account.

A push to the connected branch builds and deploys; other branches get preview URLs. To deploy
by hand: `npm run build && npx wrangler deploy`, with `DEPLOY_ENV=production` for
production.

### Cutover and production

`plcc.org` reaches the production Worker only once its DNS is on Cloudflare: a Worker's
custom domain must be a zone in the same account, and keeping DNS elsewhere would need
Cloudflare's paid plans. So the cutover is a nameserver change at the registrar, after
every existing record (email above all) has been copied into the Cloudflare zone.
Redirects from the old site's URLs need to be live when it happens, or every existing
inbound link breaks.

### A branch build is not a main build

`TINA_TOKEN` is stored as a **secret**, and a build off a branch does not appear to get
it — its log says `build: no TinaCloud credentials — emitting a local client`, while the
deploy off `main` has them. The plain variables (`PUBLIC_TINA_CLIENT_ID`,
`TINA_PUBLISH_ADMIN`, `DEPLOY_ENV`) arrive either way.

So that line in a **branch** build's log is expected, not a misconfiguration. On `main` it
would be a real problem, and the one-line check that it isn't happening needs no dashboard:

```bash
curl -s -o /dev/null -w '%{http_code}\n' -X POST \
  -H 'Content-Type: application/x-tina-preview+json' \
  'https://plcc.dev/tina-island/page?relativePath=visit.mdx'
```

`200` means the deploy has working credentials — the island route only renders when
`scripts/build.mjs` took its `--content=local` branch, which needs both halves. A bare
`GET` returns `405` by design and tells you nothing.

It also decides which build path runs: without the token `build.mjs` passes `--local`,
which starts the local datalayer — the step below that can stall. Branch builds take that
path; `main` doesn't.

### A build stuck at "Indexing local files"

Two documented causes land there, and both are pinned in the repo rather than left to a
host's defaults, because neither looks like a CMS problem:

- **The heap.** The CMS indexer needs more than the 2 GB Node defaults to in a build
  container, and dies with _"Ineffective mark-compacts near heap limit"_.
  `scripts/build.mjs` forces 4096 MB.
- **Node 25.** A race in the CMS's datalayer client makes it connect before its own server
  is listening, and every query then queues forever
  ([tinacms/tinacms#7295](https://github.com/tinacms/tinacms/pull/7295)). `.node-version`
  pins 24 LTS, which Tina supports. **Don't move it to 25** without reading that PR.

If a build hangs there with **both already correct**, it is a Cloudflare-side stall, not this repo —
one sat for 24 minutes and then failed on its own.

The tell is in the _other_ commits: Workers Builds runs one build at a time per Worker, so
a hung build holds the queue and later commits get **no Workers check at all** — not a
queued one, simply absent. GitHub's `verify` on the same commit passing in ~2 minutes
confirms it, since it runs the same build.

Cancel the stuck build in the dashboard; the queue releases and the waiting commits build
immediately. `wrangler` can't do it — its OAuth token is rejected by the builds API
(`10000 Authentication error`), so this one needs the dashboard.

---

## Optional: run with Apple `container` (macOS)

The repo includes a `Dockerfile` that works with Apple's `container` CLI, for building
and serving the site, or running dev, with no Node on the host. The npm workflow in
[development.md](./development.md) is the simplest path; these are optional.

### Prerequisites

```bash
container system start
```

Optional, for friendly local DNS names:

```bash
container system property set dns.domain internal
```

### Serve the built site

From the repo root:

```bash
container build --tag plcc-web .
container run --name plcc --detach --rm plcc-web
```

The image builds the staging target (`--build-arg DEPLOY_ENV=production` for the other)
and serves it with `astro preview` on port `8080` inside the container. That is the
Cloudflare adapter's own preview, running the built Worker in workerd, so short links,
the `_headers` security headers, the 410 routes and the 404 page all behave as deployed.
With `dns.domain=internal`, open `http://plcc.internal:8080`; otherwise find the IP with
`container ls` and open `http://<container-ip>:8080`. `--publish` doesn't forward to
`localhost` on this CLI, so use the container's own address. Stop with
`container stop plcc` (auto-removed via `--rm`).

### Develop in a container (no host npm)

```bash
npm run dev:container       # start
npm run dev:container:stop  # stop
```

Open `http://plcc-dev.internal:4321` (with `dns.domain=internal`) or
`http://localhost:4321`. Live reload works while editing local files; `node_modules`
stays inside the container (`tmpfs`), not in your repo.

### Troubleshooting

If a build fails due to Rosetta requirements and you only need ARM builds:

```bash
container system property set build.rosetta false
container system stop
container system start
```
