import { describe, expect, test } from 'vitest'

import { EMPTY_PROFILE_CONTENT_FIELDS } from '../content/profile'
import { composeHomeView, toBlockPosesFromChapterMotion } from './compose'
import {
  createPage,
  createProfile,
  createScene,
  createSources,
  ITALIAN_RENDERING,
} from './home.fixture'
import type { HomeView, RenderedText } from './view'

function expectReady(view: HomeView) {
  if (view.status !== 'ready') {
    throw new Error('Expected a ready Home')
  }
  return view
}

/** The text a reader sees, an unavailable figure left blank. */
const textOf = (segments: RenderedText | undefined) =>
  (segments ?? [])
    .map((segment) => (segment.kind === 'unavailable' ? '' : segment.text))
    .join('')

const STILL_POSE = {
  arrangement: 'block',
  stageOffset: { xRem: 0, yRem: 0 },
  turnEasing: 'linear',
} as const

describe('block poses', () => {
  test('each chapter holds the turn the earlier chapters made', () => {
    expect(
      toBlockPosesFromChapterMotion(
        ['hero', 'faces', 'gallery'],
        [
          { chapterKey: 'hero', turnDeg: 120, scale: 1 },
          { chapterKey: 'faces', turnDeg: 85, scale: 0.82 },
          { chapterKey: 'gallery', turnDeg: 0, scale: 1 },
        ],
      ),
    ).toEqual([
      { ...STILL_POSE, yawDeg: 0, turnDeg: 120, scale: 1 },
      { ...STILL_POSE, yawDeg: 120, turnDeg: 85, scale: 0.82 },
      { ...STILL_POSE, yawDeg: 205, turnDeg: 0, scale: 1 },
    ])
  })

  test('a chapter without motion holds the Block still at full size', () => {
    expect(
      toBlockPosesFromChapterMotion(
        ['hero', 'quiet'],
        [{ chapterKey: 'hero', turnDeg: 90, scale: 0.5 }],
      ),
    ).toEqual([
      { ...STILL_POSE, yawDeg: 0, turnDeg: 90, scale: 0.5 },
      { ...STILL_POSE, yawDeg: 90, turnDeg: 0, scale: 1 },
    ])
  })
})

describe('Home chapters', () => {
  test('is missing while the page, the scene or the Profile is not published', () => {
    const page = createPage([{ key: 'hero', source: 'page' }])
    for (const sources of [
      createSources({ page: null }),
      createSources({ page, scene: null }),
      createSources({ page, profile: null }),
    ]) {
      expect(composeHomeView(sources, ITALIAN_RENDERING)).toEqual({
        status: 'missing',
      })
    }
  })

  test('shows only the visible chapters, in page order', () => {
    const page = createPage([
      { key: 'one', source: 'page' },
      { key: 'two', source: 'page', isVisible: false },
      { key: 'three', source: 'page' },
    ])
    const view = expectReady(
      composeHomeView(createSources({ page }), ITALIAN_RENDERING),
    )
    expect(view.chapters.map((chapter) => chapter.key)).toEqual([
      'one',
      'three',
    ])
  })

  test('falls back to the next asked locale and says which one it shows', () => {
    const page = createPage([{ key: 'one', source: 'page' }], 'it')
    const view = expectReady(
      composeHomeView(createSources({ page }), {
        ...ITALIAN_RENDERING,
        locales: ['de', 'en', 'it'],
      }),
    )
    expect(view.shownLocale).toBe('it')
    expect(textOf(view.chapters[0]?.title ?? [])).toBe('Title one')
  })
})

describe('Home chapters in a partly translated page', () => {
  test('a chapter the asked locale has no copy for falls back to the next locale on its own', () => {
    const page = createPage(
      [
        { key: 'one', source: 'page' },
        { key: 'two', source: 'page' },
      ],
      'it',
    )
    page.content.push({
      locale: 'fr',
      chapters: [
        {
          chapterKey: 'one',
          eyebrow: 'Premier',
          title: 'Titre un',
          body: '',
          points: [],
          ctas: [],
        },
      ],
    })
    const view = expectReady(
      composeHomeView(createSources({ page }), {
        ...ITALIAN_RENDERING,
        locales: ['fr', 'it'],
      }),
    )
    expect(view.chapters.map((chapter) => textOf(chapter.title))).toEqual([
      'Titre un',
      'Title two',
    ])
  })
})

describe('Block poses with hidden chapters', () => {
  test('hiding a chapter does not move the poses of the chapters after it', () => {
    const chapters = [
      { key: 'one', source: 'page' },
      { key: 'two', source: 'page' },
      { key: 'three', source: 'page' },
    ] as const
    const motion = [
      { chapterKey: 'one', turnDeg: 90, scale: 1 },
      { chapterKey: 'two', turnDeg: 90, scale: 0.5 },
      { chapterKey: 'three', turnDeg: 90, scale: 0.8 },
    ]
    const poseOfThree = (isTwoVisible: boolean) => {
      const page = createPage(
        chapters.map((chapter) => ({
          ...chapter,
          isVisible: chapter.key !== 'two' || isTwoVisible,
        })),
      )
      const scene = createSources({ page }).scene
      if (scene === null) {
        throw new Error('The fixture has a scene')
      }
      scene.fields.chapterMotion = motion
      const view = expectReady(
        composeHomeView(createSources({ page, scene }), ITALIAN_RENDERING),
      )
      return view.chapters.find((chapter) => chapter.key === 'three')?.blockPose
    }
    expect(poseOfThree(false)).toEqual(poseOfThree(true))
  })
})

describe('Home copy falls back one field at a time', () => {
  const FRENCH_FIRST = {
    ...ITALIAN_RENDERING,
    locales: ['fr', 'it'] as const,
  }

  test('a chapter written in part keeps its fields and takes the rest from the next locale', () => {
    const page = createPage([{ key: 'one', source: 'page' }])
    page.content.push({
      locale: 'fr',
      chapters: [
        {
          chapterKey: 'one',
          eyebrow: '',
          title: 'Titre un',
          body: '',
          points: [],
          ctas: [],
        },
      ],
    })
    const view = expectReady(
      composeHomeView(createSources({ page }), FRENCH_FIRST),
    )
    const [chapter] = view.chapters
    expect(textOf(chapter?.title)).toBe('Titre un')
    expect(textOf(chapter?.eyebrow)).toBe('Eyebrow one')
    expect(textOf(chapter?.body)).toBe('Body one')
    expect(view.shownLocale).toBe('it')
  })

  test('a chapter written whole in the asked locale shows no fallback', () => {
    const page = createPage([{ key: 'one', source: 'page' }], 'fr')
    const view = expectReady(
      composeHomeView(createSources({ page }), FRENCH_FIRST),
    )
    expect(view.shownLocale).toBe('fr')
  })

  test('the hero takes each Profile field from the first locale that wrote it', () => {
    const profile = createProfile()
    profile.content.push({
      ...EMPTY_PROFILE_CONTENT_FIELDS,
      locale: 'fr',
      titleLine1: 'Ingénieur',
    })
    const page = createPage([{ key: 'hero', source: 'profile' }], 'fr')
    const view = expectReady(
      composeHomeView(createSources({ page, profile }), FRENCH_FIRST),
    )
    expect(textOf(view.chapters[0]?.title)).toBe('Ingénieur\nEngineer.')
    expect(textOf(view.chapters[0]?.body)).toBe('Frontend e full-stack.')
  })

  test('the status label of the Profile section falls back on its own', () => {
    const profile = createProfile()
    profile.content.push({
      ...EMPTY_PROFILE_CONTENT_FIELDS,
      locale: 'fr',
      availabilityLabel: 'Disponible',
    })
    const page = createPage([{ key: 'hero', source: 'profile' }], 'fr')
    const view = expectReady(
      composeHomeView(createSources({ page, profile }), FRENCH_FIRST),
    )
    const section = view.chapters[0]?.section
    if (section?.kind !== 'profile') {
      throw new Error('Expected the Profile section')
    }
    expect(textOf(section.availabilityLabel)).toBe('Disponible')
    expect(textOf(section.statusLabel)).toBe('Disponibile a Ferrara')
  })

  test('a face label falls back face by face', () => {
    const scene = createScene([
      { key: 'one', projectKey: null },
      { key: 'two', projectKey: null },
    ])
    scene.content.push({
      locale: 'fr',
      faces: [
        { faceKey: 'one', label: 'Face un' },
        { faceKey: 'two', label: '' },
      ],
    })
    const page = createPage([{ key: 'faces', source: 'faces' }], 'fr')
    const view = expectReady(
      composeHomeView(createSources({ page, scene }), FRENCH_FIRST),
    )
    expect(view.faces.map((face) => textOf(face.label))).toEqual([
      'Face un',
      'Face two',
    ])
  })
})

describe('Home addresses', () => {
  const HOSTILE = ['javascript:alert(1)', 'data:text/html,x', '//evil.example']

  test('a call to action with an address that cannot be followed is left out', () => {
    const page = createPage([{ key: 'one', source: 'page' }])
    const [copy] = page.content
    if (copy?.chapters[0] !== undefined) {
      copy.chapters[0].ctas = [
        ...HOSTILE.map((href) => ({ label: 'Hostile', href })),
        { label: 'Fine', href: '/lavori' },
      ]
    }
    const [chapter] = expectReady(
      composeHomeView(createSources({ page }), ITALIAN_RENDERING),
    ).chapters
    expect(chapter?.ctas.map((cta) => cta.href)).toEqual(['/lavori'])
  })

  test.each([
    {
      cvUrl: 'https://media.example.com/cv.pdf',
      hrefs: ['https://media.example.com/cv.pdf'],
    },
    { cvUrl: null, hrefs: [] },
  ])(
    'a call to action to /cv follows the published CV ($cvUrl)',
    ({ cvUrl, hrefs }) => {
      const page = createPage([{ key: 'one', source: 'page' }])
      const [copy] = page.content
      if (copy?.chapters[0] !== undefined) {
        copy.chapters[0].ctas = [{ label: 'CV · PDF', href: '/cv' }]
      }
      const [chapter] = expectReady(
        composeHomeView(createSources({ page, cvUrl }), ITALIAN_RENDERING),
      ).chapters
      expect(chapter?.ctas.map((cta) => cta.href)).toEqual(hrefs)
    },
  )

  test('a Profile link with an address that cannot be followed is left out of the contacts', () => {
    const page = createPage([{ key: 'contacts', source: 'contacts' }])
    const profile = createSources({}).profile
    if (profile === null) {
      throw new Error('The fixture has a Profile')
    }
    profile.fields.links = [
      ...HOSTILE.map((href) => ({ label: 'Hostile', href })),
      { label: 'GitHub', href: 'https://github.com/x' },
    ]
    const [chapter] = expectReady(
      composeHomeView(createSources({ page, profile }), ITALIAN_RENDERING),
    ).chapters
    expect(
      chapter?.section.kind === 'contacts'
        ? chapter.section.links.map((link) => link.href)
        : null,
    ).toEqual(['https://github.com/x'])
  })
})

describe('Home sections', () => {
  test('the hero takes its heading, subtitle and status from the Profile', () => {
    const page = createPage([{ key: 'hero', source: 'profile' }])
    const [hero] = expectReady(
      composeHomeView(createSources({ page }), ITALIAN_RENDERING),
    ).chapters
    expect(textOf(hero?.title ?? [])).toBe('Software\nEngineer.')
    expect(textOf(hero?.body ?? [])).toBe('Frontend e full-stack.')
    expect(hero?.section).toMatchObject({ kind: 'profile', isAvailable: true })
  })

  test('a metric reference renders its figure, an unknown one renders unavailable', () => {
    const page = createPage([{ key: 'one', source: 'page' }])
    const [copy] = page.content
    if (copy?.chapters[0] !== undefined) {
      copy.chapters[0].body = '{{m:downloads}} download, {{m:gone}}'
    }
    const [chapter] = expectReady(
      composeHomeView(createSources({ page }), {
        ...ITALIAN_RENDERING,
        metrics: new Map([
          [
            'downloads',
            {
              format: 'count',
              reading: { figure: { value: 8489, total: null }, verifiedAt: 1 },
            },
          ],
        ]),
      }),
    ).chapters
    expect(chapter?.body).toEqual([
      { kind: 'metric', key: 'downloads', text: '8.489', verifiedAt: 1 },
      { kind: 'text', text: ' download, ' },
      { kind: 'unavailable', key: 'gone' },
    ])
  })
})

describe('Home lists fall back whole', () => {
  const FRENCH_FIRST = {
    ...ITALIAN_RENDERING,
    locales: ['fr', 'it'] as const,
  }

  test('a list of calls to action written in part keeps the Italian one whole', () => {
    const page = createPage([{ key: 'one', source: 'page' }])
    const [italian] = page.content
    const [italianChapter] = italian?.chapters ?? []
    if (italian === undefined || italianChapter === undefined) {
      throw new Error('Expected an Italian chapter')
    }
    italianChapter.ctas = [
      { label: 'Scrivimi', href: '/contatti' },
      { label: 'Lavori', href: '/lavori' },
    ]
    page.content.push({
      locale: 'fr',
      chapters: [
        {
          ...italianChapter,
          // `ctas.1.label` saved alone: a link with no name before it.
          ctas: [
            { label: '', href: '/contatti' },
            { label: 'Travaux', href: '/lavori' },
          ],
        },
      ],
    })
    const view = expectReady(
      composeHomeView(createSources({ page }), FRENCH_FIRST),
    )
    expect(view.chapters[0]?.ctas.map((cta) => textOf(cta.label))).toEqual([
      'Scrivimi',
      'Lavori',
    ])
  })
})

describe('Home chapter index labels', () => {
  test('a locale without an index label uses its own eyebrow before another language’s label', () => {
    const page = createPage([{ key: 'one', source: 'page' }])
    const [italian] = page.content
    const [copy] = italian?.chapters ?? []
    if (copy === undefined) {
      throw new Error('The fixture has one chapter')
    }
    copy.indexLabel = 'Lavori'
    page.content.push({
      locale: 'fr',
      chapters: [{ ...copy, eyebrow: 'Travaux choisis', indexLabel: '' }],
    })
    const labelIn = (locales: typeof ITALIAN_RENDERING.locales) =>
      textOf(
        expectReady(
          composeHomeView(createSources({ page }), {
            ...ITALIAN_RENDERING,
            locales,
          }),
        ).chapters[0]?.indexLabel,
      )
    expect(labelIn(['fr', 'it'])).toBe('Travaux choisis')
    expect(labelIn(['it'])).toBe('Lavori')
  })

  test('a chapter with no index label and no eyebrow is named after its title', () => {
    const page = createPage([{ key: 'one', source: 'projects' }])
    for (const copy of page.content[0]?.chapters ?? []) {
      copy.eyebrow = ''
      copy.indexLabel = ''
    }

    const view = expectReady(
      composeHomeView(createSources({ page }), ITALIAN_RENDERING),
    )

    expect(textOf(view.chapters[0]?.indexLabel)).toBe('Title one')
  })
})
