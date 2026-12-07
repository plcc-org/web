---
title: 'Accounts'
description: 'The services the Pine Lake website depends on, what each one does, and where its credentials are kept.'
section: reference
order: 1
---

The site depends on four services. The church’s tech steering group owns each account, so
if you’re taking over the site, ask them for access to all four.

## GitHub

The repository [`plcc-org/web`](https://github.com/plcc-org/web) holds the site’s code and
every page’s content. The editor saves to it, and Cloudflare and the nightly calendar job
both work from it.

- **Access:** membership of the `plcc-org` organization.
- **Secrets:** `PCO_APP_ID` and `PCO_SECRET`, the Planning Center token the nightly job uses,
  under the repository’s **Settings → Secrets and variables → Actions**.
- Cloudflare’s GitHub app is installed on the organization. Connecting a different
  Cloudflare account to the repository needs an organization admin.

## Cloudflare

The church’s Cloudflare account, Pine Lake Covenant Church, builds and serves the site. It
holds the two Workers, the plcc.dev and plcc.org zones, and the plcc.dev domain
registration.

- **Credentials:** the build variables on each Worker, including the TinaCloud token. See
  [Cloudflare settings](./cloudflare.md).
- **Cost:** the site runs on the free plan. The plcc.dev registration renews on the
  account’s payment method, so keep auto-renew on and the card current.

## TinaCloud

[TinaCloud](https://app.tina.io) signs editors in at `/admin` and saves their changes to
GitHub. Its free plan covers two editors.

- **Credentials:** the project’s client ID and a token, both set as Cloudflare build
  variables.
- See [Editor access](./editor-access.md) for seats and project settings.

## Planning Center

What’s On comes from the church’s Planning Center calendar, read with a personal access
token. A personal token has the permissions of the person who created it, and it stops
working when their account is removed. When someone with a Planning Center account leaves,
check whether the token is theirs. See [The nightly calendar](./whats-on.md#replacing-the-planning-center-token).
