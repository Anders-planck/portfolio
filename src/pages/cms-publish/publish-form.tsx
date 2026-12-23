import { Button } from '@astryxdesign/core/Button'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { TextArea } from '@astryxdesign/core/TextArea'
import { useState } from 'react'

import type { ReleaseOptions } from '../../entities/release/use-publish-selection'
import {
  ScheduleField,
  toLocalDateTime,
} from '../../features/publish-draft/schedule-field'
import { toScheduledAtFromDateTime } from '../../features/publish-note/to-scheduled-at-from-date-time'
import { CMS_PUBLISHING_MESSAGES } from '../../shared/i18n/cms-publishing-messages'
import { CmsIcon } from '../../shared/ui/cms/cms-icon'

const COPY = CMS_PUBLISHING_MESSAGES.publish.release

export interface PublishFormProps {
  /** How many documents the release would carry. */
  selectedCount: number
  onPublish: (options: ReleaseOptions) => Promise<void>
}

/**
 * The release itself: an optional note for the owner's future self, then
 * "Pubblica ora" or a picked future time. Nothing is sent while no document
 * is chosen, and "Programma" without a future time says what it needs.
 */
export function PublishForm({ selectedCount, onPublish }: PublishFormProps) {
  const [note, setNote] = useState('')
  const [dateTime, setDateTime] = useState('')
  const [hasAskedWithoutTime, setHasAskedWithoutTime] = useState(false)
  const scheduledAt = toScheduledAtFromDateTime(dateTime, Date.now())
  const isEmpty = selectedCount === 0
  const needsFutureTime =
    scheduledAt.kind === 'past' ||
    (hasAskedWithoutTime && scheduledAt.kind === 'none')

  return (
    <VStack gap={3} className="bg-muted rounded-lg p-4">
      <TextArea
        label={COPY.note}
        placeholder={COPY.notePlaceholder}
        rows={2}
        value={note}
        onChange={setNote}
      />
      {isEmpty && (
        <Text type="supporting" color="secondary" role="status">
          {COPY.nothingSelected}
        </Text>
      )}
      <HStack gap={2} align="start" wrap="wrap">
        <Button
          size="lg"
          variant="primary"
          label={COPY.publishNow}
          icon={<CmsIcon name="publish" />}
          // Astryx gives an icon a 20px slot; the board draws it at its 16px.
          className="grow basis-50 [&_span:has(>svg)]:w-4"
          isDisabled={isEmpty}
          clickAction={() => onPublish({ note })}
        />
        <HStack gap={2} align="start" className="min-w-0 grow basis-65">
          <ScheduleField
            label={COPY.scheduleAt}
            value={dateTime}
            onChange={setDateTime}
            min={toLocalDateTime(Date.now())}
            errorMessage={needsFutureTime ? COPY.past : undefined}
          />
          <Button
            size="lg"
            label={COPY.schedule}
            className="bg-surface"
            isDisabled={isEmpty}
            clickAction={() => {
              if (scheduledAt.kind !== 'future') {
                setHasAskedWithoutTime(true)
                return Promise.resolve()
              }
              return onPublish({ note, scheduledAt: scheduledAt.scheduledAt })
            }}
          />
        </HStack>
      </HStack>
    </VStack>
  )
}
