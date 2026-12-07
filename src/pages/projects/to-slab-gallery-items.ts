import { toPlainTextFromRenderedText } from '../../entities/metric/to-plain-text-from-rendered-text'
import type {
  ProjectCard,
  ProjectKind,
} from '../../entities/project/project-query-options'
import type { SlabGalleryItem } from './slab-gallery'

/** The kinds in the order the filter lists them. */
export const PROJECT_KIND_ORDER: readonly ProjectKind[] = [
  'work',
  'client',
  'open-source',
  'personal',
  'prototype',
]

/** The kinds the shown projects have, in filter order. */
export function toKindsPresent(cards: readonly ProjectCard[]): ProjectKind[] {
  return PROJECT_KIND_ORDER.filter((kind) =>
    cards.some((card) => card.kind === kind),
  )
}

/**
 * The slabs of the gallery for a kind filter (`'all'` shows every project):
 * the cards keep their project order, their copy as the reader's text.
 */
export function toSlabGalleryItems({
  cards,
  kind,
  kindLabels,
  toHref,
  unavailableLabel,
}: {
  cards: readonly ProjectCard[]
  kind: ProjectKind | 'all'
  kindLabels: Record<ProjectKind, string>
  toHref: (key: string) => string
  unavailableLabel: string
}): SlabGalleryItem[] {
  return cards
    .filter((card) => kind === 'all' || card.kind === kind)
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
