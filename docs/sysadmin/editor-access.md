---
title: 'Editor access'
description: 'Giving people access to the website’s editor, and fixing the editor when it can’t load its content.'
section: reference
order: 3
---

Editors sign in at `/admin` on either address with a TinaCloud account. TinaCloud saves
their changes to GitHub for them, so editors don’t need GitHub accounts.

## Adding or removing an editor

Manage editors in the project at [app.tina.io](https://app.tina.io). The free plan allows
two; a third needs one of TinaCloud’s paid plans. When an editor leaves, remove them, and
the seat is free for someone else.

## Site addresses

The project’s settings list the addresses the editor is used from. `https://plcc.dev` and
`https://plcc.org` both need to be there, or editing from that site’s `/admin` fails.

## The editor reports a schema mismatch

The editor works from a compiled copy of its own setup that’s kept in the repository,
`tina/tina-lock.json`. When a developer changes the editor’s fields and forgets to update
that file, the editor shows “GraphQL Schema Mismatch” and suggests pulling changes, which
won’t help. To fix it, from a copy of the repository:

```bash
npm ci
npm run build
npm run tina:lock
```

The build ends with an error about the lock file. That’s expected, and `tina:lock` then
fixes the file. Start from `npm ci` every time: packages left over from other work write a
lock file that GitHub’s checks reject. Commit `tina/tina-lock.json` and push it to `main`.

TinaCloud reads the new file once it’s pushed. If the message is still there a few minutes
later, use the **Reindex** button in the project’s settings.
