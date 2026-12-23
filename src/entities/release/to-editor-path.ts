import type { FunctionReturnType } from 'convex/server'

import type { api } from '../../../convex/_generated/api'
import { CMS_PATHNAME } from '../../shared/router/is-cms-pathname'

type Collection = FunctionReturnType<
  typeof api.publishing.getPendingChanges
>['documents'][number]['collection']

/** The screen where a document is edited. */
const EDITORS: Record<Collection, (key: string) => string> = {
  profile: () => 'profilo',
  milestone: () => 'profilo',
  project: (key) => `progetti/${key}`,
  note: (key) => `note/${key}`,
  page: () => 'pagine',
  scene: () => 'scena',
  appearance: () => 'tema',
  siteSettings: () => 'navigazione',
}

export function toEditorPath(document: {
  collection: Collection
  key: string
}): string {
  return `${CMS_PATHNAME}/${EDITORS[document.collection](document.key)}`
}
