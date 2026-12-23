import { Button } from '@astryxdesign/core/Button'
import { DateTimeInput } from '@astryxdesign/core/DateTimeInput'
import { Heading } from '@astryxdesign/core/Heading'
import { VStack } from '@astryxdesign/core/Stack'

import { PublishOutcomeBanner } from '../../entities/release/publish-outcome-banner'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { CMS_NOTE_MESSAGES } from '../../shared/i18n/cms-note-messages'
import { CmsBox } from '../../shared/ui/cms/cms-box'
import { CmsIcon } from '../../shared/ui/cms/cms-icon'
import { toScheduledAtFromDateTime } from './to-scheduled-at-from-date-time'
import type { NotePublishing } from './use-note-publishing'

const RELEASE_COPY = CMS_MESSAGES.release

/**
 * Publishes a note's draft at `revision` now, or schedules it with a date
 * and time picker (the content store's scheduled release). Busy while a
 * publish runs.
 */
export function PublishNoteControls({
  publishing: { publishState, publishDraft, dateTime, setDateTime },
  revision,
  isDisabled,
}: {
  publishing: NotePublishing
  revision: number
  isDisabled: boolean
}) {
  const scheduledAt = toScheduledAtFromDateTime(dateTime, Date.now())

  return (
    <>
      <Button
        variant="primary"
        size="lg"
        icon={<CmsIcon name="publish" />}
        label={RELEASE_COPY.publishNow}
        isDisabled={isDisabled}
        clickAction={() => publishDraft(revision)}
      />
      <PublishOutcomeBanner publishState={publishState} />
      <CmsBox>
        <VStack gap={3} className="w-full">
          <Heading level={3}>{RELEASE_COPY.scheduleAt}</Heading>
          <DateTimeInput
            label={CMS_NOTE_MESSAGES.editor.dateAndTime}
            value={dateTime}
            onChange={setDateTime}
            {...(scheduledAt.kind === 'past'
              ? {
                  status: { type: 'error', message: RELEASE_COPY.schedulePast },
                }
              : {})}
          />
          <Button
            className="bg-surface"
            label={RELEASE_COPY.scheduleAction}
            isDisabled={isDisabled || scheduledAt.kind !== 'future'}
            clickAction={() =>
              scheduledAt.kind === 'future'
                ? publishDraft(revision, scheduledAt.scheduledAt)
                : Promise.resolve()
            }
          />
        </VStack>
      </CmsBox>
    </>
  )
}
