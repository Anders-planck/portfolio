import { describe, expect, it } from 'vitest'

import { createMilestone, createProfile } from '../home/home.fixture'
import type { HomeRendering } from '../home/sources'
import { composePercorsoView } from './compose'

const RENDERING: HomeRendering = {
  locales: ['it'],
  metrics: new Map(),
  largeNumberStyle: 'compact',
}

const ready = (view: ReturnType<typeof composePercorsoView>) => {
  if (view.status !== 'ready') {
    throw new Error('Expected Percorso to be ready')
  }
  return view
}

describe('composePercorsoView', () => {
  it('is missing until the Profile and one step are published', () => {
    const milestone = createMilestone('a-cube', { year: 2023, month: 1 })
    expect(
      composePercorsoView({ profile: null, milestones: [milestone] }, RENDERING)
        .status,
    ).toBe('missing')
    expect(
      composePercorsoView(
        { profile: createProfile(), milestones: [] },
        RENDERING,
      ).status,
    ).toBe('missing')
  })

  it('lists the steps oldest first whatever face they sit on', () => {
    const view = ready(
      composePercorsoView(
        {
          profile: createProfile(),
          milestones: [
            createMilestone('now', { year: 2026, month: 3 }, { faceNumber: 1 }),
            createMilestone(
              'then',
              { year: 2020, month: null },
              { faceNumber: 3 },
            ),
          ],
        },
        RENDERING,
      ),
    )
    expect(
      view.milestones.map(({ key, faceNumber }) => [key, faceNumber]),
    ).toEqual([
      ['then', 3],
      ['now', 1],
    ])
  })

  it('renders a metric reference in a stat as the figure the metric holds', () => {
    const profile = createProfile()
    const view = ready(
      composePercorsoView(
        {
          profile: {
            ...profile,
            content: profile.content.map((record) => ({
              ...record,
              stats: [{ label: 'Download', value: '{{m:sdk-downloads}}' }],
            })),
          },
          milestones: [createMilestone('now', { year: 2026, month: 3 })],
        },
        {
          ...RENDERING,
          metrics: new Map([
            [
              'sdk-downloads',
              {
                format: 'count',
                reading: {
                  figure: { value: 8489, total: null },
                  verifiedAt: 1,
                },
              },
            ],
          ]),
        },
      ),
    )
    expect(view.stats).toEqual([
      {
        label: [{ kind: 'text', text: 'Download' }],
        value: [
          {
            kind: 'metric',
            key: 'sdk-downloads',
            text: '8.489',
            verifiedAt: 1,
          },
        ],
      },
    ])
  })
})

describe('composePercorsoView locales', () => {
  it('shows a step in the next asked locale when its own has no copy', () => {
    const profile = createProfile()
    const [italian] = profile.content
    if (italian === undefined) {
      throw new Error('The fixture Profile has Italian copy')
    }
    const view = ready(
      composePercorsoView(
        {
          profile: {
            ...profile,
            content: [...profile.content, { ...italian, locale: 'en' }],
          },
          milestones: [createMilestone('now', { year: 2026, month: 3 })],
        },
        { ...RENDERING, locales: ['en', 'it'] },
      ),
    )
    expect(view.shownLocale).toBe('en')
    expect(view.milestones[0]?.title).toEqual([
      { kind: 'text', text: 'Step now' },
    ])
  })
})
