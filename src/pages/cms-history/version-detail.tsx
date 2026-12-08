import { Banner } from '@astryxdesign/core/Banner'
import { Button } from '@astryxdesign/core/Button'
import { Heading } from '@astryxdesign/core/Heading'
import { Link } from '@astryxdesign/core/Link'
import { VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { FunctionReturnType } from 'convex/server'
import { useState } from 'react'

import type { api } from '../../../convex/_generated/api'
import { FieldChanges } from '../../entities/release/field-changes'
import { formatCmsDateTime } from '../../entities/release/format-cms-date-time'
import { CMS_PUBLISHING_MESSAGES } from '../../shared/i18n/cms-publishing-messages'
import { CMS_PATHNAME } from '../../shared/router/is-cms-pathname'
import { ConfirmDialog } from '../../shared/ui/confirm-dialog'

export type VersionDetailData = FunctionReturnType<
  typeof api.history.getVersionDetail
>

const COPY = CMS_PUBLISHING_MESSAGES.history.detail

/** What the last restore did: nothing yet, it worked, or it did not. */
export type RestoreNotice = 'none' | 'restored' | 'failed'

export interface VersionDetailProps {
  /** When the version was made. */
  createdAt: number
  /** Null while it is loading. */
  detail: VersionDetailData | null
  notice: RestoreNotice
  onRestore: () => Promise<void>
}

/**
 * One version of a document: what it changed against the one before it, and
 * what restoring it would change in the draft, with the restore behind a
 * confirmation. Restoring writes the draft only; the site is not touched
 * until Pubblica.
 */
export function VersionDetail({
  createdAt,
  detail,
  notice,
  onRestore,
}: VersionDetailProps) {
  const [isConfirming, setIsConfirming] = useState(false)
  if (detail === null) {
    return (
      <Text type="body" role="status">
        {CMS_PUBLISHING_MESSAGES.loading}
      </Text>
    )
  }
  if (detail.kind === 'not-found') {
    return <Banner status="error" title={COPY.notFound} />
  }
  return (
    <VStack gap={4}>
      <Heading level={2}>{COPY.title(formatCmsDateTime(createdAt))}</Heading>
      {notice === 'restored' && (
        <VStack gap={1}>
          <Banner status="success" title={COPY.restored} />
          <Link href={`${CMS_PATHNAME}/pubblica`}>{COPY.openPublish}</Link>
        </VStack>
      )}
      {notice === 'failed' && <Banner status="error" title={COPY.failed} />}
      <VStack gap={2}>
        <Heading level={3}>{COPY.fromPrevious}</Heading>
        <FieldChanges changes={detail.changesFromPrevious} />
      </VStack>
      <VStack gap={2}>
        <Heading level={3}>{COPY.toDraft}</Heading>
        {detail.changesToDraft === null ? (
          <Text color="secondary">{COPY.noDraft}</Text>
        ) : (
          <FieldChanges changes={detail.changesToDraft} />
        )}
      </VStack>
      <Button
        label={COPY.restore}
        onClick={() => {
          setIsConfirming(true)
        }}
      />
      {isConfirming && (
        <ConfirmDialog
          title={COPY.restoreTitle}
          description={
            detail.droppedLocales.length === 0
              ? COPY.restoreDescription
              : `${COPY.restoreDescription} ${COPY.droppedLocales(detail.droppedLocales.map((locale) => locale.toUpperCase()))}`
          }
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
    </VStack>
  )
}
