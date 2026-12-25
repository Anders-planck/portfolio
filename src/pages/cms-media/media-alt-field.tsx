import { Button } from '@astryxdesign/core/Button'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { TextArea } from '@astryxdesign/core/TextArea'
import { Token } from '@astryxdesign/core/Token'
import { useEffect, useEffectEvent } from 'react'

import type { MediaEntry } from '../../entities/media/media-library-query-options'
import { CMS_MEDIA_MESSAGES } from '../../shared/i18n/cms-media-messages'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import type { Locale } from '../../shared/i18n/locale'
import { FieldHint } from '../../shared/ui/field-hint'
import {
  type AltDrafts,
  isAltOverLimit,
  type SaveState,
  toAltSlot,
} from './use-alt-drafts'

const COPY = CMS_MEDIA_MESSAGES.panel

/** The field's status line for each save state (none before the first save). */
const SAVE_STATUS_PROPS = {
  unchanged: {},
  saved: { status: { type: 'success', message: COPY.saved } },
  'refused-empty': { status: { type: 'error', message: COPY.emptyRefused } },
  'refused-reserved-term': {
    status: { type: 'error', message: COPY.reservedTermRefused },
  },
  // The count under the field says it (`FieldHint`).
  'refused-too-long': {},
  failed: { status: { type: 'error', message: COPY.saveFailed } },
} as const satisfies Record<SaveState, object>

/** The count under the field, empty too; over the limit, what to cut. */
function toCount(length: number, maxLength: number) {
  return length > maxLength
    ? CMS_MESSAGES.field.overLimit(length, maxLength)
    : COPY.count(length, maxLength)
}

/** Where this language stands, as the sign beside the field's name. */
function toFieldState(
  locale: Locale,
  saved: MediaEntry['alts'][number] | undefined,
  isOverLimit: boolean,
) {
  if (isOverLimit) {
    return { color: 'red', label: COPY.tooLongField } as const
  }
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
  const slot = toAltSlot(entry, locale)
  const { text, saveState } = drafts.read(slot)
  const isOverLimit = isAltOverLimit(text, maxAltLength)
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
        <Token size="sm" {...toFieldState(locale, saved, isOverLimit)} />
      </HStack>
      <FieldHint
        hint={toCount(text.length, maxAltLength)}
        isError={isOverLimit}
      >
        {(hintId) => (
          <TextArea
            label={label}
            isLabelHidden
            rows={2}
            value={text}
            aria-describedby={hintId}
            // Over the limit the field is as tall as its text (TextArea has
            // no prop for it), and the room Astryx keeps for the status icon,
            // which the cms theme hides on an error, goes back to the text.
            // Its red is the theme's error look.
            {...(isOverLimit && {
              containerClassName:
                '[&_textarea]:[field-sizing:content] [&_textarea]:pe-3!',
            })}
            onChange={(value) => {
              drafts.edit(slot, value)
            }}
            onBlur={() => {
              drafts.commit(slot)
            }}
            // An error with no message: invalid, and said so to a screen reader.
            {...(isOverLimit
              ? { status: { type: 'error' } }
              : SAVE_STATUS_PROPS[saveState])}
          />
        )}
      </FieldHint>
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
