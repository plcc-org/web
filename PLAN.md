# Pine Lake Covenant Church — Before Launch

The prototype → release work is done (see git history): broken links fixed, live events,
image optimization, SEO/social/sitemap, a tidied codebase with CI, and a voice/homepage
polish pass. A full launch-readiness audit (2026-08-24) closed out the repo-side items;
what remains splits into two lists — work that needs a human before launch, and the
cutover itself.

## Before launch — needs a human

- [ ] **Real testimonials.** `src/content/quotes/quotes.yaml` holds three real quotes,
      still attributed to anonymous personas ("A recent attendee", "A middle-aged family").
      Anonymous voices read as invented, which is exactly what the filter test in
      [voice.md](./docs/manual/voice.md) exists to catch — and they sit under a heading that says
      "In their words." Attach real first names, and faces if consent allows; a named voice
      beats several anonymous ones. The six invented drafts that used to pad the list out to
      eight now sit in `quotes-and-placeholders.yaml` next to it, reference only. (The
      carousel handles as few as two; below four the dots row just thins.)
- [ ] **Rotate the Planning Center token.** The PAT in the local `.env` was never committed,
      but rotation is cheap and the token dies with its owner's account anyway. Mint a new
      one and update the `PCO_APP_ID` / `PCO_SECRET` repository secrets on GitHub.
- [x] **Re-point the `/camp` short link.** Done; `src/content/short-links/camp.yaml` now
      comes up for review on 2027-02-28, before next year's registration opens.
- [ ] **Decide who authenticates at `/admin`** — TinaCloud free tier (2 editors) vs Team
      vs self-hosted auth; see [cms.md](./docs/cms.md). Production media is resolved (the
      `/assets/images/*` redirect to TinaCloud's CDN ships with the build).
- [x] **Decide on analytics.** Cloudflare Web Analytics (cookie-free, automatic setup) is
      on for the plcc.org zone. It starts counting once plcc.org is served from Cloudflare.
      Search Console is a post-launch step, below.

## Day 0 — the cutover (plcc.org)

**Proposed for Tuesday 2026-12-08**, waiting on the church's DNS administrator, who manages plcc.org's DNS
(Oracle Cloud DNS, registered at Network Solutions). He has been asked to agree a day and to
send an export of the current zone.

The plan is to move plcc.org's nameservers to Cloudflare. A Worker's custom domain must
be a zone in the same Cloudflare account, and keeping DNS at Oracle would need either
Cloudflare's paid plans or a second domain routing in front of the live site. plcc.org also
carries the church's Microsoft 365 email, Teams, device enrolment, Mailchimp and SharePoint
records, so every one has to be in the Cloudflare zone before the switch.

### Already done

- The church's own Cloudflare account (Pine Lake Covenant Church) holds both Workers and
  both zones; nothing depends on a personal account.
- `plcc-web-production` builds from `main` with `DEPLOY_ENV=production` and the CMS
  variables. Checked on its workers.dev address: `robots.txt` allows indexing, the canonical
  URL is `https://plcc.org/`, and `/`, `/admin` and `/tina-island` return 200.
- plcc.org is in the account as a pending zone. Its nameservers are
  `jade.ns.cloudflare.com` and `pedro.ns.cloudflare.com`.
- plcc.dev, both its registration and its zone, moved into the church account and serves
  `plcc-web-staging`. It stays noindex throughout.
- Zone settings are in place (see [infrastructure.md](./docs/infrastructure.md)).
- Redirects from the old site's URLs are in the build (`src/content/short-links/` generates
  `_redirects` plus the two 410 routes).

### Before the switch

1. Import the DNS administrator's zone export into the plcc.org zone. Keep every record that isn't the
   website DNS-only (grey cloud): MX, SPF, DKIM, DMARC, autodiscover, the Teams SRV records
   and the rest.
2. Compare every record in the Cloudflare zone against Oracle's live answers, and fix
   anything that differs. **Don't send the nameservers until they all match.** An empty
   or partial zone would stop email.
3. Set up the web hostnames: `www.plcc.org` redirects to `plcc.org`, and `mail.plcc.org`
   redirects to Office 365 webmail, which now works over https as well.
4. Crawl the old site's sitemap and check that every old URL lands somewhere sensible on
   `plcc-web-production`.
5. Send the DNS administrator the two nameservers.

### On the day

6. The DNS administrator changes plcc.org's nameservers at Network Solutions. DNSSEC is off, so there's
   nothing to undo first.
7. Once the zone is active, attach `plcc.org` to `plcc-web-production` as a custom domain.
8. Verify:
   - `robots.txt` says `Allow: /` with a `Sitemap:` line, and canonical and OG URLs say
     `https://plcc.org`.
   - `/tina-island` loads **before** testing any editor login. A working login doesn't
     prove the deployed backend is reachable; see [cms.md](./docs/cms.md).
   - `www` and `mail` redirect, and http goes to https.
   - The Web Analytics beacon is in the HTML.
   - MX, SPF, DKIM, DMARC and autodiscover resolve as before. Then send a test email in
     and out of a plcc.org mailbox.

**Rollback** is putting Oracle's nameservers back, so leave the Oracle zone and WP Engine
untouched until the switch has held for a couple of weeks.

### After the switch

- [ ] Turn off workers.dev and preview URLs on `plcc-web-production`, so the site is only
      reachable at plcc.org.
- [ ] Add plcc.org to Google Search Console and submit the sitemap.
- [ ] After about two weeks without problems: cancel WP Engine, and tell the DNS administrator the Oracle
      zone can be retired.
- [ ] Church account housekeeping: invite the church mailbox as a second Super
      Administrator, add a payment method with auto-renew on for plcc.dev (renews
      2027-07-24), and change plcc.dev's registrant contact to the church.
- [ ] Sanity-check the Worker bundle against the 3 MB free-plan limit. It measured ~274 KB
      gzipped on 2026-08-24; only worth re-measuring if the island route grows.

## Known residuals (optional, no user impact)

- Leadership portraits are 400×400 sources, so they're a little soft scaled into the cards —
  swap for higher-resolution files if available.
