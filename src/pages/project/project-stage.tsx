import { EmptyState } from '@astryxdesign/core/EmptyState'
import { Layout, LayoutContent } from '@astryxdesign/core/Layout'
import { Stack } from '@astryxdesign/core/Stack'

import { toChapterNumber } from '../../entities/chapter/to-chapter-number'
import { usePlainText } from '../../entities/metric/use-plain-text'
import type {
  ProjectView,
  ReadyProject,
} from '../../entities/project/project-query-options'
import { PROJECT_BLOCK_SETTINGS } from '../../features/block/block-settings'
import type { Locale } from '../../shared/i18n/locale'
import { TranslationFallbackNotice } from '../../shared/i18n/translation-fallback-notice'
import { useMessages } from '../../shared/i18n/use-messages'
import { Ritratto, type RitrattoGesture } from '../../shared/ui/ritratto'
import { Stage } from '../../widgets/stage/stage'
import { ProjectBreadcrumb } from './project-breadcrumb'
import { PROJECT_PAGE_COPY } from './project-page-copy'
import { useProjectBlock } from './use-project-block'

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
  const { notFound } = useMessages()
  if (project.status === 'missing') {
    return (
      <Layout height="auto">
        <LayoutContent padding={8}>
          <EmptyState title={notFound.title} headingLevel={1} />
        </LayoutContent>
      </Layout>
    )
  }
  return <ReadyProjectStage project={project} locale={locale} />
}

/**
 * Each chapter's gesture on the frame's bottom edge (board ProjectView,
 * `fai.py`): beside the column, and at the frame's start for the next
 * project. The opening's stands on its main figure instead.
 */
const PROJECT_PORTRAITS: Partial<
  Record<string, { gesture: RitrattoGesture; heightRem: number }>
> = {
  problema: { gesture: '404', heightRem: 11 },
  architettura: { gesture: 'scrive', heightRem: 11 },
  ai: { gesture: 'lavora', heightRem: 11 },
  limiti: { gesture: 'errore', heightRem: 11 },
  prossimo: { gesture: 'indica', heightRem: 15 },
}

function renderProjectPortrait(chapterId: string | undefined) {
  const portrait =
    chapterId === undefined ? undefined : PROJECT_PORTRAITS[chapterId]
  if (portrait === undefined) {
    return undefined
  }
  return (
    <Stack
      className={`absolute bottom-0 ${chapterId === 'prossimo' ? 'left-frame' : 'left-[calc(var(--spacing-frame)+35.75rem)]'}`}
    >
      <Ritratto
        key={portrait.gesture}
        gesture={portrait.gesture}
        heightRem={portrait.heightRem}
      />
    </Stack>
  )
}

function ReadyProjectStage({
  project,
  locale,
}: {
  project: ReadyProject
  locale: Locale
}) {
  const toText = usePlainText()
  const copy = PROJECT_PAGE_COPY[locale]
  const { chapters, faces, layers } = useProjectBlock(project, locale, copy)
  const { index, total } = project.position
  return (
    <Stack gap={0} className="lg:px-frame immersive:relative immersive:px-0">
      <ProjectBreadcrumb
        title={toText(project.title)}
        position={copy.position(toChapterNumber(index), toChapterNumber(total))}
        locale={locale}
        copy={copy}
      />
      {project.fallbackLocale !== null && (
        <TranslationFallbackNotice shownLocale={project.fallbackLocale} />
      )}
      <Stage
        chapters={chapters}
        faces={faces}
        layers={layers}
        blockSettings={PROJECT_BLOCK_SETTINGS}
        isPage
        hasCentredColumn
        phoneBlock="none"
        renderPortrait={(chapterIndex) =>
          renderProjectPortrait(chapters[chapterIndex]?.id)
        }
      />
    </Stack>
  )
}
