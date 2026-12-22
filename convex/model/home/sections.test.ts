import { expect, test } from 'vitest'

import { LocalesRead } from '../content/localesread'
import { EMPTY_PROJECT_CONTENT_FIELDS } from '../content/project'
import {
  createMilestone,
  createProfile,
  createProject,
  createScene,
  createSources,
  ITALIAN_RENDERING,
} from './home.fixture'
import { toHomeFaces, toHomeSection } from './sections'
import type { HomeSection, RenderedText } from './view'

/** The text a reader sees, an unavailable figure left blank. */
const textOf = (segments: RenderedText) =>
  segments
    .map((segment) => (segment.kind === 'unavailable' ? '' : segment.text))
    .join('')

function toSection(
  source: Parameters<typeof toHomeSection>[0],
  overrides: Parameters<typeof createSources>[0] = {},
): HomeSection {
  return toHomeSection(
    source,
    {
      sources: createSources(overrides),
      profile: createProfile(),
      faces: [],
      points: [],
      read: new LocalesRead(['en', 'it']),
    },
    ITALIAN_RENDERING,
  )
}

test("a face wears its project's colour, and the neutral one without a published project", () => {
  const faces = toHomeFaces(
    createScene([
      { key: 'front', projectKey: 'sdk' },
      { key: 'back', projectKey: 'missing' },
    ]),
    createSources({ projects: [createProject('sdk', 1, 'blue')] }),
    ITALIAN_RENDERING,
    new LocalesRead(ITALIAN_RENDERING.locales),
  )
  expect(
    faces.map(({ colorToken, projectTitle }) => ({
      colorToken,
      projectTitle: projectTitle === null ? null : textOf(projectTitle),
    })),
  ).toEqual([
    { colorToken: 'blue', projectTitle: 'Project sdk' },
    { colorToken: 'surface', projectTitle: null },
  ])
  expect(faces.map(({ projectKey }) => projectKey)).toEqual(['sdk', null])
})

test('the gallery shows the first five projects in project order', () => {
  const projects = [6, 3, 1, 5, 2, 4].map((order) =>
    createProject(`p${String.fromCharCode(96 + order)}`, order),
  )
  const section = toSection('projects', { projects })
  expect(
    section.kind === 'projects' && section.slabs.map((slab) => slab.key),
  ).toEqual(['pa', 'pb', 'pc', 'pd', 'pe'])
})

test('a slab takes each field from the first asked locale that wrote it, as Lavori does', () => {
  const project = createProject('pa', 1)
  const partial = {
    ...project,
    content: [
      ...project.content,
      {
        ...EMPTY_PROJECT_CONTENT_FIELDS,
        locale: 'en' as const,
        title: 'Title',
      },
    ],
  }
  const section = toHomeSection(
    'projects',
    {
      sources: createSources({ projects: [partial] }),
      profile: createProfile(),
      faces: [],
      points: [],
      read: new LocalesRead(['en', 'it']),
    },
    { ...ITALIAN_RENDERING, locales: ['en', 'it'] },
  )

  const slab = section.kind === 'projects' ? section.slabs[0] : undefined
  expect([textOf(slab?.title ?? []), textOf(slab?.line ?? [])]).toEqual([
    'Title',
    'Line pa',
  ])
})

test('the timeline is chronological, a year-only step first in its year, ties by key', () => {
  const section = toSection('milestones', {
    milestones: [
      createMilestone('later', { year: 2026, month: 4 }),
      createMilestone('year', { year: 2026, month: null }),
      createMilestone('b-same', { year: 2023, month: 1 }),
      createMilestone('a-same', { year: 2023, month: 1 }),
    ],
  })
  expect(
    section.kind === 'milestones' &&
      section.milestones.map((milestone) => milestone.key),
  ).toEqual(['a-same', 'b-same', 'year', 'later'])
})

test('the contacts are the Profile email and links', () => {
  const section = toSection('contacts')
  expect(section).toMatchObject({ kind: 'contacts', email: 'me@example.com' })
})

test('the page source shows the chapter points as they come', () => {
  const points = [[{ kind: 'text' as const, text: 'Errori' }]]
  expect(
    toHomeSection(
      'page',
      {
        sources: createSources({}),
        profile: createProfile(),
        faces: [],
        points,
        read: new LocalesRead(ITALIAN_RENDERING.locales),
      },
      ITALIAN_RENDERING,
    ),
  ).toEqual({ kind: 'page', points })
})
