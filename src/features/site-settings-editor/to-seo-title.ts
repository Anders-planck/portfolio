import { CMS_SITE_SETTINGS_MESSAGES } from '../../shared/i18n/cms-site-messages'

/**
 * The title a page is given. A template's `{title}` is `example`, a document's
 * own title, or the word for it where there is none.
 */
export function toSeoTitle(
  title: string,
  builtIn: string,
  example: string = CMS_SITE_SETTINGS_MESSAGES.seoTitlePlaceholder,
): string {
  return (title || builtIn).replaceAll('{title}', example)
}
