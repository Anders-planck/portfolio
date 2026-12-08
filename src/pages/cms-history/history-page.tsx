import { Banner } from '@astryxdesign/core/Banner'
import { Button } from '@astryxdesign/core/Button'
import { Heading } from '@astryxdesign/core/Heading'
import { VStack } from '@astryxdesign/core/Stack'
import { Table, type TableColumn } from '@astryxdesign/core/Table'
import { Text } from '@astryxdesign/core/Text'
import { Token } from '@astryxdesign/core/Token'
import type { FunctionReturnType } from 'convex/server'
import type { ReactNode } from 'react'

import type { api } from '../../../convex/_generated/api'
import { formatCmsDateTime } from '../../entities/release/format-cms-date-time'
import { CMS_PUBLISHING_MESSAGES } from '../../shared/i18n/cms-publishing-messages'

export type VersionedDocument = FunctionReturnType<
  typeof api.history.listDocuments
>['documents'][number]
export type VersionEntry = FunctionReturnType<
  typeof api.history.listVersions
>['versions'][number]

const COPY = CMS_PUBLISHING_MESSAGES.history

export function toVersionedDocumentName(document: VersionedDocument): string {
  return `${CMS_PUBLISHING_MESSAGES.collections[document.collection]} · ${document.title}`
}

interface DocumentRow extends Record<string, unknown> {
  id: string
  document: VersionedDocument
}

export interface HistoryPageProps {
  documents: readonly VersionedDocument[]
  /** Older documents are left out of the list. */
  isTruncated: boolean
  /** The document whose versions are shown, if one is chosen. */
  selected: { collection: string; key: string } | null
  onSelect: (document: VersionedDocument) => void
  /** The versions of the selected document (it reads its own data). */
  versions: ReactNode
}

/**
 * `/cms/cronologia`: the documents that were ever published, to choose
 * from; the versions of the chosen one come next to the list.
 */
export function HistoryPage({
  documents,
  isTruncated,
  selected,
  onSelect,
  versions,
}: HistoryPageProps) {
  const columns: TableColumn<DocumentRow>[] = [
    {
      key: 'name',
      header: COPY.documents.columns.name,
      renderCell: ({ document }) => (
        <Button
          size="sm"
          variant={
            selected?.collection === document.collection &&
            selected.key === document.key
              ? 'primary'
              : 'secondary'
          }
          label={toVersionedDocumentName(document)}
          clickAction={() => {
            onSelect(document)
            return Promise.resolve()
          }}
        />
      ),
    },
    {
      key: 'count',
      header: COPY.documents.columns.count,
      renderCell: ({ document }) => (
        <Token
          label={COPY.documents.versions(String(document.versionCount))}
          size="sm"
        />
      ),
    },
    {
      key: 'last',
      header: COPY.documents.columns.last,
      renderCell: ({ document }) => formatCmsDateTime(document.lastVersionAt),
    },
  ]
  return (
    <VStack gap={6}>
      <VStack gap={2}>
        <Heading level={1}>{COPY.title}</Heading>
        <Text type="body" as="p">
          {COPY.description}
        </Text>
      </VStack>
      {isTruncated && (
        <Banner status="warning" title={COPY.documents.truncated} />
      )}
      <Table
        data={documents.map((document) => ({
          id: `${document.collection}/${document.key}`,
          document,
        }))}
        columns={columns}
        idKey="id"
        emptyState={<Text color="secondary">{COPY.documents.empty}</Text>}
      />
      {selected === null ? (
        <Text color="secondary">{COPY.documents.choose}</Text>
      ) : (
        versions
      )}
    </VStack>
  )
}
