import { BreadcrumbItem, Breadcrumbs } from '@astryxdesign/core/Breadcrumbs'
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { Layout, LayoutContent } from '@astryxdesign/core/Layout'
import { Stack } from '@astryxdesign/core/Stack'
import { useMemo } from 'react'

import { toChapterNumber } from '../../entities/chapter/to-chapter-number'
import { usePlainText } from '../../entities/metric/use-plain-text'
import type {
  ProjectView,
  ReadyProject,
} from '../../entities/project/project-query-options'
import { toPageBlockPoses } from '../../features/block/to-page-block-poses'
import { type Locale, toPathnameInLocale } from '../../shared/i18n/locale'
import { TranslationFallbackNotice } from '../../shared/i18n/translation-fallback-notice'
import { useMessages } from '../../shared/i18n/use-messages'
import { WORK_PATH } from '../../widgets/site-shell/site-sections'
import { Stage } from '../../widgets/stage/stage'
import type { StageChapter } from '../../widgets/stage/stage-chapter'
import {
  AiContent,
  ArchitectureContent,
  LimitsContent,
  ProblemContent,
} from './project-chapter-content'
import { NextContent } from './project-next-content'
import { ProjectOpening, ProjectTag } from './project-opening'
import { PROJECT_PAGE_COPY, type ProjectPageCopy } from './project-page-copy'
import {
  toBlockFacesFromProject,
  toFaceCodeFromTitle,
} from './to-block-faces-from-project'

/** One face per chapter between the opening and the close. */
const BLOCK_POSES = toPageBlockPoses([0, 1, 2, 3])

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
  const [problem, architecture, ai, limits] = BLOCK_POSES.chapters
  if (!problem || !architecture || !ai || !limits) {
    return []
  }
  const eyebrow = (chapterNumber: number, name: string) =>
    `${toChapterNumber(chapterNumber)} · ${name}`
  return [
    {
      id: 'apertura',
      eyebrow: copy.chapters.opening,
      preface: <ProjectTag project={project} locale={locale} copy={copy} />,
      headingSize: 'large',
      title: toText(project.title),
      scrollShare: 1,
      blockPose: BLOCK_POSES.opening,
      content: <ProjectOpening project={project} locale={locale} copy={copy} />,
    },
    {
      id: 'problema',
      eyebrow: copy.chapters.problem,
      eyebrowText: eyebrow(1, copy.eyebrows.problem),
      headingSize: 'small',
      title: toText(project.problemTitle),
      scrollShare: 1,
      blockPose: problem,
      content: <ProblemContent project={project} />,
    },
    {
      id: 'architettura',
      eyebrow: copy.chapters.architecture,
      eyebrowText: eyebrow(2, copy.eyebrows.architecture),
      headingSize: 'small',
      title: copy.headings.architecture,
      scrollShare: 1,
      blockPose: architecture,
      content: <ArchitectureContent project={project} />,
    },
    {
      id: 'ai',
      eyebrow: copy.chapters.ai,
      eyebrowText: eyebrow(3, copy.eyebrows.ai),
      headingSize: 'small',
      title: copy.headings.ai,
      scrollShare: 1,
      blockPose: ai,
      content: <AiContent project={project} copy={copy} />,
    },
    {
      id: 'limiti',
      eyebrow: copy.chapters.limits,
      eyebrowText: eyebrow(4, copy.eyebrows.limits),
      headingSize: 'small',
      title: copy.headings.limits,
      scrollShare: 1,
      blockPose: limits,
      content: <LimitsContent project={project} copy={copy} />,
    },
    {
      id: 'prossimo',
      eyebrow: copy.chapters.next,
      eyebrowText: eyebrow(5, copy.eyebrows.next),
      headingSize: 'large',
      title: project.next === null ? copy.allWork : toText(project.next.title),
      scrollShare: 1,
      blockPose: BLOCK_POSES.closing,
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
    <Stack gap={0} className="px-8 immersive:px-0">
      {/* Under the header without pushing the Stage down (resolution 1). */}
      <Stack className="z-10 py-2 immersive:sticky immersive:top-header immersive:h-0 immersive:py-0 immersive:pl-24">
        <Breadcrumbs label={copy.breadcrumbLabel}>
          <BreadcrumbItem href={toPathnameInLocale(WORK_PATH, locale)}>
            {projects.title}
          </BreadcrumbItem>
          <BreadcrumbItem isCurrent>{toText(project.title)}</BreadcrumbItem>
        </Breadcrumbs>
      </Stack>
      {project.fallbackLocale !== null && (
        <TranslationFallbackNotice shownLocale={project.fallbackLocale} />
      )}
      <Stage chapters={chapters} faces={faces} isPage />
    </Stack>
  )
}
