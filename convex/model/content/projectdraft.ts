import { ConvexError, type Infer, v } from 'convex/values'

import type { MutationCtx, QueryCtx } from '../../_generated/server'
import { applyLocaleEdit } from './localeedit'
import { localeValidator } from './locales'
import {
  EMPTY_PROJECT_CONTENT_FIELDS,
  EMPTY_PROJECT_FIELDS,
  isProjectKey,
  MAX_PROJECT_LIST_ITEMS,
  type ProjectContentFields,
  projectContentFieldsValidator,
  type ProjectFields,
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

const LISTS_OF_CONTENT = ['stats', 'architecture', 'limits'] as const

/**
 * Refuses an edit the CMS never sends: a key that is not an address, or a
 * list longer than a project holds (so a forged call cannot bloat a draft).
 */
function checkProjectEdit(edit: ProjectDraftEdit) {
  if (!isProjectKey(edit.key)) {
    throw new ConvexError({ kind: 'invalid-project-key' })
  }
  const content: Partial<ProjectContentFields> = edit.localeEdit?.content ?? {}
  const isTooLong = LISTS_OF_CONTENT.some(
    (list) => (content[list]?.length ?? 0) > MAX_PROJECT_LIST_ITEMS,
  )
  if (isTooLong) {
    throw new ConvexError({ kind: 'project-list-too-long' })
  }
}

/** Applies a live-save edit to a project draft, creating it if needed. */
export async function saveProjectDraftEdit(
  ctx: MutationCtx,
  edit: ProjectDraftEdit,
  savedAt: number,
) {
  checkProjectEdit(edit)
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
export const MAX_PROJECTS = 200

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

function pickProjectFields(stored: ProjectFields): ProjectFields {
  return {
    order: stored.order,
    kind: stored.kind,
    stage: stored.stage,
    visibility: stored.visibility,
    colorToken: stored.colorToken,
    isHidden: stored.isHidden,
    startedOn: stored.startedOn,
    endedOn: stored.endedOn,
    organization: stored.organization,
    links: stored.links,
  }
}

export async function readProjectDraftSnapshot(
  ctx: QueryCtx,
  key: string,
): Promise<SnapshotOf<'project'> | null> {
  const project = await findProjectDraft(ctx, key)
  if (project === null) {
    return null
  }
  const { content, ...stored } = project
  return {
    collection: 'project',
    key,
    fields: pickProjectFields(stored),
    content,
  }
}

/** The highest `order` among the drafts (0 when there are none). */
async function readLastProjectOrder(ctx: QueryCtx) {
  const projects = await ctx.db.query('projects').take(MAX_PROJECTS)
  return Math.max(0, ...projects.map((project) => project.order))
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
    order: (await readLastProjectOrder(ctx)) + 1,
    content: [],
    revision: 0,
    updatedAt: savedAt,
  }
  const projectId = await ctx.db.insert('projects', project)
  return { _id: projectId, ...project }
}
