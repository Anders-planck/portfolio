import type { Locale } from '../../shared/i18n/locale'
import { toMessagesFromLocale } from '../../shared/i18n/to-messages-from-locale'
import { type SeoInput, toOgImageMeta, toSeoCopy } from './to-seo-copy'

/**
 * The head of the 404 page: its title in the locale of the address (or the
 * owner's published one), kept out of search results. No canonical: the
 * address is not a page of the site.
 */
export function toNotFoundHead(locale: Locale, seo?: SeoInput) {
  const messages = toMessagesFromLocale(locale)
  const { title, description } = toSeoCopy(
    {
      title: messages.notFound.documentTitle(messages.site.name),
      description: '',
    },
    seo,
  )
  return {
    meta: [
      { title },
      ...(description === ''
        ? []
        : [{ name: 'description', content: description }]),
      ...toOgImageMeta(seo),
      { name: 'robots', content: 'noindex' },
    ],
  }
}
