import { Button } from '@astryxdesign/core/Button'
import { Heading } from '@astryxdesign/core/Heading'
import { VStack } from '@astryxdesign/core/Stack'
import { Table, type TableColumn } from '@astryxdesign/core/Table'
import { Text } from '@astryxdesign/core/Text'
import { Token } from '@astryxdesign/core/Token'
import type { ReactNode } from 'react'

import { formatCmsDateTime } from '../../entities/release/format-cms-date-time'
import { CMS_PUBLISHING_MESSAGES } from '../../shared/i18n/cms-publishing-messages'
import type { VersionEntry } from './history-page'

const COPY = CMS_PUBLISHING_MESSAGES.history.versions

interface VersionRow extends Record<string, unknown> {
  id: string
  version: VersionEntry
}

export interface VersionsListProps {
  /** The document's name, for the heading. */
  name: string
  versions: readonly VersionEntry[]
  /** There are older versions than the ones listed. */
  hasMore: boolean
  onLoadMore: () => void
  selectedId: string | null
  onSelect: (version: VersionEntry) => void
  /** The chosen version's detail (it reads its own data). */
  detail: ReactNode
}

/** The versions of one document, newest first, and the chosen one's detail. */
export function VersionsList({
  name,
  versions,
  hasMore,
  onLoadMore,
  selectedId,
  onSelect,
  detail,
}: VersionsListProps) {
  const columns: TableColumn<VersionRow>[] = [
    {
      key: 'when',
      header: COPY.columns.when,
      renderCell: ({ version }) => (
        <Button
          size="sm"
          variant={version.versionId === selectedId ? 'primary' : 'secondary'}
          label={COPY.show(formatCmsDateTime(version.createdAt))}
          clickAction={() => {
            onSelect(version)
            return Promise.resolve()
          }}
        />
      ),
    },
    {
      key: 'note',
      header: COPY.columns.note,
      renderCell: ({ version }) =>
        version.note === null || version.note === '' ? (
          <Text color="secondary">{COPY.noNote}</Text>
        ) : (
          <Text>{version.note}</Text>
        ),
    },
    {
      key: 'changes',
      header: COPY.columns.changes,
      renderCell: ({ version }) => COPY.changes(String(version.changeCount)),
    },
    {
      key: 'live',
      header: COPY.columns.live,
      renderCell: ({ version }) =>
        version.isLive ? (
          <Token label={COPY.live} color="green" size="sm" />
        ) : null,
    },
  ]
  return (
    <VStack gap={4}>
      <Heading level={2}>{COPY.title(name)}</Heading>
      <Table
        data={versions.map((version) => ({ id: version.versionId, version }))}
        columns={columns}
        idKey="id"
        emptyState={<Text color="secondary">{COPY.empty}</Text>}
      />
      {hasMore && (
        <Button
          size="sm"
          variant="secondary"
          label={COPY.loadMore}
          clickAction={() => {
            onLoadMore()
            return Promise.resolve()
          }}
        />
      )}
      {selectedId !== null && detail}
    </VStack>
  )
}
