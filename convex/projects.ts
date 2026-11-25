import { v } from 'convex/values'

import { query } from './_generated/server'
import { projectColorTokenValidator } from './model/content/project'
import { listProjectChoices } from './model/content/projectdraft'
import { requireOwner } from './model/owner'

/**
 * Projects for the CMS. Their drafts, publish and preview go through the
 * content store (`content.ts`); the project editor arrives with ticket 09.
 */

/** Every project as a choice for a picker (the scene's faces), in project order. */
export const listChoices = query({
  args: {},
  returns: v.array(
    v.object({
      key: v.string(),
      title: v.string(),
      colorToken: projectColorTokenValidator,
    }),
  ),
  handler: async (ctx) => {
    await requireOwner(ctx)
    return listProjectChoices(ctx)
  },
})
