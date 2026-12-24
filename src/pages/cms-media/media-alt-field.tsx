import { Button } from '@astryxdesign/core/Button'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { TextArea } from '@astryxdesign/core/TextArea'
import { Token } from '@astryxdesign/core/Token'
import { useEffect, useEffectEvent } from 'react'

import type { MediaEntry } from '../../entities/media/media-library-query-options'
import { CMS_MEDIA_MESSAGES } from '../../shared/i18n/cms-media-messages'
import type { Locale } from '../../shared/i18n/locale'
import type { AltDrafts, AltSlot, SaveState } from './use-alt-drafts'

const COPY = CMS_MEDIA_MESSAGES.panel

/** The field's status line for each save state (none before the first save). */
const SAVE_STATUS_PROPS = {
  unchanged: {},
  saved: { status: { type: 'success', message: COPY.saved } },
  'refused-empty': { status: { type: 'error', message: COPY.emptyRefused } },
  'refused-reserved-term': {
    status: { type: 'error', message: COPY.reservedTermRefused },
  },
  'refused-too-long': {
    status: { type: 'error', message: COPY.tooLongRefused },
  },
  failed: { status: { type: 'error', message: COPY.saveFailed } },
} as const satisfies Record<SaveState, object>

/** Where this language stands, as the sign beside the field's name. */
function toFieldState(
  locale: Locale,
  saved: MediaEntry['alts'][number] | undefined,
) {
  if (saved === undefined) {
    // Italian is every document's own language: without it nothing publishes.
    return {
      color: locale === 'it' ? 'red' : 'default',
      label: COPY.fieldMissing,
    } as const
  }
  return saved.reviewState === 'to-review'
    ? ({ color: 'yellow', label: COPY.fieldToReview } as const)
    : ({ color: 'green', label: COPY.fieldComplete } as const)
}

export interface MediaAltFieldProps {
  entry: MediaEntry
  locale: Locale
  maxAltLength: number
  drafts: AltDrafts
}

/**
 * The alt text of one image in one language. It saves when the field loses
 * focus and when it goes away (resolution 14: no save button), and says
 * whether it did.
 */
export function MediaAltField({
  entry,
  locale,
  maxAltLength,
  drafts,
}: MediaAltFieldProps) {
  const saved = entry.alts.find((record) => record.locale === locale)
  const slot: AltSlot = {
    mediaId: entry.mediaId,
    locale,
    savedAlt: saved?.alt ?? '',
  }
  const { text, saveState } = drafts.read(slot)
  const localeName = CMS_MEDIA_MESSAGES.locales[locale]
  const label = COPY.fieldLabel(localeName)
  // Closing with Escape or opening another image leaves no blur behind.
  const commitOnLeave = useEffectEvent(() => {
    drafts.commit(slot)
  })
  useEffect(
    () => () => {
      commitOnLeave()
    },
    [],
  )

  return (
    <VStack className="gap-1.5">
      <HStack align="center" justify="between" gap={2}>
        <Text type="body" size="sm" weight="semibold" aria-hidden>
          {label}
        </Text>
        <Token size="sm" {...toFieldState(locale, saved)} />
      </HStack>
      <TextArea
        label={label}
        isLabelHidden
        rows={2}
        value={text}
        maxLength={maxAltLength}
        // The count at the size of the boards’ small text, in a strip of its own
        // under the text.
        containerClassName="[&_.astryx-text-area]:pb-5 [&_.astryx-text-area-counter]:text-xs"
        onChange={(value) => {
          drafts.edit(slot, value)
        }}
        onBlur={() => {
          drafts.commit(slot)
        }}
        {...SAVE_STATUS_PROPS[saveState]}
      />
      {saved?.reviewState === 'to-review' && (
        <HStack className="pt-0.5">
          <Button
            size="sm"
            label={COPY.markReviewed}
            aria-label={COPY.markReviewedFor(localeName)}
            clickAction={() => drafts.markReviewed(slot)}
          />
        </HStack>
      )}
    </VStack>
  )
}
