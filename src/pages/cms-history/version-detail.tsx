import { Button } from '@astryxdesign/core/Button'
import { Heading } from '@astryxdesign/core/Heading'
import { VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { FunctionReturnType } from 'convex/server'
import { type ReactNode, useState } from 'react'

import type { api } from '../../../convex/_generated/api'
import { FieldChanges } from '../../entities/release/field-changes'
import { formatCmsDateTime } from '../../entities/release/format-cms-date-time'
import { CMS_PUBLISHING_MESSAGES } from '../../shared/i18n/cms-publishing-messages'
import type { Locale } from '../../shared/i18n/locale'
import { CMS_PATHNAME } from '../../shared/router/is-cms-pathname'
import { CmsNotice, CmsNoticeLink } from '../../shared/ui/cms/cms-notice'
import { CmsPanel } from '../../shared/ui/cms/cms-panel'
import { ConfirmDialog } from '../../shared/ui/confirm-dialog'

export type VersionDetailData = FunctionReturnType<
  typeof api.history.getVersionDetail
>

const COPY = CMS_PUBLISHING_MESSAGES.history.detail

/** What the last restore did: nothing yet, it worked, or it did not. */
export type RestoreNotice = 'none' | 'restored' | 'failed'

export interface VersionDetailProps {
  /** The document the panel is on. */
  itemKey: string
  title: string
  description: string
  onClose: () => void
  /** The document's versions, above the chosen one's detail. */
  versions: ReactNode
  /** When the chosen version was made; undefined: none is chosen. */
  createdAt: number | undefined
  /** Null while it is loading. */
  detail: VersionDetailData | 'failed' | null
  notice: RestoreNotice
  onRestore: () => Promise<void>
}

/**
 * The panel of one document: its versions and, for the chosen one, what
 * restoring it would change in the draft and what it changed against the one
 * before, with the restore behind a confirmation. Restoring writes the draft
 * only; the site is not touched until Pubblica.
 */
export function VersionDetail({
  itemKey,
  title,
  description,
  onClose,
  versions,
  createdAt,
  detail,
  notice,
  onRestore,
}: VersionDetailProps) {
  const [isConfirming, setIsConfirming] = useState(false)
  const found = detail !== 'failed' && detail?.kind === 'found' ? detail : null
  const isShown = createdAt !== undefined
  return (
    <>
      <CmsPanel
        isOpen
        itemKey={itemKey}
        title={title}
        description={description}
        onClose={onClose}
        isUnderDialog={isConfirming}
        footer={
          isShown &&
          found !== null && (
            <Button
              size="lg"
              variant="primary"
              className="flex-1"
              label={COPY.restore}
              onClick={() => {
                setIsConfirming(true)
              }}
            />
          )
        }
      >
        {/* As in Pubblica: the panel's column would shrink the notices. */}
        <VStack className="shrink-0 gap-4.5">
          {notice === 'restored' && (
            <CmsNotice
              tone="ok"
              action={
                <CmsNoticeLink href={`${CMS_PATHNAME}/pubblica`}>
                  {COPY.openPublish}
                </CmsNoticeLink>
              }
            >
              {COPY.restored}
            </CmsNotice>
          )}
          {notice === 'failed' && (
            <CmsNotice tone="err">{COPY.failed}</CmsNotice>
          )}
          {versions}
          {isShown && <Changes detail={detail} />}
        </VStack>
      </CmsPanel>
      {isConfirming && found !== null && createdAt !== undefined && (
        <ConfirmDialog
          title={COPY.restoreTitle}
          description={toRestoreDescription(
            title,
            createdAt,
            found.collection,
            found.droppedLocales,
          )}
          confirmLabel={COPY.confirm}
          cancelLabel={COPY.cancel}
          onConfirm={async () => {
            await onRestore()
            setIsConfirming(false)
          }}
          onClose={() => {
            setIsConfirming(false)
          }}
        />
      )}
    </>
  )
}

/** A version without Italian is the empty one from before the first publish. */
function toRestoreDescription(
  title: string,
  createdAt: number,
  collection: string,
  droppedLocales: readonly Locale[],
) {
  return droppedLocales.includes('it')
    ? COPY.restoreEmptyDescription(title, collection)
    : COPY.restoreDescription(
        title,
        formatCmsDateTime(createdAt),
        droppedLocales.map(
          (locale) => CMS_PUBLISHING_MESSAGES.localeNames[locale],
        ),
      )
}

function Changes({ detail }: { detail: VersionDetailProps['detail'] }) {
  if (detail === 'failed') {
    return (
      <CmsNotice tone="err">{CMS_PUBLISHING_MESSAGES.loadFailed}</CmsNotice>
    )
  }
  if (detail === null) {
    return (
      <Text type="body" role="status">
        {CMS_PUBLISHING_MESSAGES.loading}
      </Text>
    )
  }
  if (detail.kind === 'not-found') {
    return <CmsNotice tone="err">{COPY.notFound}</CmsNotice>
  }
  return (
    <>
      <Heading level={3}>{COPY.toDraft}</Heading>
      {detail.changesToDraft === null ? (
        <Text type="body" color="secondary">
          {COPY.noDraft}
        </Text>
      ) : (
        <FieldChanges changes={detail.changesToDraft} />
      )}
      {/* The boards stop at what a restore changes: this one stays below. */}
      <VStack className="gap-4.5" data-testid="from-previous">
        <Heading level={3}>{COPY.fromPrevious}</Heading>
        <FieldChanges changes={detail.changesFromPrevious} />
      </VStack>
    </>
  )
}
