import type { MonthOfYear } from '../content/milestone'
import type { ChapterSource } from '../content/page'
import type { SnapshotOf } from '../content/snapshot'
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
    const projectCopy =
      project === undefined
        ? null
        : pickFirstTranslation(project.content, rendering.locales)
    const label =
      labels?.faces.find((entry) => entry.faceKey === face.key)?.label ?? ''
    return {
      key: face.key,
      label: renderProse(label, rendering),
      year: face.year,
      colorToken: project?.fields.colorToken ?? FACE_FALLBACK_COLOR,
      projectTitle:
        projectCopy === null ? null : renderProse(projectCopy.title, rendering),
    }
  })
}

function toSlabs(sources: HomeSources, rendering: HomeRendering): HomeSlab[] {
  return [...sources.projects]
    .sort((first, second) => first.fields.order - second.fields.order)
    .slice(0, HOME_SLAB_COUNT)
    .map((project) => {
      const copy = pickFirstTranslation(project.content, rendering.locales)
      return {
        key: project.key,
        title: renderProse(copy?.title ?? '', rendering),
        line: renderProse(copy?.line ?? '', rendering),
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
function toMilestones(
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
  { profile }: HomeSources,
  rendering: HomeRendering,
): HomeSection {
  const copy =
    profile === null
      ? null
      : pickFirstTranslation(profile.content, rendering.locales)
  return {
    kind: 'profile',
    statusLabel: renderProse(copy?.statusLabel ?? '', rendering),
    isAvailable: profile?.fields.isAvailable ?? false,
    availabilityLabel: renderProse(copy?.availabilityLabel ?? '', rendering),
  }
}

function toContactsSection(
  { profile }: HomeSources,
  rendering: HomeRendering,
): HomeSection {
  if (profile === null) {
    return {
      kind: 'contacts',
      email: '',
      contactLabel: renderProse('', rendering),
      links: [],
    }
  }
  const copy = pickFirstTranslation(profile.content, rendering.locales)
  return {
    kind: 'contacts',
    email: profile.fields.email,
    contactLabel: renderProse(copy?.contactLabel ?? '', rendering),
    links: profile.fields.links.map((link) => ({
      label: renderProse(link.label, rendering),
      href: link.href,
    })),
  }
}

/** What a chapter shows under its copy, from the source the owner chose. */
export function toHomeSection(
  source: ChapterSource,
  {
    sources,
    faces,
    points,
  }: { sources: HomeSources; faces: HomeFace[]; points: RenderedText[] },
  rendering: HomeRendering,
): HomeSection {
  switch (source) {
    case 'profile':
      return toProfileSection(sources, rendering)
    case 'faces':
      return { kind: 'faces', faces }
    case 'projects':
      return { kind: 'projects', slabs: toSlabs(sources, rendering) }
    case 'page':
      return { kind: 'page', points }
    case 'milestones':
      return {
        kind: 'milestones',
        milestones: toMilestones(sources, rendering),
      }
    case 'contacts':
      return toContactsSection(sources, rendering)
  }
}
