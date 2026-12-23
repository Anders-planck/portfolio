import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useMutation } from 'convex/react'
import { useState } from 'react'

import { api } from '../../../convex/_generated/api'
import type { Id } from '../../../convex/_generated/dataModel'
import { convexQueryOptions } from '../../shared/convex/convex-query-options'
import { CMS_PUBLISHING_MESSAGES } from '../../shared/i18n/cms-publishing-messages'
import { CmsNotice } from '../../shared/ui/cms/cms-notice'
import { CmsLoading } from '../../shared/ui/cms/cms-states'
import {
  HistoryPage,
  toDocumentSummary,
  type VersionedDocument,
} from './history-page'
import { type RestoreNotice, VersionDetail } from './version-detail'
import { VersionsList } from './versions-list'

const DOCUMENTS_QUERY_OPTIONS = convexQueryOptions(
  api.history.listDocuments,
  {},
)

/** How many versions one "load more" adds. */
const VERSIONS_PAGE = 50

/** `/cms/cronologia` on the owner's Convex functions. */
export function CmsHistoryPage() {
  const documents = useQuery(DOCUMENTS_QUERY_OPTIONS)
  const [selected, setSelected] = useState<VersionedDocument | null>(null)

  if (documents.isError) {
    return (
      <CmsNotice tone="err">{CMS_PUBLISHING_MESSAGES.loadFailed}</CmsNotice>
    )
  }
  if (documents.isPending) {
    return <CmsLoading />
  }
  return (
    <HistoryPage
      documents={documents.data.documents}
      isTruncated={documents.data.isTruncated}
      selected={selected}
      onSelect={setSelected}
      panel={
        selected !== null && (
          // A new key per document: its chosen version never carries over.
          <HistoryPanel
            key={`${selected.collection}/${selected.key}`}
            document={selected}
            onClose={() => {
              setSelected(null)
            }}
          />
        )
      }
    />
  )
}

/** The panel of one document: its versions and the one being looked at. */
function HistoryPanel({
  document,
  onClose,
}: {
  document: VersionedDocument
  onClose: () => void
}) {
  const [limit, setLimit] = useState(VERSIONS_PAGE)
  const versions = useQuery({
    ...convexQueryOptions(api.history.listVersions, {
      collection: document.collection,
      key: document.key,
      limit,
    }),
    // Asking for more keeps the list on screen while the longer one loads.
    placeholderData: keepPreviousData,
  })
  const [selectedId, setSelectedId] = useState<Id<'versions'> | null>(null)
  const selectedVersion = versions.data?.versions.find(
    (version) => version.versionId === selectedId,
  )
  const detail = useQuery({
    ...convexQueryOptions(
      api.history.getVersionDetail,
      selectedId === null ? 'skip' : { versionId: selectedId },
    ),
    enabled: selectedId !== null,
  })
  const restore = useMutation(api.history.restore)
  // The answer belongs to the version it was asked for.
  const [answer, setAnswer] = useState<{
    versionId: Id<'versions'>
    notice: RestoreNotice
  } | null>(null)

  return (
    <VersionDetail
      itemKey={`${document.collection}/${document.key}`}
      title={document.title}
      description={toDocumentSummary(document)}
      onClose={onClose}
      versions={
        versions.isError ? (
          <CmsNotice tone="err">{CMS_PUBLISHING_MESSAGES.loadFailed}</CmsNotice>
        ) : versions.isPending ? (
          <CmsLoading />
        ) : (
          <VersionsList
            name={document.title}
            versions={versions.data.versions}
            hasMore={versions.data.hasMore}
            onLoadMore={() => {
              setLimit((current) => current + VERSIONS_PAGE)
            }}
            selectedId={selectedId}
            onSelect={(version) => {
              // Coming back to a version later does not repeat its answer.
              setAnswer(null)
              setSelectedId(version.versionId)
            }}
          />
        )
      }
      createdAt={selectedVersion?.createdAt}
      detail={detail.isError ? 'failed' : (detail.data ?? null)}
      notice={answer?.versionId === selectedId ? answer.notice : 'none'}
      onRestore={async () => {
        if (selectedId === null) {
          return
        }
        try {
          const outcome = await restore({ versionId: selectedId })
          setAnswer({
            versionId: selectedId,
            notice: outcome.kind === 'restored' ? 'restored' : 'failed',
          })
        } catch {
          setAnswer({ versionId: selectedId, notice: 'failed' })
        }
      }}
    />
  )
}
