import { describe, expect, test } from 'vitest'

import { composeHomeView, toBlockPosesFromChapterMotion } from './compose'
import {
  createMilestone,
  createPage,
  createProject,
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
      { yawDeg: 0, scale: 1 },
      { yawDeg: 120, scale: 0.82 },
      { yawDeg: 205, scale: 1 },
    ])
  })

  test('a chapter without motion holds the Block still at full size', () => {
    expect(
      toBlockPosesFromChapterMotion(
        ['hero', 'quiet'],
        [{ chapterKey: 'hero', turnDeg: 90, scale: 0.5 }],
      ),
    ).toEqual([
      { yawDeg: 0, scale: 0.5 },
      { yawDeg: 90, scale: 1 },
    ])
  })
})

describe('Home chapters', () => {
  test('is missing while the page or the scene is not published', () => {
    const page = createPage([{ key: 'hero', source: 'page' }])
    expect(
      composeHomeView(createSources({ page: null }), ITALIAN_RENDERING),
    ).toEqual({ status: 'missing' })
    expect(
      composeHomeView(createSources({ page, scene: null }), ITALIAN_RENDERING),
    ).toEqual({ status: 'missing' })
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

describe('Home sections', () => {
  test('the hero takes its heading, subtitle and status from the Profile', () => {
    const page = createPage([{ key: 'hero', source: 'profile' }])
    const [hero] = expectReady(
      composeHomeView(createSources({ page }), ITALIAN_RENDERING),
    ).chapters
    expect(textOf(hero?.title ?? [])).toBe('Software Engineer.')
    expect(textOf(hero?.body ?? [])).toBe('Frontend e full-stack.')
    expect(hero?.section).toMatchObject({ kind: 'profile', isAvailable: true })
  })

  test("a face wears its project's colour, and the neutral one without a published project", () => {
    const view = expectReady(
      composeHomeView(
        createSources({
          page: createPage([{ key: 'faces', source: 'faces' }]),
          scene: createScene([
            { key: 'front', projectKey: 'sdk' },
            { key: 'back', projectKey: 'missing' },
          ]),
          projects: [createProject('sdk', 1, 'blue')],
        }),
        ITALIAN_RENDERING,
      ),
    )
    expect(
      view.faces.map(({ colorToken, projectTitle }) => ({
        colorToken,
        projectTitle: projectTitle === null ? null : textOf(projectTitle),
      })),
    ).toEqual([
      { colorToken: 'blue', projectTitle: 'Project sdk' },
      { colorToken: 'surface', projectTitle: null },
    ])
  })

  test('the gallery shows the first five projects in project order', () => {
    const projects = [6, 3, 1, 5, 2, 4].map((order) =>
      createProject(`p${String.fromCharCode(96 + order)}`, order),
    )
    const [gallery] = expectReady(
      composeHomeView(
        createSources({
          page: createPage([{ key: 'gallery', source: 'projects' }]),
          projects,
        }),
        ITALIAN_RENDERING,
      ),
    ).chapters
    expect(
      gallery?.section.kind === 'projects' &&
        gallery.section.slabs.map((slab) => slab.key),
    ).toEqual(['pa', 'pb', 'pc', 'pd', 'pe'])
  })

  test('the timeline is in chronological order, a year-only step first in its year', () => {
    const [timeline] = expectReady(
      composeHomeView(
        createSources({
          page: createPage([{ key: 'path', source: 'milestones' }]),
          milestones: [
            createMilestone('later', { year: 2026, month: 4 }),
            createMilestone('year', { year: 2026, month: null }),
            createMilestone('earliest', { year: 2020, month: null }),
          ],
        }),
        ITALIAN_RENDERING,
      ),
    ).chapters
    expect(
      timeline?.section.kind === 'milestones' &&
        timeline.section.milestones.map((milestone) => milestone.key),
    ).toEqual(['earliest', 'year', 'later'])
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
