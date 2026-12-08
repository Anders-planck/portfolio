import type { FunctionReturnType } from 'convex/server'

import type { api } from '../../../convex/_generated/api'
import { formatCmsDateTime } from '../../entities/release/format-cms-date-time'
import { CMS_AUDIT_MESSAGES } from '../../shared/i18n/cms-audit-messages'
import { CMS_PUBLISHING_MESSAGES } from '../../shared/i18n/cms-publishing-messages'

export type ActivityRow = FunctionReturnType<
  typeof api.activity.listActivity
>[number]
export type ActivityEntry = ActivityRow['entry']

const COPY = CMS_AUDIT_MESSAGES.activity.entries
const RULE_COPY = CMS_AUDIT_MESSAGES.activity.rules

type ReleaseEntry = Extract<ActivityEntry, { releaseId: unknown }>
type DocumentEntry = Extract<ActivityEntry, { key: string }>
type AccessEntry = Exclude<ActivityEntry, ReleaseEntry | DocumentEntry>

/**
 * One activity entry as a sentence. `releaseTimes` holds when each release
 * went live, to say which one a rollback went back to; one the list no
 * longer reaches is said without its date.
 */
export function toActivityText(
  entry: ActivityEntry,
  releaseTimes: ReadonlyMap<string, number>,
): string {
  if ('releaseId' in entry) {
    return toReleaseText(entry, releaseTimes)
  }
  return 'key' in entry ? toDocumentText(entry) : toAccessText(entry)
}

function toReleaseText(
  entry: ReleaseEntry,
  releaseTimes: ReadonlyMap<string, number>,
): string {
  switch (entry.kind) {
    case 'published':
      return COPY.published(String(entry.documentCount))
    case 'scheduled':
      return COPY.scheduled(formatCmsDateTime(entry.scheduledAt))
    case 'schedule-applied':
      return COPY['schedule-applied']
    case 'schedule-failed':
      return entry.reason === 'rules'
        ? COPY['schedule-failed-rules']
        : COPY['schedule-failed-conflict']
    case 'rolled-back': {
      const restoredAt = releaseTimes.get(entry.restoredReleaseId)
      return restoredAt === undefined
        ? COPY['rolled-back-unknown']
        : COPY['rolled-back'](formatCmsDateTime(restoredAt))
    }
  }
}

function toDocumentText(entry: DocumentEntry): string {
  const name = `${CMS_PUBLISHING_MESSAGES.collections[entry.collection]} · ${entry.key}`
  switch (entry.kind) {
    case 'version-restored':
      return COPY['version-restored'](name)
    case 'moved-to-trash':
      return COPY['moved-to-trash'](name)
    case 'restored-from-trash':
      return COPY['restored-from-trash'](name)
  }
}

function toAccessText(entry: AccessEntry): string {
  switch (entry.kind) {
    case 'signed-in':
      return COPY['signed-in']
    case 'session-revoked':
      return COPY['session-revoked']
    case 'all-sessions-revoked':
      return COPY['all-sessions-revoked'](String(entry.sessionCount))
    case 'rule-setting-changed':
      return COPY['rule-setting-changed'](RULE_COPY[entry.rule])
    case 'reserved-term-added':
      return COPY['reserved-term-added']
    case 'reserved-term-removed':
      return COPY['reserved-term-removed']
  }
}
