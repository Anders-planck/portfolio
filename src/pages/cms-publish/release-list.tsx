import { Button } from '@astryxdesign/core/Button'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { StatusDot } from '@astryxdesign/core/StatusDot'
import { Table, type TableColumn } from '@astryxdesign/core/Table'
import { Text } from '@astryxdesign/core/Text'
import type { FunctionReturnType } from 'convex/server'

import type { api } from '../../../convex/_generated/api'
import { formatCmsDateTime } from '../../entities/release/format-cms-date-time'
import { CMS_PUBLISHING_MESSAGES } from '../../shared/i18n/cms-publishing-messages'

export type ReleaseEntry = FunctionReturnType<
  typeof api.publishing.listReleases
>[number]

const COPY = CMS_PUBLISHING_MESSAGES.publish.releases
const ROLLBACK_COPY = CMS_PUBLISHING_MESSAGES.publish.rollback

interface ReleaseRow extends Record<string, unknown> {
  id: string
  release: ReleaseEntry
}

/** What a release did, in the owner's words. */
export function toReleaseSummary(
  release: ReleaseEntry,
  releases: readonly ReleaseEntry[],
): string {
  if (release.kind === 'rollback') {
    const restored = releases.find(
      (entry) => entry.releaseId === release.restoredReleaseId,
    )
    return restored === undefined
      ? COPY.rolledBackToUnknown
      : COPY.rolledBackTo(formatCmsDateTime(restored.at))
  }
  return release.documents.length === 0
    ? COPY.kinds.publish
    : release.documents
        .map(
          (document) =>
            `${CMS_PUBLISHING_MESSAGES.collections[document.collection]} · ${document.title}`,
        )
        .join(', ')
}

function toStatusLabel(release: ReleaseEntry): string {
  if (release.status === 'failed') {
    return release.failure === 'conflict'
      ? COPY.statuses.failedConflict
      : COPY.statuses.failedRules
  }
  if (release.status === 'scheduled') {
    return COPY.statuses.scheduled
  }
  return release.isCurrent ? COPY.statuses.current : COPY.statuses.published
}

function toStatusVariant(release: ReleaseEntry) {
  if (release.status === 'failed') {
    return 'error'
  }
  if (release.status === 'scheduled') {
    return 'accent'
  }
  return release.isCurrent ? 'success' : 'neutral'
}

export interface ReleaseListProps {
  releases: readonly ReleaseEntry[]
  onRollback: (release: ReleaseEntry) => void
}

/**
 * The site's releases, newest first: what each carried, its note, whether it
 * is live, due, or failed, and a way back to any published one except the
 * one that is live now.
 */
export function ReleaseList({ releases, onRollback }: ReleaseListProps) {
  const columns: TableColumn<ReleaseRow>[] = [
    {
      key: 'when',
      header: COPY.columns.when,
      renderCell: ({ release }) => formatCmsDateTime(release.at),
    },
    {
      key: 'what',
      header: COPY.columns.what,
      renderCell: ({ release }) => (
        <VStack gap={1}>
          <Text>{toReleaseSummary(release, releases)}</Text>
          {release.warningCount > 0 && (
            <Text type="supporting" color="secondary">
              {COPY.warnings(String(release.warningCount))}
            </Text>
          )}
        </VStack>
      ),
    },
    {
      key: 'note',
      header: COPY.columns.note,
      renderCell: ({ release }) =>
        release.note === '' ? (
          <Text color="secondary">{COPY.noNote}</Text>
        ) : (
          <Text>{release.note}</Text>
        ),
    },
    {
      key: 'status',
      header: COPY.columns.status,
      renderCell: ({ release }) => (
        <HStack gap={2} align="center">
          <StatusDot
            variant={toStatusVariant(release)}
            label={toStatusLabel(release)}
          />
          <Text>{toStatusLabel(release)}</Text>
        </HStack>
      ),
    },
    {
      key: 'action',
      header: COPY.columns.action,
      renderCell: ({ release }) =>
        release.status === 'published' && !release.isCurrent ? (
          <Button
            size="sm"
            label={ROLLBACK_COPY.actionFor(formatCmsDateTime(release.at))}
            clickAction={() => {
              onRollback(release)
              return Promise.resolve()
            }}
          >
            {ROLLBACK_COPY.action}
          </Button>
        ) : null,
    },
  ]
  const rows = releases.map((release) => ({
    id: release.releaseId,
    release,
  }))
  return (
    <VStack gap={3}>
      <Heading level={2}>{COPY.title}</Heading>
      <Table
        data={rows}
        columns={columns}
        idKey="id"
        textOverflow="wrap"
        emptyState={<Text color="secondary">{COPY.empty}</Text>}
      />
    </VStack>
  )
}
