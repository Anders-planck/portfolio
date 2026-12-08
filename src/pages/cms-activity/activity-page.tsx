import { Heading } from '@astryxdesign/core/Heading'
import { VStack } from '@astryxdesign/core/Stack'
import { Table, type TableColumn } from '@astryxdesign/core/Table'
import { Text } from '@astryxdesign/core/Text'

import { formatCmsDateTime } from '../../entities/release/format-cms-date-time'
import { CMS_PUBLISHING_MESSAGES } from '../../shared/i18n/cms-publishing-messages'
import { type ActivityRow, toActivityText } from './to-activity-text'

const COPY = CMS_PUBLISHING_MESSAGES.activity

interface ActivityTableRow extends Record<string, unknown> {
  id: string
  row: ActivityRow
}

export interface ActivityPageProps {
  rows: readonly ActivityRow[]
  /** When each release went live (by id), to say which one a rollback restored. */
  releaseTimes: ReadonlyMap<string, number>
}

/**
 * `/cms/attivita`: what happened to the site and to the owner's access,
 * newest first. The log names documents and releases, never their texts
 * and never a reserved term.
 */
export function ActivityPage({ rows, releaseTimes }: ActivityPageProps) {
  const columns: TableColumn<ActivityTableRow>[] = [
    {
      key: 'when',
      header: COPY.columns.when,
      renderCell: ({ row }) => formatCmsDateTime(row.at),
    },
    {
      key: 'what',
      header: COPY.columns.what,
      renderCell: ({ row }) => toActivityText(row.entry, releaseTimes),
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
      <Table
        data={rows.map((row, position) => ({
          // The log is append-only and listed newest first, so the position
          // from the end names a row for as long as it is listed.
          id: String(rows.length - position),
          row,
        }))}
        columns={columns}
        idKey="id"
        textOverflow="wrap"
        emptyState={<Text color="secondary">{COPY.empty}</Text>}
      />
    </VStack>
  )
}
