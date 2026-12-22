import { toPlainTextFromRenderedText } from '../../entities/metric/to-plain-text-from-rendered-text'
import type {
  ProjectCard,
  ProjectKind,
} from '../../entities/project/project-query-options'
import type { SlabGalleryItem } from './slab-gallery'

/** The filters of mockup Lavori, in their order. */
export const FILTER_GROUPS = ['work', 'open-source', 'personal', 'dev'] as const
export type FilterGroup = (typeof FILTER_GROUPS)[number]

/** A project still being made is "in sviluppo"; otherwise its kind decides. */
function toFilterGroup({ kind, stage }: ProjectCard): FilterGroup {
  if (stage !== 'production') {
    return 'dev'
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
 * the cards keep their project order, their copy as the reader's text.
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
    .filter((card) => group === 'all' || toFilterGroup(card) === group)
    .map((card) => ({
      key: card.key,
      href: toHref(card.key),
      title: toPlainTextFromRenderedText(card.title, unavailableLabel),
      line: toPlainTextFromRenderedText(card.line, unavailableLabel),
      proof: toPlainTextFromRenderedText(card.proof, unavailableLabel),
      kindLabel: kindLabels[card.kind],
      year: String(card.year),
      colorToken: card.colorToken,
    }))
}
