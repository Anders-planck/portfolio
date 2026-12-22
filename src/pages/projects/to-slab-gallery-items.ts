import { toPlainTextFromRenderedText } from '../../entities/metric/to-plain-text-from-rendered-text'
import type {
  ProjectCard,
  ProjectKind,
} from '../../entities/project/project-query-options'
import { toProjectKindLabel } from '../../entities/project/to-project-kind-label'
import type { SlabGalleryItem } from './slab-gallery'

/** "01", "02": a bare ordinal for a slab's place. */
export function toOrdinal(slabIndex: number): string {
  return String(slabIndex + 1).padStart(2, '0')
}

/** The filters of mockup Lavori, in their order. */
export const FILTER_GROUPS = [
  'work',
  'open-source',
  'personal',
  'in-development',
] as const
export type FilterGroup = (typeof FILTER_GROUPS)[number]

/** A project still being made is "in sviluppo"; otherwise its kind decides. */
function toFilterGroup({ kind, stage }: ProjectCard): FilterGroup {
  if (stage !== 'production') {
    return 'in-development'
  }
  if (kind === 'open-source') {
    return 'open-source'
  }
  return kind === 'work' || kind === 'client' ? 'work' : 'personal'
}

/** The groups the shown projects fall in, in filter order. */
export function toGroupsPresent(cards: readonly ProjectCard[]): FilterGroup[] {
  return FILTER_GROUPS.filter((group) =>
    cards.some((card) => toFilterGroup(card) === group),
  )
}

/**
 * The slabs of the gallery for a filter (`'all'` shows every project):
 * the cards keep their project order, their copy as the reader's text, and
 * each its place among all of them ("05"), whatever the filter.
 */
export function toSlabGalleryItems({
  cards,
  group,
  kindLabels,
  toHref,
  unavailableLabel,
}: {
  cards: readonly ProjectCard[]
  group: FilterGroup | 'all'
  kindLabels: Record<ProjectKind, string>
  toHref: (key: string) => string
  unavailableLabel: string
}): SlabGalleryItem[] {
  return cards
    .map((card, cardIndex) => ({ card, placeInAll: cardIndex }))
    .filter(({ card }) => group === 'all' || toFilterGroup(card) === group)
    .map(({ card, placeInAll }) => ({
      key: card.key,
      ordinal: toOrdinal(placeInAll),
      href: toHref(card.key),
      title: toPlainTextFromRenderedText(card.title, unavailableLabel),
      line: toPlainTextFromRenderedText(card.line, unavailableLabel),
      proof: toPlainTextFromRenderedText(card.proof, unavailableLabel),
      kindLabel: toProjectKindLabel(kindLabels[card.kind], card.organization),
      year: String(card.year),
      colorToken: card.colorToken,
    }))
}
