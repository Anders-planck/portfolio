import { Button } from '@astryxdesign/core/Button'
import { Center } from '@astryxdesign/core/Center'
import { HStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { formatCmsTime } from '../../shared/i18n/format-cms-time'
import { CmsIcon, type CmsIconName } from '../../shared/ui/cms/cms-icon'
import type { SaveState } from './use-draft-autosave'

const SAVE_COPY = CMS_MESSAGES.save

const STATE_ICONS: Record<SaveState['kind'], CmsIconName> = {
  saved: 'check',
  unsaved: 'clock',
  saving: 'clock',
  failed: 'error',
  invalid: 'error',
  paused: 'warning',
  offline: 'offline',
}

/**
 * Where the indicator sits: its gap, its icon's frame, its type. `row`, on
 * a line of its own, the retry at the end of it; `inline`, inside a page
 * header's line, in its small grey; `caption`, beside a page's title, in a
 * caption's 12px grey (Regole).
 */
const LOOKS = {
  row: { gap: 'flex-1 gap-4.5', icon: null, text: {} },
  inline: {
    gap: 'gap-1.25',
    icon: '*:size-3.75',
    text: { size: 'sm', color: 'secondary' },
  },
  caption: {
    gap: 'gap-1.5',
    icon: 'text-(--color-text-secondary)',
    text: { size: 'xsm', color: 'secondary' },
  },
  plain: { gap: 'gap-2', icon: null, text: {} },
} as const

/** States the boards draw with their icon whole, 16px, even inline. */
const WHOLE_ICON_STATES: ReadonlySet<SaveState['kind']> = new Set([
  'paused',
  'offline',
])

/** The autosave indicator, "Salvato · hh:mm" (resolution 14), announced politely. */
export function SaveStatus({
  saveState,
  onRetry,
  look: lookName = 'plain',
  after = '',
}: {
  saveState: SaveState
  onRetry: () => void
  look?: keyof typeof LOOKS
  /**
   * What the line goes on with (a header's count), in the same text: a narrow
   * column wraps the two as one sentence, not as two columns.
   */
  after?: string
}) {
  const icon = <CmsIcon name={toSaveIcon(saveState)} />
  const look = LOOKS[lookName]
  return (
    <HStack align="center" className={look.gap}>
      {look.icon === null || WHOLE_ICON_STATES.has(saveState.kind) ? (
        icon
      ) : (
        <Center className={look.icon}>{icon}</Center>
      )}
      <Text
        type="body"
        {...look.text}
        role="status"
        className={lookName === 'row' ? 'flex-1' : ''}
      >
        {toSaveStatusText(saveState) + after}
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
        : SAVE_COPY.saved(formatCmsTime(saveState.savedAt))
    case 'unsaved':
      return SAVE_COPY.unsaved
    case 'saving':
      return SAVE_COPY.saving
    case 'failed':
      return SAVE_COPY.failed
    case 'invalid':
      return SAVE_COPY.invalid
    case 'paused':
      return SAVE_COPY.paused(saveState.noun)
    case 'offline':
      return SAVE_COPY.offline
  }
}
