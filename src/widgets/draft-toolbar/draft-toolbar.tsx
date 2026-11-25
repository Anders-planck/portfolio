import {
  SegmentedControl,
  SegmentedControlItem,
} from '@astryxdesign/core/SegmentedControl'
import { HStack, VStack } from '@astryxdesign/core/Stack'

import { SaveStatus } from '../../features/draft-autosave/save-status'
import type { SaveState } from '../../features/draft-autosave/use-draft-autosave'
import { HomePreviewLink } from '../../features/home-preview/home-preview-link'
import { PublishDraftButton } from '../../features/publish-draft/publish-draft-button'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { isLocale, type Locale, LOCALES } from '../../shared/i18n/locale'

const PROFILE_COPY = CMS_MESSAGES.profile

/**
 * The bar above a CMS editor of a Home document: the locale of the copy,
 * the autosave indicator (resolution 14), the preview link and publish.
 * The locale switch, preview and publish wait until every edit is saved,
 * so they always act on the draft the owner sees.
 */
export function DraftToolbar({
  document,
  locale,
  revision,
  saveState,
  onLocaleChange,
  onRetry,
}: {
  document: { collection: 'profile' | 'page' | 'scene'; key: string }
  locale: Locale
  revision: number | null
  saveState: SaveState
  onLocaleChange: (locale: Locale) => void
  onRetry: () => void
}) {
  const isEverythingSaved = saveState.kind === 'saved'
  return (
    <VStack gap={4}>
      <HStack gap={4} align="center" justify="between">
        <SegmentedControl
          label={PROFILE_COPY.localeLabel}
          value={locale}
          isDisabled={!isEverythingSaved}
          onChange={(value) => {
            if (isLocale(value)) {
              onLocaleChange(value)
            }
          }}
        >
          {LOCALES.map((entry) => (
            <SegmentedControlItem
              key={entry}
              value={entry}
              label={PROFILE_COPY.locales[entry]}
            />
          ))}
        </SegmentedControl>
        <SaveStatus saveState={saveState} onRetry={onRetry} />
      </HStack>
      <HStack gap={4} align="start">
        <HomePreviewLink
          document={document}
          locale={locale}
          isDisabled={!isEverythingSaved || revision === null}
        />
        <PublishDraftButton
          document={document}
          revision={revision}
          isDisabled={!isEverythingSaved}
        />
      </HStack>
    </VStack>
  )
}
