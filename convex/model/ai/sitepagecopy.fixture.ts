import {
  EMPTY_PROJECT_CONTENT_FIELDS,
  EMPTY_PROJECT_FIELDS,
} from '../content/project'
import type { SnapshotOf } from '../content/snapshot'

/** A published project with the given words, in Italian. */
export function toProjectSnapshot({
  title,
  subtitle = '',
  visibility = 'public',
  isHidden = false,
}: {
  title: string
  subtitle?: string
  visibility?: 'public' | 'reserved'
  isHidden?: boolean
}): SnapshotOf<'project'> {
  return {
    collection: 'project',
    key: title,
    fields: { ...EMPTY_PROJECT_FIELDS, visibility, isHidden },
    content: [
      { ...EMPTY_PROJECT_CONTENT_FIELDS, title, subtitle, locale: 'it' },
    ],
  }
}
