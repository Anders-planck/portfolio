import type { FunctionReturnType } from 'convex/server'

import type { api } from '../../../convex/_generated/api'
import { formatCmsDateTime } from '../../entities/release/format-cms-date-time'
import { isNamedByKind } from '../../entities/release/to-document-label'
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
type MediaEntry = Extract<ActivityEntry, { fileName: string }>
type AccessEntry = Exclude<
  ActivityEntry,
  ReleaseEntry | DocumentEntry | MediaEntry
>

/** What happened, and on what. */
export interface ActivityText {
  title: string
  detail?: string
}

/** What the releases list knows of a release, to say which one it was. */
export interface ReleaseFacts {
  at: number
  note: string
}

/**
 * One activity entry in words. `releases` holds the releases by id: a
 * publish is named by its note and a rollback by the date it went back to;
 * one the list no longer reaches is said without them.
 */
export function toActivityText(
  entry: ActivityEntry,
  releases: ReadonlyMap<string, ReleaseFacts>,
  /** The name of the document of the event, when it is known. */
  title?: string,
): ActivityText {
  if ('releaseId' in entry) {
    return toReleaseText(entry, releases)
  }
  if ('fileName' in entry) {
    return toMediaText(entry)
  }
  return 'key' in entry ? toDocumentText(entry, title) : toAccessText(entry)
}

function toMediaText(entry: MediaEntry): ActivityText {
  const detail = COPY.document(
    CMS_PUBLISHING_MESSAGES.trash.media,
    entry.fileName,
  )
  switch (entry.kind) {
    case 'media-moved-to-trash':
      return { title: COPY.movedToTrash, detail }
    case 'media-restored-from-trash':
      return { title: COPY.mediaRestored, detail }
    case 'media-deleted-forever':
      return { title: COPY.deletedForever, detail }
  }
}

function toReleaseText(
  entry: ReleaseEntry,
  releases: ReadonlyMap<string, ReleaseFacts>,
): ActivityText {
  switch (entry.kind) {
    case 'published': {
      const note = releases.get(entry.releaseId)?.note ?? ''
      const count = COPY.documents(String(entry.documentCount))
      return {
        title: COPY.published,
        detail: note === '' ? count : `${note} · ${count}`,
      }
    }
    case 'scheduled':
      return {
        title: COPY.scheduled,
        detail: COPY.scheduledFor(formatCmsDateTime(entry.scheduledAt)),
      }
    case 'schedule-applied':
      return { title: COPY.scheduled, detail: COPY.scheduleApplied }
    case 'schedule-failed':
      return {
        title: COPY.scheduleFailed,
        detail: {
          rules: COPY.failedRules,
          conflict: COPY.failedConflict,
          trash: COPY.failedTrash,
        }[entry.reason],
      }
    case 'rolled-back': {
      const restored = releases.get(entry.restoredReleaseId)
      return {
        title: COPY.rolledBack,
        detail:
          restored === undefined
            ? COPY.rolledBackToUnknown
            : COPY.rolledBackTo(formatCmsDateTime(restored.at)),
      }
    }
  }
}

function toDocumentText(
  entry: DocumentEntry,
  title: string | undefined,
): ActivityText {
  // A document whose name is not known is said by its kind and key.
  const detail =
    title !== undefined && isNamedByKind(entry.collection)
      ? title
      : COPY.document(
          CMS_PUBLISHING_MESSAGES.collections[entry.collection],
          title ?? entry.key,
        )
  switch (entry.kind) {
    case 'version-restored':
      return { title: COPY.versionRestored, detail }
    case 'moved-to-trash':
      return { title: COPY.movedToTrash, detail }
    case 'restored-from-trash':
      return { title: COPY.restoredFromTrash, detail }
    case 'deleted-forever':
      return { title: COPY.deletedForever, detail }
  }
}

function toAccessText(entry: AccessEntry): ActivityText {
  switch (entry.kind) {
    case 'signed-in':
      return { title: COPY.signedIn, detail: COPY.signedInWith }
    case 'session-revoked':
      return { title: COPY.sessionRevoked }
    case 'all-sessions-revoked':
      return {
        title: COPY.allSessionsRevoked,
        detail: COPY.sessions(String(entry.sessionCount)),
      }
    case 'rule-setting-changed':
      return { title: COPY.ruleChanged, detail: RULE_COPY[entry.rule] }
    case 'reserved-term-added':
      return { title: COPY.termAdded, detail: COPY.termHidden }
    case 'reserved-term-removed':
      return { title: COPY.termRemoved, detail: COPY.termHidden }
  }
}
