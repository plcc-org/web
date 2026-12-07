---
title: 'Something’s broken'
description: 'Symptoms and fixes for an outage, a broken editor, a stuck build or a stale calendar.'
section: help
order: 1
---

Find the symptom, then follow the link. Problems an editor hits while saving a page are in
the webmaster’s [Something looks wrong](../manual/something-looks-wrong.md).

## The site is down or a page is broken

Open the Worker’s **Deployments** page in Cloudflare and look at the latest build. If the
problem started with it, [roll back and revert](./deploys.md#undoing-a-bad-change).

## A save hasn’t appeared

Each save rebuilds both sites, which takes a few minutes, and plcc.dev and plcc.org can
finish at different times. If the Worker’s build history shows no new build, or one running
much longer than the others, look for a
[build that never finishes](./deploys.md#a-build-that-never-finishes).

A build stuck at **“Indexing local files”** is the usual case. Cancel it and let the next
one run. If it happens again and again, ask a developer: the fix lives in the repository,
and the Node version in `.node-version` shouldn’t be changed to get around it.

## An editor can’t sign in

Check that they have a seat in the TinaCloud project, and that the address they’re using
is in the project’s **Site URLs**. See [Editor access](./editor-access.md).

## `/admin` shows a “page not found”

The Worker’s `TINA_PUBLISH_ADMIN` build variable is missing. See
[Cloudflare settings](./cloudflare.md#build-variables).

## The editor opens, but previews or photos fail

The build ran without TinaCloud credentials. Check the build log for the
[credentials line](./deploys.md#watching-a-build), then the build variables.

## “GraphQL Schema Mismatch”

The editor’s compiled schema in the repository is out of date. See
[Editor access](./editor-access.md#the-editor-reports-a-schema-mismatch).

## What’s On is out of date

The nightly calendar job has stopped or is failing. See
[The nightly calendar](./whats-on.md#if-whats-on-looks-stale).

## GitHub’s checks fail on `main` after a short link was marked “Gone”

A “Gone” short link needs a page generated for it, and the editor can’t do that. Ask a
developer to run `node scripts/generate-redirects.mjs` and commit the files it changes
under `src/pages`. The short link already works on the site in the meantime.
