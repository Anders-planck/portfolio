import { expect, test } from 'vitest'

import type { ProjectCard } from '../../entities/project/project-query-options'
import { toGroupsPresent, toSlabGalleryItems } from './to-slab-gallery-items'

function toText(text: string) {
  return [{ kind: 'text' as const, text }]
}

function createCard(key: string, kind: ProjectCard['kind']): ProjectCard {
  return {
    key,
    title: toText(`Titolo ${key}`),
    line: toText(`Riga ${key}`),
    proof: toText(`Prova ${key}`),
    kind,
    stage: 'production',
    colorToken: 'teal',
    year: 2026,
  }
}

const KIND_LABELS = {
  work: 'Lavoro',
  'open-source': 'Open source',
  client: 'Cliente reale',
  personal: 'Progetto mio',
  prototype: 'Prototipo',
}

const CARDS = [
  createCard('sdk', 'open-source'),
  createCard('expo', 'work'),
  createCard('bussola', 'personal'),
  createCard('comanda', 'open-source'),
]

function toItems(group: Parameters<typeof toSlabGalleryItems>[0]['group']) {
  return toSlabGalleryItems({
    cards: CARDS,
    group,
    kindLabels: KIND_LABELS,
    toHref: (key) => `/lavori/${key}`,
    unavailableLabel: 'dato non disponibile',
  })
}

test('all shows every project in project order, with its address and copy', () => {
  const items = toItems('all')

  expect(items.map((item) => item.key)).toEqual([
    'sdk',
    'expo',
    'bussola',
    'comanda',
  ])
  expect(items[0]).toEqual({
    key: 'sdk',
    href: '/lavori/sdk',
    title: 'Titolo sdk',
    line: 'Riga sdk',
    proof: 'Prova sdk',
    kindLabel: 'Open source',
    year: '2026',
    colorToken: 'teal',
  })
})

test('a filter shows only its projects, still in project order', () => {
  expect(toItems('open-source').map((item) => item.key)).toEqual([
    'sdk',
    'comanda',
  ])
  expect(toItems('dev')).toEqual([])
})

test('the filter lists the groups the projects have, in its own order', () => {
  expect(toGroupsPresent(CARDS)).toEqual(['work', 'open-source', 'personal'])
  expect(
    toGroupsPresent([
      { ...createCard('bussola', 'personal'), stage: 'design' },
      createCard('pizzeria', 'client'),
    ]),
  ).toEqual(['work', 'dev'])
})
