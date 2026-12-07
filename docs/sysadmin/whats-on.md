---
title: 'The nightly calendar'
description: 'The job that copies the Planning Center calendar into the site each morning, and what to do when What’s On stops updating.'
section: running
order: 2
---

What’s On shows events from the church’s Planning Center calendar. The site never asks
Planning Center for them directly. Once a day a GitHub workflow, **Capture events**, fetches
the calendar, builds the site with it to make sure nothing breaks, and commits it to
`main`.

That commit is also the site’s daily rebuild. It’s what moves past events off What’s On and
refreshes the list of recent services on the Messages page, so the site redeploys every
morning even when nobody has edited anything. The same job clears past weeks out of the
Sunday links.

## When it runs

Every day at 12:00 UTC, which is 4am Pacific in winter and 5am in summer. GitHub sometimes
starts scheduled jobs a little late.

## If What’s On looks stale

1. On GitHub, open **Actions → Capture events** and look at last night’s run.
2. If it failed, open the run to see why. The job refuses to commit a calendar it doesn’t
   trust: an empty one, one missing results, or one with an event it can’t confirm is
   public. A one-off failure usually clears the next night. To try again now, choose
   **Run workflow**.
3. If the failure is an authentication error, the Planning Center token needs
   [replacing](#replacing-the-planning-center-token).

If the job passed and an event is still missing, the event probably isn’t public in
Planning Center. The webmaster’s
[Get an event on What’s On](../manual/get-an-event-on-whats-on.md) explains what the site
needs from an event.

A stopped job doesn’t stay hidden for long: once the committed calendar is a week old,
GitHub’s checks fail on every pull request.

## Replacing the Planning Center token

1. Sign in to Planning Center’s developer site at
   [api.planningcenteronline.com](https://api.planningcenteronline.com) with an account that
   can see the church calendar, and create a personal access token.
2. In the GitHub repository, open **Settings → Secrets and variables → Actions**, and set
   `PCO_APP_ID` to the token’s application ID and `PCO_SECRET` to its secret.
3. Run **Capture events** by hand and check that it passes.

The token works for as long as its owner’s Planning Center account does, so choose an
account that isn’t likely to be removed.

How the calendar is read and filtered is in the developer docs, in
[events.md](../events.md).
