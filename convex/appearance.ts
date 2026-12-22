import { v } from 'convex/values'

import { internal } from './_generated/api'
import { action, internalQuery, query } from './_generated/server'
import {
  type Appearance,
  APPEARANCE_LIMITS,
  appearanceLimitsValidator,
  appearanceValidator,
} from './model/appearance'
import { toServedAppearanceFromStored } from './model/appearanceproblems'
import { SITE_APPEARANCE_KEY } from './model/content/appearancecollection'
import { readAppearanceDraftSnapshot } from './model/content/appearancedraft'
import { readPublishedSnapshot } from './model/content/pointers'
import { openPreviewToken } from './model/content/preview'
import { readPreviewTokenSecret } from './model/env'
import { requireOwner } from './model/owner'

/**
 * The published theme and motion params the site renders with (ADR 0010):
 * the live `appearance/site` document if it keeps every rule, the defaults
 * otherwise. The params are written and published through the content store
 * (`content.saveDraft`, `content.publish`), like every document.
 */
export const getPublished = query({
  args: {},
  returns: appearanceValidator,
  handler: async (ctx) => {
    const snapshot = await readPublishedSnapshot(ctx, {
      collection: 'appearance',
      key: SITE_APPEARANCE_KEY,
    })
    return toServedAppearanceFromStored(
      snapshot?.collection === 'appearance' ? snapshot.fields : null,
    )
  },
})

/**
 * The draft params for a preview token of the appearance
 * (`content.createPreviewToken`), under the same rules as the published ones.
 * `null` for an expired token or one for another document; a token this
 * backend did not sign throws. An action, so the expiry is checked against
 * the clock on every call.
 */
export const getPreview = action({
  args: { token: v.string() },
  returns: v.union(appearanceValidator, v.null()),
  handler: async (ctx, { token }): Promise<Appearance | null> => {
    const opened = await openPreviewToken(token, {
      secret: readPreviewTokenSecret(),
      now: Date.now(),
    })
    if (
      opened.status === 'expired' ||
      opened.claims.collection !== 'appearance' ||
      opened.claims.key !== SITE_APPEARANCE_KEY
    ) {
      return null
    }
    return ctx.runQuery(internal.appearance.readDraft, {})
  },
})

/** Reads the draft for a token `getPreview` has already checked. */
export const readDraft = internalQuery({
  args: {},
  returns: v.union(appearanceValidator, v.null()),
  handler: async (ctx) => {
    const draft = await readAppearanceDraftSnapshot(ctx, SITE_APPEARANCE_KEY)
    return draft === null ? null : toServedAppearanceFromStored(draft.fields)
  },
})

/** The ranges the CMS inputs of Tema and Animazioni stay within. */
export const getEditorLimits = query({
  args: {},
  returns: appearanceLimitsValidator,
  handler: async (ctx) => {
    await requireOwner(ctx)
    return APPEARANCE_LIMITS
  },
})
