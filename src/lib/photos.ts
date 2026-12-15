import { getEntry } from 'astro:content'
import { imageKey } from './images'

// The photo catalog (src/content/photos/photos.json): every editorial photo in
// src/assets/images, keyed by filename, with its alt text written once. A block
// that shows a catalogued photo may leave its alt field blank — altFor falls
// back to the catalog — so one description serves every page the photo appears
// on, and an inline alt, where present, is a deliberate per-page override.
// Logos and adornments aren't catalogued and always pass their own alt.
// Catalog entry ids are bare filenames (see the loader in src/content.config.ts),
// which is exactly what imageKey returns.

/**
 * The alt text for a stored image reference: the inline override when the
 * editor wrote one, else the catalog entry for that file. '' when neither
 * exists — scripts/check-site.mjs fails the run on a content image that
 * renders with an empty alt, so a miss can't ship silently.
 */
export async function altFor(inline: string | undefined, ref: string | undefined): Promise<string> {
  if (inline) return inline
  if (!ref) return ''
  const alt = (await getEntry('photos', imageKey(ref)))?.data.alt
  if (alt === undefined) console.warn(`[photos] no inline alt and no catalog entry for "${ref}"`)
  return alt ?? ''
}

/** Where a layout that crops a photo should keep it: a catalog choice, or the centre. */
export type PhotoFocus = 'top' | 'center' | 'bottom'

/**
 * The catalog's crop choice for a stored image reference. Undefined means the
 * centre, which is what `object-fit: cover` keeps anyway. Set per photo, not
 * per page: where the faces are is a fact about the photo.
 */
export async function focusFor(ref: string | undefined): Promise<PhotoFocus | undefined> {
  if (!ref) return undefined
  return (await getEntry('photos', imageKey(ref)))?.data.focus ?? undefined
}
