import { Banner } from '@astryxdesign/core/Banner'

import type { Locale } from './locale'
import { useMessages } from './use-messages'

// Out of the flow, so the scene and its texts keep their place; right-aligned
// to the page margin, so the left stays free for a project's path. On a short
// window it shrinks, clear of the Block. Its second sentence is only read out.
// The parts are reached through the Banner's documented theming classes: a
// theme override would change every Banner, the CMS's too, not this one place.
const OVER_STAGE_CLASSES =
  'immersive:absolute immersive:top-0 immersive:right-frame immersive:z-10 immersive:w-max immersive:[&_.astryx-banner]:py-1 immersive:[&_.astryx-banner-description]:sr-only immersive:very-short:[&_.astryx-banner]:py-0.5 immersive:very-short:[&_.astryx-banner-icon]:size-4 immersive:very-short:[&_.astryx-banner-icon]:text-base immersive:very-short:[&_.astryx-banner-title]:text-sm immersive:very-short:[&_.astryx-banner-title]:leading-4'

/**
 * Tells the reader that the page below is in another language, because its
 * own has no translation yet (`pickTranslationFields` gave a fallback). The words
 * are in the reader's locale, and so is the name of the language.
 */
export function TranslationFallbackNotice({
  shownLocale,
  isInline = false,
}: {
  shownLocale: Locale
  /**
   * On a page with no stage (a note). Otherwise, where the stage is immersive,
   * it is one line at the top right of its positioned page, taking no room.
   */
  isInline?: boolean
}) {
  const { translationFallback } = useMessages()
  return (
    <Banner
      className={isInline ? undefined : OVER_STAGE_CLASSES}
      status="info"
      title={translationFallback.title(
        translationFallback.languages[shownLocale],
      )}
      description={translationFallback.description}
    />
  )
}
