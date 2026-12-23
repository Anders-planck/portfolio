import { Button } from '@astryxdesign/core/Button'
import { Center } from '@astryxdesign/core/Center'
import { HStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { CmsIcon, type CmsIconName } from '../../shared/ui/cms/cms-icon'
import type { SaveState } from './use-draft-autosave'

const SAVE_COPY = CMS_MESSAGES.save

const TIME_FORMAT = new Intl.DateTimeFormat('it-IT', {
  hour: '2-digit',
  minute: '2-digit',
})

const STATE_ICONS: Record<SaveState['kind'], CmsIconName> = {
  saved: 'check',
  unsaved: 'clock',
  saving: 'clock',
  failed: 'error',
}

/** The autosave indicator, "Salvato · hh:mm" (resolution 14), announced politely. */
export function SaveStatus({
  saveState,
  onRetry,
  isRow = false,
  isInline = false,
}: {
  saveState: SaveState
  onRetry: () => void
  /** On a line of its own: the retry goes to the end of it. */
  isRow?: boolean
  /** Inside a page header's line, in its small grey. */
  isInline?: boolean
}) {
  const icon = <CmsIcon name={toSaveIcon(saveState)} />
  return (
    <HStack
      as={isInline ? 'span' : 'div'}
      align="center"
      className={
        isRow
          ? 'flex-1 gap-4.5'
          : isInline
            ? 'inline-flex gap-1.25 align-top'
            : 'gap-2'
      }
    >
      {isInline ? <Center className="*:size-3.75">{icon}</Center> : icon}
      <Text
        type="body"
        {...(isInline && { size: 'sm', color: 'secondary' })}
        role="status"
        className={isRow ? 'flex-1' : ''}
      >
        {toSaveStatusText(saveState)}
      </Text>
      {saveState.kind === 'failed' && (
        <Button size="sm" label={SAVE_COPY.retry} onClick={onRetry} />
      )}
    </HStack>
  )
}

function toSaveIcon(saveState: SaveState) {
  const hasNeverSaved = saveState.kind === 'saved' && saveState.savedAt === null
  return hasNeverSaved ? 'info' : STATE_ICONS[saveState.kind]
}

function toSaveStatusText(saveState: SaveState) {
  switch (saveState.kind) {
    case 'saved':
      return saveState.savedAt === null
        ? SAVE_COPY.neverSaved
        : SAVE_COPY.saved(TIME_FORMAT.format(saveState.savedAt))
    case 'unsaved':
      return SAVE_COPY.unsaved
    case 'saving':
      return SAVE_COPY.saving
    case 'failed':
      return SAVE_COPY.failed
  }
}
