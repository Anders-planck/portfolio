import { v } from 'convex/values'

import { mutation, query } from './_generated/server'
import { localeValidator } from './model/content/locales'
import { projectColorTokenValidator } from './model/content/project'
import { listProjectChoices } from './model/content/projectdraft'
import { documentFindingValidator } from './model/content/rules'
import { toRenderingLocales } from './model/home/sources'
import { requireOwner } from './model/owner'
import {
  listProjectRows,
  projectRowValidator,
  readProjectFindings,
} from './model/projects/cms'
import {
  createProjectDraft,
  deleteProjectDraft,
  moveProjectDraft,
} from './model/projects/manage'
import {
  readAiSharePreview,
  readProjectCards,
  readProjectPage,
} from './model/projects/read'
import {
  projectListValidator,
  projectPageValidator,
} from './model/projects/view'

/**
 * Projects (ticket 09): the `project` collection of the content store.
 * Editing one project saves through `content.saveDraft`; publish, schedule
 * and rollback through `content.publish` / `content.rollback`. These
 * functions read published projects for the site and manage the set of
 * drafts for the CMS, which start with `requireOwner` (ADR 0005).
 */

/** The Lavori slabs in `locales` (the page locale, then its fallbacks). */
export const listPublished = query({
  args: { locales: v.array(localeValidator) },
  returns: projectListValidator,
  handler: (ctx, { locales }) =>
    readProjectCards(ctx, toRenderingLocales(locales)),
})

/** One project's page in `locales`; `missing` for an unknown or hidden one. */
export const getPublished = query({
  args: { key: v.string(), locales: v.array(localeValidator) },
  returns: projectPageValidator,
  handler: (ctx, { key, locales }) =>
    readProjectPage(ctx, key, toRenderingLocales(locales)),
})

/** Every project as a choice for a picker (the scene's faces), in project order. */
export const listChoices = query({
  args: {},
  returns: v.array(
    v.object({
      key: v.string(),
      title: v.string(),
      colorToken: projectColorTokenValidator,
      year: v.optional(v.number()),
    }),
  ),
  handler: async (ctx) => {
    await requireOwner(ctx)
    return listProjectChoices(ctx)
  },
})

/** The editor's preview of the AI share, for the two metrics being picked. */
export const previewAiShare = query({
  args: { countMetricKey: v.string(), totalMetricKey: v.string() },
  returns: v.union(
    v.null(),
    v.object({ count: v.string(), total: v.string(), ratio: v.number() }),
  ),
  handler: async (ctx, args) => {
    await requireOwner(ctx)
    return readAiSharePreview(ctx, args)
  },
})

/** The CMS Progetti list: every draft in project order. */
export const listProjects = query({
  args: {},
  returns: v.array(projectRowValidator),
  handler: async (ctx) => {
    await requireOwner(ctx)
    return listProjectRows(ctx)
  },
})

/**
 * Creates an empty project last in the order; repeating the same key changes
 * nothing. Past the project limit nothing is created and the CMS says so.
 */
export const createProject = mutation({
  args: { key: v.string() },
  returns: v.union(
    v.object({ kind: v.literal('created') }),
    v.object({ kind: v.literal('limit-reached') }),
  ),
  handler: async (ctx, { key }) => {
    await requireOwner(ctx)
    return createProjectDraft(ctx, key, Date.now())
  },
})

/** Moves a project one place up or down in the order as it is now. */
export const moveProject = mutation({
  args: {
    key: v.string(),
    direction: v.union(v.literal('up'), v.literal('down')),
  },
  returns: v.union(
    v.object({ kind: v.literal('moved') }),
    v.object({ kind: v.literal('not-found') }),
    v.object({ kind: v.literal('at-edge') }),
  ),
  handler: async (ctx, { key, direction }) => {
    await requireOwner(ctx)
    return moveProjectDraft(ctx, { key, direction }, Date.now())
  },
})

/** Deletes a project draft; one that was published, or that a note links, is refused. */
export const deleteProject = mutation({
  args: { key: v.string() },
  returns: v.union(
    v.object({ kind: v.literal('deleted') }),
    v.object({ kind: v.literal('not-found') }),
    v.object({ kind: v.literal('live') }),
    v.object({ kind: v.literal('linked') }),
  ),
  handler: async (ctx, { key }) => {
    await requireOwner(ctx)
    return deleteProjectDraft(ctx, key, Date.now())
  },
})

/** The publish rules on a project draft now, for the editor's checks. */
export const listChecks = query({
  args: { key: v.string() },
  returns: v.array(documentFindingValidator),
  handler: async (ctx, { key }) => {
    await requireOwner(ctx)
    return readProjectFindings(ctx, key)
  },
})
