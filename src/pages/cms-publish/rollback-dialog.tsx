import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { FunctionReturnType } from 'convex/server'

import type { api } from '../../../convex/_generated/api'
import { formatCmsDateTime } from '../../entities/release/format-cms-date-time'
import { toKindAndTitle } from '../../entities/release/to-document-label'
import { CMS_PUBLISHING_MESSAGES } from '../../shared/i18n/cms-publishing-messages'
import { CmsList } from '../../shared/ui/cms/cms-list'
import {
  ConfirmDialog,
  type DialogProblem,
} from '../../shared/ui/confirm-dialog'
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
): DialogProblem | null {
  if (hasFailed) return { text: COPY.failed }
  if (previewState.kind === 'failed') return { text: COPY.loadFailed }
  if (
    previewState.kind === 'ready' &&
    previewState.preview.kind === 'not-rollbackable'
  ) {
    return { text: COPY.notRollbackable }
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
        <Text type="label" size="sm" weight="semibold">
          {COPY.effectsTitle}
        </Text>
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
          <CmsList label={COPY.effectsTitle}>
            {effects.map((effect) => (
              <HStack
                as="li"
                key={`${effect.collection}/${effect.key}`}
                align="center"
                justify="between"
                className="bg-surface gap-3.5 min-h-11 px-3.5 py-2.25"
              >
                <Text type="body" weight="semibold" className="min-w-0">
                  {toKindAndTitle(effect.collection, effect.title)}
                </Text>
                <Text
                  type="body"
                  size="xsm"
                  color="secondary"
                  className="shrink-0 text-end whitespace-nowrap"
                >
                  {COPY.effects[effect.effect]}
                </Text>
              </HStack>
            ))}
          </CmsList>
        )}
      </VStack>
    </ConfirmDialog>
  )
}
