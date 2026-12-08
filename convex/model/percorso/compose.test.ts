import { describe, expect, it } from 'vitest'

import { EMPTY_MILESTONE_CONTENT_FIELDS } from '../content/milestone'
import type { SnapshotOf } from '../content/snapshot'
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
  it('shows a step in the next asked locale when its own has no copy, and names it', () => {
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
    // The step is only written in Italian, so Italian is what was read.
    expect(view.shownLocale).toBe('it')
    expect(view.milestones[0]?.title).toEqual([
      { kind: 'text', text: 'Step now' },
    ])
  })
})

const ENGLISH_RENDERING: HomeRendering = {
  ...RENDERING,
  locales: ['en', 'it'],
}

function withEnglishCopy(
  english: Partial<
    Pick<
      SnapshotOf<'profile'>['content'][number],
      'percorsoTitle' | 'percorsoLead' | 'stats'
    >
  >,
) {
  const profile = createProfile()
  const [italian] = profile.content
  if (italian === undefined) {
    throw new Error('The fixture Profile has Italian copy')
  }
  return {
    ...profile,
    content: [
      {
        ...italian,
        percorsoLead: 'Il lead italiano.',
        stats: [{ label: 'Lauree', value: 'Ferrara' }],
      },
      {
        ...italian,
        locale: 'en' as const,
        percorsoTitle: '',
        percorsoLead: '',
        stats: [],
        ...english,
      },
    ],
  }
}

describe('composePercorsoView field by field', () => {
  it('takes each header field from the first asked locale that wrote it', () => {
    const view = ready(
      composePercorsoView(
        {
          profile: withEnglishCopy({ percorsoTitle: 'From Ferrara.' }),
          milestones: [createMilestone('now', { year: 2026, month: 3 })],
        },
        ENGLISH_RENDERING,
      ),
    )

    expect(view.title).toEqual([{ kind: 'text', text: 'From Ferrara.' }])
    expect(view.lead).toEqual([{ kind: 'text', text: 'Il lead italiano.' }])
    expect(view.stats).toHaveLength(1)
  })

  it('keeps the Italian stats while the English ones are only partly written', () => {
    const view = ready(
      composePercorsoView(
        {
          profile: withEnglishCopy({
            // `stats.1.label` saved alone: a blank stat before it.
            stats: [
              { label: '', value: '' },
              { label: 'Degrees', value: '' },
            ],
          }),
          milestones: [createMilestone('now', { year: 2026, month: 3 })],
        },
        ENGLISH_RENDERING,
      ),
    )

    expect(view.stats).toHaveLength(1)
  })

  it('names the locale actually read: the fallback when any field fell back', () => {
    const mixed = composePercorsoView(
      {
        profile: withEnglishCopy({ percorsoTitle: 'From Ferrara.' }),
        milestones: [createMilestone('now', { year: 2026, month: 3 })],
      },
      ENGLISH_RENDERING,
    )
    const allEnglish = composePercorsoView(
      {
        profile: withEnglishCopy({
          percorsoTitle: 'From Ferrara.',
          percorsoLead: 'The English lead.',
          stats: [{ label: 'Degrees', value: 'Ferrara' }],
        }),
        milestones: [
          {
            ...createMilestone('now', { year: 2026, month: 3 }),
            content: [
              {
                ...EMPTY_MILESTONE_CONTENT_FIELDS,
                locale: 'en',
                title: 'Now',
              },
            ],
          },
        ],
      },
      ENGLISH_RENDERING,
    )

    expect(ready(mixed).shownLocale).toBe('it')
    expect(ready(allEnglish).shownLocale).toBe('en')
  })

  it('takes a step’s fields one by one, a field saved empty falling back', () => {
    const view = ready(
      composePercorsoView(
        {
          profile: withEnglishCopy({ percorsoTitle: 'From Ferrara.' }),
          milestones: [
            {
              ...createMilestone('now', { year: 2026, month: 3 }),
              content: [
                {
                  ...EMPTY_MILESTONE_CONTENT_FIELDS,
                  locale: 'it',
                  title: 'Ruolo',
                  note: 'Nota italiana',
                  tags: ['PHP'],
                },
                {
                  ...EMPTY_MILESTONE_CONTENT_FIELDS,
                  locale: 'en',
                  title: 'Role',
                },
              ],
            },
          ],
        },
        ENGLISH_RENDERING,
      ),
    )

    const [step] = view.milestones
    expect(step?.title).toEqual([{ kind: 'text', text: 'Role' }])
    expect(step?.note).toEqual([{ kind: 'text', text: 'Nota italiana' }])
    expect(step?.tags).toEqual([[{ kind: 'text', text: 'PHP' }]])
  })
})

describe('composePercorsoView steps without copy', () => {
  it('is missing when no step has a title in any asked locale', () => {
    const blank = {
      ...createMilestone('blank', { year: 2026, month: 3 }),
      content: [],
    }

    expect(
      composePercorsoView(
        { profile: createProfile(), milestones: [blank] },
        RENDERING,
      ).status,
    ).toBe('missing')
  })
})

describe('composePercorsoView rows written before Percorso', () => {
  it('reads a step and a Profile written before Percorso, with defaults', () => {
    const profile = createProfile()
    const oldProfile: SnapshotOf<'profile'> = {
      ...profile,
      content: profile.content.map((entry) => {
        const legacy = { ...entry }
        delete legacy.percorsoTitle
        delete legacy.percorsoLead
        delete legacy.stats
        return legacy
      }),
    }

    // Without a heading there is nothing to show yet.
    expect(
      composePercorsoView(
        {
          profile: oldProfile,
          milestones: [createMilestone('now', { year: 2026, month: 3 })],
        },
        RENDERING,
      ).status,
    ).toBe('missing')

    const oldStep: SnapshotOf<'milestone'> = {
      collection: 'milestone',
      key: 'vecchia',
      fields: { startedOn: { year: 2019, month: null }, endedOn: null },
      content: [{ locale: 'it', title: 'Tirocinio' }],
    }
    const view = ready(
      composePercorsoView({ profile, milestones: [oldStep] }, RENDERING),
    )
    expect(view.milestones[0]).toMatchObject({
      faceNumber: 1,
      bullets: [],
      tags: [],
    })
  })
})
