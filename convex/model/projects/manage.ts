import { ConvexError } from 'convex/values'

import type { MutationCtx } from '../../_generated/server'
import { readPublishedSnapshot } from '../content/pointers'
import { isProjectKey } from '../content/project'
import {
  findProjectDraft,
  MAX_PROJECTS,
  saveProjectDraftEdit,
} from '../content/projectdraft'

/**
 * What the owner does to the set of projects (CMS Progetti): create one,
 * put them in a new order, delete one. Editing one project's fields and
 * hiding it go through `content.saveDraft`.
 */

/** A create: the project (new or already there), or no room under the cap. */
export type ProjectCreation = { kind: 'created' } | { kind: 'limit-reached' }

/**
 * Creates an empty project last in the order; repeating the same key leaves
 * the project as it is (DATA-06). A key that is not an address is a forged
 * call and throws.
 */
export async function createProjectDraft(
  ctx: MutationCtx,
  key: string,
  now: number,
): Promise<ProjectCreation> {
  if (!isProjectKey(key)) {
    throw new ConvexError({ kind: 'invalid-project-key' })
  }
  if ((await findProjectDraft(ctx, key)) !== null) {
    return { kind: 'created' }
  }
  const projects = await ctx.db.query('projects').take(MAX_PROJECTS)
  if (projects.length >= MAX_PROJECTS) {
    return { kind: 'limit-reached' }
  }
  await saveProjectDraftEdit(ctx, { collection: 'project', key }, now)
  return { kind: 'created' }
}

/**
 * Gives the projects the order of `keys` (first = 1). Only the projects that
 * move are saved, so each gets a new draft revision. `keys` must name every
 * project once: anything else is a forged or stale call and throws.
 */
export async function reorderProjectDrafts(
  ctx: MutationCtx,
  keys: readonly string[],
  now: number,
) {
  const projects = await ctx.db.query('projects').take(MAX_PROJECTS)
  const isSameSet =
    keys.length === projects.length &&
    new Set(keys).size === keys.length &&
    projects.every((project) => keys.includes(project.key))
  if (!isSameSet) {
    throw new ConvexError({ kind: 'invalid-project-order' })
  }
  for (const project of projects) {
    const order = keys.indexOf(project.key) + 1
    if (project.order !== order) {
      await ctx.db.patch(project._id, {
        order,
        revision: project.revision + 1,
        updatedAt: now,
      })
    }
  }
}

/** A delete: done, nothing there, or refused because the project is live. */
export type ProjectDeletion =
  { kind: 'deleted' } | { kind: 'not-found' } | { kind: 'live' }

/**
 * Deletes a project draft. A project that is live and shown is refused: hide
 * it and publish first, so the site never loses a page between releases. Its
 * past versions stay (versions are never deleted, ADR 0003).
 */
export async function deleteProjectDraft(
  ctx: MutationCtx,
  key: string,
): Promise<ProjectDeletion> {
  const project = await findProjectDraft(ctx, key)
  if (project === null) {
    return { kind: 'not-found' }
  }
  const live = await readPublishedSnapshot(ctx, { collection: 'project', key })
  if (live?.collection === 'project' && !live.fields.isHidden) {
    return { kind: 'live' }
  }
  await ctx.db.delete(project._id)
  return { kind: 'deleted' }
}
