import { type Infer, v } from 'convex/values'

import type { MutationCtx, QueryCtx } from '../../_generated/server'
import { applyLocaleEdit } from './localeedit'
import { localeValidator } from './locales'
import {
  EMPTY_PROJECT_CONTENT_FIELDS,
  EMPTY_PROJECT_FIELDS,
  projectContentFieldsValidator,
  projectFieldsValidator,
} from './project'
import type { SnapshotOf } from './snapshot'

/** A live-save edit to a project: some shared fields and/or one locale's copy. */
export const projectDraftEditValidator = v.object({
  collection: v.literal('project'),
  key: v.string(),
  fields: v.optional(projectFieldsValidator.partial()),
  localeEdit: v.optional(
    v.object({
      locale: localeValidator,
      content: projectContentFieldsValidator.partial(),
    }),
  ),
})
export type ProjectDraftEdit = Infer<typeof projectDraftEditValidator>

/** Applies a live-save edit to a project draft, creating it if needed. */
export async function saveProjectDraftEdit(
  ctx: MutationCtx,
  edit: ProjectDraftEdit,
  savedAt: number,
) {
  const project = await findOrCreateProject(ctx, edit.key, savedAt)
  const revision = project.revision + 1
  await ctx.db.patch(project._id, {
    ...edit.fields,
    ...(edit.localeEdit !== undefined && {
      content: applyLocaleEdit(
        project.content,
        edit.localeEdit,
        EMPTY_PROJECT_CONTENT_FIELDS,
      ),
    }),
    revision,
    updatedAt: savedAt,
  })
  return { revision }
}

/** The draft row of a project (its revision and save time), or null. */
export function findProjectDraft(ctx: QueryCtx, key: string) {
  return ctx.db
    .query('projects')
    .withIndex('by_key', (query) => query.eq('key', key))
    .unique()
}

/** Project drafts one read lists at most; the site has a handful. */
const MAX_PROJECTS = 200

/**
 * Every project draft as a choice for a picker (the scene's faces): its key,
 * its Italian title (the CMS is in Italian) and its colour, in project order.
 */
export async function listProjectChoices(ctx: QueryCtx) {
  const projects = await ctx.db.query('projects').take(MAX_PROJECTS)
  return [...projects]
    .sort((first, second) => first.order - second.order)
    .map(({ key, colorToken, content }) => ({
      key,
      title: content.find((record) => record.locale === 'it')?.title ?? '',
      colorToken,
    }))
}

export async function readProjectDraftSnapshot(
  ctx: QueryCtx,
  key: string,
): Promise<SnapshotOf<'project'> | null> {
  const project = await findProjectDraft(ctx, key)
  if (project === null) {
    return null
  }
  const { order, kind, visibility, colorToken, content } = project
  return {
    collection: 'project',
    key,
    fields: { order, kind, visibility, colorToken },
    content,
  }
}

async function findOrCreateProject(
  ctx: MutationCtx,
  key: string,
  savedAt: number,
) {
  const existing = await findProjectDraft(ctx, key)
  if (existing !== null) {
    return existing
  }
  const project = {
    key,
    ...EMPTY_PROJECT_FIELDS,
    content: [],
    revision: 0,
    updatedAt: savedAt,
  }
  const projectId = await ctx.db.insert('projects', project)
  return { _id: projectId, ...project }
}
