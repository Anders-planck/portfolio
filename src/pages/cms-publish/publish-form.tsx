import { Button } from '@astryxdesign/core/Button'
import {
  DateTimeInput,
  type ISODateTimeString,
} from '@astryxdesign/core/DateTimeInput'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { TextArea } from '@astryxdesign/core/TextArea'
import { useState } from 'react'

import type { ReleaseOptions } from '../../entities/release/use-publish-selection'
import { toScheduledAtFromDateTime } from '../../features/publish-note/to-scheduled-at-from-date-time'
import { CMS_PUBLISHING_MESSAGES } from '../../shared/i18n/cms-publishing-messages'

const COPY = CMS_PUBLISHING_MESSAGES.publish.release

export interface PublishFormProps {
  /** How many documents the release would carry. */
  selectedCount: number
  onPublish: (options: ReleaseOptions) => Promise<void>
}

/**
 * The release itself: an optional note for the owner's future self, then
 * "Pubblica ora" or a picked future time. Nothing is sent while no document
 * is chosen.
 */
export function PublishForm({ selectedCount, onPublish }: PublishFormProps) {
  const [note, setNote] = useState('')
  const [dateTime, setDateTime] = useState<ISODateTimeString | undefined>(
    undefined,
  )
  const scheduledAt = toScheduledAtFromDateTime(dateTime, Date.now())
  const isEmpty = selectedCount === 0

  return (
    <VStack gap={3}>
      <Heading level={2}>{COPY.title}</Heading>
      <TextArea
        label={COPY.note}
        description={COPY.noteDescription}
        value={note}
        onChange={setNote}
      />
      {isEmpty && (
        <Text type="supporting" color="secondary" role="status">
          {COPY.nothingSelected}
        </Text>
      )}
      <HStack gap={2} align="end" wrap="wrap">
        <Button
          variant="primary"
          label={COPY.publishNow}
          isDisabled={isEmpty}
          clickAction={() => onPublish({ note })}
        />
        <DateTimeInput
          label={COPY.scheduleAt}
          weekStartsOn="mon"
          value={dateTime}
          onChange={setDateTime}
          {...(scheduledAt.kind === 'past'
            ? {
                status: {
                  type: 'error',
                  message: COPY.past,
                },
              }
            : {})}
        />
        <Button
          label={COPY.schedule}
          isDisabled={isEmpty || scheduledAt.kind !== 'future'}
          clickAction={() =>
            scheduledAt.kind === 'future'
              ? onPublish({ note, scheduledAt: scheduledAt.scheduledAt })
              : Promise.resolve()
          }
        />
      </HStack>
    </VStack>
  )
}
