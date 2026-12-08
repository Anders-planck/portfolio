import {
  SegmentedControl,
  SegmentedControlItem,
} from '@astryxdesign/core/SegmentedControl'
import { HStack, VStack } from '@astryxdesign/core/Stack'

import { SaveStatus } from '../../entities/draft/save-status'
import type { SaveState } from '../../entities/draft/use-draft-autosave'
import { HomePreviewLink } from '../../features/home-preview/home-preview-link'
import { PublishDraftButton } from '../../features/publish-draft/publish-draft-button'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { isLocale, type Locale, LOCALES } from '../../shared/i18n/locale'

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
  isInHeader = false,
}: {
  document: {
    collection:
      'profile' | 'page' | 'scene' | 'milestone' | 'appearance' | 'siteSettings'
    key: string
  }
  locale: Locale
  revision: number | null
  saveState: SaveState
  /** Without it the document has no copy to switch: no locale control. */
  onLocaleChange?: (locale: Locale) => void
  onRetry: () => void
  /** One row for a screen's header (locale control, save state, publish). */
  isInHeader?: boolean
}) {
  const isEverythingSaved = saveState.kind === 'saved'
  const previewDocument = toPreviewableDocument(document)
  const localeControl =
    onLocaleChange === undefined ? null : (
      <SegmentedControl
        label={CMS_MESSAGES.locale.label}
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
            label={CMS_MESSAGES.locale.names[entry]}
          />
        ))}
      </SegmentedControl>
    )
  if (isInHeader) {
    return (
      <HStack gap={3} align="center">
        {localeControl}
        <SaveStatus saveState={saveState} onRetry={onRetry} />
        <PublishDraftButton
          document={document}
          revision={revision}
          isDisabled={!isEverythingSaved}
        />
      </HStack>
    )
  }
  return (
    <VStack gap={4}>
      <HStack gap={4} align="center" justify="between">
        {localeControl}
        <SaveStatus saveState={saveState} onRetry={onRetry} />
      </HStack>
      <HStack gap={4} align="start">
        {previewDocument === undefined ? null : (
          <HomePreviewLink
            document={previewDocument}
            locale={locale}
            isDisabled={!isEverythingSaved || revision === null}
          />
        )}
        <PublishDraftButton
          document={document}
          revision={revision}
          isDisabled={!isEverythingSaved}
        />
      </HStack>
    </VStack>
  )
}

/** The documents that show on Home are previewed; the look and wiring are not. */
function toPreviewableDocument(document: { collection: string; key: string }) {
  switch (document.collection) {
    case 'profile':
    case 'page':
    case 'scene':
    case 'milestone':
      return { collection: document.collection, key: document.key }
    default:
      return undefined
  }
}
