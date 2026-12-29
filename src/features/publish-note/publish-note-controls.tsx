import { Button } from '@astryxdesign/core/Button'
import { Field } from '@astryxdesign/core/Field'
import { FieldStatus } from '@astryxdesign/core/FieldStatus'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { useMutation } from 'convex/react'
import { useId, useState } from 'react'

import { api } from '../../../convex/_generated/api'
import { toLongDate } from '../../entities/note/note-status'
import {
  isStoppedByChecks,
  PublishBlockedNotice,
  toBlocksBeside,
} from '../../entities/release/publish-blocked-notice'
import { useIsPublishing } from '../../entities/release/publish-in-flight'
import { PublishOutcomeBanner } from '../../entities/release/publish-outcome-banner'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { CMS_NOTE_MESSAGES } from '../../shared/i18n/cms-note-messages'
import type { Locale } from '../../shared/i18n/locale'
import { CmsBox } from '../../shared/ui/cms/cms-box'
import { CmsButtonNote } from '../../shared/ui/cms/cms-button-note'
import { CmsIcon } from '../../shared/ui/cms/cms-icon'
import { CmsNotice } from '../../shared/ui/cms/cms-notice'
import { CmsOfflineNote } from '../../shared/ui/cms/cms-offline-note'
import { useIsOnline } from '../../shared/ui/cms/use-is-online'
import { toScheduledAtFromDateTime } from './to-scheduled-at-from-date-time'
import type { NotePublishing } from './use-note-publishing'

const RELEASE_COPY = CMS_MESSAGES.release

/** An instant as the field writes it: `YYYY-MM-DDTHH:MM`, in local time. */
function toLocalDateTime(at: number): string {
  const offset = new Date(at).getTimezoneOffset() * 60_000
  return new Date(at - offset).toISOString().slice(0, 16)
}

/**
 * The date and time of the release. A native input, against UI-01: Astryx has
 * no single date-and-time field (`DateTimeInput` is two fields, where the
 * board draws one), and the browser's own control is a real picker (PLAN 22).
 */
function ScheduleInput({
  value,
  onChange,
  isRefused,
}: {
  value: string
  onChange: (value: string) => void
  isRefused: boolean
}) {
  const id = useId()
  const errorId = `${id}-error`
  return (
    <VStack gap={1} className="w-full">
      <Field label={CMS_NOTE_MESSAGES.editor.dateAndTime} inputID={id}>
        <input
          id={id}
          type="datetime-local"
          className="bg-surface border-border-strong aria-invalid:border-error h-10 pointer-coarse:h-11 w-full min-w-0 rounded-md border px-3 py-2"
          value={value}
          min={toLocalDateTime(Date.now())}
          aria-invalid={isRefused}
          {...(isRefused ? { 'aria-describedby': errorId } : {})}
          onChange={(event) => {
            onChange(event.target.value)
          }}
        />
      </Field>
      {isRefused && (
        <FieldStatus
          id={errorId}
          type="error"
          message={RELEASE_COPY.schedulePast}
        />
      )}
    </VStack>
  )
}

const TIME_FORMAT = new Intl.DateTimeFormat('it-IT', {
  hour: '2-digit',
  minute: '2-digit',
})

/**
 * When the scheduled release goes online, and the way to call it off: not
 * without the network.
 */
function ScheduledRelease({
  noteKey,
  scheduledAt,
  isOnline,
}: {
  noteKey: string
  scheduledAt: number
  isOnline: boolean
}) {
  const cancelSchedule = useMutation(api.notes.cancelSchedule)
  const [hasFailed, setHasFailed] = useState(false)
  return (
    <CmsBox>
      <VStack gap={3} className="w-full">
        <Heading level={3}>{RELEASE_COPY.scheduledTitle}</Heading>
        <Text type="body" color="secondary" as="p" className="leading-normal">
          {RELEASE_COPY.scheduledFor(
            toLongDate(scheduledAt),
            TIME_FORMAT.format(scheduledAt),
          )}
        </Text>
        {hasFailed && (
          <CmsNotice
            tone="err"
            isTopAligned
            lead={RELEASE_COPY.cancelScheduleFailed.lead}
          >
            {RELEASE_COPY.cancelScheduleFailed.text}
          </CmsNotice>
        )}
        <Button
          className="bg-surface aria-disabled:opacity-45! disabled:opacity-45!"
          label={RELEASE_COPY.cancelSchedule}
          isDisabled={!isOnline}
          clickAction={async () => {
            setHasFailed(false)
            try {
              await cancelSchedule({ key: noteKey })
            } catch {
              setHasFailed(true)
            }
          }}
        />
      </VStack>
    </CmsBox>
  )
}

/**
 * Publishes a note's draft at `revision` now, or schedules it at a date and
 * time (the content store's scheduled release). Busy while a
 * publish runs.
 */
export function PublishNoteControls({
  noteKey,
  publishing: { publishState, publishDraft, dateTime, setDateTime },
  revision,
  isDisabled,
  pausedIn,
  scheduledAt: pendingAt,
  findings,
}: {
  noteKey: string
  publishing: NotePublishing
  revision: number
  isDisabled: boolean
  /** Another language with a text paused for a choice: it keeps these off. */
  pausedIn: Locale | null
  /** When a scheduled release of the note goes online, if one waits. */
  scheduledAt: number | null
  /** What the checks find now: a stopped publish says the blocks still there. */
  findings: Parameters<typeof toBlocksBeside>[1]
}) {
  const scheduledAt = toScheduledAtFromDateTime(dateTime, Date.now())
  // Both buttons send the same revision: a second ask would answer with the
  // first one's release, not with what was asked.
  const isPublishing = useIsPublishing()
  const isOnline = useIsOnline()
  // Set by a press with no future time: it redraws, and the field says so.
  const [refusedAt, setRefusedAt] = useState<number | null>(null)
  const schedule = async () => {
    // Read again at the press: the time may have passed since it was typed.
    const now = Date.now()
    const asked = toScheduledAtFromDateTime(dateTime, now)
    if (asked.kind !== 'future') {
      setRefusedAt(now)
      return
    }
    await publishDraft(revision, asked.scheduledAt)
  }

  return (
    <>
      <PublishBlockedNotice blocks={toBlocksBeside(publishState, findings)} />
      <Button
        variant="primary"
        size="lg"
        label={RELEASE_COPY.publishNow}
        className="aria-disabled:opacity-45! disabled:opacity-45!"
        isDisabled={isDisabled || isPublishing || !isOnline}
        clickAction={async () => {
          await publishDraft(revision)
        }}
      >
        {/* The icon is a child: the `icon` slot is wider than the board's. */}
        <HStack gap={2} align="center">
          <CmsIcon name="publish" />
          {RELEASE_COPY.publishNow}
        </HStack>
      </Button>
      <CmsOfflineNote isOnline={isOnline} action="publish" />
      {isOnline && pausedIn !== null && (
        <CmsButtonNote>
          {RELEASE_COPY.pausedIn(CMS_MESSAGES.locale.names[pausedIn])}
        </CmsButtonNote>
      )}
      {!isStoppedByChecks(publishState) && (
        <PublishOutcomeBanner publishState={publishState} />
      )}
      {pendingAt !== null && (
        <ScheduledRelease
          noteKey={noteKey}
          scheduledAt={pendingAt}
          isOnline={isOnline}
        />
      )}
      {pendingAt === null && (
        <CmsBox>
          <VStack gap={3} className="w-full">
            <Heading level={3}>{RELEASE_COPY.scheduleAt}</Heading>
            <ScheduleInput
              value={dateTime}
              onChange={setDateTime}
              isRefused={
                scheduledAt.kind === 'past' ||
                (refusedAt !== null && scheduledAt.kind === 'none')
              }
            />
            <Button
              className="bg-surface aria-disabled:opacity-45! disabled:opacity-45!"
              label={RELEASE_COPY.scheduleAction}
              isDisabled={isDisabled || isPublishing || !isOnline}
              clickAction={schedule}
            />
          </VStack>
        </CmsBox>
      )}
    </>
  )
}
