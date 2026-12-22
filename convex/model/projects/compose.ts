import type { ProjectContentFields } from '../content/project'
import type { SnapshotOf } from '../content/snapshot'
import { type HomeRendering, renderProse } from '../home/sources'
import { isSafeHref } from '../notes/inline'
import { toAiShare } from './aishare'
import { pickProjectContent } from './pick'
import type {
  ProjectCard,
  ProjectNeighbour,
  ProjectPage,
  ReadyProjectPage,
} from './view'

type ProjectSnapshot = SnapshotOf<'project'>

/** The projects the site shows, in project order: hidden ones are left out. */
function listShownProjects(
  projects: readonly ProjectSnapshot[],
): ProjectSnapshot[] {
  return projects
    .filter((project) => !project.fields.isHidden)
    .sort(
      (first, second) =>
        first.fields.order - second.fields.order ||
        first.key.localeCompare(second.key),
    )
}

/** The Lavori slabs: every shown project in project order. */
export function toProjectCards(
  projects: readonly ProjectSnapshot[],
  rendering: HomeRendering,
): ProjectCard[] {
  return listShownProjects(projects).map((project) => {
    const { content: copy } = pickProjectContent(
      project.content,
      rendering.locales,
    )
    return {
      key: project.key,
      title: renderProse(copy.title, rendering),
      line: renderProse(copy.line, rendering),
      proof: renderProse(copy.proof, rendering),
      kind: project.fields.kind,
      stage: project.fields.stage,
      colorToken: project.fields.colorToken,
      year: project.fields.startedOn.year,
      organization: project.fields.organization,
    }
  })
}

function toNeighbour(
  project: ProjectSnapshot,
  rendering: HomeRendering,
): ProjectNeighbour {
  const { content: copy } = pickProjectContent(
    project.content,
    rendering.locales,
  )
  return {
    key: project.key,
    colorToken: project.fields.colorToken,
    year: project.fields.startedOn.year,
    title: renderProse(copy.title, rendering),
    subtitle: renderProse(copy.subtitle, rendering),
  }
}

/**
 * An address as the page shows it: null when empty, reserved or not a safe
 * address (a stored snapshot may predate the publish rule, so it is checked
 * here too).
 */
function toShownLink(href: string, isReserved: boolean): string | null {
  return isReserved || href === '' || !isSafeHref(href) ? null : href
}

/** The copy of a project page: each field rendered, a reserved one method-only. */
function toPageCopy(
  copy: Omit<ProjectContentFields, 'seoSlug'>,
  rendering: HomeRendering,
  isReserved: boolean,
) {
  const render = (text: string) => renderProse(text, rendering)
  return {
    title: render(copy.title),
    subtitle: render(copy.subtitle),
    line: render(copy.line),
    proof: render(copy.proof),
    whenText: render(copy.whenText),
    sourceText: render(copy.sourceText),
    stats: copy.stats.map(({ label, value }) => ({
      label: render(label),
      value: render(value),
    })),
    problemTitle: render(copy.problemTitle),
    problem: render(copy.problem),
    architecture: copy.architecture.map((step) => ({
      title: render(step.title),
      detail: render(step.detail),
      isEmphasis: step.isEmphasis,
    })),
    architectureNote: render(copy.architectureNote),
    aiProduct: isReserved ? null : render(copy.aiProduct),
    aiDev: render(copy.aiDev),
    limits: copy.limits.map(render),
    learned: render(copy.learned),
    seo: {
      title: render(copy.seoTitle),
      description: render(copy.seoDescription),
    },
  }
}

/** The projects before and after, wrapping around; none for a lone project. */
function toNeighbours(
  shown: readonly ProjectSnapshot[],
  index: number,
  rendering: HomeRendering,
): Pick<ReadyProjectPage, 'previous' | 'next'> {
  const previous = shown[(index + shown.length - 1) % shown.length]
  const next = shown[(index + 1) % shown.length]
  const hasNeighbours = shown.length > 1
  return {
    previous:
      hasNeighbours && previous !== undefined
        ? toNeighbour(previous, rendering)
        : null,
    next:
      hasNeighbours && next !== undefined ? toNeighbour(next, rendering) : null,
  }
}

/**
 * One project's page (resolution 6): each field of its copy in the first
 * asked locale that wrote it, its place among the shown projects and the neighbours
 * "previous" and "next" (which wrap around). `missing` for an unknown or
 * hidden project. A reserved project tells its method only.
 */
export function toProjectPage(
  projects: readonly ProjectSnapshot[],
  key: string,
  rendering: HomeRendering,
): ProjectPage {
  const shown = listShownProjects(projects)
  const index = shown.findIndex((project) => project.key === key)
  const project = shown[index]
  if (project === undefined) {
    return { status: 'missing' }
  }
  const { content: copy, usedLocales } = pickProjectContent(
    project.content,
    rendering.locales,
  )
  const { fields } = project
  const isReserved = fields.visibility === 'reserved'
  return {
    status: 'ready',
    key,
    fallbackLocale:
      usedLocales.find((locale) => locale !== rendering.locales[0]) ?? null,
    kind: fields.kind,
    stage: fields.stage,
    colorToken: fields.colorToken,
    tagColorToken: fields.tagColorToken,
    lastStepColorToken: fields.lastStepColorToken,
    isReserved,
    startedOn: fields.startedOn,
    endedOn: fields.endedOn,
    organization: fields.organization,
    ...toPageCopy(copy, rendering, isReserved),
    aiShare: toAiShare(
      fields.aiShare,
      renderProse(copy.aiShareLabel, rendering),
      rendering,
    ),
    links: {
      repo: toShownLink(fields.links.repo, isReserved),
      npm: toShownLink(fields.links.npm, isReserved),
      live: toShownLink(fields.links.live, isReserved),
    },
    position: { index: index + 1, total: shown.length },
    ...toNeighbours(shown, index, rendering),
  }
}
