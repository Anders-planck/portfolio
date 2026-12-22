import type { ReadyHome } from '../../entities/home/home-query-options'
import type { RenderedText } from '../../entities/metric/to-plain-text-from-rendered-text'
import type { BlockSlab } from '../../features/block/block-face'
import type { Locale } from '../../shared/i18n/locale'
import { toCtaHref } from '../../shared/i18n/to-cta-href'

/** The slabs the gallery lays out: the Block's four faces and one more. */
const GALLERY_SLAB_COUNT = 5

/**
 * The gallery's slabs as the Block takes them (pure): the projects the
 * Lavori chapter shows, in its order, each a link to its project.
 */
export function toBlockSlabsFromHome(
  chapters: ReadyHome['chapters'],
  locale: Locale,
  toText: (text: RenderedText) => string,
): BlockSlab[] {
  for (const { section } of chapters) {
    if (section.kind === 'projects') {
      return section.slabs.slice(0, GALLERY_SLAB_COUNT).map((slab) => ({
        key: slab.key,
        href: toCtaHref(`/lavori/${slab.key}`, locale),
        title: toText(slab.title),
        line: toText(slab.line),
        year: slab.year,
        colorToken: slab.colorToken,
      }))
    }
  }
  return []
}
