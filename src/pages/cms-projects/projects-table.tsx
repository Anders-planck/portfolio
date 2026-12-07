import { HStack } from '@astryxdesign/core/Layout'
import { Link } from '@astryxdesign/core/Link'
import { StatusDot } from '@astryxdesign/core/StatusDot'
import { Table, type TableColumn } from '@astryxdesign/core/Table'
import { Text } from '@astryxdesign/core/Text'

import type { ProjectRow } from '../../entities/project/project-draft'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { CMS_PROJECT_MESSAGES } from '../../shared/i18n/cms-project-messages'
import { CMS_PATHNAME } from '../../shared/router/is-cms-pathname'
import { ProjectRowActions } from './project-row-actions'

const LIST_COPY = CMS_PROJECT_MESSAGES.list
const { columns } = LIST_COPY

function toStatusVariant(publication: ProjectRow['publication']) {
  switch (publication) {
    case 'published':
      return 'success'
    case 'changed':
      return 'accent'
    case 'draft':
      return 'warning'
  }
}

function toChecksText(row: ProjectRow) {
  if (row.blockCount > 0) {
    return LIST_COPY.blocks(String(row.blockCount))
  }
  return row.warnCount > 0
    ? LIST_COPY.warns(String(row.warnCount))
    : LIST_COPY.checksPassed
}

/** The status of a row: where it stands, and whether it is reserved or hidden. */
function toStatusText(row: ProjectRow) {
  return [
    LIST_COPY.statuses[row.publication],
    ...(row.visibility === 'reserved' ? [LIST_COPY.reserved] : []),
    ...(row.isHidden ? [LIST_COPY.hidden] : []),
  ].join(LIST_COPY.localeSeparator)
}

/**
 * The Progetti list as rows: one per project in project order, its title a
 * link to its editor, its checks and publication state, and the actions that
 * move, hide and delete it. `rows` are the rows shown; `allRows` is the whole
 * list the order belongs to.
 */
export function ProjectsTable({
  rows,
  allRows,
}: {
  rows: readonly ProjectRow[]
  allRows: readonly ProjectRow[]
}) {
  const tableColumns: TableColumn<ProjectRow>[] = [
    {
      key: 'order',
      header: columns.order,
      renderCell: (row) =>
        String(
          allRows.findIndex((entry) => entry.key === row.key) + 1,
        ).padStart(2, '0'),
    },
    {
      key: 'title',
      header: columns.project,
      renderCell: (row) => (
        <Link href={`${CMS_PATHNAME}/progetti/${row.key}`}>
          {row.title === '' ? LIST_COPY.untitled : row.title}
        </Link>
      ),
    },
    {
      key: 'kind',
      header: columns.kind,
      renderCell: (row) => CMS_PROJECT_MESSAGES.kinds[row.kind],
    },
    {
      key: 'status',
      header: columns.status,
      renderCell: (row) => (
        <HStack gap={2} align="center">
          <StatusDot
            variant={toStatusVariant(row.publication)}
            label={LIST_COPY.statuses[row.publication]}
          />
          <Text>{toStatusText(row)}</Text>
        </HStack>
      ),
    },
    {
      key: 'checks',
      header: columns.checks,
      renderCell: toChecksText,
    },
    {
      key: 'locales',
      header: columns.locales,
      renderCell: (row) =>
        row.locales
          .map((locale) => CMS_MESSAGES.locale.names[locale])
          .join(LIST_COPY.localeSeparator),
    },
    {
      key: 'actions',
      header: columns.actions,
      renderCell: (row) => (
        <ProjectRowActions
          row={row}
          rows={allRows}
          isReorderEnabled={rows.length === allRows.length}
        />
      ),
    },
  ]
  return <Table data={[...rows]} columns={tableColumns} idKey="key" hasHover />
}
