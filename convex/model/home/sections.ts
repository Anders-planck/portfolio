import { isText, type LocalesRead } from '../content/localesread'
import { sortMilestonesChronologically } from '../content/milestoneorder'
import type { ChapterSource } from '../content/page'
import { pickProfileContentFields } from '../content/profile'
import type { SnapshotOf } from '../content/snapshot'
import { isSafeHref } from '../notes/inline'
import { pickProjectContent } from '../projects/pick'
import { type HomeRendering, type HomeSources, renderProse } from './sources'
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
  read: LocalesRead,
): HomeFace[] {
  return scene.fields.faces.map((face) => {
    const project = projects.find((entry) => entry.key === face.projectKey)
    const projectTitle =
      project === undefined
        ? null
        : pickProjectContent(project.content, rendering.locales).content.title
    // One face at a time: a locale that labelled only some faces shows them.
    const label = read.pick(
      scene.content.map(({ locale, faces }) => ({
        locale,
        label: faces.find((entry) => entry.faceKey === face.key)?.label ?? '',
      })),
      (record) => record.label,
      isText,
      '',
    )
    return {
      key: face.key,
      label: renderProse(label, rendering),
      year: face.year,
      colorToken: project?.fields.colorToken ?? FACE_FALLBACK_COLOR,
      projectKey: project?.key ?? null,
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
        year: project.fields.startedOn.year,
        title: renderProse(copy.title, rendering),
        line: renderProse(copy.line, rendering),
        kind: project.fields.kind,
        colorToken: project.fields.colorToken,
      }
    })
}

/** The career steps in chronological order (resolution 12), oldest first. */
function toHomeMilestonesFromSources(
  sources: HomeSources,
  rendering: HomeRendering,
  read: LocalesRead,
): HomeMilestone[] {
  return sortMilestonesChronologically(sources.milestones).map((milestone) => ({
    key: milestone.key,
    startedOn: milestone.fields.startedOn,
    endedOn: milestone.fields.endedOn,
    title: renderProse(
      read.pick(milestone.content, (record) => record.title, isText, ''),
      rendering,
    ),
  }))
}

/** The Profile's copy per locale, with the fields of older records filled in. */
export function toProfileRecords(profile: SnapshotOf<'profile'>) {
  return profile.content.map((record) => ({
    ...pickProfileContentFields(record),
    locale: record.locale,
  }))
}

function toProfileSection(
  profile: SnapshotOf<'profile'>,
  rendering: HomeRendering,
  read: LocalesRead,
): HomeSection {
  const records = toProfileRecords(profile)
  return {
    kind: 'profile',
    statusLabel: renderProse(
      read.pick(records, (record) => record.statusLabel, isText, ''),
      rendering,
    ),
    isAvailable: profile.fields.isAvailable,
    availabilityLabel: renderProse(
      read.pick(records, (record) => record.availabilityLabel, isText, ''),
      rendering,
    ),
  }
}

function toContactsSection(
  profile: SnapshotOf<'profile'>,
  rendering: HomeRendering,
  read: LocalesRead,
): HomeSection {
  return {
    kind: 'contacts',
    email: profile.fields.email,
    contactLabel: renderProse(
      read.pick(
        toProfileRecords(profile),
        (record) => record.contactLabel,
        isText,
        '',
      ),
      rendering,
    ),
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
  read: LocalesRead
}

/** What a chapter shows under its copy, from the source the owner chose. */
export function toHomeSection(
  source: ChapterSource,
  { sources, profile, faces, points, read }: SectionInputs,
  rendering: HomeRendering,
): HomeSection {
  switch (source) {
    case 'profile':
      return toProfileSection(profile, rendering, read)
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
        milestones: toHomeMilestonesFromSources(sources, rendering, read),
      }
    case 'contacts':
      return toContactsSection(profile, rendering, read)
  }
}
