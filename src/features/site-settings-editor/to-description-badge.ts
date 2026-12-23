import type { SeoPageKey } from '../../entities/site-settings/site-settings-draft'
import { CMS_SITE_SETTINGS_MESSAGES } from '../../shared/i18n/cms-site-messages'

const COPY = CMS_SITE_SETTINGS_MESSAGES

/** The pages whose description, while blank, is the document's own text. */
export const FROM_DOCUMENT: Partial<Record<SeoPageKey, string>> = {
  project: COPY.seoFromSubtitle,
  note: COPY.seoFromSummary,
}

/**
 * The badge of a page's stored description: its length against the advised
 * one, where the text comes from when a template leaves it blank, or that
 * none is written.
 */
export function toDescriptionBadge(
  page: SeoPageKey,
  description: string,
  advised: number,
): { label: string; color: 'green' | 'yellow' | 'blue' } {
  const { length } = description.trim()
  if (length > 0) {
    return {
      label: COPY.descriptionBadge(length, advised),
      color: length > advised ? 'yellow' : 'green',
    }
  }
  const source = FROM_DOCUMENT[page]
  return source === undefined
    ? { label: COPY.seoMissing, color: 'yellow' }
    : { label: source, color: 'blue' }
}
