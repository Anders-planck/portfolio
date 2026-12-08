import { ConvexError } from 'convex/values'

import type { MutationCtx } from '../../_generated/server'
import { findPublishedPointer } from '../content/pointers'
import { isProjectKey } from '../content/project'
import {
  findProjectDraft,
  MAX_PROJECTS,
  readProjectDraftSnapshot,
  saveProjectDraftEdit,
} from '../content/projectdraft'
import { readLinkedProjectKeys } from '../notes/links'
import { moveDraftToTrash } from '../trash/movetotrash'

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

/** A move: done, nothing there to move, or already at that end. */
export type ProjectMove =
  { kind: 'moved' } | { kind: 'not-found' } | { kind: 'at-edge' }

/**
 * Moves a project one place up or down, from the order as it is now (not as
 * the CMS last saw it, so two quick moves never undo each other). The
 * projects are put in a clean 1..n order; only the ones that change place are
 * saved, so each gets a new draft revision.
 */
export async function moveProjectDraft(
  ctx: MutationCtx,
  { key, direction }: { key: string; direction: 'up' | 'down' },
  now: number,
): Promise<ProjectMove> {
  const projects = (await ctx.db.query('projects').take(MAX_PROJECTS)).sort(
    (first, second) =>
      first.order - second.order || first.key.localeCompare(second.key),
  )
  const index = projects.findIndex((project) => project.key === key)
  if (index === -1) {
    return { kind: 'not-found' }
  }
  const target = index + (direction === 'up' ? -1 : 1)
  const moved = projects[index]
  const swapped = projects[target]
  if (moved === undefined || swapped === undefined) {
    return { kind: 'at-edge' }
  }
  projects[index] = swapped
  projects[target] = moved
  for (const [position, project] of projects.entries()) {
    if (project.order !== position + 1) {
      await ctx.db.patch(project._id, {
        order: position + 1,
        revision: project.revision + 1,
        updatedAt: now,
      })
    }
  }
  return { kind: 'moved' }
}

/** A delete: done, nothing there, or refused (live, or linked by a note). */
export type ProjectDeletion =
  | { kind: 'deleted' }
  | { kind: 'not-found' }
  | { kind: 'live' }
  | { kind: 'linked' }

/**
 * Deletes a project draft. A project that was ever published is refused,
 * hidden or not: its live version would be left with no draft (hide it
 * instead). So is a project a note still links (draft or live). A draft that
 * was never published goes to the trash (the owner can bring it back). Past
 * versions stay (ADR 0003).
 */
export async function deleteProjectDraft(
  ctx: MutationCtx,
  key: string,
  now: number,
): Promise<ProjectDeletion> {
  const project = await findProjectDraft(ctx, key)
  if (project === null) {
    return { kind: 'not-found' }
  }
  const live = await findPublishedPointer(ctx, { collection: 'project', key })
  if (live !== null) {
    return { kind: 'live' }
  }
  if ((await readLinkedProjectKeys(ctx)).has(key)) {
    return { kind: 'linked' }
  }
  const snapshot = await readProjectDraftSnapshot(ctx, key)
  if (snapshot !== null) {
    await moveDraftToTrash(ctx, snapshot, now)
  }
  await ctx.db.delete(project._id)
  return { kind: 'deleted' }
}
