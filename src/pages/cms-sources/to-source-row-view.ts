import type { FunctionReturnType } from 'convex/server'

import type { api } from '../../../convex/_generated/api'
import type { CmsTone } from '../../shared/ui/cms/cms-status'
import { SOURCES_MESSAGES } from './sources-messages'

/**
 * How one metric reads in the Fonti table: the words for its source, its
 * refresh and its status. Pure, so the page only lays the row out.
 */

export type SourcesOverview = FunctionReturnType<
  typeof api.metrics.getSourcesOverview
>
export type SourceRow = SourcesOverview['metrics'][number]
type Status = SourceRow['status']
type FailureReason = Extract<Status, { kind: 'failing' }>['reason']

export interface SourceRowView {
  value: string
  /** The panel's title: the figure and what it counts ("9.987 download"). */
  title: string
  kind: string
  origin: string
  cadence: string
  status: {
    tone: CmsTone
    label: string
    badge: string
    detail: string | null
  }
}

const CMS_DATE_FORMAT = new Intl.DateTimeFormat('it', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'Europe/Rome',
})

/** A CMS date, as in "23 nov 2026". */
export function formatCmsDate(epochMs: number) {
  return CMS_DATE_FORMAT.format(epochMs)
}

function toKindLabel(source: SourceRow['source']) {
  const { kinds } = SOURCES_MESSAGES
  switch (source.kind) {
    case 'npm': {
      return kinds.npm
    }
    case 'github-commits':
    case 'github-search': {
      return source.needsToken ? kinds.githubWithToken : kinds.github
    }
    case 'manual': {
      return kinds.manual
    }
  }
}

function toOrigin(row: SourceRow) {
  const { origins } = SOURCES_MESSAGES
  switch (row.source.kind) {
    case 'npm': {
      return row.source.packageName
    }
    case 'github-commits': {
      return row.source.repos.join(', ')
    }
    case 'github-search': {
      return row.source.query
    }
    case 'manual': {
      return row.verifiedAt === null || row.evidence === null
        ? origins.manualNever
        : origins.manual(formatCmsDate(row.verifiedAt), row.evidence)
    }
  }
}

function toFailureText(reason: FailureReason) {
  const { failureReasons } = SOURCES_MESSAGES
  return reason.kind === 'http'
    ? failureReasons.http(String(reason.status))
    : failureReasons[reason.kind]
}

function toStatusView(
  status: Status,
  rowCadence: string,
): SourceRowView['status'] {
  const { statuses, badges } = SOURCES_MESSAGES
  switch (status.kind) {
    case 'ok': {
      return { tone: 'ok', label: rowCadence, badge: badges.ok, detail: null }
    }
    case 'awaiting-reading': {
      return {
        tone: 'muted',
        label: statuses.awaitingReading,
        badge: badges.awaitingReading,
        detail: null,
      }
    }
    case 'failing': {
      return {
        tone: 'err',
        label: statuses.failing(formatCmsDate(status.failedAt)),
        badge: badges.failing,
        detail: toFailureText(status.reason),
      }
    }
    case 'expired': {
      return {
        tone: 'warn',
        label: statuses.expired,
        badge: badges.expired,
        detail: null,
      }
    }
  }
}

export function toSourceRowViewFromRow(row: SourceRow): SourceRowView {
  const cadence = row.source.kind === 'manual' ? 'manual' : row.source.cadence
  // Never a placeholder figure: no verified reading reads "nessun valore".
  const value = row.display ?? SOURCES_MESSAGES.noValue
  return {
    value,
    title:
      row.display === null || row.unit === null
        ? value
        : `${row.display} ${row.unit}`,
    kind: toKindLabel(row.source),
    origin: toOrigin(row),
    cadence: SOURCES_MESSAGES.cadences[cadence],
    status: toStatusView(row.status, SOURCES_MESSAGES.rowCadences[cadence]),
  }
}
