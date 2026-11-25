import { type Infer, v } from 'convex/values'

import { internal } from './_generated/api'
import { action, internalQuery, query } from './_generated/server'
import { readDraftSnapshot } from './model/content/drafts'
import { localeValidator } from './model/content/locales'
import { SCROLL_SHARE_LIMITS } from './model/content/page'
import { openPreviewToken } from './model/content/preview'
import { SCENE_LIMITS } from './model/content/scene'
import { documentRefValidator } from './model/content/snapshot'
import { readPreviewTokenSecret } from './model/env'
import { readHomeView } from './model/home/read'
import { HOME_SLAB_COUNT } from './model/home/sections'
import { toRenderingLocales } from './model/home/sources'
import { homeViewValidator } from './model/home/view'
import { requireOwner } from './model/owner'

/**
 * Home (resolution 4, ADR 0003): its page, scene, Profile, projects and
 * milestones composed into one view. The public site reads the published
 * documents; preview reads one draft in place of its published version.
 */

/** The published Home in `locales` (the page locale, then its fallbacks). */
export const getPublished = query({
  args: { locales: v.array(localeValidator) },
  returns: homeViewValidator,
  handler: (ctx, { locales }) =>
    readHomeView(ctx, toRenderingLocales(locales), null),
})

/** What Home preview shows for a token: Home with the draft it names. */
const homePreviewValidator = v.union(
  v.object({ status: v.literal('expired') }),
  v.object({ status: v.literal('no-draft') }),
  v.object({ status: v.literal('shown'), home: homeViewValidator }),
)
type HomePreview = Infer<typeof homePreviewValidator>

/**
 * Home with the draft a preview token names (`content.createPreviewToken`),
 * or `expired` / `no-draft`; a token this backend did not sign throws. An
 * action, so the expiry is checked against the clock on every call.
 */
export const getPreview = action({
  args: { token: v.string(), locales: v.array(localeValidator) },
  returns: homePreviewValidator,
  handler: async (ctx, { token, locales }): Promise<HomePreview> => {
    const opened = await openPreviewToken(token, {
      secret: readPreviewTokenSecret(),
      now: Date.now(),
    })
    if (opened.status === 'expired') {
      return opened
    }
    const { collection, key } = opened.claims
    return ctx.runQuery(internal.home.readPreview, {
      document: { collection, key },
      locales,
    })
  },
})

/** Reads Home with a draft for a token `getPreview` has already checked. */
export const readPreview = internalQuery({
  args: { document: documentRefValidator, locales: v.array(localeValidator) },
  returns: homePreviewValidator,
  handler: async (ctx, { document, locales }): Promise<HomePreview> => {
    const draft = await readDraftSnapshot(ctx, document)
    if (draft === null) {
      return { status: 'no-draft' }
    }
    const home = await readHomeView(ctx, toRenderingLocales(locales), draft)
    return { status: 'shown', home }
  },
})

const rangeValidator = v.object({ min: v.number(), max: v.number() })

/**
 * The limits the CMS editors of Home use for their inputs: the same ones
 * saving checks (`page.ts`, `scene.ts`), and how many slabs the gallery
 * shows. Owner only, like every CMS read.
 */
export const getEditorLimits = query({
  args: {},
  returns: v.object({
    scrollShare: rangeValidator,
    scene: v.object({
      year: rangeValidator,
      turnDeg: rangeValidator,
      scale: rangeValidator,
      pitchLimitDeg: rangeValidator,
      yawDeg: rangeValidator,
      pitchDeg: rangeValidator,
      afterTurnDeg: rangeValidator,
    }),
    slabCount: v.number(),
  }),
  handler: async (ctx) => {
    await requireOwner(ctx)
    return {
      scrollShare: SCROLL_SHARE_LIMITS,
      scene: SCENE_LIMITS,
      slabCount: HOME_SLAB_COUNT,
    }
  },
})
