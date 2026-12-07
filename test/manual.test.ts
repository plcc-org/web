import { describe, it, expect } from 'vitest'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parse as parseYaml } from 'yaml'
import {
  MANUALS,
  MANUAL_SECTION_IDS,
  REPO_BLOB,
  SYSADMIN_SECTION_IDS,
  manualPath,
  rewriteManualHref,
  type ManualKey,
} from '../src/lib/manual'

// The two manuals (docs/manual/, docs/sysadmin/) link between their pages as ./page.md,
// across to each other as ../<dir>/page.md, and to repo files as ../<file>. The post-build
// crawl checks the site links once they're rewritten, but not the #anchor half, not the
// GitHub links, and only after a full build — so all of it is checked here, from the
// source. A broken anchor lands a reader at the top of the wrong page with no error.

const KEYS = Object.keys(MANUALS) as ManualKey[]
const SECTION_IDS: Record<ManualKey, readonly string[]> = {
  webmaster: MANUAL_SECTION_IDS,
  sysadmin: SYSADMIN_SECTION_IDS,
}
const dirOf = (key: ManualKey) => `docs/${MANUALS[key].dir}`
const filesOf = (key: ManualKey) => readdirSync(dirOf(key)).filter((f) => f.endsWith('.md'))
const idsOf = (key: ManualKey) => new Set(filesOf(key).map((f) => f.replace(/\.md$/, '')))

function split(key: ManualKey, file: string): { data: Record<string, unknown>; body: string } {
  const text = readFileSync(join(dirOf(key), file), 'utf-8')
  const match = text.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/)
  if (!match) throw new Error(`${file}: no frontmatter`)
  return { data: parseYaml(match[1]) as Record<string, unknown>, body: match[2] }
}

// GitHub-style heading ids, as Astro generates them: lowercase, punctuation dropped,
// spaces to hyphens, repeats numbered.
function headingIds(body: string): Set<string> {
  const seen = new Map<string, number>()
  const out = new Set<string>()
  const withoutCode = body.replace(/```[\s\S]*?```/g, '')
  for (const [, text] of withoutCode.matchAll(/^#{1,6}\s+(.+)$/gm)) {
    const plain = text
      .replace(/`([^`]*)`/g, '$1')
      .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
      .replace(/[*_]/g, '')
    const base = plain
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s-]/gu, '')
      .replace(/\s/g, '-')
    const n = seen.get(base) ?? 0
    seen.set(base, n + 1)
    out.add(n ? `${base}-${n}` : base)
  }
  return out
}

// Inline links and images, skipping code spans and fenced blocks.
function links(body: string): string[] {
  const prose = body.replace(/```[\s\S]*?```/g, '').replace(/`[^`]*`/g, '')
  return [...prose.matchAll(/\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)].map((m) => m[1])
}

describe('rewriteManualHref', () => {
  it('turns manual pages into /webmaster/ paths, keeping the anchor', () => {
    expect(rewriteManualHref('./add-a-page.md')).toBe('/webmaster/add-a-page/')
    expect(rewriteManualHref('blocks.md#rules-of-thumb')).toBe('/webmaster/blocks/#rules-of-thumb')
    expect(rewriteManualHref('./index.md')).toBe('/webmaster/')
  })

  it('base-prefixes site paths and images', () => {
    expect(rewriteManualHref('/visit/')).toBe('/visit/')
    expect(rewriteManualHref('/visit/', '/sub/')).toBe('/sub/visit/')
    expect(rewriteManualHref('/block-previews/Split.webp', '/sub/')).toBe('/sub/block-previews/Split.webp')
    expect(rewriteManualHref('./voice.md', '/sub/')).toBe('/sub/webmaster/voice/')
  })

  it('leaves external links, schemes and anchors alone', () => {
    for (const href of ['https://plcc.org/', 'mailto:office@plcc.org', 'tel:+14253928636', '#steps', '//cdn.example']) {
      expect(rewriteManualHref(href)).toBe(href)
    }
  })

  it('links each manual to the other', () => {
    expect(rewriteManualHref('../sysadmin/deploys.md')).toBe('/sysadmin/deploys/')
    expect(rewriteManualHref('../manual/why.md#the-shift', '/', 'sysadmin')).toBe('/webmaster/why/#the-shift')
    expect(rewriteManualHref('./deploys.md', '/sub/', 'sysadmin')).toBe('/sub/sysadmin/deploys/')
  })

  it('sends links to unpublished repo files to GitHub', () => {
    expect(rewriteManualHref('../cms.md#gotchas')).toBe(`${REPO_BLOB}docs/cms.md#gotchas`)
    expect(rewriteManualHref('../../patches/README.md', '/', 'sysadmin')).toBe(`${REPO_BLOB}patches/README.md`)
    expect(() => rewriteManualHref('../../../etc/hosts')).toThrow(/out of the repo/)
  })

  it('refuses bare relative paths', () => {
    expect(() => rewriteManualHref('photos/')).toThrow(/relative/)
  })

  it('maps the front page to the manual root', () => {
    expect(manualPath('index')).toBe('webmaster/')
    expect(manualPath('blocks')).toBe('webmaster/blocks/')
    expect(manualPath('index', 'sysadmin')).toBe('sysadmin/')
  })
})

describe.each(KEYS)('the %s manual', (key) => {
  const files = filesOf(key)
  const pages = files.map((file) => ({ file, ...split(key, file) }))

  it('has a front page', () => {
    expect(idsOf(key).has('index')).toBe(true)
  })

  it('gives every page a title, a section, an order and its own description', () => {
    for (const { file, data } of pages) {
      expect(typeof data.title, `${file}: title`).toBe('string')
      expect(SECTION_IDS[key], `${file}: section`).toContain(data.section)
      expect(typeof data.order, `${file}: order`).toBe('number')
      expect(typeof data.description, `${file}: description`).toBe('string')
    }
  })

  it('links only to pages, headings and repo files that exist', () => {
    const broken = pages.flatMap(({ file, body }) =>
      links(body).flatMap((href) => {
        const self = file.replace(/\.md$/, '')
        const local = href.match(/^(?:\.\/)?([a-z\d-]+)\.md(?:#(.+))?$/i)
        const cross = href.match(/^\.\.\/([a-z\d-]+)\/([a-z\d-]+)\.md(?:#(.+))?$/i)
        const crossKey = cross && KEYS.find((k) => MANUALS[k].dir === cross[1])
        const [manual, target, anchor] = local
          ? [key, local[1], local[2]]
          : crossKey
            ? [crossKey, cross[2], cross[3]]
            : href.startsWith('#')
              ? [key, self, href.slice(1)]
              : []
        if (!manual || !target) {
          try {
            const url = rewriteManualHref(href, '/', key)
            const repoFile = url.startsWith(REPO_BLOB) && url.slice(REPO_BLOB.length).split('#')[0]
            if (repoFile && !existsSync(repoFile)) return [`${file}: ${href} — no such file in the repo`]
            return []
          } catch (e) {
            return [`${file}: ${(e as Error).message}`]
          }
        }
        if (!idsOf(manual).has(target)) return [`${file}: ${href} — no such page`]
        const text = readFileSync(join(dirOf(manual), `${target}.md`), 'utf-8')
        if (anchor && !headingIds(text).has(anchor)) return [`${file}: ${href} — no such heading`]
        return []
      })
    )
    expect(broken).toEqual([])
  })
})

describe('both manuals', () => {
  it('give every page its own description (the crawl fails duplicates)', () => {
    const descriptions = KEYS.flatMap((key) => filesOf(key).map((f) => split(key, f).data.description))
    expect(new Set(descriptions).size).toBe(descriptions.length)
  })

  // The CMS's field help links here by file name (guide() in tina/templates.mjs), and a
  // missing page would only show up as a 404 inside the admin.
  it('has a page for every guide() link in the CMS', () => {
    const sources = readdirSync('tina').filter((f) => /\.(ts|mjs)$/.test(f))
    const slugs = sources.flatMap((f) =>
      [...readFileSync(join('tina', f), 'utf-8').matchAll(/guide\('([^']+)'/g)].map((m) => `${f}: ${m[1]}`)
    )
    expect(slugs.length, 'expected the CMS to link to the guide').toBeGreaterThan(0)
    expect(slugs.filter((s) => !idsOf('webmaster').has(s.split(': ')[1]))).toEqual([])
  })
})
