import { describe, expect, test } from 'vitest'

import { EMPTY_PROJECT_CONTENT_FIELDS } from '../content/project'
import { toProjectCards, toProjectPage } from './compose'
import {
  createProjectSnapshot,
  ITALIAN_PROJECT_RENDERING,
} from './projects.fixture'
import type { ProjectPage } from './view'

const textOf = (
  segments: readonly { kind: string; text?: string }[] | null | undefined,
) => (segments ?? []).map((segment) => segment.text ?? '').join('')

function expectReady(page: ProjectPage) {
  if (page.status !== 'ready') {
    throw new Error('Expected a ready project page')
  }
  return page
}

describe('project cards (Lavori)', () => {
  test('lists shown projects in project order and leaves hidden ones out', () => {
    const projects = [
      createProjectSnapshot('third', { fields: { order: 3 } }),
      createProjectSnapshot('hidden', { fields: { order: 1, isHidden: true } }),
      createProjectSnapshot('first', { fields: { order: 2 } }),
    ]

    expect(
      toProjectCards(projects, ITALIAN_PROJECT_RENDERING).map(
        (card) => card.key,
      ),
    ).toEqual(['first', 'third'])
  })

  test('a slab shows the year the project started', () => {
    const [card] = toProjectCards(
      [
        createProjectSnapshot('sdk', {
          fields: { startedOn: { year: 2025, month: 8 } },
        }),
      ],
      ITALIAN_PROJECT_RENDERING,
    )

    expect(card?.year).toBe(2025)
  })

  test('each project falls back on its own to the next asked locale', () => {
    const [card] = toProjectCards(
      [createProjectSnapshot('sdk', { content: { title: 'Titolo' } })],
      { ...ITALIAN_PROJECT_RENDERING, locales: ['en', 'it'] },
    )

    expect(textOf(card?.title)).toBe('Titolo')
  })
})

describe('project page', () => {
  const projects = [
    createProjectSnapshot('a', { fields: { order: 1 } }),
    createProjectSnapshot('b', { fields: { order: 2 } }),
    createProjectSnapshot('c', { fields: { order: 3 } }),
  ]

  test('is missing for an unknown or hidden project', () => {
    const withHidden = [
      ...projects,
      createProjectSnapshot('h', { fields: { order: 4, isHidden: true } }),
    ]

    expect(
      toProjectPage(withHidden, 'nope', ITALIAN_PROJECT_RENDERING),
    ).toEqual({ status: 'missing' })
    expect(toProjectPage(withHidden, 'h', ITALIAN_PROJECT_RENDERING)).toEqual({
      status: 'missing',
    })
  })

  test('has its position, and previous and next wrap around the shown projects', () => {
    const first = expectReady(
      toProjectPage(projects, 'a', ITALIAN_PROJECT_RENDERING),
    )
    const last = expectReady(
      toProjectPage(projects, 'c', ITALIAN_PROJECT_RENDERING),
    )

    expect(first.position).toEqual({ index: 1, total: 3 })
    expect(first.previous?.key).toBe('c')
    expect(first.next?.key).toBe('b')
    expect(last.position).toEqual({ index: 3, total: 3 })
    expect(last.next?.key).toBe('a')
  })

  test('the only shown project has no neighbours', () => {
    const page = expectReady(
      toProjectPage(
        [createProjectSnapshot('solo')],
        'solo',
        ITALIAN_PROJECT_RENDERING,
      ),
    )

    expect(page.previous).toBeNull()
    expect(page.next).toBeNull()
  })

  test('says no fallback when every shown field is in the page locale', () => {
    const page = expectReady(
      toProjectPage(projects, 'a', ITALIAN_PROJECT_RENDERING),
    )

    expect(page.fallbackLocale).toBeNull()
  })

  test('a partial translation shows its fields, the rest falls back field by field', () => {
    const italian = createProjectSnapshot('a', {
      content: { title: 'Titolo', problem: 'Problema' },
    })
    const project = {
      ...italian,
      content: [
        ...italian.content,
        {
          ...EMPTY_PROJECT_CONTENT_FIELDS,
          locale: 'en' as const,
          title: 'Title',
        },
      ],
    }
    const rendering = {
      ...ITALIAN_PROJECT_RENDERING,
      locales: ['en', 'it'] as const,
    }

    const page = expectReady(toProjectPage([project], 'a', rendering))
    const [card] = toProjectCards([project], rendering)

    expect(textOf(page.title)).toBe('Title')
    expect(textOf(page.problem)).toBe('Problema')
    expect(page.fallbackLocale).toBe('it')
    expect(textOf(card?.title)).toBe('Title')
    expect(textOf(card?.line)).toBe('Line a')
  })
})

describe('project page copy', () => {
  test('shows addresses that are set and leaves empty ones null', () => {
    const page = expectReady(
      toProjectPage(
        [
          createProjectSnapshot('a', {
            fields: {
              links: { repo: 'https://github.com/x/y', npm: '', live: '' },
            },
          }),
        ],
        'a',
        ITALIAN_PROJECT_RENDERING,
      ),
    )

    expect(page.links).toEqual({
      repo: 'https://github.com/x/y',
      npm: null,
      live: null,
    })
  })

  test('an address that is not safe is never shown, even in a stored snapshot', () => {
    const page = expectReady(
      toProjectPage(
        [
          createProjectSnapshot('a', {
            fields: {
              links: {
                repo: 'javascript:alert(1)',
                npm: 'https://www.npmjs.com/package/x',
                live: '',
              },
            },
          }),
        ],
        'a',
        ITALIAN_PROJECT_RENDERING,
      ),
    )

    expect(page.links).toEqual({
      repo: null,
      npm: 'https://www.npmjs.com/package/x',
      live: null,
    })
  })
})

describe('project page reserved copy and figures', () => {
  test('a reserved project tells its method only: no product AI, no links', () => {
    const page = expectReady(
      toProjectPage(
        [
          createProjectSnapshot('r', {
            fields: {
              visibility: 'reserved',
              links: { repo: 'https://example.com/r', npm: '', live: '' },
            },
            content: { aiProduct: 'secret', aiDev: 'how I work' },
          }),
        ],
        'r',
        ITALIAN_PROJECT_RENDERING,
      ),
    )

    expect(page.isReserved).toBe(true)
    expect(page.aiProduct).toBeNull()
    expect(textOf(page.aiDev)).toBe('how I work')
    expect(page.links).toEqual({ repo: null, npm: null, live: null })
  })

  test('a metric reference in a stat is its verified figure, an unknown one is unavailable', () => {
    const page = expectReady(
      toProjectPage(
        [
          createProjectSnapshot('a', {
            content: {
              stats: [
                { label: 'Download', value: '{{m:known}}' },
                { label: 'Stelle', value: '{{m:unknown}}' },
              ],
            },
          }),
        ],
        'a',
        {
          ...ITALIAN_PROJECT_RENDERING,
          metrics: new Map([
            [
              'known',
              {
                format: 'count' as const,
                reading: {
                  figure: { value: 8489, total: null },
                  verifiedAt: 7,
                },
              },
            ],
          ]),
        },
      ),
    )

    expect(page.stats[0]?.value).toEqual([
      { kind: 'metric', key: 'known', text: '8.489', verifiedAt: 7 },
    ])
    expect(page.stats[1]?.value).toEqual([
      { kind: 'unavailable', key: 'unknown' },
    ])
  })
})
