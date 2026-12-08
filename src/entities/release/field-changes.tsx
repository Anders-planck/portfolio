import { Table, type TableColumn } from '@astryxdesign/core/Table'
import { Text } from '@astryxdesign/core/Text'
import type { FunctionReturnType } from 'convex/server'

import type { api } from '../../../convex/_generated/api'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { CMS_PUBLISHING_MESSAGES } from '../../shared/i18n/cms-publishing-messages'

/** One field of a document that differs, in one locale (null: shared). */
export type FieldChange = FunctionReturnType<
  typeof api.publishing.getPendingChanges
>['documents'][number]['changes'][number]

const DIFF_COPY = CMS_PUBLISHING_MESSAGES.diff

interface ChangeRow extends Record<string, unknown> {
  id: string
  change: FieldChange
}

const COLUMNS: TableColumn<ChangeRow>[] = [
  {
    key: 'field',
    header: DIFF_COPY.columns.field,
    renderCell: ({ change }) => (
      <Text type="code" as="span">
        {DIFF_COPY.fieldWhere(
          change.field,
          change.locale === null
            ? CMS_PUBLISHING_MESSAGES.sharedFields
            : CMS_MESSAGES.locale.names[change.locale],
        )}
      </Text>
    ),
  },
  {
    key: 'before',
    header: DIFF_COPY.columns.before,
    renderCell: ({ change }) => <ChangeText text={change.before} />,
  },
  {
    key: 'after',
    header: DIFF_COPY.columns.after,
    renderCell: ({ change }) => <ChangeText text={change.after} />,
  },
]

function ChangeText({ text }: { text: string | null }) {
  return text === null ? (
    <Text color="secondary" type="supporting">
      {DIFF_COPY.absent}
    </Text>
  ) : (
    <Text>{text}</Text>
  )
}

/**
 * What changed in a document, one row per field and locale with the text
 * before and after (resolution 15). Shared by Pubblica (draft against live)
 * and Cronologia (version against the one before it).
 */
export function FieldChanges({ changes }: { changes: readonly FieldChange[] }) {
  const rows = changes.map((change) => ({
    id: `${change.locale ?? 'shared'}:${change.field}`,
    change,
  }))
  return (
    <Table
      data={rows}
      columns={COLUMNS}
      idKey="id"
      density="compact"
      textOverflow="wrap"
      emptyState={<Text color="secondary">{DIFF_COPY.none}</Text>}
    />
  )
}
