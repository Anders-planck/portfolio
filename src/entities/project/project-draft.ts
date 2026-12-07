import type { FunctionReturnType } from 'convex/server'

import { api } from '../../../convex/_generated/api'
import { convexQueryOptions } from '../../shared/convex/convex-query-options'
import {
  type DraftEditOf,
  type EditableDraftOf,
  editableDraftQueryOptions,
} from '../../shared/convex/editable-draft-query-options'
import type { Locale } from '../../shared/i18n/locale'

export type EditableProjectDraft = EditableDraftOf<'project'>
export type ProjectFields = EditableProjectDraft['fields']
export type ProjectContent = EditableProjectDraft['content']
export type ProjectStat = ProjectContent['stats'][number]
export type ProjectArchitectureStep = ProjectContent['architecture'][number]

/** A row of the CMS Progetti list. */
export type ProjectRow = FunctionReturnType<
  typeof api.projects.listProjects
>[number]
export type ProjectFinding = FunctionReturnType<
  typeof api.projects.listChecks
>[number]

/** One live-save edit: some shared fields and/or some fields of the locale. */
export interface ProjectEdit {
  fields?: Partial<ProjectFields>
  content?: Partial<ProjectContent>
}

/** Every project draft in project order, for the CMS list, live. */
export function projectRowsQueryOptions() {
  return convexQueryOptions(api.projects.listProjects, {})
}

/** The publish rules on one project draft now, live. */
export function projectChecksQueryOptions(key: string) {
  return convexQueryOptions(api.projects.listChecks, { key })
}

/** Every project as a choice for a picker, in project order, live. */
export function projectChoicesQueryOptions() {
  return convexQueryOptions(api.projects.listChoices, {})
}

/** The draft the editor opens in one locale, live. */
export function projectDraftQueryOptions(key: string, locale: Locale) {
  return editableDraftQueryOptions({ collection: 'project', key }, locale)
}

/** The `saveDraft` edit for an edit of project `key` in `locale`. */
export function toDraftEditFromProjectEdit(
  key: string,
  edit: ProjectEdit,
  locale: Locale,
): DraftEditOf<'project'> {
  return {
    collection: 'project',
    key,
    ...(edit.fields === undefined ? {} : { fields: edit.fields }),
    ...(edit.content === undefined
      ? {}
      : { localeEdit: { locale, content: edit.content } }),
  }
}
