import { Banner } from '@astryxdesign/core/Banner'

import type { Locale } from './locale'
import { useMessages } from './use-messages'

/**
 * Tells the reader that the page below is in another language, because its
 * own has no translation yet (`pickTranslationFields` gave a fallback). The words
 * are in the reader's locale, and so is the name of the language.
 */
export function TranslationFallbackNotice({
  shownLocale,
}: {
  shownLocale: Locale
}) {
  const { translationFallback } = useMessages()
  return (
    <Banner
      status="info"
      title={translationFallback.title(
        translationFallback.languages[shownLocale],
      )}
      description={translationFallback.description}
    />
  )
}
