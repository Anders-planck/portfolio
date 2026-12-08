import { query } from './_generated/server'
import {
  APPEARANCE_LIMITS,
  appearanceLimitsValidator,
  appearanceValidator,
} from './model/appearance'
import { toServedAppearanceFromStored } from './model/appearanceproblems'
import { SITE_APPEARANCE_KEY } from './model/content/appearancecollection'
import { readPublishedSnapshot } from './model/content/pointers'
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

/** The ranges the CMS inputs of Tema and Animazioni stay within. */
export const getEditorLimits = query({
  args: {},
  returns: appearanceLimitsValidator,
  handler: async (ctx) => {
    await requireOwner(ctx)
    return APPEARANCE_LIMITS
  },
})
