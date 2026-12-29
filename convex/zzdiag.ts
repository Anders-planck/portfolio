import { v } from 'convex/values'

import { internalQuery } from './_generated/server'
import { readDraftSnapshot } from './model/content/drafts'
import { readPublishedSnapshot } from './model/content/pointers'
import { documentRefValidator } from './model/content/snapshot'
import { toFieldChanges } from './model/publishing/diff'

export const changes = internalQuery({
  args: { document: documentRefValidator },
  returns: v.any(),
  handler: async (ctx, { document }) => {
    const [d, l] = await Promise.all([readDraftSnapshot(ctx, document), readPublishedSnapshot(ctx, document)])
    return d && l ? toFieldChanges(l, d).slice(0, 5) : 'missing'
  },
})
