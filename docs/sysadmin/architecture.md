---
title: 'Architecture'
description: 'The parts the Pine Lake website is built from, how they connect, and the choices that keep it fast and cheap to run.'
section: start
order: 1
---

The site is built with [Astro](https://astro.build), hosted on
[Cloudflare Workers](https://workers.cloudflare.com), and edited with
[TinaCMS](https://tina.io). GitHub sits in the middle: every change, from anyone, is a
commit there.

<figure class="arch">
<div class="arch__sources">
<div class="arch__box"><strong>Editors</strong><span>TinaCMS at /admin, signed in through TinaCloud</span></div>
<div class="arch__box"><strong>Developers</strong><span>Pull requests on GitHub</span></div>
<div class="arch__box"><strong>Planning Center</strong><span>The church calendar, copied in nightly</span></div>
</div>
<div class="arch__box arch__step"><strong>GitHub</strong><span>The repository plcc-org/web holds the code and every page, as files. Checks run on each change.</span></div>
<div class="arch__box arch__step"><strong>Astro build, run by Cloudflare</strong><span>Turns the files into finished pages and resized photos, and fetches the latest services from YouTube.</span></div>
<div class="arch__box arch__step"><strong>Cloudflare Workers</strong><span>Serve plcc.org from data centres close to each visitor.</span></div>
<div class="arch__box arch__step"><strong>Visitors</strong><span>Receive ready-made pages.</span></div>
<figcaption>How a change travels from an editor, a developer or the calendar to a visitor.</figcaption>
</figure>

## The parts

- **[Astro](https://astro.build)** is the framework the site is built with. It reads the page files and photos in
  the repository and turns them into finished HTML pages.
- **[Cloudflare Workers](https://workers.cloudflare.com)** runs that build and serves the
  result as plcc.org. The site fits within Cloudflare’s free plan.
- **[TinaCMS](https://tina.io)** is the editor at `/admin`. It’s a separate tool that edits
  the same files Astro reads. **[TinaCloud](https://app.tina.io)**, its hosted service, signs editors in and saves each change to
  GitHub.
- **GitHub** holds everything in one repository,
  [plcc-org/web](https://github.com/plcc-org/web), and runs the checks on every change.
- **[Planning Center](https://www.planningcenter.com)** is where the church keeps its
  calendar. A nightly job copies the calendar into the repository; nothing else comes from
  Planning Center.

The content lives in the repository as plain files, not inside TinaCMS. The public site
keeps working if TinaCloud is down, and moving to a different editor later wouldn’t mean
moving the content.

## How the site is built

- **Pages are made in advance.** Astro renders every page once, when the site is built,
  rather than each time someone visits. A visitor gets a ready-made file from a nearby
  Cloudflare data centre, which is quick, and there’s no web server or database to run.
- **Very little JavaScript.** Pages don’t load a JavaScript framework. A few small scripts
  handle things like the phone menu and the quotes carousel, and each page still works
  without them.
- **Photos are prepared once.** The build resizes every photo and converts it to WebP in
  several sizes, so a phone downloads a phone-sized image.
- **Outside services can’t break a page.** The calendar is copied into the repository each
  night, so a Planning Center outage leaves What’s On a day old rather than empty. If YouTube
  doesn’t answer during a build, the Messages page uses a saved list.
- **Visitor counts without cookies.**
  [Cloudflare Web Analytics](https://www.cloudflare.com/web-analytics/) counts visits to plcc.org
  without setting cookies. See [Visitor numbers](./visitor-numbers.md).

The developer docs go further, starting with [development.md](../development.md).
