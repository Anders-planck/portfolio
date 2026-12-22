import type { Locale } from '../content/locales'
import {
  EMPTY_MILESTONE_CONTENT_FIELDS,
  type FaceNumber,
  type MilestoneContentFields,
  type MonthOfYear,
} from '../content/milestone'
import type { ChapterSource } from '../content/page'
import {
  EMPTY_PROFILE_CONTENT_FIELDS,
  EMPTY_PROFILE_FIELDS,
} from '../content/profile'
import {
  EMPTY_PROJECT_CONTENT_FIELDS,
  EMPTY_PROJECT_FIELDS,
} from '../content/project'
import { EMPTY_SCENE_FIELDS } from '../content/scene'
import type { SnapshotOf } from '../content/snapshot'
import type { HomeRendering, HomeSources } from './sources'

/** Home's documents for the pure tests: one chapter per source given. */

export function createPage(
  chapters: readonly {
    key: string
    source: ChapterSource
    isVisible?: boolean
  }[],
  locale: Locale = 'it',
): SnapshotOf<'page'> {
  return {
    collection: 'page',
    key: 'home',
    fields: {
      chapters: chapters.map(({ key, source, isVisible = true }) => ({
        key,
        source,
        isVisible,
        scrollShare: 10,
      })),
    },
    content: [
      {
        locale,
        chapters: chapters.map(({ key }) => ({
          chapterKey: key,
          eyebrow: `Eyebrow ${key}`,
          title: `Title ${key}`,
          body: `Body ${key}`,
          points: [],
          ctas: [],
        })),
      },
    ],
  }
}

export function createScene(
  faces: readonly { key: string; projectKey: string | null }[] = [],
): SnapshotOf<'scene'> {
  return {
    collection: 'scene',
    key: 'home',
    fields: {
      ...EMPTY_SCENE_FIELDS,
      faces: faces.map((face) => ({ ...face, year: 2025 })),
    },
    content: [
      {
        locale: 'it',
        faces: faces.map(({ key }) => ({ faceKey: key, label: `Face ${key}` })),
      },
    ],
  }
}

export function createProject(
  key: string,
  order: number,
  colorToken: SnapshotOf<'project'>['fields']['colorToken'] = 'blue',
): SnapshotOf<'project'> {
  return {
    collection: 'project',
    key,
    fields: { ...EMPTY_PROJECT_FIELDS, order, colorToken },
    content: [
      {
        ...EMPTY_PROJECT_CONTENT_FIELDS,
        locale: 'it',
        title: `Project ${key}`,
        line: `Line ${key}`,
      },
    ],
  }
}

export function createMilestone(
  key: string,
  startedOn: { year: number; month: number | null },
  options: {
    faceNumber?: FaceNumber
    endedOn?: MonthOfYear | null
    content?: Partial<MilestoneContentFields>
  } = {},
): SnapshotOf<'milestone'> {
  const { faceNumber = 1, endedOn = null, content = {} } = options
  return {
    collection: 'milestone',
    key,
    fields: { startedOn, endedOn, faceNumber },
    content: [
      {
        ...EMPTY_MILESTONE_CONTENT_FIELDS,
        locale: 'it',
        title: `Step ${key}`,
        ...content,
      },
    ],
  }
}

export function createProfile(): SnapshotOf<'profile'> {
  return {
    collection: 'profile',
    key: 'main',
    fields: {
      ...EMPTY_PROFILE_FIELDS,
      email: 'me@example.com',
      isAvailable: true,
    },
    content: [
      {
        ...EMPTY_PROFILE_CONTENT_FIELDS,
        locale: 'it',
        titleLine1: 'Software',
        titleLine2: 'Engineer.',
        subtitle: 'Frontend e full-stack.',
        statusLabel: 'Disponibile a Ferrara',
        percorsoTitle: 'Da Ferrara.',
      },
    ],
  }
}

export function createSources(overrides: Partial<HomeSources>): HomeSources {
  return {
    page: null,
    scene: createScene(),
    profile: createProfile(),
    projects: [],
    milestones: [],
    cvUrl: null,
    ...overrides,
  }
}

export const ITALIAN_RENDERING: HomeRendering = {
  locales: ['it'],
  metrics: new Map(),
  largeNumberStyle: 'exact',
}
