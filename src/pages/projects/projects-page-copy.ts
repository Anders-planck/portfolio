import type { Locale } from '../../shared/i18n/locale'

/**
 * Copy only Lavori shows that does not come from Convex (ADR 0013: it loads
 * with the page's route chunk).
 */
export interface ProjectsPageCopy {
  filterLabel: string
  allKinds: string
  /** "9 lavori · scorri per far passare le lastre, clicca per aprire". */
  toCountText: (count: string) => string
  galleryLabel: string
  position: (index: string, total: string) => string
  empty: string
}

export const PROJECTS_PAGE_COPY: Record<Locale, ProjectsPageCopy> = {
  it: {
    filterLabel: 'Filtra per tipo',
    allKinds: 'Tutti',
    toCountText: (count) =>
      `${count} lavori · scorri per far passare le lastre, clicca per aprire`,
    galleryLabel: 'Lastre dei lavori',
    position: (index, total) => `${index} / ${total}`,
    empty: 'Nessun lavoro di questo tipo.',
  },
  en: {
    filterLabel: 'Filter by kind',
    allKinds: 'All',
    toCountText: (count) =>
      `${count} projects · scroll to pass the slabs, click to open`,
    galleryLabel: 'Project slabs',
    position: (index, total) => `${index} / ${total}`,
    empty: 'No project of this kind.',
  },
  fr: {
    filterLabel: 'Filtrer par type',
    allKinds: 'Tous',
    toCountText: (count) =>
      `${count} projets · faites défiler les plaques, cliquez pour ouvrir`,
    galleryLabel: 'Plaques des projets',
    position: (index, total) => `${index} / ${total}`,
    empty: 'Aucun projet de ce type.',
  },
  de: {
    filterLabel: 'Nach Art filtern',
    allKinds: 'Alle',
    toCountText: (count) =>
      `${count} Projekte · scrollen, um die Platten vorbeizuziehen, klicken zum Öffnen`,
    galleryLabel: 'Projektplatten',
    position: (index, total) => `${index} / ${total}`,
    empty: 'Kein Projekt dieser Art.',
  },
}
