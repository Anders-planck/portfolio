import type { Locale } from '../../shared/i18n/locale'
import type { FilterGroup } from './to-slab-gallery-items'

/**
 * Copy only Lavori shows that does not come from Convex (ADR 0013: it loads
 * with the page's route chunk).
 */
export interface ProjectsPageCopy {
  filterLabel: string
  allKinds: string
  /** The filter chips after "Tutti" (mockup Lavori). */
  groups: Record<FilterGroup, string>
  /** "9 progetti". */
  toCountText: (count: number) => string
  /** After the count where the slabs pass with the scroll (immersive). */
  galleryHint: string
  galleryLabel: string
  position: (index: string, total: string) => string
  empty: string
}

export const PROJECTS_PAGE_COPY: Record<Locale, ProjectsPageCopy> = {
  it: {
    filterLabel: 'Filtra per tipo',
    allKinds: 'Tutti',
    groups: {
      work: 'Lavoro',
      'open-source': 'Open source',
      personal: 'Personali',
      'in-development': 'In sviluppo',
    },
    toCountText: (count) =>
      `${String(count)} ${count === 1 ? 'progetto' : 'progetti'}`,
    galleryHint: 'scorri per far passare le lastre, clicca per aprire',
    galleryLabel: 'Lastre dei lavori',
    position: (index, total) => `${index} / ${total}`,
    empty: 'Nessun lavoro di questo tipo.',
  },
  en: {
    filterLabel: 'Filter by kind',
    allKinds: 'All',
    groups: {
      work: 'Work',
      'open-source': 'Open source',
      personal: 'Personal',
      'in-development': 'In progress',
    },
    toCountText: (count) =>
      `${String(count)} ${count === 1 ? 'project' : 'projects'}`,
    galleryHint: 'scroll to pass the slabs, click to open',
    galleryLabel: 'Project slabs',
    position: (index, total) => `${index} / ${total}`,
    empty: 'No project of this kind.',
  },
  fr: {
    filterLabel: 'Filtrer par type',
    allKinds: 'Tous',
    groups: {
      work: 'Travail',
      'open-source': 'Open source',
      personal: 'Personnels',
      'in-development': 'En cours',
    },
    toCountText: (count) =>
      `${String(count)} ${count === 1 ? 'projet' : 'projets'}`,
    galleryHint: 'faites défiler les plaques, cliquez pour ouvrir',
    galleryLabel: 'Plaques des projets',
    position: (index, total) => `${index} / ${total}`,
    empty: 'Aucun projet de ce type.',
  },
  de: {
    filterLabel: 'Nach Art filtern',
    allKinds: 'Alle',
    groups: {
      work: 'Arbeit',
      'open-source': 'Open Source',
      personal: 'Eigene',
      'in-development': 'In Arbeit',
    },
    toCountText: (count) =>
      `${String(count)} ${count === 1 ? 'Projekt' : 'Projekte'}`,
    galleryHint: 'scrollen, um die Platten vorbeizuziehen, klicken zum Öffnen',
    galleryLabel: 'Projektplatten',
    position: (index, total) => `${index} / ${total}`,
    empty: 'Kein Projekt dieser Art.',
  },
}
