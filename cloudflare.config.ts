import { defineConfig } from 'cf/config'
import { resolveDeployEnv } from './src/config/site.ts'

// Cloudflare Workers config, read by the build, which records it with the built site in
// .cloudflare/output. `cf deploy --prebuilt` uploads what was recorded.
//
// Two Workers build from this one file: plcc-web-staging (plcc.dev) and
// plcc-web-production (plcc.org). DEPLOY_ENV picks the name, as it picks the site's URL, so
// the two can't disagree, and a production build deployed by hand can't land on the staging
// Worker. `ctx.mode` can't do this job: `astro build` always runs in `production` mode.
//
// Any other build is plain plcc-web, for local use; nothing deploys under that name.
const NAMES = {
  development: 'plcc-web',
  staging: 'plcc-web-staging',
  production: 'plcc-web-production',
}

export default defineConfig({
  worker: {
    name: NAMES[resolveDeployEnv()],
    compatibilityDate: '2026-06-01',
    // Exposes node:async_hooks, which Tina's visual-editing island route needs — its
    // per-request store is an AsyncLocalStorage. Without the flag the build prerenders
    // every page empty and the deployed /tina-island route 500s, both silently.
    compatibilityFlags: ['nodejs_compat'],
  },
})
