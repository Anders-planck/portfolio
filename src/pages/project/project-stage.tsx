import { BreadcrumbItem, Breadcrumbs } from '@astryxdesign/core/Breadcrumbs'
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { Layout, LayoutContent } from '@astryxdesign/core/Layout'
import { Stack } from '@astryxdesign/core/Stack'
import { useMemo } from 'react'

import { usePlainText } from '../../entities/metric/use-plain-text'
import type {
  ProjectView,
  ReadyProject,
} from '../../entities/project/project-query-options'
import { toHeldBlockPose } from '../../features/block/block-pose'
import { type Locale, toPathnameInLocale } from '../../shared/i18n/locale'
import { TranslationFallbackNotice } from '../../shared/i18n/translation-fallback-notice'
import { useMessages } from '../../shared/i18n/use-messages'
import { Stage } from '../../widgets/stage/stage'
import type { StageChapter } from '../../widgets/stage/stage-chapter'
import {
  AiContent,
  ArchitectureContent,
  LimitsContent,
  NextContent,
  ProblemContent,
} from './project-chapter-content'
import { ProjectOpening } from './project-opening'
import { PROJECT_PAGE_COPY, type ProjectPageCopy } from './project-page-copy'
import {
  toBlockFacesFromProject,
  toFaceCodeFromTitle,
} from './to-block-faces-from-project'

/**
 * How each chapter holds the Block: the face of the chapter turns to the
 * front (face n at -90n degrees), the opening shows the first face, the
 * closing chapter steps the Block back.
 */
const CHAPTER_POSES = [
  { yawDeg: 0, scale: 1 },
  { yawDeg: 0, scale: 1 },
  { yawDeg: -90, scale: 1 },
  { yawDeg: -180, scale: 1 },
  { yawDeg: -270, scale: 1 },
  { yawDeg: -270, scale: 0.72 },
] as const

function toChapters({
  project,
  locale,
  copy,
  toText,
}: {
  project: ReadyProject
  locale: Locale
  copy: ProjectPageCopy
  toText: ReturnType<typeof usePlainText>
}): StageChapter[] {
  const [opening, problem, architecture, ai, limits, next] = CHAPTER_POSES
  return [
    {
      id: 'apertura',
      eyebrow: copy.chapters.opening,
      title: toText(project.title),
      scrollShare: 1,
      blockPose: toHeldBlockPose(opening),
      content: <ProjectOpening project={project} locale={locale} copy={copy} />,
    },
    {
      id: 'problema',
      eyebrow: copy.chapters.problem,
      title: toText(project.problemTitle),
      scrollShare: 1,
      blockPose: toHeldBlockPose(problem),
      content: <ProblemContent project={project} />,
    },
    {
      id: 'architettura',
      eyebrow: copy.chapters.architecture,
      title: copy.headings.architecture,
      scrollShare: 1,
      blockPose: toHeldBlockPose(architecture),
      content: <ArchitectureContent project={project} />,
    },
    {
      id: 'ai',
      eyebrow: copy.chapters.ai,
      title: copy.headings.ai,
      scrollShare: 1,
      blockPose: toHeldBlockPose(ai),
      content: <AiContent project={project} copy={copy} />,
    },
    {
      id: 'limiti',
      eyebrow: copy.chapters.limits,
      title: copy.headings.limits,
      scrollShare: 1,
      blockPose: toHeldBlockPose(limits),
      content: <LimitsContent project={project} copy={copy} />,
    },
    {
      id: 'prossimo',
      eyebrow: copy.chapters.next,
      title: project.next === null ? copy.allWork : toText(project.next.title),
      scrollShare: 1,
      blockPose: toHeldBlockPose(next),
      content: <NextContent project={project} locale={locale} copy={copy} />,
    },
  ]
}

/**
 * A project as the immersive engine shows it: opening, problem,
 * architecture, AI, limits, then the next project, with the Block turning
 * to each chapter's face. Missing when the project is unknown or hidden;
 * a notice when the copy is a fallback translation.
 */
export function ProjectStage({
  project,
  locale,
}: {
  project: ProjectView
  locale: Locale
}) {
  const { notFound, projects } = useMessages()
  const toText = usePlainText()
  const copy = PROJECT_PAGE_COPY[locale]
  const chapters = useMemo(
    () =>
      project.status === 'ready'
        ? toChapters({ project, locale, copy, toText })
        : [],
    [project, locale, copy, toText],
  )

  if (project.status === 'missing') {
    return (
      <Layout height="auto">
        <LayoutContent padding={8}>
          <EmptyState title={notFound.title} headingLevel={1} />
        </LayoutContent>
      </Layout>
    )
  }
  const faces = toBlockFacesFromProject({
    faceLabels: [
      copy.chapters.problem,
      copy.chapters.architecture,
      copy.chapters.ai,
      copy.chapters.limits,
    ],
    code: toFaceCodeFromTitle(toText(project.title)),
    colorToken: project.colorToken,
  })
  return (
    <Stack gap={4} paddingInline={8}>
      <Breadcrumbs label={copy.breadcrumbLabel}>
        <BreadcrumbItem href={toPathnameInLocale('/lavori', locale)}>
          {projects.title}
        </BreadcrumbItem>
        <BreadcrumbItem isCurrent>{toText(project.title)}</BreadcrumbItem>
      </Breadcrumbs>
      {project.fallbackLocale !== null && (
        <TranslationFallbackNotice shownLocale={project.fallbackLocale} />
      )}
      <Stage chapters={chapters} faces={faces} />
    </Stack>
  )
}
