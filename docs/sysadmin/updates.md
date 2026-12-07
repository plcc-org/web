---
title: 'Dependency updates'
description: 'What to do with the pull requests that keep the website’s software packages up to date.'
section: running
order: 3
---

The site is built from open-source packages, and GitHub’s Dependabot opens pull requests to
update them every Monday morning:

- Astro, the framework the site is built with, in one pull request
- Tina, the editor, in another
- every other small update batched into a third
- each major update on its own

Security fixes don’t wait for Monday. They arrive in a single pull request as soon as GitHub
learns of a problem.

## Merging an update

Merging an update publishes it, just like any other change on `main`.

- **Checks green:** merge it, then [watch the builds](./deploys.md#watching-a-build).
- **Checks red:** don’t merge. Leave it for a developer. Some stay red for weeks while they wait on a fix in another
  project; leave those open.
- **A major update:** read its release notes before merging, even when it’s green.

## Tina updates need a developer

The editor’s two packages, `tinacms` and `@tinacms/cli`, carry fixes of the site’s own,
written for one exact version. Updating the packages drops those fixes, and the checks can
still pass. A developer has to carry the fixes forward, following
[patches/README.md](../../patches/README.md). The two packages always move together.

## The Node version

The version of Node the site builds with is set by hand in `.node-version`, and Dependabot
never touches it. Leave it to a developer: some versions make the editor’s build hang.
