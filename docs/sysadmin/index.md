---
title: 'Sysadmin’s manual'
description: 'How the Pine Lake website is built and published, and how to look after it when something needs attention.'
section: start
order: 0
---

This manual is for whoever keeps the website running. Changing the site’s words and photos
is covered in the [Webmaster’s manual](../manual/index.md). This one covers what happens
after an editor presses Save, and what to do when that goes wrong.

## How a change reaches the site

Everything on the site, code and content alike, lives in one GitHub repository,
`plcc-org/web`. A change arrives in one of three ways:

- an editor saves a page in the editor at `/admin`
- a developer merges a pull request
- the [nightly calendar job](./whats-on.md) commits a fresh copy of the church calendar

Each of these ends as a commit on the `main` branch. Cloudflare then builds the site twice,
once for [plcc.dev](https://plcc.dev), the staging copy, and once for
[plcc.org](https://plcc.org), and publishes each build a few minutes later. At the same
time, GitHub runs the site’s checks: formatting, tests, and a full build with a crawl of
every page.

Cloudflare doesn’t wait for those checks. Whatever reaches `main` is published, so the
checks only protect the site if a change passes them before it’s merged. See
[Deploys and rollbacks](./deploys.md).

The parts involved, and how they fit together, are on the [Architecture](./architecture.md)
page.

## Before you start

- **The repository is public.** Passwords and tokens are kept in Cloudflare, GitHub and
  TinaCloud. This manual says where each one is kept, and never what it is.
- **Some settings live only in dashboards.** The repository can’t check Cloudflare’s build
  variables or TinaCloud’s site addresses, so they’re written down in
  [Cloudflare settings](./cloudflare.md) and [Editor access](./editor-access.md).

## I want to…

| I want to…                                    | Page                                       |
| --------------------------------------------- | ------------------------------------------ |
| Work out why the site or the editor is broken | [Something’s broken](./something-broke.md) |
| See how the site fits together                | [Architecture](./architecture.md)          |
| Undo a change that broke the site             | [Deploys and rollbacks](./deploys.md)      |
| Fix What’s On when it stops updating          | [The nightly calendar](./whats-on.md)      |
| See how many people visit the site            | [Visitor numbers](./visitor-numbers.md)    |
| Deal with this week’s update pull requests    | [Dependency updates](./updates.md)         |
| Know which accounts the site depends on       | [Accounts](./accounts.md)                  |
| Give someone access to the editor             | [Editor access](./editor-access.md)        |
| Check the Cloudflare setup, or rebuild it     | [Cloudflare settings](./cloudflare.md)     |

When a job needs the code changed, the developer documentation is in the repository,
starting with [development.md](../development.md).
