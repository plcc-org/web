---
title: 'Deploys and rollbacks'
description: 'How a commit on main becomes the live site, how to watch a build, and how to undo a change that broke something.'
section: running
order: 1
---

## Two Workers, one branch

Cloudflare serves the site from two Workers, both built from `main`:

| Worker                | Address  | Search engines |
| --------------------- | -------- | -------------- |
| `plcc-web-staging`    | plcc.dev | kept out       |
| `plcc-web-production` | plcc.org | welcome        |

A build takes a few minutes. Each Worker keeps its own queue, so after a save one address
can update before the other.

GitHub’s checks run on the same commit, under the repository’s **Actions** tab. Cloudflare
doesn’t wait for them, so a red check on `main` can mean the problem is already live.

Cloudflare never builds branches or pull requests: preview builds are off on both Workers.
Keep them off on production in particular, because a preview built as plcc.org could be
indexed by search engines at a stray address. To see a change before it’s merged, build it
on your own machine with `npm run build` and then `npm run preview`.

## Watching a build

In the Cloudflare dashboard, open **Workers & Pages**, choose the Worker, and open
**Deployments** for its build history. Each build has a log.

A healthy log includes the line `build: TinaCloud credentials found`. If it says `no TinaCloud credentials` instead, the
build variables have gone missing, and the editor’s live preview on that site won’t work.
See [Cloudflare settings](./cloudflare.md#build-variables).

To check a deployed site’s editor from any terminal:

```bash
curl -s -o /dev/null -w '%{http_code}\n' -X POST \
  -H 'Content-Type: application/x-tina-preview+json' \
  'https://plcc.dev/tina-island/page?relativePath=visit.mdx'
```

`200` means that site’s editor can render pages. A plain visit to that address answers
`405` whatever the state, so it tells you nothing.

## A build that never finishes

A Worker runs one build at a time, so a stuck build holds up every commit behind it. On
GitHub, those later commits show no Cloudflare check at all. If GitHub’s own checks passed
on the stuck commit, the trouble is on Cloudflare’s side.

Cancel the stuck build from its page in the dashboard, and the queue moves on. Command-line
tools can’t cancel a build.

## Undoing a bad change

If the change came from the editor, the quickest fix is usually to correct it in the editor
and save again. For anything else, do both of these:

1. **Roll back in Cloudflare.** On the Worker’s **Deployments** page, open the menu on the
   last good version and choose **Rollback**. It takes effect at once. Repeat on the other
   Worker if both are affected.
2. **Revert the commit on `main`.** On GitHub, open the merged pull request and choose
   **Revert**, then merge the revert. Cloudflare’s rollback lasts only until the next build
   from `main`, and the nightly calendar job commits to `main` every morning, so without the
   revert the bad change comes back.

A rollback restores the site’s code and pages. Data the Worker keeps elsewhere, such as its
`SESSION` store, stays as it is.
