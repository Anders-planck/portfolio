import { v } from 'convex/values'

import { query } from './_generated/server'
import { localeValidator } from './model/content/locales'
import { localizedSlugValidator } from './model/content/localizedslug'
import { readPublishedSnapshot } from './model/content/pointers'
import {
  SITE_SETTINGS_KEY,
  siteSectionValidator,
} from './model/content/sitesettings'
import { listPublishedNoteCards } from './model/notes/published'
import { readProjectCards } from './model/projects/read'
import { readServedSlugs } from './model/sitesettings/readslugs'
import { toServedSiteSettings } from './model/sitesettings/serve'

/**
 * What the sitemap lists (ADR 0003): only what is published and shown. The
 * languages are the ones the owner keeps on and the sections the menu shows;
 * the home page is always listed. A page that is not public never appears.
 */
export const getEntries = query({
  args: {},
  returns: v.object({
    locales: v.array(localeValidator),
    sections: v.array(siteSectionValidator),
    projects: v.array(v.string()),
    notes: v.array(v.string()),
    slugs: v.array(localizedSlugValidator),
  }),
  handler: async (ctx) => {
    const snapshot = await readPublishedSnapshot(ctx, {
      collection: 'siteSettings',
      key: SITE_SETTINGS_KEY,
    })
    const settings = snapshot?.collection === 'siteSettings' ? snapshot : null
    const served = toServedSiteSettings(settings, ['it'])
    const [projects, notes] = await Promise.all([
      readProjectCards(ctx, ['it']),
      listPublishedNoteCards(ctx),
    ])
    return {
      locales: served.enabledLocales,
      sections: served.menu,
      projects: projects.map(({ key }) => key),
      notes: notes.map(({ slug }) => slug),
      slugs: await readServedSlugs(ctx),
    }
  },
})
