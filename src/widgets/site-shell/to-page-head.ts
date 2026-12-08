import { toLocaleFromPathname } from '../../shared/i18n/locale'
import type { Messages } from '../../shared/i18n/messages'
import { toMessagesFromLocale } from '../../shared/i18n/to-messages-from-locale'
import { type SeoInput, toOgImageMeta, toSeoCopy } from './to-seo-copy'

/**
 * What a page says about itself, for its route's `head`: title,
 * description, their Open Graph copies and the image, in the locale of its
 * path. The owner's published SEO (Navigazione e SEO) is laid over the
 * built-in copy, field by field (`seo`; see `readSeo`). The address part
 * (canonical, hreflang, `og:url`) comes from the root (`toShellHead`).
 * Usage: `toPageHead(match.pathname, …)`. A page that is not part of the
 * site's public content (the engine demo) passes `isListed: false` and is
 * kept out of search results.
 */
export function toPageHead(
  pathname: string,
  pickCopy: (messages: Messages) => { title: string; description: string },
  {
    isListed = true,
    seo,
  }: { isListed?: boolean; seo?: SeoInput | undefined } = {},
) {
  const messages = toMessagesFromLocale(toLocaleFromPathname(pathname))
  const { title, description } = toSeoCopy(pickCopy(messages), seo)
  return {
    meta: [
      { title },
      { name: 'description', content: description },
      { property: 'og:type', content: 'website' },
      { property: 'og:site_name', content: messages.site.name },
      { property: 'og:title', content: title },
      { property: 'og:description', content: description },
      ...toOgImageMeta(seo),
      ...(isListed ? [] : [{ name: 'robots', content: 'noindex' }]),
    ],
  }
}
