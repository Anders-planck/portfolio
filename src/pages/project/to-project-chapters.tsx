import { toChapterNumber } from '../../entities/chapter/to-chapter-number'
import type { usePlainText } from '../../entities/metric/use-plain-text'
import type { ReadyProject } from '../../entities/project/project-query-options'
import type { BlockFaces } from '../../features/block/block-face'
import { toPageBlockPoses } from '../../features/block/to-page-block-poses'
import type { Locale } from '../../shared/i18n/locale'
import type { StageChapter } from '../../widgets/stage/stage-chapter'
import { AiContent } from './project-ai'
import { ArchitectureContent } from './project-architecture'
import { LimitsContent, ProblemContent } from './project-chapter-content'
import { NextContent } from './project-next-content'
import { ProjectOpening, ProjectTag } from './project-opening'
import type { ProjectPageCopy } from './project-page-copy'

/** The mockup's headings: the titles, the problem's and the medium ones. */
const TITLE_CLASSES =
  'leading-project-title tracking-figure text-balance text-5xl'
const NEXT_CLASSES =
  'leading-project-title tracking-note-title text-balance text-5xl'
const LARGE_CLASSES = 'leading-none tracking-note-title text-balance text-5xl'
const MEDIUM_CLASSES =
  'leading-project-heading tracking-note-title text-balance text-4xl'

/** One face per chapter between the opening and the close, which stays put. */
const BLOCK_POSES = toPageBlockPoses([0, 1, 2, 3], { scale: 1, xRem: 17 })

/**
 * The chapters of a project page: the opening, the problem, the
 * architecture (where the Block opens into its layers), AI, limits, then the
 * next project, whose Block this one becomes.
 */
export function toProjectChapters({
  project,
  locale,
  copy,
  toText,
  closingFaces,
  activeLayerIndex,
  onPointLayer,
}: {
  project: ReadyProject
  locale: Locale
  copy: ProjectPageCopy
  toText: ReturnType<typeof usePlainText>
  closingFaces: BlockFaces | undefined
  activeLayerIndex: number | undefined
  onPointLayer: (layerIndex: number | undefined) => void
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
      headingClassName: TITLE_CLASSES,
      title: toText(project.title),
      hasParallax: true,
      scrollShare: 1,
      blockPose: BLOCK_POSES.opening,
      content: <ProjectOpening project={project} locale={locale} copy={copy} />,
    },
    {
      id: 'problema',
      eyebrow: copy.chapters.problem,
      eyebrowText: eyebrow(1, copy.eyebrows.problem),
      headingSize: 'large',
      headingClassName: LARGE_CLASSES,
      title: toText(project.problemTitle),
      scrollShare: 1,
      blockPose: problem,
      content: <ProblemContent project={project} />,
    },
    {
      id: 'architettura',
      eyebrow: copy.chapters.architecture,
      eyebrowText: eyebrow(2, copy.eyebrows.architecture),
      headingSize: 'medium',
      headingClassName: MEDIUM_CLASSES,
      title: copy.headings.architecture,
      scrollShare: 1,
      blockPose: { ...architecture, arrangement: 'layers' },
      hint: copy.layersHint,
      content: (
        <ArchitectureContent
          project={project}
          activeIndex={activeLayerIndex}
          onPoint={onPointLayer}
        />
      ),
    },
    {
      id: 'ai',
      eyebrow: copy.chapters.ai,
      eyebrowText: eyebrow(3, copy.eyebrows.ai),
      headingSize: 'medium',
      headingClassName: MEDIUM_CLASSES,
      title: copy.headings.ai,
      scrollShare: 1,
      blockPose: ai,
      content: <AiContent project={project} locale={locale} copy={copy} />,
    },
    {
      id: 'limiti',
      eyebrow: copy.chapters.limits,
      eyebrowText: eyebrow(4, copy.eyebrows.limits),
      headingSize: 'medium',
      headingClassName: MEDIUM_CLASSES,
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
      headingClassName: NEXT_CLASSES,
      title: project.next === null ? copy.allWork : toText(project.next.title),
      scrollShare: 1,
      blockPose: BLOCK_POSES.closing,
      ...(closingFaces !== undefined && { faces: closingFaces }),
      content: <NextContent project={project} locale={locale} copy={copy} />,
    },
  ]
}
