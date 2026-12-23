import { Text } from '@astryxdesign/core/Text'
import type { FunctionReturnType } from 'convex/server'
import type { ReactNode } from 'react'

import type { api } from '../../../convex/_generated/api'
import { formatCmsDateTime } from '../../entities/release/format-cms-date-time'
import { toKindName } from '../../entities/release/to-document-label'
import { CMS_PUBLISHING_MESSAGES } from '../../shared/i18n/cms-publishing-messages'
import { CmsList, CmsRow } from '../../shared/ui/cms/cms-list'
import { CmsNotice } from '../../shared/ui/cms/cms-notice'
import { CmsPageHeader } from '../../shared/ui/cms/cms-page-header'
import { CmsEmpty } from '../../shared/ui/cms/cms-states'

export type VersionedDocument = FunctionReturnType<
  typeof api.history.listDocuments
>['documents'][number]
export type VersionEntry = FunctionReturnType<
  typeof api.history.listVersions
>['versions'][number]

const COPY = CMS_PUBLISHING_MESSAGES.history

export function toDocumentSummary(document: VersionedDocument): string {
  return `${toKindName(document.collection)} · ${COPY.documents.versions(String(document.versionCount))}`
}

export interface HistoryPageProps {
  documents: readonly VersionedDocument[]
  /** Older documents are left out of the list. */
  isTruncated: boolean
  onSelect: (document: VersionedDocument) => void
  /** The document whose versions are shown, if one is chosen. */
  selected: { collection: string; key: string } | null
  /** The panel of the selected document (it reads its own data). */
  panel: ReactNode
}

/**
 * `/cms/cronologia`: the documents that were ever published, to choose
 * from; the versions of the chosen one open in the panel.
 */
export function HistoryPage({
  documents,
  isTruncated,
  onSelect,
  selected,
  panel,
}: HistoryPageProps) {
  return (
    <>
      <CmsPageHeader
        title={COPY.title}
        description={COPY.description}
        // The boards keep the empty actions line, which adds its gap on phones.
        actions={<></>}
      />
      {isTruncated && <CmsNotice>{COPY.documents.truncated}</CmsNotice>}
      {documents.length === 0 ? (
        <CmsEmpty title={COPY.documents.empty} />
      ) : (
        <CmsList label={COPY.documents.label}>
          {documents.map((document) => (
            <CmsRow
              key={`${document.collection}/${document.key}`}
              title={document.title}
              description={toDocumentSummary(document)}
              end={
                <Text type="body" size="xsm" color="secondary">
                  {formatCmsDateTime(document.lastVersionAt)}
                </Text>
              }
              isSelected={
                selected?.collection === document.collection &&
                selected.key === document.key
              }
              onClick={() => {
                onSelect(document)
              }}
            />
          ))}
        </CmsList>
      )}
      {panel}
    </>
  )
}
