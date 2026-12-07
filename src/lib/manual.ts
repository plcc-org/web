// The site's two manuals, each a folder of Markdown served as a small reference site:
//
// - The webmaster's manual (docs/manual/ → /webmaster/), for the people who edit content.
// - The sysadmin's manual (docs/sysadmin/ → /sysadmin/), for whoever keeps the site
//   running: deploys, accounts, the nightly calendar job, updates.
//
// Pages link to each other as `./page.md`, to the other manual as `../manual/page.md` or
// `../sysadmin/page.md`, and to the site as `/visit/`, so they read correctly on GitHub
// too. Any other relative link names a file in the repo (`../development.md`), which
// isn't published, so it becomes a GitHub link. All of this is rewritten at Markdown
// render time (manualLinksPlugin, registered in astro.config.mjs) into addresses the
// post-build crawl can then check.
//
// Dependency-free so astro.config.mjs and test/manual.test.ts can both import it.

/** Where the repo's files are read on GitHub, for links to anything unpublished. */
export const REPO_BLOB = 'https://github.com/plcc-org/web/blob/main/'

/** The webmaster's nav groups, in order. `start` holds the front page and the orientation pages. */
export const MANUAL_SECTIONS = [
  { id: 'start', label: 'Start here' },
  { id: 'words', label: 'Words and pages' },
  { id: 'weekly', label: 'Weekly and urgent' },
  { id: 'lists', label: 'Shared lists and events' },
  { id: 'reference', label: 'Reference' },
  { id: 'help', label: 'Help' },
] as const

/** The sysadmin's nav groups, in order. */
export const SYSADMIN_SECTIONS = [
  { id: 'start', label: 'Start here' },
  { id: 'running', label: 'Keeping it running' },
  { id: 'help', label: 'Help' },
  { id: 'reference', label: 'Reference' },
] as const

/** Each manual: its folder under docs/, its address relative to the site's base, and its name. */
export const MANUALS = {
  webmaster: { dir: 'manual', route: 'webmaster/', title: 'Webmaster’s manual', sections: MANUAL_SECTIONS },
  sysadmin: { dir: 'sysadmin', route: 'sysadmin/', title: 'Sysadmin’s manual', sections: SYSADMIN_SECTIONS },
} as const

export type ManualKey = keyof typeof MANUALS

/** Where the webmaster's manual is served, relative to the site's base. */
export const MANUAL_ROUTE = MANUALS.webmaster.route

export type ManualSection = (typeof MANUAL_SECTIONS)[number]['id']
export type SysadminSection = (typeof SYSADMIN_SECTIONS)[number]['id']

export const MANUAL_SECTION_IDS = MANUAL_SECTIONS.map((s) => s.id) as [ManualSection, ...ManualSection[]]
export const SYSADMIN_SECTION_IDS = SYSADMIN_SECTIONS.map((s) => s.id) as [SysadminSection, ...SysadminSection[]]

/** A manual page's path relative to the base: `index` is the front page. */
export function manualPath(id: string, manual: ManualKey = 'webmaster'): string {
  const { route } = MANUALS[manual]
  return id === 'index' ? route : `${route}${id}/`
}

// The same pass-through set as resolveHref() in url.ts: schemes, protocol-relative
// URLs and in-page anchors.
const EXTERNAL = /^(?:[a-z][a-z\d+.-]*:|\/\/|#)/i
const SAME_MANUAL = /^(?:\.\/)?([a-z\d-]+)\.md(#.*)?$/i
const OTHER_MANUAL = /^\.\.\/([a-z\d-]+)\/([a-z\d-]+)\.md(#.*)?$/i

/** The repo path a relative link from docs/<dir>/ names, or null if it climbs out of the repo. */
function repoPath(href: string, dir: string): string | null {
  const parts = ['docs', dir]
  for (const part of href.split('/')) {
    if (part === '..') {
      if (!parts.pop()) return null
    } else if (part !== '.' && part !== '') parts.push(part)
  }
  return parts.join('/')
}

/**
 * The site address for a link or image written in one of the manuals.
 *
 * Throws on a relative link that names neither a manual page nor a file in the repo, and
 * on a bare relative path (`photos/`), which is ambiguous between the two.
 */
export function rewriteManualHref(href: string, base = '/', from: ManualKey = 'webmaster'): string {
  if (EXTERNAL.test(href)) return href
  if (href.startsWith('/')) return `${base}${href.slice(1)}`

  const same = href.match(SAME_MANUAL)
  if (same) return `${base}${manualPath(same[1], from)}${same[2] ?? ''}`

  const other = href.match(OTHER_MANUAL)
  const target = other && (Object.keys(MANUALS) as ManualKey[]).find((k) => MANUALS[k].dir === other[1])
  if (other && target) return `${base}${manualPath(other[2], target)}${other[3] ?? ''}`

  if (href.startsWith('../')) {
    const [path, anchor = ''] = href.split(/(?=#)/)
    const file = repoPath(path, MANUALS[from].dir)
    if (file) return `${REPO_BLOB}${file}${anchor}`
    throw new Error(`manual: "${href}" climbs out of the repo`)
  }
  throw new Error(`manual: "${href}" is relative — write ./page.md, ../<file> for the repo, or /path/ for the site`)
}

/** Which manual a Markdown file belongs to, from its path on disk. */
export function manualForFile(pathname: string): ManualKey | null {
  const key = (Object.keys(MANUALS) as ManualKey[]).find((k) => pathname.includes(`/docs/${MANUALS[k].dir}/`))
  return key ?? null
}

type UrlNode = { url: string }
type SetProperty = { setProperty(node: UrlNode, key: 'url', value: string): void }

/**
 * A Sätteri mdast plugin (Astro 7's Markdown processor) applying rewriteManualHref to every
 * link, image and link definition in a manual's file. It's a factory so it can drop out
 * for every other document, and a plain object so this module needs no import from Sätteri.
 */
export function manualLinksPlugin({ base = '/' }: { base?: string } = {}) {
  return ({ fileURL }: { fileURL: URL | undefined }) => {
    const manual = fileURL ? manualForFile(fileURL.pathname) : null
    if (!manual) return null
    const rewrite = (node: UrlNode, ctx: SetProperty) =>
      ctx.setProperty(node, 'url', rewriteManualHref(node.url, base, manual))
    return { name: 'plcc-manual-links', link: rewrite, image: rewrite, definition: rewrite }
  }
}
