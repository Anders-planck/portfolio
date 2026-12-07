import type { MonthOfYear } from '../content/milestone'
import type { ChapterSource } from '../content/page'
import type { SnapshotOf } from '../content/snapshot'
import { isSafeHref } from '../notes/inline'
import { pickProjectContent } from '../projects/pick'
import {
  type HomeRendering,
  type HomeSources,
  pickFirstTranslation,
  renderProse,
} from './sources'
import type {
  HomeFace,
  HomeMilestone,
  HomeSection,
  HomeSlab,
  RenderedText,
} from './view'

/** The Home gallery shows the first five projects in project order (resolution 4). */
export const HOME_SLAB_COUNT = 5

/** A face whose project is not published wears the neutral colour. */
const FACE_FALLBACK_COLOR = 'surface'

/** The Block faces, in scene order, with their project's title and colour. */
export function toHomeFaces(
  scene: SnapshotOf<'scene'>,
  { projects }: HomeSources,
  rendering: HomeRendering,
): HomeFace[] {
  const labels = pickFirstTranslation(scene.content, rendering.locales)
  return scene.fields.faces.map((face) => {
    const project = projects.find((entry) => entry.key === face.projectKey)
    const projectTitle =
      project === undefined
        ? null
        : pickProjectContent(project.content, rendering.locales).content.title
    const label =
      labels?.faces.find((entry) => entry.faceKey === face.key)?.label ?? ''
    return {
      key: face.key,
      label: renderProse(label, rendering),
      year: face.year,
      colorToken: project?.fields.colorToken ?? FACE_FALLBACK_COLOR,
      projectTitle:
        projectTitle === null ? null : renderProse(projectTitle, rendering),
    }
  })
}

function toHomeSlabsFromSources(
  sources: HomeSources,
  rendering: HomeRendering,
): HomeSlab[] {
  return sources.projects
    .filter((project) => !project.fields.isHidden)
    .sort((first, second) => first.fields.order - second.fields.order)
    .slice(0, HOME_SLAB_COUNT)
    .map((project) => {
      const { content: copy } = pickProjectContent(
        project.content,
        rendering.locales,
      )
      return {
        key: project.key,
        title: renderProse(copy.title, rendering),
        line: renderProse(copy.line, rendering),
        kind: project.fields.kind,
        colorToken: project.fields.colorToken,
      }
    })
}

const MONTHS_PER_YEAR = 12

/** A step dated by its year only sorts as if it began in January. */
function toMonthIndex({ year, month }: MonthOfYear) {
  return year * MONTHS_PER_YEAR + (month ?? 1)
}

/** The career steps in chronological order (resolution 12), oldest first. */
function toHomeMilestonesFromSources(
  sources: HomeSources,
  rendering: HomeRendering,
): HomeMilestone[] {
  return [...sources.milestones]
    .sort(
      (first, second) =>
        toMonthIndex(first.fields.startedOn) -
          toMonthIndex(second.fields.startedOn) ||
        first.key.localeCompare(second.key),
    )
    .map((milestone) => {
      const copy = pickFirstTranslation(milestone.content, rendering.locales)
      return {
        key: milestone.key,
        ...milestone.fields,
        title: renderProse(copy?.title ?? '', rendering),
      }
    })
}

function toProfileSection(
  profile: SnapshotOf<'profile'>,
  rendering: HomeRendering,
): HomeSection {
  const copy = pickFirstTranslation(profile.content, rendering.locales)
  return {
    kind: 'profile',
    statusLabel: renderProse(copy?.statusLabel ?? '', rendering),
    isAvailable: profile.fields.isAvailable,
    availabilityLabel: renderProse(copy?.availabilityLabel ?? '', rendering),
  }
}

function toContactsSection(
  profile: SnapshotOf<'profile'>,
  rendering: HomeRendering,
): HomeSection {
  const copy = pickFirstTranslation(profile.content, rendering.locales)
  return {
    kind: 'contacts',
    email: profile.fields.email,
    contactLabel: renderProse(copy?.contactLabel ?? '', rendering),
    links: profile.fields.links
      .filter((link) => isSafeHref(link.href))
      .map((link) => ({
        label: renderProse(link.label, rendering),
        href: link.href,
      })),
  }
}

/** What a chapter's source brings: Home's documents, its faces and its points. */
export interface SectionInputs {
  sources: HomeSources
  /** Home is composed only once the Profile is published. */
  profile: SnapshotOf<'profile'>
  faces: HomeFace[]
  points: RenderedText[]
}

/** What a chapter shows under its copy, from the source the owner chose. */
export function toHomeSection(
  source: ChapterSource,
  { sources, profile, faces, points }: SectionInputs,
  rendering: HomeRendering,
): HomeSection {
  switch (source) {
    case 'profile':
      return toProfileSection(profile, rendering)
    case 'faces':
      return { kind: 'faces', faces }
    case 'projects':
      return {
        kind: 'projects',
        slabs: toHomeSlabsFromSources(sources, rendering),
      }
    case 'page':
      return { kind: 'page', points }
    case 'milestones':
      return {
        kind: 'milestones',
        milestones: toHomeMilestonesFromSources(sources, rendering),
      }
    case 'contacts':
      return toContactsSection(profile, rendering)
  }
}
