---
title: 'Cloudflare settings'
description: 'The Cloudflare settings the site needs that exist only in the dashboard, and how to set up a Worker from scratch.'
section: reference
order: 2
---

The site runs on two Cloudflare Workers in the church’s account:

| Worker                | `DEPLOY_ENV` | Custom domain |
| --------------------- | ------------ | ------------- |
| `plcc-web-staging`    | `staging`    | `plcc.dev`    |
| `plcc-web-production` | `production` | `plcc.org`    |

Most of a Worker’s setup comes from the repository. What follows lives only in the
dashboard, where nothing in the repository can check it.

## Build variables

Each Worker needs these under **Settings → Build → Variables and secrets**. They have to be
build variables: a value under the Worker’s other **Variables and Secrets** section never
reaches the build.

| Variable                | Value                              | Without it                                              |
| ----------------------- | ---------------------------------- | ------------------------------------------------------- |
| `DEPLOY_ENV`            | from the table above               | The build assumes staging, so plcc.org is never indexed |
| `PUBLIC_TINA_CLIENT_ID` | the TinaCloud project’s client ID  | Editors can’t sign in, and photos in the editor fail    |
| `TINA_TOKEN` (secret)   | a token from the TinaCloud project | The editor’s live preview fails                         |
| `TINA_PUBLISH_ADMIN`    | `true`                             | `/admin` shows “page not found”                         |

The build settings themselves are the build command `npm run build` and the deploy command
`npx wrangler deploy`. Leave the Node version unset; the repository’s `.node-version`
decides it.

**Reconnecting the repository clears all four.** If the Worker’s Git connection is ever
removed and added again, re-enter every build variable. Cloudflare won’t show a secret
again once it’s saved, so get a new token from TinaCloud. Then check the next build log for
the [credentials line](./deploys.md#watching-a-build).

## Domain settings

| Setting             | Domains  | Value | Why                                                                     |
| ------------------- | -------- | ----- | ----------------------------------------------------------------------- |
| Always Use HTTPS    | both     | on    | Sends every visitor to the secure address                               |
| Minimum TLS version | both     | 1.2   | Older versions only serve very old devices                              |
| Bot Fight Mode      | both     | off   | Challenges legitimate visitors, and can’t be tuned on the free plan     |
| AI crawler blocking | both     | off   | The site’s `robots.txt` decides who may crawl                           |
| Web Analytics       | plcc.org | on    | Cookie-free visitor counts; see [Visitor numbers](./visitor-numbers.md) |

## Setting up a Worker from scratch

1. In **Workers & Pages**, choose **Create → Import a repository**. Pick `plcc-org/web` and
   the `main` branch, and name the Worker from the table above.
2. Set the build command and deploy command.
3. The first build starts as soon as the repository is connected, before you can add
   anything. Add the [build variables](#build-variables), then **Retry** that build.
4. Under **Settings → Domains & Routes**, add the custom domain. It has to be a domain in
   the same Cloudflare account.
5. Leave preview builds off. See [Deploys and rollbacks](./deploys.md#two-workers-one-branch)
   for why.

The Worker’s `SESSION` storage is created automatically on its first deploy.

## Jobs that need the dashboard

Cloudflare’s command-line tools can’t connect a repository, add a custom domain, or cancel
a build. Do those in the dashboard.
