import type { RuleMedia } from '../media/rulemedia'
import { EMPTY_NOTE_CONTENT_FIELDS, EMPTY_NOTE_FIELDS } from '../notes/fields'
import type { Locale } from './locales'
import { toRuleContext } from './rulecontext.fixture'
import type { Snapshot } from './snapshot'

/** The media id the fixtures' documents point at. */
export const FIGURE_MEDIA_ID = 'media-one'

/** An image with Italian alt, light enough, reviewed. */
export const FIGURE_IMAGE: RuleMedia = {
  kind: 'image',
  fileName: 'chat.png',
  bytes: 120_000,
  altByLocale: new Map([['it', 'La chat']]),
  unreviewedAltLocales: new Set(),
}

/** A note whose body in each of `locales` shows `FIGURE_MEDIA_ID`. */
export function toNoteWithFigure(locales: Locale[]): Snapshot {
  return {
    collection: 'note',
    key: 'figure-note',
    fields: EMPTY_NOTE_FIELDS,
    content: locales.map((locale) => ({
      ...EMPTY_NOTE_CONTENT_FIELDS,
      locale,
      body: `::figure[La chat]{media="${FIGURE_MEDIA_ID}"}`,
    })),
  }
}

/** A rule context where `FIGURE_MEDIA_ID` is `media`. */
export function toContextWithFigure(media: Partial<RuleMedia> = {}) {
  return toRuleContext({
    media: new Map([[FIGURE_MEDIA_ID, { ...FIGURE_IMAGE, ...media }]]),
  })
}
