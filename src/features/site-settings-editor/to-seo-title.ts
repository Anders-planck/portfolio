import { CMS_SITE_SETTINGS_MESSAGES } from '../../shared/i18n/cms-site-messages'

/** The title a page is given, the document's own where the template has it. */
export function toSeoTitle(title: string, builtIn: string): string {
  return (title || builtIn).replaceAll(
    '{title}',
    CMS_SITE_SETTINGS_MESSAGES.seoTitlePlaceholder,
  )
}
