import { Banner } from '@astryxdesign/core/Banner'
import { Text } from '@astryxdesign/core/Text'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useMutation } from 'convex/react'
import { useState } from 'react'

import { api } from '../../../convex/_generated/api'
import type { Id } from '../../../convex/_generated/dataModel'
import { convexQueryOptions } from '../../shared/convex/convex-query-options'
import { CMS_PUBLISHING_MESSAGES } from '../../shared/i18n/cms-publishing-messages'
import {
  HistoryPage,
  toVersionedDocumentName,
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
    return <Banner status="error" title={CMS_PUBLISHING_MESSAGES.loadFailed} />
  }
  if (documents.isPending) {
    return (
      <Text type="body" role="status">
        {CMS_PUBLISHING_MESSAGES.loading}
      </Text>
    )
  }
  return (
    <HistoryPage
      documents={documents.data.documents}
      isTruncated={documents.data.isTruncated}
      selected={selected}
      onSelect={setSelected}
      versions={
        selected === null ? null : (
          // A new key per document: its chosen version never carries over.
          <DocumentVersions
            key={`${selected.collection}/${selected.key}`}
            document={selected}
          />
        )
      }
    />
  )
}

/** The versions of one document, and the detail of the one being looked at. */
function DocumentVersions({ document }: { document: VersionedDocument }) {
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

  if (versions.isError) {
    return <Banner status="error" title={CMS_PUBLISHING_MESSAGES.loadFailed} />
  }
  if (versions.isPending) {
    return (
      <Text type="body" role="status">
        {CMS_PUBLISHING_MESSAGES.loading}
      </Text>
    )
  }
  const selectedVersion = versions.data.versions.find(
    (version) => version.versionId === selectedId,
  )
  return (
    <VersionsList
      name={toVersionedDocumentName(document)}
      versions={versions.data.versions}
      hasMore={versions.data.hasMore}
      onLoadMore={() => {
        setLimit((current) => current + VERSIONS_PAGE)
      }}
      selectedId={selectedId}
      onSelect={(version) => {
        setSelectedId(version.versionId)
      }}
      detail={
        selectedVersion === undefined ? null : (
          <VersionDetailContainer
            key={selectedVersion.versionId}
            versionId={selectedVersion.versionId}
            createdAt={selectedVersion.createdAt}
          />
        )
      }
    />
  )
}

function VersionDetailContainer({
  versionId,
  createdAt,
}: {
  versionId: Id<'versions'>
  createdAt: number
}) {
  const detail = useQuery(
    convexQueryOptions(api.history.getVersionDetail, { versionId }),
  )
  const restore = useMutation(api.history.restore)
  const [notice, setNotice] = useState<RestoreNotice>('none')

  if (detail.isError) {
    return <Banner status="error" title={CMS_PUBLISHING_MESSAGES.loadFailed} />
  }
  return (
    <VersionDetail
      createdAt={createdAt}
      detail={detail.isPending ? null : detail.data}
      notice={notice}
      onRestore={async () => {
        try {
          const outcome = await restore({ versionId })
          setNotice(outcome.kind === 'restored' ? 'restored' : 'failed')
        } catch {
          setNotice('failed')
        }
      }}
    />
  )
}
