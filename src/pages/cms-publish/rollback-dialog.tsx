import { Heading } from '@astryxdesign/core/Heading'
import { List, ListItem } from '@astryxdesign/core/List'
import { VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { FunctionReturnType } from 'convex/server'

import type { api } from '../../../convex/_generated/api'
import { formatCmsDateTime } from '../../entities/release/format-cms-date-time'
import { CMS_PUBLISHING_MESSAGES } from '../../shared/i18n/cms-publishing-messages'
import { ConfirmDialog } from '../../shared/ui/confirm-dialog'
import type { ReleaseEntry } from './release-list'

export type RollbackPreview = FunctionReturnType<
  typeof api.publishing.getRollbackPreview
>

/** What the dialog knows of the rollback's effects: loading, lost, or read. */
export type RollbackPreviewState =
  | { kind: 'loading' }
  | { kind: 'failed' }
  | { kind: 'ready'; preview: RollbackPreview }

const COPY = CMS_PUBLISHING_MESSAGES.publish.rollback

export interface RollbackDialogProps {
  release: ReleaseEntry
  previewState: RollbackPreviewState
  /** Whether the last attempt to go back failed. */
  hasFailed: boolean
  onConfirm: () => Promise<void>
  onClose: () => void
}

/** What the dialog reports above the buttons, if anything. */
function toDialogError(
  previewState: RollbackPreviewState,
  hasFailed: boolean,
): string | null {
  if (hasFailed) return COPY.failed
  if (previewState.kind === 'failed') return COPY.loadFailed
  if (
    previewState.kind === 'ready' &&
    previewState.preview.kind === 'not-rollbackable'
  ) {
    return COPY.notRollbackable
  }
  return null
}

/**
 * Going back to an earlier release: says first what each document does
 * online (back to its old version, back online, offline) and that the rules
 * do not run again (ADR 0003), then goes back on confirmation.
 */
export function RollbackDialog({
  release,
  previewState,
  hasFailed,
  onConfirm,
  onClose,
}: RollbackDialogProps) {
  const isNotRollbackable =
    previewState.kind === 'ready' &&
    previewState.preview.kind === 'not-rollbackable'
  const effects =
    previewState.kind === 'ready' && previewState.preview.kind === 'effects'
      ? previewState.preview.effects
      : []
  return (
    <ConfirmDialog
      title={COPY.title}
      description={COPY.description(formatCmsDateTime(release.at))}
      confirmLabel={COPY.confirm}
      cancelLabel={COPY.cancel}
      error={toDialogError(previewState, hasFailed)}
      isConfirmDisabled={previewState.kind !== 'ready' || isNotRollbackable}
      onConfirm={onConfirm}
      onClose={onClose}
    >
      <VStack gap={2}>
        <Heading level={3}>{COPY.effectsTitle}</Heading>
        {previewState.kind === 'loading' && (
          <Text role="status" color="secondary">
            {CMS_PUBLISHING_MESSAGES.loading}
          </Text>
        )}
        {previewState.kind === 'ready' &&
          !isNotRollbackable &&
          effects.length === 0 && (
            <Text color="secondary">{COPY.noEffects}</Text>
          )}
        {effects.length > 0 && (
          <List density="compact">
            {effects.map((effect) => (
              <ListItem
                key={`${effect.collection}/${effect.key}`}
                label={`${CMS_PUBLISHING_MESSAGES.collections[effect.collection]} · ${effect.title}`}
                description={COPY.effects[effect.effect]}
              />
            ))}
          </List>
        )}
      </VStack>
    </ConfirmDialog>
  )
}
