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
import { CmsOfflineNote } from '../../shared/ui/cms/cms-offline-note'
import { useIsOnline } from '../../shared/ui/cms/use-is-online'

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
  /** When "Programma" was last pressed without a future time. */
  const [refusedAt, setRefusedAt] = useState<number | null>(null)
  /** The button whose request is running; both wait for it. */
  const [sending, setSending] = useState<'now' | 'schedule' | null>(null)
  const scheduledAt = toScheduledAtFromDateTime(dateTime, Date.now())
  const isEmpty = selectedCount === 0
  const isOnline = useIsOnline()
  const needsFutureTime =
    scheduledAt.kind === 'past' ||
    (refusedAt !== null && scheduledAt.kind === 'none')

  const send = async (button: 'now' | 'schedule', options: ReleaseOptions) => {
    setSending(button)
    try {
      await onPublish(options)
    } finally {
      setSending(null)
    }
  }
  const schedule = () => {
    // Read again at the press: the time may have passed since it was typed.
    const now = Date.now()
    const asked = toScheduledAtFromDateTime(dateTime, now)
    if (asked.kind !== 'future') {
      setRefusedAt(now)
      return
    }
    void send('schedule', { note, scheduledAt: asked.scheduledAt })
  }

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
          className="grow basis-50 aria-disabled:opacity-45! disabled:opacity-45!"
          isDisabled={isEmpty || sending !== null || !isOnline}
          isLoading={sending === 'now'}
          onClick={() => {
            void send('now', { note })
          }}
        >
          {/* The icon is a child: the `icon` slot is wider than the board's. */}
          <HStack gap={2} align="center">
            <CmsIcon name="publish" />
            {COPY.publishNow}
          </HStack>
        </Button>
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
            className="bg-surface aria-disabled:opacity-45! disabled:opacity-45!"
            isDisabled={isEmpty || sending !== null || !isOnline}
            isLoading={sending === 'schedule'}
            onClick={schedule}
          />
        </HStack>
      </HStack>
      <CmsOfflineNote isOnline={isOnline} action="publish" />
    </VStack>
  )
}
