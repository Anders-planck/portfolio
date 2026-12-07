import type { Locale } from '../content/locales'
import {
  EMPTY_PROJECT_CONTENT_FIELDS,
  EMPTY_PROJECT_FIELDS,
  type ProjectContentFields,
  type ProjectFields,
} from '../content/project'
import type { SnapshotOf } from '../content/snapshot'
import type { HomeRendering } from '../home/sources'

/** Project snapshots for the pure tests. */

export function createProjectSnapshot(
  key: string,
  options: {
    fields?: Partial<ProjectFields>
    content?: Partial<ProjectContentFields>
    locale?: Locale
  } = {},
): SnapshotOf<'project'> {
  return {
    collection: 'project',
    key,
    fields: { ...EMPTY_PROJECT_FIELDS, ...options.fields },
    content: [
      {
        ...EMPTY_PROJECT_CONTENT_FIELDS,
        title: `Project ${key}`,
        line: `Line ${key}`,
        subtitle: `Subtitle ${key}`,
        ...options.content,
        locale: options.locale ?? 'it',
      },
    ],
  }
}

export const ITALIAN_PROJECT_RENDERING: HomeRendering = {
  locales: ['it'],
  metrics: new Map(),
  largeNumberStyle: 'exact',
}
