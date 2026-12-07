---
title: 'Visitor numbers'
description: 'Reading plcc.org’s visitor numbers in Cloudflare Web Analytics, and why they need no cookie banner.'
section: running
order: 4
---

Visitor numbers for plcc.org come from Cloudflare Web Analytics. It’s switched on for
plcc.org only, so the staging copy at plcc.dev isn’t counted.

## Finding them

In the Cloudflare dashboard, open **Web Analytics** and choose plcc.org. It opens on the
last 24 hours; pick a longer range from the menu, or drag across the graph. About six
months of history is kept.

## What you can see

- **Visits and page views.** Every page someone loads is a page view. A visit starts when
  someone arrives from another website or a bookmark, so clicking from page to page within
  the site stays one visit.
- **Where people come from:** the referring site and the country.
- **What they look at:** each page’s address.
- **What they use:** device type, browser and operating system.
- **How fast pages load:** page load time and Core Web Vitals, each rated Good, Needs
  improvement or Poor.

**Add filter** narrows everything to one page, country or referring site. Filtering to
`/visit/`, for example, shows how people find the Plan a Visit page.

## No cookies, so no consent banner

Web Analytics doesn’t set cookies or store anything in a visitor’s browser, and Cloudflare
says it doesn’t fingerprint visitors or collect their personal data. Because it doesn’t
track individuals, the site needs no cookie consent banner for it.

Keep it that way when someone suggests another tool. Google Analytics, advertising pixels
and similar trackers do follow individuals, and adding one would bring back the need for a
consent banner.

## Reading the numbers

- **They undercount.** Ad blockers and privacy-minded browsers block the counting script,
  so treat the numbers as a trend rather than a census.
- **Older figures are estimates.** After a week, Cloudflare keeps a sample of about one in
  ten, so small numbers from months ago are rough.
- **The zone’s own Analytics tab counts something else.** Under plcc.org → **Analytics**,
  Cloudflare counts every request it serves, including images, bots and crawlers. Its
  numbers run much higher and can’t be compared with these.

## If the numbers stop

Cloudflare adds the counting script to each page as it’s served, so there’s nothing for it
in the repository. Counting stops if:

- Web Analytics is switched off for plcc.org (Web Analytics → plcc.org → **Manage site**)
- a page is served with a `Cache-Control` header that includes `no-transform`, which stops
  Cloudflare from changing the page
- someone adds a `Content-Security-Policy` that limits where scripts can load from

The last two would come from a developer changing `public/_headers`.
