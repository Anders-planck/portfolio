import { Banner } from '@astryxdesign/core/Banner'
import { Text } from '@astryxdesign/core/Text'
import { useQuery } from '@tanstack/react-query'
import { useMutation } from 'convex/react'
import { useRef, useState } from 'react'

import { api } from '../../../convex/_generated/api'
import { usePublishSelection } from '../../entities/release/use-publish-selection'
import { convexQueryOptions } from '../../shared/convex/convex-query-options'
import { CMS_PUBLISHING_MESSAGES } from '../../shared/i18n/cms-publishing-messages'
import { PublishPage } from './publish-page'
import type { ReleaseEntry } from './release-list'
import { RollbackDialog, type RollbackPreviewState } from './rollback-dialog'

const PENDING_QUERY_OPTIONS = convexQueryOptions(
  api.publishing.getPendingChanges,
  {},
)
const RELEASES_QUERY_OPTIONS = convexQueryOptions(
  api.publishing.listReleases,
  {},
)
const VIOLATIONS_QUERY_OPTIONS = convexQueryOptions(
  api.rules.listLiveViolations,
  {},
)

/**
 * `/cms/pubblica` on the owner's Convex functions: reads what is pending,
 * the releases and the live violations, and sends publishes and rollbacks.
 * A publish or rollback whose answer was lost is sent again with the same
 * request id, so it can never happen twice (DATA-06).
 */
export function CmsPublishPage() {
  const pending = useQuery(PENDING_QUERY_OPTIONS)
  const releases = useQuery(RELEASES_QUERY_OPTIONS)
  const violations = useQuery(VIOLATIONS_QUERY_OPTIONS)
  const { publishState, publishSelection } = usePublishSelection()
  const [rollbackTarget, setRollbackTarget] = useState<ReleaseEntry | null>(
    null,
  )
  const [hasRolledBack, setHasRolledBack] = useState(false)

  if (pending.isError || releases.isError || violations.isError) {
    return <Banner status="error" title={CMS_PUBLISHING_MESSAGES.loadFailed} />
  }
  if (pending.isPending || releases.isPending || violations.isPending) {
    return (
      <Text type="body" role="status">
        {CMS_PUBLISHING_MESSAGES.loading}
      </Text>
    )
  }
  return (
    <>
      <PublishPage
        documents={pending.data.documents}
        findings={pending.data.findings}
        releases={releases.data}
        violations={violations.data}
        publishState={publishState}
        hasRolledBack={hasRolledBack}
        onPublish={publishSelection}
        onRollback={(release) => {
          setHasRolledBack(false)
          setRollbackTarget(release)
        }}
      />
      {rollbackTarget !== null && (
        <RollbackDialogContainer
          release={rollbackTarget}
          onDone={() => {
            setHasRolledBack(true)
            setRollbackTarget(null)
          }}
          onClose={() => {
            setRollbackTarget(null)
          }}
        />
      )}
    </>
  )
}

/** Reads what going back would do, and goes back once confirmed. */
function RollbackDialogContainer({
  release,
  onDone,
  onClose,
}: {
  release: ReleaseEntry
  onDone: () => void
  onClose: () => void
}) {
  const preview = useQuery(
    convexQueryOptions(api.publishing.getRollbackPreview, {
      releaseId: release.releaseId,
    }),
  )
  const rollback = useMutation(api.content.rollback)
  // One request id per dialog: a retry after a lost answer reuses it.
  const requestId = useRef(crypto.randomUUID())
  const [hasFailed, setHasFailed] = useState(false)
  const previewState: RollbackPreviewState = preview.isError
    ? { kind: 'failed' }
    : preview.isPending
      ? { kind: 'loading' }
      : { kind: 'ready', preview: preview.data }

  return (
    <RollbackDialog
      release={release}
      previewState={previewState}
      hasFailed={hasFailed}
      onClose={onClose}
      onConfirm={async () => {
        setHasFailed(false)
        try {
          await rollback({
            releaseId: release.releaseId,
            requestId: requestId.current,
          })
          onDone()
        } catch {
          setHasFailed(true)
        }
      }}
    />
  )
}
