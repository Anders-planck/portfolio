import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { CMS_PATHNAME } from '../../shared/router/is-cms-pathname'

const COPY = CMS_MESSAGES.navigation

export interface CmsMenuCounts {
  projectCount: number
  noteCount: number
  pendingCount: number
}

interface CmsScreen {
  href: string
  label: string
  countKey?: keyof CmsMenuCounts
}

const toScreen = (
  slug: string,
  label: string,
  countKey?: keyof CmsMenuCounts,
): CmsScreen => ({
  href: `${CMS_PATHNAME}/${slug}`,
  label,
  ...(countKey === undefined ? {} : { countKey }),
})

/** The menu's four groups and their screens, in the boards' order. */
export const CMS_MENU_GROUPS: readonly {
  title: string
  screens: readonly CmsScreen[]
}[] = [
  {
    title: COPY.content,
    screens: [
      { href: CMS_PATHNAME, label: COPY.overview },
      toScreen('profilo', COPY.profile),
      toScreen('progetti', COPY.projects, 'projectCount'),
      toScreen('note', COPY.notes, 'noteCount'),
    ],
  },
  {
    title: COPY.site,
    screens: [
      toScreen('pagine', COPY.pages),
      toScreen('scena', COPY.scene),
      toScreen('animazioni', COPY.motion),
      toScreen('tema', COPY.theme),
      toScreen('navigazione', COPY.navigation),
    ],
  },
  {
    title: COPY.quality,
    screens: [
      toScreen('media', COPY.media),
      toScreen('fonti', COPY.sources),
      toScreen('traduzioni', COPY.translations),
      toScreen('regole', COPY.rules),
    ],
  },
  {
    title: COPY.publishing,
    screens: [
      toScreen('pubblica', COPY.publish, 'pendingCount'),
      toScreen('cronologia', COPY.history),
      toScreen('cestino', COPY.trash),
      toScreen('attivita', COPY.activity),
      toScreen('sessioni', COPY.sessions),
    ],
  },
]
