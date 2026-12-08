import { Banner } from '@astryxdesign/core/Banner'
import { Button } from '@astryxdesign/core/Button'
import { Heading } from '@astryxdesign/core/Heading'
import { VStack } from '@astryxdesign/core/Stack'
import { Table, type TableColumn } from '@astryxdesign/core/Table'
import { Text } from '@astryxdesign/core/Text'
import type { FunctionReturnType } from 'convex/server'

import type { api } from '../../../convex/_generated/api'
import { formatCmsDateTime } from '../../entities/release/format-cms-date-time'
import { CMS_PUBLISHING_MESSAGES } from '../../shared/i18n/cms-publishing-messages'

export type TrashEntry = FunctionReturnType<typeof api.trash.listTrash>[number]
export type TrashRestoreOutcome = FunctionReturnType<typeof api.trash.restore>

/** What the last restore did: nothing yet, an answer, or no answer. */
export type TrashNotice =
  | { kind: 'none' }
  | { kind: 'answered'; outcome: TrashRestoreOutcome['kind'] }
  | { kind: 'failed' }

const COPY = CMS_PUBLISHING_MESSAGES.trash

export interface TrashPageProps {
  entries: readonly TrashEntry[]
  notice: TrashNotice
  onRestore: (entry: TrashEntry) => Promise<void>
}

interface TrashRow extends Record<string, unknown> {
  id: string
  entry: TrashEntry
}

function toNoticeText(notice: Exclude<TrashNotice, { kind: 'none' }>) {
  return notice.kind === 'failed'
    ? COPY.outcomes.failed
    : COPY.outcomes[notice.outcome]
}

/**
 * `/cms/cestino`: the drafts that were deleted, kept whole. Restoring one
 * puts it back as a draft (never online by itself) unless its address is
 * taken again or the limit of documents is reached; then it says so.
 */
export function TrashPage({ entries, notice, onRestore }: TrashPageProps) {
  const columns: TableColumn<TrashRow>[] = [
    {
      key: 'name',
      header: COPY.columns.name,
      renderCell: ({ entry }) => (
        <Text>{entry.title === '' ? entry.key : entry.title}</Text>
      ),
    },
    {
      key: 'kind',
      header: COPY.columns.kind,
      renderCell: ({ entry }) =>
        CMS_PUBLISHING_MESSAGES.collections[entry.collection],
    },
    {
      key: 'deletedAt',
      header: COPY.columns.deletedAt,
      renderCell: ({ entry }) => formatCmsDateTime(entry.deletedAt),
    },
    {
      key: 'action',
      header: COPY.columns.action,
      renderCell: ({ entry }) => (
        <Button
          size="sm"
          label={COPY.restoreFor(entry.title === '' ? entry.key : entry.title)}
          clickAction={() => onRestore(entry)}
        >
          {COPY.restore}
        </Button>
      ),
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
      {notice.kind !== 'none' && (
        <Banner
          status={
            notice.kind === 'answered' && notice.outcome === 'restored'
              ? 'success'
              : 'error'
          }
          title={toNoticeText(notice)}
        />
      )}
      <Table
        data={entries.map((entry) => ({ id: entry.trashId, entry }))}
        columns={columns}
        idKey="id"
        emptyState={<Text color="secondary">{COPY.empty}</Text>}
      />
    </VStack>
  )
}
